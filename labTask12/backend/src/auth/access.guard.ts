import { CanActivate, ExecutionContext, ForbiddenException, Injectable, createParamDecorator } from '@nestjs/common';
import { AuthService, Profile } from './auth.service';

export const CurrentUser = createParamDecorator((_, ctx: ExecutionContext): Profile =>
  ctx.switchToHttp().getRequest().user);

@Injectable()
export class SignedIn implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    request.user = await this.auth.user(request.headers.authorization);
    return true;
  }
}

@Injectable()
export class AdminOnly extends SignedIn {
  async canActivate(context: ExecutionContext) {
    await super.canActivate(context);
    if (context.switchToHttp().getRequest().user.role !== 'admin') {
      throw new ForbiddenException('Administrator access required.');
    }
    return true;
  }
}
