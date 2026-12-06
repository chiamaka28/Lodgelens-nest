import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { buildPagination } from "../common/utils/pagination";
import { escapeLike } from "../common/utils/query-transformers";
import { Lodge } from "../lodges/entities/lodge.entity";
import { LodgeStatus } from "../lodges/enums/lodge.enum";
import { ListOwnersDto } from "./dto/admin-users.dto";
import { User } from "./entities/user.entity";
import { UserRole, UserStatus } from "./enums/user.enums";

interface ListingCounts {
  listings: number;
  activeListings: number;
}

@Injectable()
export class AdminUsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Lodge)
    private readonly lodgeRepository: Repository<Lodge>,
  ) {}


  async getRegisteredOwners({ page, limit, search, status }: ListOwnersDto) {
    const query = this.userRepository
      .createQueryBuilder("owner")
      .select([
        "owner.id",
        "owner.firstname",
        "owner.lastname",
        "owner.email",
        "owner.status",
      ])
      .where("owner.role = :role", { role: UserRole.LODGE_OWNER });

    if (status && status !== "ALL") {
      query.andWhere("owner.status = :status", { status });
    }

    if (search) {
      query.andWhere(
        "((owner.firstname || ' ' || owner.lastname) ILIKE :search OR owner.email ILIKE :search)",
        { search: `%${escapeLike(search)}%` },
      );
    }

    const [owners, total] = await query
      .orderBy("owner.id", "DESC")
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    const counts = await this.countListings(owners.map((owner) => owner.id));

    return {
      data: owners.map((owner) => ({
        id: owner.id,
        firstname: owner.firstname,
        lastname: owner.lastname,
        email: owner.email,
        status: owner.status,
        listings: counts.get(owner.id)?.listings ?? 0,
        activeListings: counts.get(owner.id)?.activeListings ?? 0,
      })),
      pagination: buildPagination(page, limit, total),
    };
  }

  async updateOwnerStatus(
    ownerId: number,
    status: UserStatus,
    currentUserId: number,
  ) {
    if (ownerId === currentUserId && status === UserStatus.SUSPENDED) {
      throw new BadRequestException("You cannot suspend your own account");
    }

    const result = await this.userRepository.update(
      { id: ownerId, role: UserRole.LODGE_OWNER },
      { status },
    );

    if (!result.affected) {
      throw new NotFoundException("Lodge owner not found");
    }

    const updated = await this.userRepository.findOneByOrFail({ id: ownerId });

    return {
      id: updated.id,
      firstname: updated.firstname,
      lastname: updated.lastname,
      email: updated.email,
      role: updated.role,
      status: updated.status,
    };
  }


  async getAdminProfile(adminId: number) {
    const admin = await this.userRepository.findOne({
      where: { id: adminId, role: UserRole.ADMIN },
      select: { id: true, firstname: true, lastname: true, email: true },
    });

    if (!admin) {
      throw new NotFoundException("Admin not found.");
    }

    return admin;
  }


  private async countListings(
    ownerIds: number[],
  ): Promise<Map<number, ListingCounts>> {
    if (ownerIds.length === 0) return new Map();

    const rows = await this.lodgeRepository
      .createQueryBuilder("lodge")
      .select("lodge.ownerId", "ownerId")
      .addSelect("COUNT(*)", "listings")
      .addSelect(
        "COUNT(*) FILTER (WHERE lodge.status = :approved)",
        "activeListings",
      )
      .where("lodge.ownerId IN (:...ownerIds)", { ownerIds })
      .setParameter("approved", LodgeStatus.APPROVED)
      .groupBy("lodge.ownerId")
      .getRawMany<{
        ownerId: number | string;
        listings: string;
        activeListings: string;
      }>();

    return new Map(
      rows.map((row) => [
        Number(row.ownerId),
        {
          listings: Number(row.listings),
          activeListings: Number(row.activeListings),
        },
      ]),
    );
  }
}