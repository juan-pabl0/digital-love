import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { getAbout } from "../controllers/about.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", getAbout);

export default router;
