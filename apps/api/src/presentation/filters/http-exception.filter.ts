import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { Request, Response } from "express";
import { DomainError } from "../../domain/errors/domain-error";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let title = "Internal Server Error";
    let detail = "INTERNAL_ERROR";

    if (exception instanceof DomainError) {
      status = exception.status;
      title = exception.title;
      detail = exception.message;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      title = exception.name;
      const payload = exception.getResponse();
      if (typeof payload === "string") {
        detail = payload;
      } else if (typeof payload === "object" && payload && "message" in payload) {
        const message = (payload as { message: string | string[] }).message;
        detail = Array.isArray(message) ? message.join(",") : message;
      }
    }

    if (status >= 500) {
      detail = "INTERNAL_ERROR";
    }

    response.status(status).json({
      type: "about:blank",
      title,
      status,
      detail,
      instance: request.url,
    });
  }
}
