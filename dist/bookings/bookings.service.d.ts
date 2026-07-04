import { PrismaService } from '../prisma/prisma.service';
import { ServicesService } from '../services/services.service';
import { BusinessProfileService } from '../business-profile/business-profile.service';
import { AvailabilityService } from '../availability/availability.service';
import { CreateBookingDto } from './dto';
export declare class BookingsService {
    private readonly prisma;
    private readonly servicesService;
    private readonly businessProfileService;
    private readonly availabilityService;
    constructor(prisma: PrismaService, servicesService: ServicesService, businessProfileService: BusinessProfileService, availabilityService: AvailabilityService);
    createBooking(customerId: string, createDto: CreateBookingDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        startTime: string;
        endTime: string;
        bookingDate: Date;
        status: import(".prisma/client").$Enums.BookingStatus;
        notes: string | null;
        serviceId: string;
        customerId: string;
    }>;
    getMyBookings(customerId: string, status?: string, fromDate?: string, toDate?: string): Promise<{
        id: any;
        serviceId: any;
        serviceName: any;
        businessName: any;
        bookingDate: any;
        startTime: any;
        endTime: any;
        price: any;
        status: any;
        notes: any;
        createdAt: any;
    }[]>;
    getAvailableSlots(serviceId: string, dateString: string): Promise<{
        serviceId: string;
        serviceName: string;
        durationMinutes: number;
        pricePerSlot: import("@prisma/client/runtime/library").Decimal;
        date: string;
        slots: any[];
    }>;
    cancelBooking(bookingId: string, customerId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        startTime: string;
        endTime: string;
        bookingDate: Date;
        status: import(".prisma/client").$Enums.BookingStatus;
        notes: string | null;
        serviceId: string;
        customerId: string;
    }>;
    getOwnerUpcomingBookings(userId: string, fromDate?: string, toDate?: string): Promise<{
        id: any;
        customerId: any;
        customerName: string;
        serviceId: any;
        serviceName: any;
        bookingDate: any;
        startTime: any;
        endTime: any;
        status: any;
        notes: any;
    }[]>;
    completeBooking(bookingId: string, userId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        startTime: string;
        endTime: string;
        bookingDate: Date;
        status: import(".prisma/client").$Enums.BookingStatus;
        notes: string | null;
        serviceId: string;
        customerId: string;
    }>;
    markNoShow(bookingId: string, userId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        startTime: string;
        endTime: string;
        bookingDate: Date;
        status: import(".prisma/client").$Enums.BookingStatus;
        notes: string | null;
        serviceId: string;
        customerId: string;
    }>;
    private isValidTimeFormat;
    private addMinutesToTime;
    private isTimeInRange;
    private timeRangesOverlap;
    private getDayOfWeek;
    private getDayName;
}
