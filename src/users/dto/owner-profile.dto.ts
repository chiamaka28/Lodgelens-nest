import { Transform } from "class-transformer";
import { IsEmail, IsNotEmpty, IsString, MaxLength, MinLength } from "class-validator";

const trim = ({ value }: { value: unknown }) =>
  typeof value === "string" ? value.trim() : value;

export class UpdateOwnerProfileDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: "First name, last name, and email are required." })
  @MaxLength(100)
  firstname: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty({ message: "First name, last name, and email are required." })
  @MaxLength(100)
  lastname: string;

  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: "Enter a valid email address." })
  email: string;
}

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty({ message: "All password fields are required." })
  currentPassword: string;

  @IsString()
  @MinLength(8, { message: "New password must be at least 8 characters long." })
  @MaxLength(72, { message: "New password must be 72 characters or fewer." })
  newPassword: string;

  @IsString()
  @IsNotEmpty({ message: "All password fields are required." })
  confirmNewPassword: string;
}