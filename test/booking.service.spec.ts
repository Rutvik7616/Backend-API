import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { BookingsService } from '../src/bookings/bookings.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { ServicesService } from '../src/services/services.service';
import { BusinessProfileService } from '../src/business-profile/business-profile.service';
import { AvailabilityService } from '../src/availability/availability.service';

describe('BookingsService - Critical Edge Cases', () => {
  let service: BookingsService;
  let prismaService: PrismaService;
  let servicesService: ServicesService;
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
    availabilityService = module.get<AvailabilityService>(AvailabilityService);
  });

  it('should prevent double-booking of same slot', async () => {
    const dto = { serviceId: 's1', bookingDate: '2026-12-25', startTime: '10:00:00' };
    jest
      .spyOn(servicesService, 'getServiceByIdWithCheck')
      .mockResolvedValue({
        id: 's1',
        businessProfileId: 'b1',
        durationMinutes: 60,
        isActive: true,
      } as any);
    jest.spyOn(prismaService.businessProfile, 'findUnique').mockResolvedValue({ id: 'b1' } as any);
    jest
      .spyOn(availabilityService, 'getAvailabilityByBusinessAndDay')
      .mockResolvedValue({ startTime: '09:00:00', endTime: '18:00:00' } as any);
    jest.spyOn(prismaService.booking, 'findUnique').mockResolvedValue({ id: 'existing' } as any);

    await expect(service.createBooking('c1', dto)).rejects.toThrow(ConflictException);
  });

  it('should reject booking in the past', async () => {
    const dto = { serviceId: 's1', bookingDate: '2020-01-01', startTime: '10:00:00' };
    await expect(service.createBooking('c1', dto)).rejects.toThrow(BadRequestException);
  });

  it('should reject cancelled booking cancellation by owner', async () => {
    const mockBooking = { id: 'b1', customerId: 'c1', status: 'COMPLETED' };
    jest.spyOn(prismaService.booking, 'findUnique').mockResolvedValue(mockBooking as any);

    await expect(service.cancelBooking('b1', 'c1')).rejects.toThrow(ConflictException);
  });
});
