import express from "express";
import {
  toggleLikeSong,
  getLikedSongs,
  addRecentlyPlayed,
  getRecentlyPlayed,
  getDailyMix,
  getMyWrapped,
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.use(protect);

router.get("/likes", getLikedSongs);
router.post("/likes/:songId", toggleLikeSong);

router.get("/recent", getRecentlyPlayed);
router.post("/recent/:songId", addRecentlyPlayed);

router.get("/daily-mix", getDailyMix);
router.get("/wrapped", getMyWrapped);

export default router;