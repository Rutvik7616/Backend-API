import { IsString, IsOptional, IsInt, IsPositive, IsDecimal, IsNotEmpty, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateServiceDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsInt()
  @IsPositive({ message: 'Duration must be greater than 0' })
  @Type(() => Number)
  durationMinutes!: number;

  @IsDecimal({ force_decimal: true, decimal_digits: '1,2' })
  @Type(() => Number)
  pricePerSlot!: number;
}

export class UpdateServiceDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsInt()
  @IsPositive()
  @IsOptional()
  @Type(() => Number)
  durationMinutes?: number;

  @IsDecimal({ force_decimal: true, decimal_digits: '1,2' })
  @IsOptional()
  @Type(() => Number)
  pricePerSlot?: number;
}
