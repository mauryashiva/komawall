import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import { HttpExceptionFilter } from '@common/filters/http-exception.filter.js';

function createMockHost() {
  let capturedStatus: number | undefined;
  let capturedBody: Record<string, unknown> | undefined;

  const response = {
    status(code: number) {
      capturedStatus = code;
      return {
        json(body: Record<string, unknown>) {
          capturedBody = body;
        },
      };
    },
  };

  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => ({ originalUrl: '/api/v1/animations/upload' }),
    }),
  } as unknown as ArgumentsHost;

  return {
    host,
    getStatus: () => capturedStatus,
    getBody: () => capturedBody,
  };
}

describe('HttpExceptionFilter', () => {
  it('maps Multer LIMIT_FILE_SIZE error to 413 Payload Too Large', () => {
    const filter = new HttpExceptionFilter();
    const { host, getStatus, getBody } = createMockHost();
    const err = Object.assign(new Error('File too large'), {
      name: 'MulterError',
      code: 'LIMIT_FILE_SIZE',
    });

    filter.catch(err, host);

    expect(getStatus()).toBe(HttpStatus.PAYLOAD_TOO_LARGE);
    expect(getBody()).toEqual(
      expect.objectContaining({
        success: false,
        statusCode: 413,
        error: 'Payload Too Large',
      }),
    );
  });

  it('maps TimeoutError to 504 Gateway Timeout', () => {
    const filter = new HttpExceptionFilter();
    const { host, getStatus, getBody } = createMockHost();
    const err = Object.assign(new Error('The operation timed out'), {
      name: 'TimeoutError',
    });

    filter.catch(err, host);

    expect(getStatus()).toBe(HttpStatus.GATEWAY_TIMEOUT);
    expect(getBody()).toEqual(
      expect.objectContaining({
        success: false,
        statusCode: 504,
      }),
    );
  });
});
