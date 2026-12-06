import { PartialType } from "@nestjs/mapped-types";
import { Transform } from "class-transformer";
import { IsNotEmpty, IsOptional, IsString, MaxLength } from "class-validator";

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class CreateAmenityDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  // Optional. A missing icon is stored as "".
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100)
  icon?: string;
}

export class UpdateAmenityDto extends PartialType(CreateAmenityDto) {}

export interface AmenityResponseDto {
  id: number;
  name: string;
  icon: string;
}