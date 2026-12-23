import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { uploadJpeg } from "../middlewares/upload.middleware.js";
import {
  getPhotos,
  uploadPhoto,
  toggleFavorite,
  deletePhoto,
} from "../controllers/photos.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", getPhotos);
router.post("/", uploadJpeg.single("photo"), uploadPhoto);
router.patch("/:id/favorite", toggleFavorite);
router.delete("/:id", deletePhoto);

export default router;
