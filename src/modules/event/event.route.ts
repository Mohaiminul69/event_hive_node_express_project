import { Router } from "express";
import { auth, authorize } from "../../middleware/auth.middleware.js";
import { createEvent } from "./event.controller.js";

const router = Router();

router.post("/", auth, authorize("organizer"), createEvent);

export default router;
