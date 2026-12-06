import { Controller, Post } from "@nestjs/common";
import { RequireApproved } from "../../auth/decorators/require-approved.decorator";
import { Roles } from "../../auth/decorators/role.decorator";
import { UserRole } from "../../users/enums/user.enums";
import { CloudinaryService } from "./cloudinary.service";

@Controller("uploads")
export class CloudinaryController {
  constructor(private readonly cloudinaryService: CloudinaryService) {}

  @Post("signature")
  @Roles(UserRole.LODGE_OWNER)
  @RequireApproved()
  getSignature() {
    return {
      success: true,
      data: this.cloudinaryService.createUploadSignature(),
    };
  }
}