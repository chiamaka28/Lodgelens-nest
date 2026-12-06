import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Response } from "express";

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      response.status(exception.getStatus()).json({
        success: false,
        message: this.extractMessage(exception),
      });
      return;
    }
    this.logger.error(
      "Unhandled error",
      exception instanceof Error ? exception.stack : String(exception),
    );

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Internal Server Error",
    });
  }

  private extractMessage(exception: HttpException): string {
    const body = exception.getResponse();

    if (typeof body === "string") return body;

    const message = (body as { message?: string | string[] }).message;

    if (Array.isArray(message)) return message.join(", ");

    return message ?? exception.message;
  }
}