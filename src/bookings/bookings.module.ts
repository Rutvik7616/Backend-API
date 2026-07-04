import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { ServicesModule } from '../services/services.module';
import { BusinessProfileModule } from '../business-profile/business-profile.module';
import { AvailabilityModule } from '../availability/availability.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    ServicesModule,
    BusinessProfileModule,
    AvailabilityModule,
  ],
  providers: [BookingsService],
  controllers: [BookingsController],
})
export class BookingsModule {}
