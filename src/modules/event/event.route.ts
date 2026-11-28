import { Router } from "express";
import { auth, authorize } from "../../middleware/auth.middleware.js";
import { createEvent, getAllEvents, getEventById } from "./event.controller.js";

const router = Router();

router.post("/", auth, authorize("organizer"), createEvent);
router.get("/", getAllEvents);
router.get("/:id", getEventById);

export default router;
