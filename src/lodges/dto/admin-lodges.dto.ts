import { Transform } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, MaxLength } from "class-validator";
import {
  blankToUndefined,
  clampedInt,
} from "../../common/utils/query-transformers";
import { LodgeStatus, RoomType } from "../enums/lodge.enum";

export class ListAdminLodgesDto {
  @IsOptional()
  @Transform(clampedInt(1, 1, Number.MAX_SAFE_INTEGER))
  @IsInt()
  page: number = 1;

  @IsOptional()
  @Transform(clampedInt(10, 1, 50))
  @IsInt()
  limit: number = 10;

  @IsOptional()
  @Transform(blankToUndefined)
  @IsEnum(LodgeStatus, { message: "Invalid status filter" })
  status?: LodgeStatus;

  @IsOptional()
  @Transform(blankToUndefined)
  @IsEnum(RoomType, { message: "Invalid room type filter" })
  roomType?: RoomType;

  @IsOptional()
  @Transform(blankToUndefined)
  @IsString()
  @MaxLength(100)
  area?: string;

  @IsOptional()
  @Transform(blankToUndefined)
  @IsString()
  @MaxLength(100)
  search?: string;
}