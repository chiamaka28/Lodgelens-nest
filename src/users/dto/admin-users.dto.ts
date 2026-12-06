import { Transform } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsString, MaxLength } from "class-validator";
import {
  blankToUndefined,
  clampedInt,
} from "../../common/utils/query-transformers";
import { UserStatus } from "../enums/user.enums";

export const OWNER_STATUSES = [
  UserStatus.PENDING,
  UserStatus.APPROVED,
  UserStatus.SUSPENDED,
] as const;

export class ListOwnersDto {
  @IsOptional()
  @Transform(clampedInt(1, 1, Number.MAX_SAFE_INTEGER))
  @IsInt()
  page: number = 1;

  @IsOptional()
  @Transform(clampedInt(10, 1, 100))
  @IsInt()
  limit: number = 10;

  @IsOptional()
  @Transform(blankToUndefined)
  @IsString()
  @MaxLength(100)
  search?: string;

  @IsOptional()
  @Transform(({ value }) =>
    typeof value === "string" && value.trim() !== ""
      ? value.trim().toUpperCase()
      : undefined,
  )
  @IsIn([...OWNER_STATUSES, "ALL"], { message: "Invalid owner status" })
  status?: UserStatus | "ALL";
}

export class UpdateOwnerStatusDto {
  @IsIn(OWNER_STATUSES, { message: "Invalid owner status" })
  status: UserStatus;
}