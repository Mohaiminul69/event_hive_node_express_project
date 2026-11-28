import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError.js";
import { parseId } from "../../utils/parseId.js";
import * as bookingService from "./booking.service.js";

const isPositiveInt = (value: unknown) =>
  typeof value === "number" &&
  Number.isInteger(value) &&
  value > 0 &&
  value <= 2147483647;

export const createBooking = async (req: Request, res: Response) => {
  const { event_id, tickets_booked } = req.body ?? {};

  const errors: { field: string; message: string }[] = [];
  if (!isPositiveInt(event_id)) {
    errors.push({
      field: "event_id",
      message: "event_id must be a positive whole number",
    });
  }
  if (!isPositiveInt(tickets_booked)) {
    errors.push({ field: "tickets_booked", message: "Must be at least 1" });
  }
  if (errors.length > 0) {
    throw new AppError(400, "Validation Error", errors);
  }

  const booking = await bookingService.createBooking(
    req.user!.id,
    event_id,
    tickets_booked,
  );

  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};

export const getMyBookings = async (req: Request, res: Response) => {
  const bookings = await bookingService.getMyBookings(req.user!.id);

  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};

export const cancelBooking = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);

  const booking = await bookingService.cancelBooking(id, req.user!.id);

  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};
