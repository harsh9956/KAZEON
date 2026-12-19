import express from "express";
import {
  uploadSong,
  getAllSongs,
  getSongById,
  incrementPlayCount,
  updateSong,
  deleteSong,
} from "../controllers/songController.js";
import { protect, isAdmin } from "../middleware/auth.js";
import { uploadSongFiles } from "../middleware/upload.js";
import { protect, isAdmin, optionalProtect } from "../middleware/auth.js";

const router = express.Router();

// Public routes
router.get("/", getAllSongs);
router.get("/:id", getSongById);
router.post("/:id/play", protect, incrementPlayCount);
router.get("/", optionalProtect, getAllSongs);
router.get("/:id", optionalProtect, getSongById);


// Admin-only routes
router.post("/", protect, isAdmin, uploadSongFiles, uploadSong);
router.put("/:id", protect, isAdmin, uploadSongFiles, updateSong);
router.delete("/:id", protect, isAdmin, deleteSong);

export default router;