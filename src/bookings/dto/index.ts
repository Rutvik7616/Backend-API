import { IsString, IsNotEmpty, IsOptional, IsDate } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateBookingDto {
  @IsString()
  @IsNotEmpty()
  serviceId!: string;

  @IsString()
  @IsNotEmpty()
  bookingDate!: string; // YYYY-MM-DD

  @IsString()
  @IsNotEmpty()
  startTime!: string; // HH:MM:SS

  @IsString()
  @IsOptional()
  notes?: string;
}

export class QueryAvailableSlotsDto {
  @IsString()
  @IsNotEmpty()
  date!: string; // YYYY-MM-DD
}
