import { Router } from "express";
import { auth, authorize } from "../../middleware/auth.middleware.js";
import {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
} from "./event.controller.js";

const router = Router();

router.post("/", auth, authorize("organizer"), createEvent);
router.get("/", getAllEvents);
router.get("/:id", getEventById);
router.patch("/:id", auth, updateEvent);

export default router;
