import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import * as eventService from "./event.service.js";
import { parseId } from "../../utils/parseId.js";

const isNonEmptyString = (value: unknown) =>
  typeof value === "string" && value.trim() !== "";

export const createEvent = async (req: Request, res: Response) => {
  const { title, description, category, date, location, total_seats, price } =
    req.body ?? {};

  const errors: { field: string; message: string }[] = [];

  if (!isNonEmptyString(title))
    errors.push({ field: "title", message: "Title is required" });
  if (!isNonEmptyString(description))
    errors.push({ field: "description", message: "Description is required" });
  if (!isNonEmptyString(category))
    errors.push({ field: "category", message: "Category is required" });
  if (!isNonEmptyString(location))
    errors.push({ field: "location", message: "Location is required" });
  if (typeof date !== "string" || isNaN(Date.parse(date))) {
    errors.push({ field: "date", message: "A valid date is required" });
  }
  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    errors.push({
      field: "total_seats",
      message: "Total seats must be a whole number greater than 0",
    });
  }
  if (typeof price !== "number" || price < 0) {
    errors.push({ field: "price", message: "Price must be 0 or greater" });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const event = await eventService.createEvent(
    { title, description, category, date, location, total_seats, price },
    req.user!.id,
  );

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};

export const getAllEvents = async (req: Request, res: Response) => {
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";

  const events = await eventService.getAllEvents(search || undefined);

  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

export const getEventById = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);

  const event = await eventService.getEventById(id);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};
