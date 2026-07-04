import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto, QueryAvailableSlotsDto } from './dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RoleGuard } from '../common/guards/role.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { UserRole } from '@prisma/client';

@Controller('bookings')
@UseGuards(JwtAuthGuard, RoleGuard)
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @Roles(UserRole.CUSTOMER)
  createBooking(
    @CurrentUser() user: any,
    @Body() createDto: CreateBookingDto,
  ) {
    return this.bookingsService.createBooking(user.id, createDto);
  }

  @Get('my-bookings')
  @Roles(UserRole.CUSTOMER)
  getMyBookings(
    @CurrentUser() user: any,
    @Query('status') status?: string,
    @Query('from') fromDate?: string,
    @Query('to') toDate?: string,
  ) {
    return this.bookingsService.getMyBookings(user.id, status, fromDate, toDate);
  }

  @Get('available-slots/:serviceId')
  @Roles(UserRole.CUSTOMER)
  getAvailableSlots(
    @Param('serviceId') serviceId: string,
    @Query('date') date: string,
  ) {
    return this.bookingsService.getAvailableSlots(serviceId, date);
  }

  @Post(':id/cancel')
  @Roles(UserRole.CUSTOMER)
  cancelBooking(
    @CurrentUser() user: any,
    @Param('id') bookingId: string,
  ) {
    return this.bookingsService.cancelBooking(bookingId, user.id);
  }

  @Get('owner/upcoming')
  @Roles(UserRole.OWNER)
  getOwnerUpcomingBookings(
    @CurrentUser() user: any,
    @Query('from') fromDate?: string,
    @Query('to') toDate?: string,
  ) {
    return this.bookingsService.getOwnerUpcomingBookings(user.id, fromDate, toDate);
  }

  @Post('owner/:id/complete')
  @Roles(UserRole.OWNER)
  completeBooking(
    @CurrentUser() user: any,
    @Param('id') bookingId: string,
  ) {
    return this.bookingsService.completeBooking(bookingId, user.id);
  }

  @Post('owner/:id/no-show')
  @Roles(UserRole.OWNER)
  markNoShow(
    @CurrentUser() user: any,
    @Param('id') bookingId: string,
  ) {
    return this.bookingsService.markNoShow(bookingId, user.id);
  }
}
