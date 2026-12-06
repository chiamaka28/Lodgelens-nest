import { Transform, Type } from "class-transformer";
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from "class-validator";
import { LodgeStatus } from "../../lodges/enums/lodge.enum";

const MAX_REVIEW_LENGTH = 1000;


export class CreateReviewDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @Transform(({ value }) => (typeof value === "string" ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(MAX_REVIEW_LENGTH)
  body: string;
}

export class ListReviewsDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
}


export interface GetAdminReviewDto {
  id: number;
  rating: number;
  body: string | null;
  createdAt: string;
  lodge: { id: number; name: string; status: LodgeStatus } | null;
  student: { id: number; firstname: string; lastname: string } | null;
}

export interface AdminReviewPage {
  reviews: GetAdminReviewDto[];
  page: number;
  hasMore: boolean;
}