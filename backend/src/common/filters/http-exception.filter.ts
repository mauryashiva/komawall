import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { getEnvConfig } from '@config/env.config.js';

interface ErrorEnvelope {
  success: false;
  statusCode: number;
  error: string;
  message: string | string[];
  timestamp: string;
  path: string;
}

interface MulterLikeError extends Error {
  code?: string;
}

/**
 * Normalizes all NestJS HttpExceptions, Multer upload errors, and timeouts
 * into a consistent production JSON error shape.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let error = 'Internal Server Error';
    let message: string | string[] = 'An unexpected error occurred.';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();

      if (typeof body === 'string') {
        message = body;
      } else if (typeof body === 'object' && body !== null) {
        const record = body as Record<string, unknown>;
        if (typeof record.error === 'string') {
          error = record.error;
        }
        if (
          typeof record.message === 'string' ||
          Array.isArray(record.message)
        ) {
          message = record.message as string | string[];
        }
      }
      if (error === 'Internal Server Error' && statusCode < 500) {
        error = exception.name.replace(/Exception$/, '');
      }
    } else if (exception instanceof Error && exception.name === 'MulterError') {
      const multerErr = exception as MulterLikeError;
      if (multerErr.code === 'LIMIT_FILE_SIZE') {
        const { MAX_VIDEO_SIZE_MB } = getEnvConfig();
        statusCode = HttpStatus.PAYLOAD_TOO_LARGE;
        error = 'Payload Too Large';
        message = `Video file is too large. Maximum allowed size is ${MAX_VIDEO_SIZE_MB} MB.`;
      } else {
        statusCode = HttpStatus.BAD_REQUEST;
        error = 'Bad Request';
        message = multerErr.message || 'Invalid file upload.';
      }
    } else if (
      exception instanceof Error &&
      (exception.name === 'TimeoutError' || exception.name === 'AbortError')
    ) {
      statusCode = HttpStatus.GATEWAY_TIMEOUT;
      error = 'Gateway Timeout';
      message =
        'Upload timed out while sending media to storage. Try a smaller or compressed .mp4/.webm file.';
    } else if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    }

    const payload: ErrorEnvelope = {
      success: false,
      statusCode,
      error,
      message,
      timestamp: new Date().toISOString(),
      path: request.originalUrl || request.url,
    };

    response.status(statusCode).json(payload);
  }
}
