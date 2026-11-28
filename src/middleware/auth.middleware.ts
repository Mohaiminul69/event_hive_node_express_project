import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { AppError } from "../utils/AppError.js";

type Role = "attendee" | "organizer";

export const auth = (req: Request, _res: Response, next: NextFunction) => {
  const header = req.headers.authorization;
  if (!header) {
    throw new AppError(401, "Authentication token is missing");
  }

  const token = header.startsWith("Bearer ")
    ? header.slice(7).trim()
    : header.trim();

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not set");
  }

  let decoded;
  try {
    decoded = jwt.verify(token, secret);
  } catch {
    throw new AppError(401, "Invalid or expired token");
  }

  if (typeof decoded === "string") {
    throw new AppError(401, "Invalid or expired token");
  }

  req.user = { id: decoded.id, role: decoded.role };
  next();
};

// Must run after auth
export const authorize = (...roles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(
        403,
        "You do not have permission to perform this action",
      );
    }
    next();
  };
};
