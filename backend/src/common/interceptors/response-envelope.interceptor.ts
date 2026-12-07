import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  StreamableFile,
} from '@nestjs/common';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface SuccessEnvelope<T> {
  success: true;
  data: T;
  timestamp: string;
}

/**
 * Wraps standard JSON responses in `{ success: true, data, timestamp }`
 * while passing raw files, binary buffers, and pre-wrapped objects through untouched.
 */
@Injectable()
export class ResponseEnvelopeInterceptor<T> implements NestInterceptor<
  T,
  SuccessEnvelope<T> | T
> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<SuccessEnvelope<T> | T> {
    return next.handle().pipe(
      map((payload) => {
        if (
          payload instanceof StreamableFile ||
          Buffer.isBuffer(payload) ||
          typeof payload === 'string'
        ) {
          return payload;
        }
        if (
          typeof payload === 'object' &&
          payload !== null &&
          'success' in payload
        ) {
          return payload;
        }
        return {
          success: true,
          data: payload,
          timestamp: new Date().toISOString(),
        };
      }),
    );
  }
}
