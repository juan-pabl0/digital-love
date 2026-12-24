import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import {
  getMusic,
  addPlaylist,
  deletePlaylist,
  addTrack,
  deleteTrack,
} from "../controllers/music.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", getMusic);
router.post("/playlists", addPlaylist);
router.delete("/playlists/:id", deletePlaylist);
router.post("/tracks", addTrack);
router.delete("/tracks/:id", deleteTrack);

export default router;
