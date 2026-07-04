import { Controller, Post, Get, Put, Body, UseGuards } from '@nestjs/common';
import { BusinessProfileService } from './business-profile.service';
import { CreateBusinessProfileDto, UpdateBusinessProfileDto } from './dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RoleGuard } from '../common/guards/role.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

@Controller('business-profile')
@UseGuards(JwtAuthGuard, RoleGuard)
@Roles(UserRole.OWNER)
export class BusinessProfileController {
  constructor(private readonly businessProfileService: BusinessProfileService) {}

  @Post()
  createProfile(
    @CurrentUser() user: any,
    @Body() createDto: CreateBusinessProfileDto,
  ) {
    return this.businessProfileService.createProfile(user.id, createDto);
  }

  @Get()
  getProfile(@CurrentUser() user: any) {
    return this.businessProfileService.getProfile(user.id);
  }

  @Put()
  updateProfile(
    @CurrentUser() user: any,
    @Body() updateDto: UpdateBusinessProfileDto,
  ) {
    return this.businessProfileService.updateProfile(user.id, updateDto);
  }
}
