import { PrismaService } from '../prisma/prisma.service';
import { BusinessProfileService } from '../business-profile/business-profile.service';
import { CreateServiceDto, UpdateServiceDto } from './dto';
export declare class ServicesService {
    private readonly prisma;
    private readonly businessProfileService;
    constructor(prisma: PrismaService, businessProfileService: BusinessProfileService);
    createService(userId: string, createDto: CreateServiceDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessProfileId: string;
        description: string | null;
        durationMinutes: number;
        pricePerSlot: import("@prisma/client/runtime/library").Decimal;
        isActive: boolean;
    }>;
    getServices(userId: string): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessProfileId: string;
        description: string | null;
        durationMinutes: number;
        pricePerSlot: import("@prisma/client/runtime/library").Decimal;
        isActive: boolean;
    }[]>;
    getServiceById(serviceId: string): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessProfileId: string;
        description: string | null;
        durationMinutes: number;
        pricePerSlot: import("@prisma/client/runtime/library").Decimal;
        isActive: boolean;
    } | null>;
    updateService(userId: string, serviceId: string, updateDto: UpdateServiceDto): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessProfileId: string;
        description: string | null;
        durationMinutes: number;
        pricePerSlot: import("@prisma/client/runtime/library").Decimal;
        isActive: boolean;
    }>;
    deleteService(userId: string, serviceId: string): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessProfileId: string;
        description: string | null;
        durationMinutes: number;
        pricePerSlot: import("@prisma/client/runtime/library").Decimal;
        isActive: boolean;
    }>;
    getServiceByIdWithCheck(serviceId: string): Promise<{
        name: string;
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessProfileId: string;
        description: string | null;
        durationMinutes: number;
        pricePerSlot: import("@prisma/client/runtime/library").Decimal;
        isActive: boolean;
    }>;
}
