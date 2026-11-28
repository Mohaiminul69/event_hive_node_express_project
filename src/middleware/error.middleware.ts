import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError.js";

export const notFoundHandler = (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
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

  // Malformed JSON body (thrown by express.json())
  if (err instanceof SyntaxError && "body" in err) {
    res
      .status(400)
      .json({ success: false, message: "Invalid JSON in request body" });
    return;
  }

  // Log details server-side only; never expose stack traces or SQL errors
  console.error(err);
  res.status(500).json({ success: false, message: "Internal server error" });
};
