import { Injectable, ForbiddenException, ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBusinessProfileDto, UpdateBusinessProfileDto } from './dto';

@Injectable()
export class BusinessProfileService {
  constructor(private readonly prisma: PrismaService) {}

  async createProfile(userId: string, createDto: CreateBusinessProfileDto) {
    // Check if profile already exists
    const existingProfile = await this.prisma.businessProfile.findUnique({
      where: { userId },
    });

    if (existingProfile) {
      throw new ConflictException('Business profile already exists for this user');
    }

    return this.prisma.businessProfile.create({
      data: {
        userId,
        ...createDto,
      },
    });
  }

  async getProfile(userId: string) {
    const profile = await this.prisma.businessProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Business profile not found');
    }

    return profile;
  }

  async updateProfile(userId: string, updateDto: UpdateBusinessProfileDto) {
    const profile = await this.getProfile(userId); // Verify exists

    return this.prisma.businessProfile.update({
      where: { id: profile.id },
      data: updateDto,
    });
  }

  async getProfileById(profileId: string) {
    return this.prisma.businessProfile.findUnique({
      where: { id: profileId },
    });
  }
}
