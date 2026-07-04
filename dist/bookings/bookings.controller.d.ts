import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto';
export declare class BookingsController {
    private readonly bookingsService;
    constructor(bookingsService: BookingsService);
    createBooking(user: any, createDto: CreateBookingDto): Promise<{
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
    getMyBookings(user: any, status?: string, fromDate?: string, toDate?: string): Promise<{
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
    getAvailableSlots(serviceId: string, date: string): Promise<{
        serviceId: string;
        serviceName: string;
        durationMinutes: number;
        pricePerSlot: import("@prisma/client/runtime/library").Decimal;
        date: string;
        slots: any[];
    }>;
    cancelBooking(user: any, bookingId: string): Promise<{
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
    getOwnerUpcomingBookings(user: any, fromDate?: string, toDate?: string): Promise<{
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
    completeBooking(user: any, bookingId: string): Promise<{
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
    markNoShow(user: any, bookingId: string): Promise<{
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
}
