import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { auditContextStorage } from './audit-context';

@Injectable()
export class AuditContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const req = context.switchToHttp().getRequest();
    const forwarded = req.headers?.['x-forwarded-for'];
    const rawIp = Array.isArray(forwarded)
      ? forwarded[0]
      : typeof forwarded === 'string'
        ? forwarded.split(',')[0].trim()
        : req.ip || req.socket?.remoteAddress;

    const rawPlatform = req.headers?.['x-client-platform'];
    const platform =
      typeof rawPlatform === 'string' && rawPlatform.trim()
        ? rawPlatform.trim().toLowerCase()
        : undefined;

    return new Observable((subscriber) => {
      auditContextStorage.run({ ipAddress: rawIp, platform }, () => {
        next.handle().subscribe(subscriber);
      });
    });
  }
}
