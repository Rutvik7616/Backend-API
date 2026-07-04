import { Controller, Post, Get, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ServicesService } from './services.service';
import { CreateServiceDto, UpdateServiceDto } from './dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RoleGuard } from '../common/guards/role.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

@Controller('services')
@UseGuards(JwtAuthGuard, RoleGuard)
@Roles(UserRole.OWNER)
export class ServicesController {
  constructor(private readonly servicesService: ServicesService) {}

  @Post()
  createService(
    @CurrentUser() user: any,
    @Body() createDto: CreateServiceDto,
  ) {
    return this.servicesService.createService(user.id, createDto);
  }

  @Get()
  getServices(@CurrentUser() user: any) {
    return this.servicesService.getServices(user.id);
  }

  @Get(':id')
  getServiceById(@Param('id') serviceId: string) {
    return this.servicesService.getServiceById(serviceId);
  }

  @Put(':id')
  updateService(
    @CurrentUser() user: any,
    @Param('id') serviceId: string,
    @Body() updateDto: UpdateServiceDto,
  ) {
    return this.servicesService.updateService(user.id, serviceId, updateDto);
  }

  @Delete(':id')
  deleteService(
    @CurrentUser() user: any,
    @Param('id') serviceId: string,
  ) {
    return this.servicesService.deleteService(user.id, serviceId);
  }
}
