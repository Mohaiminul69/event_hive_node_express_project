import { Router } from "express";
import { auth } from "../../middleware/auth.middleware.js";
import { createBooking } from "./booking.controller.js";

const router = Router();

router.post("/", auth, createBooking);

export default router;
