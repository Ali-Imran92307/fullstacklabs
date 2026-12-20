import {
  CanActivate, ExecutionContext, Injectable, InternalServerErrorException,
} from '@nestjs/common';
import { RequestWithContext } from './request-context.middleware';

@Injectable()
export class RequestContextGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    if (!request.requestId) {
      throw new InternalServerErrorException('Request context was not initialized');
    }
    return true;
  }
}
