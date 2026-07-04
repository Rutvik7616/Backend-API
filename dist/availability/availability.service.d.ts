import { PrismaService } from '../prisma/prisma.service';
import { BusinessProfileService } from '../business-profile/business-profile.service';
import { CreateAvailabilityDto, UpdateAvailabilityDto } from './dto';
export declare class AvailabilityService {
    private readonly prisma;
    private readonly businessProfileService;
    constructor(prisma: PrismaService, businessProfileService: BusinessProfileService);
    createAvailability(userId: string, createDto: CreateAvailabilityDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isRecurring: boolean;
        businessProfileId: string;
    }>;
    getAvailabilities(userId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isRecurring: boolean;
        businessProfileId: string;
    }[]>;
    getAvailabilityById(availabilityId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isRecurring: boolean;
        businessProfileId: string;
    } | null>;
    updateAvailability(userId: string, availabilityId: string, updateDto: UpdateAvailabilityDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isRecurring: boolean;
        businessProfileId: string;
    }>;
    deleteAvailability(userId: string, availabilityId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isRecurring: boolean;
        businessProfileId: string;
    }>;
    getAvailabilityByBusinessAndDay(businessProfileId: string, dayOfWeek: number): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isRecurring: boolean;
        businessProfileId: string;
    } | null>;
}
