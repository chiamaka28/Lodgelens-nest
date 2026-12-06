import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { buildPagination } from "../../common/utils/pagination";
import { escapeLike } from "../../common/utils/query-transformers";
import { User } from "../../users/entities/user.entity";
import { UserRole, UserStatus } from "../../users/enums/user.enums";
import { ListAdminLodgesDto } from "../dto/admin-lodges.dto";
import { Lodge } from "../entities/lodge.entity";
import { LodgeStatus } from "../enums/lodge.enum";
import { LodgeService } from "./lodge.service";

@Injectable()
export class AdminLodgesService {
  constructor(
    @InjectRepository(Lodge)
    private readonly lodgeRepository: Repository<Lodge>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly lodgeService: LodgeService,
  ) {}

  async getAdminLodges({
    page,
    limit,
    status,
    area,
    roomType,
    search,
  }: ListAdminLodgesDto) {
    // Filters, text search and paging all run in the database.
    const query = this.lodgeRepository
      .createQueryBuilder("lodge")
      .leftJoin("lodge.owner", "owner")
      .addSelect([
        "owner.id",
        "owner.firstname",
        "owner.lastname",
        "owner.email",
      ]);

    if (status) query.andWhere("lodge.status = :status", { status });
    if (roomType) query.andWhere("lodge.roomType = :roomType", { roomType });
    if (area) query.andWhere("lodge.area = :area", { area });

    if (search) {
      query.andWhere(
        `(lodge.name ILIKE :search
          OR lodge.area ILIKE :search
          OR (owner.firstname || ' ' || owner.lastname) ILIKE :search)`,
        { search: `%${escapeLike(search)}%` },
      );
    }

    const [rows, total] = await query
      .orderBy("lodge.createdAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: rows.map(({ embedding, owner, ...lodge }) => ({
        ...lodge,
        owner: owner
          ? {
              id: owner.id,
              firstname: owner.firstname,
              lastname: owner.lastname,
              email: owner.email,
            }
          : null,
      })),
      pagination: buildPagination(page, limit, total),
    };
  }

  async getOverview() {
    // Counts come from the database instead of loading every user and lodge.
    const [
      totalOwners,
      totalActiveOwners,
      totalLodges,
      totalApprovedLodges,
      pendingLodges,
    ] = await Promise.all([
      this.userRepository.countBy({ role: UserRole.LODGE_OWNER }),
      this.userRepository.countBy({
        role: UserRole.LODGE_OWNER,
        status: UserStatus.APPROVED,
      }),
      this.lodgeRepository.count(),
      this.lodgeRepository.countBy({ status: LodgeStatus.APPROVED }),
      this.lodgeService.getPendingLodges(),
    ]);

    return {
      metrics: {
        totalOwners,
        totalActiveOwners,
        totalLodges,
        totalApprovedLodges,
        pendingLodges: pendingLodges.length,
      },
      pendingLodges,
    };
  }
}