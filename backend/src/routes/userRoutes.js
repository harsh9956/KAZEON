import express from "express";
import {
  toggleLikeSong,
  getLikedSongs,
  addRecentlyPlayed,
  getRecentlyPlayed,
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// Is file ke saare routes logged-in users ke liye hain
router.use(protect);

router.get("/likes", getLikedSongs);
router.post("/likes/:songId", toggleLikeSong);

router.get("/recent", getRecentlyPlayed);
router.post("/recent/:songId", addRecentlyPlayed);

export default router;