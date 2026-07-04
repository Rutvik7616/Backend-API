import { AvailabilityService } from './availability.service';
import { CreateAvailabilityDto, UpdateAvailabilityDto } from './dto';
export declare class AvailabilityController {
    private readonly availabilityService;
    constructor(availabilityService: AvailabilityService);
    createAvailability(user: any, createDto: CreateAvailabilityDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isRecurring: boolean;
        businessProfileId: string;
    }>;
    getAvailabilities(user: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isRecurring: boolean;
        businessProfileId: string;
    }[]>;
    updateAvailability(user: any, availabilityId: string, updateDto: UpdateAvailabilityDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isRecurring: boolean;
        businessProfileId: string;
    }>;
    deleteAvailability(user: any, availabilityId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        dayOfWeek: number;
        startTime: string;
        endTime: string;
        isRecurring: boolean;
        businessProfileId: string;
    }>;
}
