import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { PrismaService } from '../prisma/prisma.service';
import { ServicesService } from '../services/services.service';
import { BusinessProfileService } from '../business-profile/business-profile.service';
import { AvailabilityService } from '../availability/availability.service';

describe('BookingsService', () => {
  let service: BookingsService;
  let prismaService: PrismaService;
  let servicesService: ServicesService;
  let businessProfileService: BusinessProfileService;
  let availabilityService: AvailabilityService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BookingsService,
        {
          provide: PrismaService,
          useValue: {
            booking: {
              findUnique: jest.fn(),
              findMany: jest.fn(),
              create: jest.fn(),
              update: jest.fn(),
            },
            businessProfile: {
              findUnique: jest.fn(),
            },
          },
        },
        {
          provide: ServicesService,
          useValue: {
            getServiceByIdWithCheck: jest.fn(),
            getServiceById: jest.fn(),
          },
        },
        {
          provide: BusinessProfileService,
          useValue: {
            getProfile: jest.fn(),
          },
        },
        {
          provide: AvailabilityService,
          useValue: {
            getAvailabilityByBusinessAndDay: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<BookingsService>(BookingsService);
    prismaService = module.get<PrismaService>(PrismaService);
    servicesService = module.get<ServicesService>(ServicesService);
    businessProfileService = module.get<BusinessProfileService>(
      BusinessProfileService,
    );
    availabilityService = module.get<AvailabilityService>(AvailabilityService);
  });

  describe('createBooking', () => {
    const customerId = 'customer-123';
    const serviceId = 'service-123';
    const businessProfileId = 'business-123';

    const createBookingDto = {
      serviceId,
      bookingDate: '2026-12-25',
      startTime: '10:00:00',
      notes: 'Test booking',
    };

    const mockService = {
      id: serviceId,
      businessProfileId,
      name: 'Haircut',
      durationMinutes: 60,
      pricePerSlot: 50,
      isActive: true,
    };

    const mockBusinessProfile = {
      id: businessProfileId,
      userId: 'owner-123',
      businessName: 'Salon ABC',
    };

    const mockAvailability = {
      id: 'avail-123',
      businessProfileId,
      dayOfWeek: 5, // Friday
      startTime: '09:00:00',
      endTime: '18:00:00',
    };

    it('should successfully create a booking with valid inputs', async () => {
      jest
        .spyOn(servicesService, 'getServiceByIdWithCheck')
        .mockResolvedValue(mockService as any);
      jest
        .spyOn(prismaService.businessProfile, 'findUnique')
        .mockResolvedValue(mockBusinessProfile as any);
      jest
        .spyOn(availabilityService, 'getAvailabilityByBusinessAndDay')
        .mockResolvedValue(mockAvailability as any);
      jest
        .spyOn(prismaService.booking, 'findUnique')
        .mockResolvedValue(null);
      jest
        .spyOn(prismaService.booking, 'findMany')
        .mockResolvedValue([]);
      jest.spyOn(prismaService.booking, 'create').mockResolvedValue({
        id: 'booking-123',
        serviceId,
        customerId,
        bookingDate: new Date('2026-12-25'),
        startTime: '10:00:00',
        endTime: '11:00:00',
        status: 'PENDING',
        notes: 'Test booking',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const result = await service.createBooking(customerId, createBookingDto);

      expect(result).toBeDefined();
      expect(result.id).toBe('booking-123');
      expect(result.status).toBe('PENDING');
      expect(servicesService.getServiceByIdWithCheck).toHaveBeenCalledWith(serviceId);
    });

    it('should reject booking in the past', async () => {
      const pastDto = {
        ...createBookingDto,
        bookingDate: '2020-01-01', // Past date
      };

      jest
        .spyOn(servicesService, 'getServiceByIdWithCheck')
        .mockResolvedValue(mockService as any);

      await expect(service.createBooking(customerId, pastDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should reject booking outside business hours', async () => {
      const lateDto = {
        ...createBookingDto,
        startTime: '19:00:00', // After 18:00 closing
      };

      jest
        .spyOn(servicesService, 'getServiceByIdWithCheck')
        .mockResolvedValue(mockService as any);
      jest
        .spyOn(prismaService.businessProfile, 'findUnique')
        .mockResolvedValue(mockBusinessProfile as any);
      jest
        .spyOn(availabilityService, 'getAvailabilityByBusinessAndDay')
        .mockResolvedValue(mockAvailability as any);

      await expect(service.createBooking(customerId, lateDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should reject double-booking of the same slot', async () => {
      jest
        .spyOn(servicesService, 'getServiceByIdWithCheck')
        .mockResolvedValue(mockService as any);
      jest
        .spyOn(prismaService.businessProfile, 'findUnique')
        .mockResolvedValue(mockBusinessProfile as any);
      jest
        .spyOn(availabilityService, 'getAvailabilityByBusinessAndDay')
        .mockResolvedValue(mockAvailability as any);
      jest.spyOn(prismaService.booking, 'findUnique').mockResolvedValue({
        id: 'existing-booking',
        serviceId,
        customerId: 'other-customer',
        bookingDate: new Date('2026-12-25'),
        startTime: '10:00:00',
        endTime: '11:00:00',
        status: 'CONFIRMED',
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      await expect(service.createBooking(customerId, createBookingDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('getAvailableSlots', () => {
    const serviceId = 'service-123';
    const businessProfileId = 'business-123';
    const date = '2026-12-25';

    const mockService = {
      id: serviceId,
      businessProfileId,
      name: 'Haircut',
      durationMinutes: 60,
      pricePerSlot: 50,
      isActive: true,
    };

    const mockBusinessProfile = {
      id: businessProfileId,
      userId: 'owner-123',
      businessName: 'Salon ABC',
    };

    const mockAvailability = {
      id: 'avail-123',
      businessProfileId,
      dayOfWeek: 5, // Friday
      startTime: '10:00:00',
      endTime: '14:00:00',
    };

    it('should return available slots correctly', async () => {
      jest
        .spyOn(servicesService, 'getServiceByIdWithCheck')
        .mockResolvedValue(mockService as any);
      jest
        .spyOn(prismaService.businessProfile, 'findUnique')
        .mockResolvedValue(mockBusinessProfile as any);
      jest
        .spyOn(availabilityService, 'getAvailabilityByBusinessAndDay')
        .mockResolvedValue(mockAvailability as any);
      jest
        .spyOn(prismaService.booking, 'findMany')
        .mockResolvedValue([]);

      const result = await service.getAvailableSlots(serviceId, date);

      expect(result).toBeDefined();
      expect(result.serviceId).toBe(serviceId);
      expect(result.serviceName).toBe('Haircut');
      expect(result.slots).toBeDefined();
      expect(Array.isArray(result.slots)).toBe(true);
    });

    it('should reject request with past date', async () => {
      const pastDate = '2020-01-01';

      await expect(service.getAvailableSlots(serviceId, pastDate)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should return empty slots when no availability', async () => {
      jest
        .spyOn(servicesService, 'getServiceByIdWithCheck')
        .mockResolvedValue(mockService as any);
      jest
        .spyOn(prismaService.businessProfile, 'findUnique')
        .mockResolvedValue(mockBusinessProfile as any);
      jest
        .spyOn(availabilityService, 'getAvailabilityByBusinessAndDay')
        .mockResolvedValue(null);

      const result = await service.getAvailableSlots(serviceId, date);

      expect(result.slots).toEqual([]);
    });
  });

  describe('cancelBooking', () => {
    const bookingId = 'booking-123';
    const customerId = 'customer-123';

    it('should successfully cancel a pending booking', async () => {
      const mockBooking = {
        id: bookingId,
        customerId,
        status: 'PENDING',
        serviceId: 'service-123',
        bookingDate: new Date('2026-12-25'),
        startTime: '10:00:00',
        endTime: '11:00:00',
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest
        .spyOn(prismaService.booking, 'findUnique')
        .mockResolvedValue(mockBooking as any);
      jest.spyOn(prismaService.booking, 'update').mockResolvedValue({
        ...mockBooking,
        status: 'CANCELLED',
      } as any);

      const result = await service.cancelBooking(bookingId, customerId);

      expect(result.status).toBe('CANCELLED');
    });

    it('should reject cancellation of completed bookings', async () => {
      const mockBooking = {
        id: bookingId,
        customerId,
        status: 'COMPLETED',
        serviceId: 'service-123',
        bookingDate: new Date('2026-12-25'),
        startTime: '10:00:00',
        endTime: '11:00:00',
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest
        .spyOn(prismaService.booking, 'findUnique')
        .mockResolvedValue(mockBooking as any);

      await expect(service.cancelBooking(bookingId, customerId)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should reject cancellation by non-owner', async () => {
      const mockBooking = {
        id: bookingId,
        customerId: 'other-customer',
        status: 'PENDING',
        serviceId: 'service-123',
        bookingDate: new Date('2026-12-25'),
        startTime: '10:00:00',
        endTime: '11:00:00',
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      jest
        .spyOn(prismaService.booking, 'findUnique')
        .mockResolvedValue(mockBooking as any);

      await expect(service.cancelBooking(bookingId, customerId)).rejects.toThrow(
        ForbiddenException,
      );
    });
  });
});
