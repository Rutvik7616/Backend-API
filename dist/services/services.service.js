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
exports.ServicesService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../prisma/prisma.service");
const business_profile_service_1 = require("../business-profile/business-profile.service");
let ServicesService = class ServicesService {
    constructor(prisma, businessProfileService) {
        this.prisma = prisma;
        this.businessProfileService = businessProfileService;
    }
    async createService(userId, createDto) {
        const profile = await this.businessProfileService.getProfile(userId);
        return this.prisma.service.create({
            data: {
                businessProfileId: profile.id,
                ...createDto,
            },
        });
    }
    async getServices(userId) {
        const profile = await this.businessProfileService.getProfile(userId);
        return this.prisma.service.findMany({
            where: { businessProfileId: profile.id },
        });
    }
    async getServiceById(serviceId) {
        return this.prisma.service.findUnique({
            where: { id: serviceId },
        });
    }
    async updateService(userId, serviceId, updateDto) {
        const service = await this.getServiceById(serviceId);
        if (!service) {
            throw new common_1.NotFoundException('Service not found');
        }
        const profile = await this.businessProfileService.getProfile(userId);
        if (service.businessProfileId !== profile.id) {
            throw new common_1.ForbiddenException('You do not own this service');
        }
        return this.prisma.service.update({
            where: { id: serviceId },
            data: updateDto,
        });
    }
    async deleteService(userId, serviceId) {
        const service = await this.getServiceById(serviceId);
        if (!service) {
            throw new common_1.NotFoundException('Service not found');
        }
        const profile = await this.businessProfileService.getProfile(userId);
        if (service.businessProfileId !== profile.id) {
            throw new common_1.ForbiddenException('You do not own this service');
        }
        return this.prisma.service.update({
            where: { id: serviceId },
            data: { isActive: false },
        });
    }
    async getServiceByIdWithCheck(serviceId) {
        const service = await this.getServiceById(serviceId);
        if (!service) {
            throw new common_1.NotFoundException('Service not found');
        }
        if (!service.isActive) {
            throw new common_1.NotFoundException('Service is no longer available');
        }
        return service;
    }
};
exports.ServicesService = ServicesService;
exports.ServicesService = ServicesService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        business_profile_service_1.BusinessProfileService])
], ServicesService);
//# sourceMappingURL=services.service.js.map