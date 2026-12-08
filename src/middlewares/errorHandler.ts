import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { Prisma } from "../generated/prisma/client";
import { AppError } from "../errors/AppError";

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.code,
      message: err.message,
    });
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
      code: issue.code,
    }));
    return res.status(400).json({
      success: false,
      error: "validation_error",
      message: "Validation failed",
      details,
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({
        success: false,
        error: "conflict",
        message: "Record already exists",
      });
    }
    if (err.code === "P2025") {
      return res.status(404).json({
        success: false,
        error: "not_found",
        message: "Record not found",
      });
    }
  }

  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({
      success: false,
      error: "invalid_json",
      message: "Invalid JSON",
    });
  }

  console.error(err);
  return res.status(500).json({
    success: false,
    error: "internal_error",
    message: "Internal server error",
  });
}