import { ArgumentsHost, HttpStatus } from '@nestjs/common';
import { HttpExceptionFilter } from '@common/filters/http-exception.filter';

function createMockHost() {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ originalUrl: '/api/v1/animations/upload' }),
    }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

describe('HttpExceptionFilter', () => {
  it('maps Multer LIMIT_FILE_SIZE error to 413 Payload Too Large', () => {
    const filter = new HttpExceptionFilter();
    const { host, status, json } = createMockHost();
    const err = Object.assign(new Error('File too large'), {
      name: 'MulterError',
      code: 'LIMIT_FILE_SIZE',
    });

    filter.catch(err, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.PAYLOAD_TOO_LARGE);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 413,
        error: 'Payload Too Large',
      }),
    );
  });

  it('maps TimeoutError to 504 Gateway Timeout', () => {
    const filter = new HttpExceptionFilter();
    const { host, status, json } = createMockHost();
    const err = Object.assign(new Error('The operation timed out'), {
      name: 'TimeoutError',
    });

    filter.catch(err, host);

    expect(status).toHaveBeenCalledWith(HttpStatus.GATEWAY_TIMEOUT);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        statusCode: 504,
      }),
    );
  });
});
