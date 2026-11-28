import { AppError } from "./AppError.js";

export const parseId = (value: unknown): number => {
  const id = typeof value === "string" ? Number(value) : NaN;

  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
    throw new AppError(400, "Invalid id");
  }

  return id;
};
