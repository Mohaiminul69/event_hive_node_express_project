import { Router } from "express";
import { auth } from "../../middleware/auth.middleware.js";
import { createBooking, getMyBookings } from "./booking.controller.js";

const router = Router();

router.post("/", auth, createBooking);
router.get("/", auth, getMyBookings);

export default router;
