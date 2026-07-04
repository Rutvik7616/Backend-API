import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ServicesService } from '../services/services.service';
import { BusinessProfileService } from '../business-profile/business-profile.service';
import { AvailabilityService } from '../availability/availability.service';
import { CreateBookingDto } from './dto';
import { Booking } from '@prisma/client';

@Injectable()
export class BookingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly servicesService: ServicesService,
    private readonly businessProfileService: BusinessProfileService,
    private readonly availabilityService: AvailabilityService,
  ) {}

  /**
   * Create a booking with comprehensive edge case validation
   * Edge cases handled:
   * - Booking date in past
   * - Slot outside business hours
   * - Double-booking on same slot
   * - Invalid service
   */
  async createBooking(customerId: string, createDto: CreateBookingDto) {
    const { serviceId, bookingDate, startTime, notes } = createDto;

    // Validate date format and not in past
    const bookingDateObj = new Date(bookingDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(bookingDateObj.getTime())) {
      throw new BadRequestException('Invalid booking date format. Use YYYY-MM-DD');
    }

    if (bookingDateObj < today) {
      throw new BadRequestException('Cannot book appointments in the past');
    }

    // Get service and validate it exists and is active
    const service = await this.servicesService.getServiceByIdWithCheck(serviceId);

    // Get business profile
    const businessProfile = await this.prisma.businessProfile.findUnique({
      where: { id: service.businessProfileId },
    });

    if (!businessProfile) {
      throw new NotFoundException('Service business not found');
    }

    // Validate time format
    if (!this.isValidTimeFormat(startTime)) {
      throw new BadRequestException('Invalid time format. Use HH:MM:SS');
    }

    // Calculate end time based on service duration
    const endTime = this.addMinutesToTime(startTime, service.durationMinutes);

    // Get day of week (0 = Monday, 6 = Sunday)
    const dayOfWeek = this.getDayOfWeek(bookingDateObj);

    // Check if owner has availability for this day
    const availability = await this.availabilityService.getAvailabilityByBusinessAndDay(
      businessProfile.id,
      dayOfWeek,
    );

    if (!availability) {
      throw new BadRequestException(
        `Service is not available on ${this.getDayName(dayOfWeek)}`,
      );
    }

    // Check if requested slot falls within availability window
    if (!this.isTimeInRange(startTime, availability.startTime, availability.endTime)) {
      throw new BadRequestException('Slot falls outside business hours');
    }

    // Check if end time exceeds availability
    if (!this.isTimeInRange(endTime, availability.startTime, availability.endTime)) {
      throw new BadRequestException(
        'Service duration extends beyond business hours',
      );
    }

    // Check for double-booking - UNIQUE constraint handles race condition
    // But check first to give better error message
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
      throw new ConflictException('This time slot is already booked');
    }

    // Check for overlapping bookings (startTime to startTime+duration must be free)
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
        throw new ConflictException('This time slot overlaps with an existing booking');
      }
    }

    // All validations passed, create booking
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
    } catch (error: any) {
      // Handle unique constraint violation from race condition
      if (error.code === 'P2002') {
        throw new ConflictException('This time slot was just booked by another customer');
      }
      throw error;
    }
  }

  /**
   * Get customer's bookings with optional filtering
   */
  async getMyBookings(
    customerId: string,
    status?: string,
    fromDate?: string,
    toDate?: string,
  ) {
    const where: any = { customerId };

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

    return bookings.map((booking: any) => ({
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

  /**
   * Get available slots for a service on a given date
   */
  async getAvailableSlots(serviceId: string, dateString: string) {
    // Validate date
    const date = new Date(dateString);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(date.getTime())) {
      throw new BadRequestException('Invalid date format. Use YYYY-MM-DD');
    }

    if (date < today) {
      throw new BadRequestException('Cannot view slots for past dates');
    }

    // Get service
    const service = await this.servicesService.getServiceByIdWithCheck(serviceId);

    // Get business profile
    const businessProfile = await this.prisma.businessProfile.findUnique({
      where: { id: service.businessProfileId },
    });

    if (!businessProfile) {
      throw new NotFoundException('Service business not found');
    }

    // Get day of week
    const dayOfWeek = this.getDayOfWeek(date);

    // Get availability for this day
    const availability = await this.availabilityService.getAvailabilityByBusinessAndDay(
      businessProfile.id,
      dayOfWeek,
    );

    // Generate all possible slots
    const slots: any[] = [];

    if (availability) {
      // Get all bookings for this service on this date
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

      // Generate slots from availability window
      let currentTime = availability.startTime;
      const endTime = availability.endTime;

      while (true) {
        const slotEndTime = this.addMinutesToTime(currentTime, service.durationMinutes);

        // Check if slot fits within availability
        if (!this.isTimeInRange(slotEndTime, availability.startTime, endTime)) {
          break;
        }

        // Check if this slot is booked
        const isBooked = bookedSlots.some((booked) =>
          this.timeRangesOverlap(currentTime, slotEndTime, booked.start, booked.end),
        );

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

  /**
   * Cancel a booking (customer only)
   * Edge case: Cannot cancel completed or no-show bookings
   */
  async cancelBooking(bookingId: string, customerId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Verify ownership
    if (booking.customerId !== customerId) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }

    // Cannot cancel completed or no-show bookings
    if (['COMPLETED', 'NO_SHOW'].includes(booking.status)) {
      throw new ConflictException(
        `Cannot cancel a ${booking.status.toLowerCase()} booking`,
      );
    }

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'CANCELLED' },
    });
  }

  /**
   * Get owner's upcoming bookings
   */
  async getOwnerUpcomingBookings(
    userId: string,
    fromDate?: string,
    toDate?: string,
  ) {
    // Get user's business profile
    const profile = await this.businessProfileService.getProfile(userId);

    // Get all services for this business
    const services = await this.prisma.service.findMany({
      where: { businessProfileId: profile.id },
    });

    const serviceIds = services.map((s) => s.id);

    if (serviceIds.length === 0) {
      return [];
    }

    const where: any = {
      serviceId: { in: serviceIds },
      status: {
        in: ['PENDING', 'CONFIRMED'],
      },
    };

    if (fromDate || toDate) {
      where.bookingDate = {};
      if (fromDate) {
        where.bookingDate.gte = new Date(fromDate);
      } else {
        // Default: from today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        where.bookingDate.gte = today;
      }

      if (toDate) {
        where.bookingDate.lte = new Date(toDate);
      } else {
        // Default: 30 days from now
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
        where.bookingDate.lte = thirtyDaysFromNow;
      }
    } else {
      // Default range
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

    return bookings.map((booking: any) => ({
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

  /**
   * Mark booking as completed (owner only)
   */
  async completeBooking(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { service: { select: { businessProfileId: true } } },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Verify ownership (owner of the service)
    const profile = await this.businessProfileService.getProfile(userId);
    if (booking.service.businessProfileId !== profile.id) {
      throw new ForbiddenException('You can only manage bookings for your own services');
    }

    // Cannot mark cancelled bookings as completed
    if (booking.status === 'CANCELLED') {
      throw new ConflictException('Cannot complete a cancelled booking');
    }

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'COMPLETED' },
    });
  }

  /**
   * Mark booking as no-show (owner only)
   */
  async markNoShow(bookingId: string, userId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { service: { select: { businessProfileId: true } } },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    // Verify ownership
    const profile = await this.businessProfileService.getProfile(userId);
    if (booking.service.businessProfileId !== profile.id) {
      throw new ForbiddenException('You can only manage bookings for your own services');
    }

    // Cannot mark cancelled bookings as no-show
    if (booking.status === 'CANCELLED') {
      throw new ConflictException('Cannot mark a cancelled booking as no-show');
    }

    return this.prisma.booking.update({
      where: { id: bookingId },
      data: { status: 'NO_SHOW' },
    });
  }

  // ============ HELPER METHODS ============

  private isValidTimeFormat(time: string): boolean {
    return /^([0-1][0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/.test(time);
  }

  private addMinutesToTime(time: string, minutes: number): string {
    const [hours, mins, secs] = time.split(':').map(Number);
    let totalMinutes = hours * 60 + mins + minutes;
    const newHours = Math.floor(totalMinutes / 60) % 24;
    const newMins = totalMinutes % 60;

    return `${String(newHours).padStart(2, '0')}:${String(newMins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  private isTimeInRange(time: string, start: string, end: string): boolean {
    return time >= start && time <= end;
  }

  private timeRangesOverlap(
    start1: string,
    end1: string,
    start2: string,
    end2: string,
  ): boolean {
    return start1 < end2 && end1 > start2;
  }

  private getDayOfWeek(date: Date): number {
    // JavaScript: 0 = Sunday, 1 = Monday, ... 6 = Saturday
    // We want: 0 = Monday, 1 = Tuesday, ... 6 = Sunday
    const jsDay = date.getDay();
    return jsDay === 0 ? 6 : jsDay - 1;
  }

  private getDayName(dayOfWeek: number): string {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    return days[dayOfWeek];
  }
}
