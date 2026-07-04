import { IsString, IsOptional, IsNotEmpty } from 'class-validator';

export class CreateBusinessProfileDto {
  @IsString()
  @IsNotEmpty()
  businessName!: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  phone?: string;
}

export class UpdateBusinessProfileDto {
  @IsString()
  @IsOptional()
  businessName?: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  phone?: string;
}
