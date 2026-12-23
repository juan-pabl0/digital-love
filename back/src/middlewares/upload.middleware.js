import multer from "multer";
import path from "node:path";

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg"]);
const ALLOWED_MIMES = new Set(["image/jpeg", "image/jpg"]);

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

export const isRealJpegBuffer = (buffer) => {
  return (
    buffer &&
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  );
};
