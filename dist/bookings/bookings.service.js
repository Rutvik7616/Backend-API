"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookingsService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const services_service_1 = require("../services/services.service");
const business_profile_service_1 = require("../business-profile/business-profile.service");
const availability_service_1 = require("../availability/availability.service");
let BookingsService = class BookingsService {
    constructor(prisma, servicesService, businessProfileService, availabilityService) {
        this.prisma = prisma;
        this.servicesService = servicesService;
        this.businessProfileService = businessProfileService;
        this.availabilityService = availabilityService;
    }
    async createBooking(customerId, createDto) {
        const { serviceId, bookingDate, startTime, notes } = createDto;
        const bookingDateObj = new Date(bookingDate);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (isNaN(bookingDateObj.getTime())) {
            throw new common_1.BadRequestException('Invalid booking date format. Use YYYY-MM-DD');
        }
        if (bookingDateObj < today) {
            throw new common_1.BadRequestException('Cannot book appointments in the past');
        }
        const service = await this.servicesService.getServiceByIdWithCheck(serviceId);
        const businessProfile = await this.prisma.businessProfile.findUnique({
            where: { id: service.businessProfileId },
        });
        if (!businessProfile) {
            throw new common_1.NotFoundException('Service business not found');
        }
        if (!this.isValidTimeFormat(startTime)) {
            throw new common_1.BadRequestException('Invalid time format. Use HH:MM:SS');
        }
        const endTime = this.addMinutesToTime(startTime, service.durationMinutes);
        const dayOfWeek = this.getDayOfWeek(bookingDateObj);
        const availability = await this.availabilityService.getAvailabilityByBusinessAndDay(businessProfile.id, dayOfWeek);
        if (!availability) {
            throw new common_1.BadRequestException(`Service is not available on ${this.getDayName(dayOfWeek)}`);
        }
        if (!this.isTimeInRange(startTime, availability.startTime, availability.endTime)) {
            throw new common_1.BadRequestException('Slot falls outside business hours');
        }
        if (!this.isTimeInRange(endTime, availability.startTime, availability.endTime)) {
            throw new common_1.BadRequestException('Service duration extends beyond business hours');
        }
        const existingBooking = await this.prisma.booking.findUnique({
            where: {
                serviceId_bookingDate_startTime: {
                    serviceId,
                    bookingDate: bookingDateObj,
                    startTime,
                },
            },
        });
        if (existingBooking) {
            throw new common_1.ConflictException('This time slot is already booked');
        }
        const overlappingBookings = await this.prisma.booking.findMany({
            where: {
                serviceId,
                bookingDate: bookingDateObj,
                status: {
                    in: ['PENDING', 'CONFIRMED'],
                },
            },
        });
        for (const booking of overlappingBookings) {
            if (this.timeRangesOverlap(startTime, endTime, booking.startTime, booking.endTime)) {
                throw new common_1.ConflictException('This time slot overlaps with an existing booking');
            }
        }
        try {
            const booking = await this.prisma.booking.create({
                data: {
                    serviceId,
                    customerId,
                    bookingDate: bookingDateObj,
                    startTime,
                    endTime,
                    notes,
                },
            });
            return booking;
        }
        catch (error) {
            if (error.code === 'P2002') {
                throw new common_1.ConflictException('This time slot was just booked by another customer');
            }
            throw error;
        }
    }
    async getMyBookings(customerId, status, fromDate, toDate) {
        const where = { customerId };
        if (status) {
            where.status = status;
        }
        if (fromDate || toDate) {
            where.bookingDate = {};
            if (fromDate) {
                where.bookingDate.gte = new Date(fromDate);
            }
            if (toDate) {
                where.bookingDate.lte = new Date(toDate);
            }
        }
        const bookings = await this.prisma.booking.findMany({
            where,
            include: {
                service: {
                    select: {
                        name: true,
                        pricePerSlot: true,
                        businessProfile: {
                            select: {
                                businessName: true,
                            },
                        },
                    },
                },
            },
            orderBy: { bookingDate: 'asc' },
        });
        return bookings.map((booking) => ({
            id: booking.id,
            serviceId: booking.serviceId,
            serviceName: booking.service.name,
            businessName: booking.service.businessProfile.businessName,
            bookingDate: booking.bookingDate,
            startTime: booking.startTime,
            endTime: booking.endTime,
            price: booking.service.pricePerSlot,
            status: booking.status,
            notes: booking.notes,
            createdAt: booking.createdAt,
        }));
    }
    async getAvailableSlots(serviceId, dateString) {
        const date = new Date(dateString);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        if (isNaN(date.getTime())) {
            throw new common_1.BadRequestException('Invalid date format. Use YYYY-MM-DD');
        }
        if (date < today) {
            throw new common_1.BadRequestException('Cannot view slots for past dates');
        }
        const service = await this.servicesService.getServiceByIdWithCheck(serviceId);
        const businessProfile = await this.prisma.businessProfile.findUnique({
            where: { id: service.businessProfileId },
        });
        if (!businessProfile) {
            throw new common_1.NotFoundException('Service business not found');
        }
        const dayOfWeek = this.getDayOfWeek(date);
        const availability = await this.availabilityService.getAvailabilityByBusinessAndDay(businessProfile.id, dayOfWeek);
        const slots = [];
        if (availability) {
            const bookings = await this.prisma.booking.findMany({
                where: {
                    serviceId,
                    bookingDate: date,
                    status: {
                        in: ['PENDING', 'CONFIRMED'],
                    },
                },
            });
            const bookedSlots = bookings.map((b) => ({
                start: b.startTime,
                end: b.endTime,
            }));
            let currentTime = availability.startTime;
            const endTime = availability.endTime;
            while (true) {
                const slotEndTime = this.addMinutesToTime(currentTime, service.durationMinutes);
                if (!this.isTimeInRange(slotEndTime, availability.startTime, endTime)) {
                    break;
                }
                const isBooked = bookedSlots.some((booked) => this.timeRangesOverlap(currentTime, slotEndTime, booked.start, booked.end));
                slots.push({
                    startTime: currentTime,
                    endTime: slotEndTime,
                    available: !isBooked,
                });
                currentTime = slotEndTime;
            }
        }
        return {
            serviceId,
            serviceName: service.name,
            durationMinutes: service.durationMinutes,
            pricePerSlot: service.pricePerSlot,
            date: dateString,
            slots,
        };
    }
    async cancelBooking(bookingId, customerId) {
        const booking = await this.prisma.booking.findUnique({
            where: { id: bookingId },
        });
        if (!booking) {
            throw new common_1.NotFoundException('Booking not found');
        }
        if (booking.customerId !== customerId) {
            throw new common_1.ForbiddenException('You can only cancel your own bookings');
        }
        if (['COMPLETED', 'NO_SHOW'].includes(booking.status)) {
            throw new common_1.ConflictException(`Cannot cancel a ${booking.status.toLowerCase()} booking`);
        }
        return this.prisma.booking.update({
            where: { id: bookingId },
            data: { status: 'CANCELLED' },
        });
    }
    async getOwnerUpcomingBookings(userId, fromDate, toDate) {
        const profile = await this.businessProfileService.getProfile(userId);
        const services = await this.prisma.service.findMany({
            where: { businessProfileId: profile.id },
        });
        const serviceIds = services.map((s) => s.id);
        if (serviceIds.length === 0) {
            return [];
        }
        const where = {
            serviceId: { in: serviceIds },
            status: {
                in: ['PENDING', 'CONFIRMED'],
            },
        };
        if (fromDate || toDate) {
            where.bookingDate = {};
            if (fromDate) {
                where.bookingDate.gte = new Date(fromDate);
            }
            else {
                const today = new Date();
                today.setHours(0, 0, 0, 0);
                where.bookingDate.gte = today;
            }
            if (toDate) {
                where.bookingDate.lte = new Date(toDate);
            }
            else {
                const thirtyDaysFromNow = new Date();
                thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
                where.bookingDate.lte = thirtyDaysFromNow;
            }
        }
        else {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const thirtyDaysFromNow = new Date();
            thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
            where.bookingDate = {
                gte: today,
                lte: thirtyDaysFromNow,
            };
        }
        const bookings = await this.prisma.booking.findMany({
            where,
            include: {
                customer: {
                    select: {
                        firstName: true,
                        lastName: true,
                    },
                },
                service: {
                    select: {
                        name: true,
                    },
                },
            },
            orderBy: { bookingDate: 'asc' },
        });
        return bookings.map((booking) => ({
            id: booking.id,
            customerId: booking.customerId,
            customerName: `${booking.customer.firstName} ${booking.customer.lastName}`,
            serviceId: booking.serviceId,
            serviceName: booking.service.name,
            bookingDate: booking.bookingDate,
            startTime: booking.startTime,
            endTime: booking.endTime,
            status: booking.status,
            notes: booking.notes,
        }));
    }
    async completeBooking(bookingId, userId) {
        const booking = await this.prisma.booking.findUnique({
            where: { id: bookingId },
            include: { service: { select: { businessProfileId: true } } },
        });
        if (!booking) {
            throw new common_1.NotFoundException('Booking not found');
        }
        const profile = await this.businessProfileService.getProfile(userId);
        if (booking.service.businessProfileId !== profile.id) {
            throw new common_1.ForbiddenException('You can only manage bookings for your own services');
        }
        if (booking.status === 'CANCELLED') {
            throw new common_1.ConflictException('Cannot complete a cancelled booking');
        }
        return this.prisma.booking.update({
            where: { id: bookingId },
            data: { status: 'COMPLETED' },
        });
    }
    async markNoShow(bookingId, userId) {
        const booking = await this.prisma.booking.findUnique({
            where: { id: bookingId },
            include: { service: { select: { businessProfileId: true } } },
        });
        if (!booking) {
            throw new common_1.NotFoundException('Booking not found');
        }
        const profile = await this.businessProfileService.getProfile(userId);
        if (booking.service.businessProfileId !== profile.id) {
            throw new common_1.ForbiddenException('You can only manage bookings for your own services');
        }
        if (booking.status === 'CANCELLED') {
            throw new common_1.ConflictException('Cannot mark a cancelled booking as no-show');
        }
        return this.prisma.booking.update({
            where: { id: bookingId },
            data: { status: 'NO_SHOW' },
        });
    }
    isValidTimeFormat(time) {
        return /^([0-1][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/.test(time);
    }
    addMinutesToTime(time, minutes) {
        const [hours, mins, secs] = time.split(':').map(Number);
        let totalMinutes = hours * 60 + mins + minutes;
        const newHours = Math.floor(totalMinutes / 60) % 24;
        const newMins = totalMinutes % 60;
        return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    }
    isTimeInRange(time, start, end) {
        return time >= start && time <= end;
    }
    timeRangesOverlap(start1, end1, start2, end2) {
        return start1 < end2 && end1 > start2;
    }
    getDayOfWeek(date) {
        const jsDay = date.getDay();
        return jsDay === 0 ? 6 : jsDay - 1;
    }
    getDayName(dayOfWeek) {
        const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        return days[dayOfWeek];
    }
};
exports.BookingsService = BookingsService;
exports.BookingsService = BookingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        services_service_1.ServicesService,
        business_profile_service_1.BusinessProfileService,
        availability_service_1.AvailabilityService])
], BookingsService);
//# sourceMappingURL=bookings.service.js.map