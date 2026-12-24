import multer from "multer";
import path from "node:path";

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg"]);
const ALLOWED_MIMES = new Set(["image/jpeg", "image/jpg"]);

const AVATAR_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);
const AVATAR_MIMES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

export const uploadJpeg = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (ALLOWED_MIMES.has(file.mimetype) && ALLOWED_EXTENSIONS.has(ext)) {
      return cb(null, true);
    }
    cb(new Error("Solo se permiten imágenes en formato JPG o JPEG"));
  },
});

export const uploadAvatar = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 4 * 1024 * 1024 }, // 4 MB
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (AVATAR_MIMES.has(file.mimetype) && AVATAR_EXTENSIONS.has(ext)) {
      return cb(null, true);
    }
    const err = new Error("Solo se permiten imágenes JPG, PNG o WebP");
    err.status = 400;
    cb(err);
  },
});

export const isRealJpegBuffer = (buffer) => {
  return (
    buffer &&
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  );
};

export const isRealImageBuffer = (buffer) => {
  if (!buffer || buffer.length < 12) return false;
  if (isRealJpegBuffer(buffer)) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a;
  if (isPng) return true;
  // WebP: RIFF....WEBP
  const isWebp =
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP";
  return isWebp;
};
