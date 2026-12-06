import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import * as bcrypt from "bcrypt";
import { Repository } from "typeorm";
import { hasPgCode } from "../common/utils/pg-errors";
import { ChangePasswordDto, UpdateOwnerProfileDto } from "./dto/owner-profile.dto";
import { User } from "./entities/user.entity";
import { UserRole } from "./enums/user.enums";

const BCRYPT_ROUNDS = 12;
const EMAIL_TAKEN_MESSAGE = "Email address is already in use.";

@Injectable()
export class OwnerProfileService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async getOwnerProfile(ownerId: number) {
    return this.toProfile(await this.findOwner(ownerId));
  }

  async updateOwnerProfile(ownerId: number, dto: UpdateOwnerProfileDto) {
    await this.findOwner(ownerId);

    const holder = await this.userRepository.findOne({
      where: { email: dto.email },
      select: { id: true },
    });

    if (holder && holder.id !== ownerId) {
      throw new ConflictException(EMAIL_TAKEN_MESSAGE);
    }

    try {
      await this.userRepository.update(
        { id: ownerId, role: UserRole.LODGE_OWNER },
        { firstname: dto.firstname, lastname: dto.lastname, email: dto.email },
      );
    } catch (error) {
      if (hasPgCode(error, "23505")) {
        throw new ConflictException(EMAIL_TAKEN_MESSAGE);
      }

      throw error;
    }

    return this.toProfile(await this.findOwner(ownerId));
  }

  async changeOwnerPassword(ownerId: number, dto: ChangePasswordDto) {
    const { currentPassword, newPassword, confirmNewPassword } = dto;

    if (newPassword !== confirmNewPassword) {
      throw new BadRequestException("New passwords do not match.");
    }

    if (currentPassword === newPassword) {
      throw new BadRequestException(
        "New password must differ from the current password.",
      );
    }

    const owner = await this.userRepository.findOne({
      where: { id: ownerId, role: UserRole.LODGE_OWNER },
      select: { id: true, password: true },
    });

    if (!owner) {
      throw new NotFoundException("Lodge owner not found.");
    }

    const matches = await bcrypt.compare(currentPassword, owner.password);

    if (!matches) {
      throw new BadRequestException("Current password is incorrect.");
    }

    await this.userRepository.update(
      { id: ownerId },
      { password: await bcrypt.hash(newPassword, BCRYPT_ROUNDS) },
    );
  }


  private async findOwner(ownerId: number): Promise<User> {
    const owner = await this.userRepository.findOneBy({
      id: ownerId,
      role: UserRole.LODGE_OWNER,
    });

    if (!owner) {
      throw new NotFoundException("Lodge owner not found.");
    }

    return owner;
  }

  private toProfile(owner: User) {
    return {
      id: owner.id,
      firstname: owner.firstname,
      lastname: owner.lastname,
      email: owner.email,
      role: owner.role,
      status: owner.status,
    };
  }
}