import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import * as authService from "./auth.service.js";

export const signup = async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body ?? {};

  // Validation → 400
  const errors: { field: string; message: string }[] = [];

  if (typeof name !== "string" || name.trim() === "") {
    errors.push({ field: "name", message: "Name is required" });
  }
  if (typeof email !== "string" || !email.includes("@")) {
    errors.push({ field: "email", message: "A valid email is required" });
  }
  if (typeof password !== "string" || password.length < 6) {
    errors.push({
      field: "password",
      message: "Password must be at least 6 characters",
    });
  }
  if (role !== undefined && role !== "attendee" && role !== "organizer") {
    errors.push({
      field: "role",
      message: "Role must be attendee or organizer",
    });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const user = await authService.signup({
    name: name.trim(),
    email,
    password,
    role: role ?? "attendee",
  });

  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body ?? {};

  const errors: { field: string; message: string }[] = [];
  if (typeof email !== "string" || email.trim() === "") {
    errors.push({ field: "email", message: "Email is required" });
  }
  if (typeof password !== "string" || password === "") {
    errors.push({ field: "password", message: "Password is required" });
  }
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const data = await authService.login(email, password);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data,
  });
};
