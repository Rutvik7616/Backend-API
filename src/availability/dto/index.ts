import { IsInt, IsString, IsNotEmpty, Min, Max } from 'class-validator';

export class CreateAvailabilityDto {
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek!: number;

  @IsString()
  @IsNotEmpty()
  startTime!: string; // HH:MM:SS

  @IsString()
  @IsNotEmpty()
  endTime!: string; // HH:MM:SS
}

export class UpdateAvailabilityDto {
  @IsInt()
  @Min(0)
  @Max(6)
  dayOfWeek?: number;

  @IsString()
  startTime?: string;

  @IsString()
  endTime?: string;
}
