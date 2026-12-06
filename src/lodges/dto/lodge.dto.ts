import { PartialType } from "@nestjs/mapped-types";
import { Type } from "class-transformer";
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsString,
  IsUrl,
  Min,
  IsOptional,
  MaxLength
} from "class-validator";
import { LodgeStatus, RoomType } from "../enums/lodge.enum";
import { Transform } from "class-transformer";


export class CreateLodgeDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  description: string;

  @IsEnum(RoomType)
  roomType: RoomType;

  @IsInt()
  @Min(1)
  roomCount: number;

  @IsInt()
  @Min(0)
  available_rooms: number;

  @IsString()
  @IsNotEmpty()
  contactName: string;

  @IsString()
  @IsNotEmpty()
  contactPhone: string;

  @IsEmail()
  contactEmail: string;

  @IsInt()
  @Min(1)
  rentPerYear: number;

  @IsString()
  @IsNotEmpty()
  area: string;

  @IsArray()
  @ArrayNotEmpty()
  @IsInt({ each: true })
  amenityIds: number[];

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(10)
  @IsUrl({}, { each: true })
  images: string[];

  @Type(() => Number)
  @IsLatitude()
  latitude: number;

  @Type(() => Number)
  @IsLongitude()
  longitude: number;
}

export class UpdateLodgeDto extends PartialType(CreateLodgeDto) {}

export class UpdateLodgeStatusDto {
  @IsEnum(LodgeStatus)
  status: LodgeStatus;
}


export interface LodgeAmenityDto {
  id: number;
  name: string;
  icon: string;
}

export interface LodgeFacultyDto {
  id: number;
  name: string;
  distanceM: number;
}

export interface LodgeReviewDto {
  id: number;
  rating: number;
  body: string | null;
  authorName: string;
  createdAt: Date;
}

export interface GetLodgeDto {
  id: number;
  name: string;
  description: string;
  roomType: RoomType;
  available_rooms: number;
  roomCount: number;
  images: string[];
  rentPerYear: number;
  status: LodgeStatus;
  area: string;

  latitude: number | null;
  longitude: number | null;
  distanceToCampusM: number | null;
  walkingDurationToCampusS: number | null;

  contactName: string;
  contactPhone: string;
  contactEmail: string | null;

  ratingAvg: number;
  ratingCount: number;

  amenities: LodgeAmenityDto[];
  faculties: LodgeFacultyDto[];
  recentReviews: LodgeReviewDto[];

  createdAt: Date;
  updatedAt: Date;
}

export interface GetLodgeReviewsDto {
  lodgeId: number;
  reviews: LodgeReviewDto[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class ListLodgesDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @MaxLength(200)
  q?: string;
}