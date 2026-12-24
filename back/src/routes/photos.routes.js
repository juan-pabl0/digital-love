import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import { uploadJpeg } from "../middlewares/upload.middleware.js";
import {
  getPhotos,
  signPhotoUpload,
  uploadPhoto,
  toggleFavorite,
  downloadPhoto,
  deletePhoto,
} from "../controllers/photos.controller.js";

const router = Router();

router.use(requireAuth);

const optionalPhotoUpload = (req, res, next) =>
  req.is("multipart/form-data") ? uploadJpeg.single("photo")(req, res, next) : next();

router.get("/", getPhotos);
router.post("/sign", signPhotoUpload);
router.post("/", optionalPhotoUpload, uploadPhoto);
router.get("/:id/download", downloadPhoto);
router.patch("/:id/favorite", toggleFavorite);
router.delete("/:id", deletePhoto);

export default router;
