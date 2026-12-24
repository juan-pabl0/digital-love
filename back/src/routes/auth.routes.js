import { Router } from "express";
import { login, logout, me, updateAvatar, deleteAvatar } from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { uploadAvatar } from "../middlewares/upload.middleware.js";

const router = Router();

router.post("/login", login);
router.post("/logout", logout);
router.get("/me", requireAuth, me);
router.put("/avatar", requireAuth, uploadAvatar.single("avatar"), updateAvatar);
router.delete("/avatar", requireAuth, deleteAvatar);

export default router;
