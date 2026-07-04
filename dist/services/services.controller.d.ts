import { ServicesService } from './services.service';
import { CreateServiceDto, UpdateServiceDto } from './dto';
export declare class ServicesController {
    private readonly servicesService;
    constructor(servicesService: ServicesService);
    createService(user: any, createDto: CreateServiceDto): Promise<{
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
    getServices(user: any): Promise<{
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
    updateService(user: any, serviceId: string, updateDto: UpdateServiceDto): Promise<{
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
    deleteService(user: any, serviceId: string): Promise<{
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
