import express from "express";
import {
  uploadSong,
  getAllSongs,
  getSongById,
  incrementPlayCount,
  updateSong,
  deleteSong,
} from "../controllers/songController.js";
import { protect, isAdmin, optionalProtect } from "../middleware/auth.js";
import { uploadSongFiles } from "../middleware/upload.js";

const router = express.Router();

// Public routes (optionalProtect hides audioUrl for guests)
router.get("/", optionalProtect, getAllSongs);
router.get("/:id", optionalProtect, getSongById);

// Protected route: count plays only when logged in
router.post("/:id/play", protect, incrementPlayCount);

// Admin-only routes
router.post("/", protect, isAdmin, uploadSongFiles, uploadSong);
router.put("/:id", protect, isAdmin, uploadSongFiles, updateSong);
router.delete("/:id", protect, isAdmin, deleteSong);

export default router;