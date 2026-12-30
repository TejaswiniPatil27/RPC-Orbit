import { ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

const PASSWORD_CHANGE_ALLOWED_PATHS = [
  '/auth/set-password',
  '/auth/change-password',
  '/auth/me',
  '/auth/fcm-token',
];

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const canActivate = (await super.canActivate(context)) as boolean;
    if (!canActivate) {
      return false;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (user?.mustChangePassword) {
      const path = String(request.path || request.url || '').split('?')[0];
      const isAllowed = PASSWORD_CHANGE_ALLOWED_PATHS.some((allowed) => path.endsWith(allowed));
      if (!isAllowed) {
        throw new ForbiddenException('Password change required before accessing this resource');
      }
    }

    return true;
  }
}
