import { Injectable, ForbiddenException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { BusinessProfileService } from '../business-profile/business-profile.service';
import { CreateServiceDto, UpdateServiceDto } from './dto';

@Injectable()
export class ServicesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly businessProfileService: BusinessProfileService,
  ) {}

  async createService(userId: string, createDto: CreateServiceDto) {
    // Get user's business profile
    const profile = await this.businessProfileService.getProfile(userId);

    return this.prisma.service.create({
      data: {
        businessProfileId: profile.id,
        ...createDto,
      },
    });
  }

  async getServices(userId: string) {
    const profile = await this.businessProfileService.getProfile(userId);

    return this.prisma.service.findMany({
      where: { businessProfileId: profile.id },
    });
  }

  async getServiceById(serviceId: string) {
    return this.prisma.service.findUnique({
      where: { id: serviceId },
    });
  }

  async updateService(userId: string, serviceId: string, updateDto: UpdateServiceDto) {
    const service = await this.getServiceById(serviceId);

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    // Verify ownership
    const profile = await this.businessProfileService.getProfile(userId);
    if (service.businessProfileId !== profile.id) {
      throw new ForbiddenException('You do not own this service');
    }

    return this.prisma.service.update({
      where: { id: serviceId },
      data: updateDto,
    });
  }

  async deleteService(userId: string, serviceId: string) {
    const service = await this.getServiceById(serviceId);

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    // Verify ownership
    const profile = await this.businessProfileService.getProfile(userId);
    if (service.businessProfileId !== profile.id) {
      throw new ForbiddenException('You do not own this service');
    }

    // Soft delete
    return this.prisma.service.update({
      where: { id: serviceId },
      data: { isActive: false },
    });
  }

  async getServiceByIdWithCheck(serviceId: string) {
    const service = await this.getServiceById(serviceId);

    if (!service) {
      throw new NotFoundException('Service not found');
    }

    if (!service.isActive) {
      throw new NotFoundException('Service is no longer available');
    }

    return service;
  }
}
