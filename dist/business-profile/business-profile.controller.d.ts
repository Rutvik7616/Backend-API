import { BusinessProfileService } from './business-profile.service';
import { CreateBusinessProfileDto, UpdateBusinessProfileDto } from './dto';
export declare class BusinessProfileController {
    private readonly businessProfileService;
    constructor(businessProfileService: BusinessProfileService);
    createProfile(user: any, createDto: CreateBusinessProfileDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        businessName: string;
        description: string | null;
        phone: string | null;
    }>;
    getProfile(user: any): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        businessName: string;
        description: string | null;
        phone: string | null;
    }>;
    updateProfile(user: any, updateDto: UpdateBusinessProfileDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        userId: string;
        businessName: string;
        description: string | null;
        phone: string | null;
    }>;
}
