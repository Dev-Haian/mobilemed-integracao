import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { QueryFailedError } from 'typeorm';

/**
 * Padroniza as respostas de erro e evita expor detalhes internos (stack trace, SQL)
 * ao cliente. O detalhe completo fica apenas no log do servidor.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = 'Erro interno. Tente novamente mais tarde.';

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      message = typeof body === 'string' ? body : ((body as { message?: string | string[] }).message ?? exception.message);
    } else if (exception instanceof QueryFailedError && this.isUniqueViolation(exception)) {
      // Segunda barreira contra duplicidade: duas requisições iguais ao mesmo tempo.
      status = HttpStatus.CONFLICT;
      message = 'Registro duplicado';
    }

    if (status >= 500) {
      this.logger.error({ evento: 'erro_interno', path: req.url, err: exception });
    }

    res.status(status).json({
      statusCode: status,
      error: HttpStatus[status],
      message,
      path: req.url,
      timestamp: new Date().toISOString(),
    });
  }

  private isUniqueViolation(e: QueryFailedError): boolean {
    const driverError = e.driverError as { code?: string; message?: string } | undefined;
    return driverError?.code === '23505' || /UNIQUE constraint failed/i.test(driverError?.message ?? e.message);
  }
}
