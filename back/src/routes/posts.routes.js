import { Router } from "express";
import { requireAuth } from "../middlewares/auth.middleware.js";
import {
  getPosts,
  createPost,
  createReply,
} from "../controllers/posts.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", getPosts);
router.post("/", createPost);
router.post("/:postId/replies", createReply);

export default router;
