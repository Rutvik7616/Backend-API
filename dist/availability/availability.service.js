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
exports.AvailabilityService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const business_profile_service_1 = require("../business-profile/business-profile.service");
let AvailabilityService = class AvailabilityService {
    constructor(prisma, businessProfileService) {
        this.prisma = prisma;
        this.businessProfileService = businessProfileService;
    }
    async createAvailability(userId, createDto) {
        const { startTime, endTime } = createDto;
        if (startTime >= endTime) {
            throw new common_1.BadRequestException('Start time must be before end time');
        }
        const profile = await this.businessProfileService.getProfile(userId);
        const existingAvailability = await this.prisma.availability.findUnique({
            where: {
                businessProfileId_dayOfWeek: {
                    businessProfileId: profile.id,
                    dayOfWeek: createDto.dayOfWeek,
                },
            },
        });
        if (existingAvailability) {
            throw new common_1.ConflictException('Availability already exists for this day');
        }
        return this.prisma.availability.create({
            data: {
                businessProfileId: profile.id,
                ...createDto,
            },
        });
    }
    async getAvailabilities(userId) {
        const profile = await this.businessProfileService.getProfile(userId);
        return this.prisma.availability.findMany({
            where: { businessProfileId: profile.id },
        });
    }
    async getAvailabilityById(availabilityId) {
        return this.prisma.availability.findUnique({
            where: { id: availabilityId },
        });
    }
    async updateAvailability(userId, availabilityId, updateDto) {
        const availability = await this.getAvailabilityById(availabilityId);
        if (!availability) {
            throw new common_1.NotFoundException('Availability not found');
        }
        const profile = await this.businessProfileService.getProfile(userId);
        if (availability.businessProfileId !== profile.id) {
            throw new common_1.ForbiddenException('You do not own this availability');
        }
        if (updateDto.startTime && updateDto.endTime) {
            if (updateDto.startTime >= updateDto.endTime) {
                throw new common_1.BadRequestException('Start time must be before end time');
            }
        }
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
                throw new common_1.ConflictException('Availability already exists for this day');
            }
        }
        return this.prisma.availability.update({
            where: { id: availabilityId },
            data: updateDto,
        });
    }
    async deleteAvailability(userId, availabilityId) {
        const availability = await this.getAvailabilityById(availabilityId);
        if (!availability) {
            throw new common_1.NotFoundException('Availability not found');
        }
        const profile = await this.businessProfileService.getProfile(userId);
        if (availability.businessProfileId !== profile.id) {
            throw new common_1.ForbiddenException('You do not own this availability');
        }
        return this.prisma.availability.delete({
            where: { id: availabilityId },
        });
    }
    async getAvailabilityByBusinessAndDay(businessProfileId, dayOfWeek) {
        return this.prisma.availability.findUnique({
            where: {
                businessProfileId_dayOfWeek: {
                    businessProfileId,
                    dayOfWeek,
                },
            },
        });
    }
};
exports.AvailabilityService = AvailabilityService;
exports.AvailabilityService = AvailabilityService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        business_profile_service_1.BusinessProfileService])
], AvailabilityService);
//# sourceMappingURL=availability.service.js.map