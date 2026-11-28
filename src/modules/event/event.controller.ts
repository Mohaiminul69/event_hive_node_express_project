import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import * as eventService from "./event.service.js";
import { parseId } from "../../utils/parseId.js";
import { validateEventFields } from "./event.validation.js";

const UPDATABLE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
];

export const createEvent = async (req: Request, res: Response) => {
  const { title, description, category, date, location, total_seats, price } =
    req.body ?? {};

  const errors = validateEventFields(req.body ?? {}, false);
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

export const updateEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const body = req.body ?? {};

  // Keep only the allowed fields that were actually sent
  const updates: Record<string, unknown> = {};
  for (const field of UPDATABLE_FIELDS) {
    if (body[field] !== undefined) {
      updates[field] = body[field];
    }
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError(400, "At least one field is required to update");
  }

  const errors = validateEventFields(updates, true);
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const event = await eventService.updateEvent(id, req.user!.id, updates);

  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

export const deleteEvent = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);

  await eventService.deleteEvent(id, req.user!.id);

  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};
