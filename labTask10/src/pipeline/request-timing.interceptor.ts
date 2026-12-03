import {
  CallHandler, ExecutionContext, Injectable, NestInterceptor,
} from '@nestjs/common';
import { Observable, finalize } from 'rxjs';
import { RequestWithContext } from './request-context.middleware';

@Injectable()
export class RequestTimingInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest<RequestWithContext>();
    const response = context.switchToHttp().getResponse();
    const startedAt = Date.now();

    response.setHeader('x-request-id', request.requestId ?? '');
    return next.handle().pipe(
      finalize(() => response.setHeader('x-response-time-ms', Date.now() - startedAt)),
    );
  }
}
