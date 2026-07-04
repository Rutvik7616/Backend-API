import { PrismaService } from '../prisma/prisma.service';
import { CreateBusinessProfileDto, UpdateBusinessProfileDto } from './dto';
export declare class BusinessProfileService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    createProfile(userId: string, createDto: CreateBusinessProfileDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        userId: string;
        businessName: string;
        phone: string | null;
    }>;
    getProfile(userId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        userId: string;
        businessName: string;
        phone: string | null;
    }>;
    updateProfile(userId: string, updateDto: UpdateBusinessProfileDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        userId: string;
        businessName: string;
        phone: string | null;
    }>;
    getProfileById(profileId: string): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        description: string | null;
        userId: string;
        businessName: string;
        phone: string | null;
    } | null>;
}
