import express from "express";
import {
  createPlaylist,
  getMyPlaylists,
  getPublicPlaylists,
  getPlaylistById,
  updatePlaylist,
  addSongToPlaylist,
  removeSongFromPlaylist,
  deletePlaylist,
} from "../controllers/playlistController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

// Public route
router.get("/public", getPublicPlaylists);

// Protected routes (order important: /my MUST be before /:id)
router.use(protect);

router.post("/", createPlaylist);
router.get("/my", getMyPlaylists);
router.get("/:id", getPlaylistById);
router.put("/:id", updatePlaylist);
router.delete("/:id", deletePlaylist);

router.post("/:id/songs", addSongToPlaylist);
router.delete("/:id/songs/:songId", removeSongFromPlaylist);

export default router;