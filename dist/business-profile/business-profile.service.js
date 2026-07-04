"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BusinessProfileService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
let BusinessProfileService = class BusinessProfileService {
    constructor(prisma) {
        this.prisma = prisma;
    }
    async createProfile(userId, createDto) {
        const existingProfile = await this.prisma.businessProfile.findUnique({
            where: { userId },
        });
        if (existingProfile) {
            throw new common_1.ConflictException('Business profile already exists for this user');
        }
        return this.prisma.businessProfile.create({
            data: {
                userId,
                ...createDto,
            },
        });
    }
    async getProfile(userId) {
        const profile = await this.prisma.businessProfile.findUnique({
            where: { userId },
        });
        if (!profile) {
            throw new common_1.NotFoundException('Business profile not found');
        }
        return profile;
    }
    async updateProfile(userId, updateDto) {
        const profile = await this.getProfile(userId);
        return this.prisma.businessProfile.update({
            where: { id: profile.id },
            data: updateDto,
        });
    }
    async getProfileById(profileId) {
        return this.prisma.businessProfile.findUnique({
            where: { id: profileId },
        });
    }
};
exports.BusinessProfileService = BusinessProfileService;
exports.BusinessProfileService = BusinessProfileService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], BusinessProfileService);
//# sourceMappingURL=business-profile.service.js.map