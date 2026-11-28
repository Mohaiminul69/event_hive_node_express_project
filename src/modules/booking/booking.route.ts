import { Router } from "express";
import { auth } from "../../middleware/auth.middleware.js";
import {
  cancelBooking,
  createBooking,
  getMyBookings,
} from "./booking.controller.js";

const router = Router();

router.post("/", auth, createBooking);
router.get("/", auth, getMyBookings);
router.patch("/:id/cancel", auth, cancelBooking);

export default router;
