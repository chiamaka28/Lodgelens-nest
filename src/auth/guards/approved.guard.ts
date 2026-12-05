import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { REQUIRE_APPROVED_KEY } from '../decorators/require-approved.decorator';
import { UserStatus } from '../../users/enums/user.enums';
import { AuthRequest } from '../interfaces/auth-user.interface';

@Injectable()
export class ApprovedGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiresApproval = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_APPROVED_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiresApproval) {
      return true;
    }

    const { user } = context.switchToHttp().getRequest<AuthRequest>();

    if (!user) {
      throw new UnauthorizedException('Not authenticated');
    }

    if (user.status !== UserStatus.APPROVED) {
      throw new ForbiddenException(
        `Account is ${user.status.toLowerCase()} — this action requires admin approval`,
      );
    }

    return true;
  }
}
