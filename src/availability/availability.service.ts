import { Injectable, ForbiddenException, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BusinessProfileService } from '../business-profile/business-profile.service';
import { CreateAvailabilityDto, UpdateAvailabilityDto } from './dto';

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly businessProfileService: BusinessProfileService,
  ) {}

  async createAvailability(userId: string, createDto: CreateAvailabilityDto) {
    const { startTime, endTime } = createDto;

    // Validate time range
    if (startTime >= endTime) {
      throw new BadRequestException('Start time must be before end time');
    }

    // Get user's business profile
    const profile = await this.businessProfileService.getProfile(userId);

    // Check if availability already exists for this day
    const existingAvailability = await this.prisma.availability.findUnique({
      where: {
        businessProfileId_dayOfWeek: {
          businessProfileId: profile.id,
          dayOfWeek: createDto.dayOfWeek,
        },
      },
    });

    if (existingAvailability) {
      throw new ConflictException('Availability already exists for this day');
    }

    return this.prisma.availability.create({
      data: {
        businessProfileId: profile.id,
        ...createDto,
      },
    });
  }

  async getAvailabilities(userId: string) {
    const profile = await this.businessProfileService.getProfile(userId);

    return this.prisma.availability.findMany({
      where: { businessProfileId: profile.id },
    });
  }

  async getAvailabilityById(availabilityId: string) {
    return this.prisma.availability.findUnique({
      where: { id: availabilityId },
    });
  }

  async updateAvailability(userId: string, availabilityId: string, updateDto: UpdateAvailabilityDto) {
    const availability = await this.getAvailabilityById(availabilityId);

    if (!availability) {
      throw new NotFoundException('Availability not found');
    }

    // Verify ownership
    const profile = await this.businessProfileService.getProfile(userId);
    if (availability.businessProfileId !== profile.id) {
      throw new ForbiddenException('You do not own this availability');
    }

    // Validate time range if both provided
    if (updateDto.startTime && updateDto.endTime) {
      if (updateDto.startTime >= updateDto.endTime) {
        throw new BadRequestException('Start time must be before end time');
      }
    }

    // Check for day conflict if dayOfWeek is being changed
    if (updateDto.dayOfWeek !== undefined && updateDto.dayOfWeek !== availability.dayOfWeek) {
      const existingAvailability = await this.prisma.availability.findUnique({
        where: {
          businessProfileId_dayOfWeek: {
            businessProfileId: profile.id,
            dayOfWeek: updateDto.dayOfWeek,
          },
        },
      });

      if (existingAvailability) {
        throw new ConflictException('Availability already exists for this day');
      }
    }

    return this.prisma.availability.update({
      where: { id: availabilityId },
      data: updateDto,
    });
  }

  async deleteAvailability(userId: string, availabilityId: string) {
    const availability = await this.getAvailabilityById(availabilityId);

    if (!availability) {
      throw new NotFoundException('Availability not found');
    }

    // Verify ownership
    const profile = await this.businessProfileService.getProfile(userId);
    if (availability.businessProfileId !== profile.id) {
      throw new ForbiddenException('You do not own this availability');
    }

    return this.prisma.availability.delete({
      where: { id: availabilityId },
    });
  }

  async getAvailabilityByBusinessAndDay(businessProfileId: string, dayOfWeek: number) {
    return this.prisma.availability.findUnique({
      where: {
        businessProfileId_dayOfWeek: {
          businessProfileId,
          dayOfWeek,
        },
      },
    });
  }
}
