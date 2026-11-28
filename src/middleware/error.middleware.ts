import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";

// Handles requests to routes that don't exist
export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

// Handles every error thrown anywhere in the app
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  // 1. Errors we threw on purpose
  if (err instanceof AppError) {
    const body: Record<string, unknown> = {
      success: false,
      message: err.message,
    };
    if (err.errors) {
      body.errors = err.errors;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  // 2. The client sent broken JSON, e.g. { "name": }
  if (err instanceof SyntaxError && "body" in err) {
    res
      .status(400)
      .json({ success: false, message: "Invalid JSON in request body" });
    return;
  }

  // 3. Anything else is a bug or a database failure.
  // Log the details for you, but never send them to the client.
  console.error(err);
  res.status(500).json({ success: false, message: "Internal server error" });
};
