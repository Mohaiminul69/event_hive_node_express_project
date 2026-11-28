import { Router } from "express";
import { auth, authorize } from "../../middleware/auth.middleware.js";
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent,
} from "./event.controller.js";

const router = Router();

router.post("/", auth, authorize("organizer"), createEvent);
router.get("/", getAllEvents);
router.get("/:id", getEventById);
router.patch("/:id", auth, updateEvent);
router.delete("/:id", auth, deleteEvent);

export default router;
