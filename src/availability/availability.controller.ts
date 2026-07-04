import { Controller, Post, Get, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { AvailabilityService } from './availability.service';
import { CreateAvailabilityDto, UpdateAvailabilityDto } from './dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RoleGuard } from '../common/guards/role.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

@Controller('availability')
@UseGuards(JwtAuthGuard, RoleGuard)
@Roles(UserRole.OWNER)
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Post()
  createAvailability(
    @CurrentUser() user: any,
    @Body() createDto: CreateAvailabilityDto,
  ) {
    return this.availabilityService.createAvailability(user.id, createDto);
  }

  @Get()
  getAvailabilities(@CurrentUser() user: any) {
    return this.availabilityService.getAvailabilities(user.id);
  }

  @Put(':id')
  updateAvailability(
    @CurrentUser() user: any,
    @Param('id') availabilityId: string,
    @Body() updateDto: UpdateAvailabilityDto,
  ) {
    return this.availabilityService.updateAvailability(user.id, availabilityId, updateDto);
  }

  @Delete(':id')
  deleteAvailability(
    @CurrentUser() user: any,
    @Param('id') availabilityId: string,
  ) {
    return this.availabilityService.deleteAvailability(user.id, availabilityId);
  }
}
