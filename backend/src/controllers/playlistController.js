import mongoose from "mongoose";
import Playlist from "../models/Playlist.js";
import Song from "../models/Song.js";

// Helper: Check if user owns the playlist or is admin
const canModify = (playlist, user) => {
  return playlist.owner.toString() === user._id.toString() || user.role === "admin";
};

// @desc    Create a new playlist
// @route   POST /api/playlists
// @access  Private
export const createPlaylist = async (req, res, next) => {
  try {
    const { name, description, isPublic } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Playlist name is required",
      });
    }

    const playlist = await Playlist.create({
      name: name.trim(),
      description: description || "",
      isPublic: Boolean(isPublic),
      owner: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Playlist created successfully",
      playlist,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's playlists
// @route   GET /api/playlists/my
// @access  Private
export const getMyPlaylists = async (req, res, next) => {
  try {
    const playlists = await Playlist.find({ owner: req.user._id })
      .sort({ createdAt: -1 })
      .populate("songs", "title artist coverUrl duration");

    res.status(200).json({
      success: true,
      playlists,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get public playlists
// @route   GET /api/playlists/public
// @access  Public
export const getPublicPlaylists = async (req, res, next) => {
  try {
    const playlists = await Playlist.find({ isPublic: true })
      .sort({ createdAt: -1 })
      .populate("owner", "name")
      .populate("songs", "title artist coverUrl duration");

    res.status(200).json({
      success: true,
      playlists,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single playlist by ID
// @route   GET /api/playlists/:id
// @access  Private (owner, admin, or public playlist)
export const getPlaylistById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid playlist ID",
      });
    }

    const playlist = await Playlist.findById(id)
      .populate("owner", "name")
      .populate("songs");

    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: "Playlist not found",
      });
    }

    if (!playlist.isPublic && !canModify({ owner: playlist.owner._id }, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied. This playlist is private.",
      });
    }

    res.status(200).json({
      success: true,
      playlist,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update playlist name/description/visibility
// @route   PUT /api/playlists/:id
// @access  Private (owner or admin)
export const updatePlaylist = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid playlist ID",
      });
    }

    const playlist = await Playlist.findById(id);
    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: "Playlist not found",
      });
    }

    if (!canModify(playlist, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const { name, description, isPublic } = req.body;
    if (name !== undefined && name.trim()) playlist.name = name.trim();
    if (description !== undefined) playlist.description = description;
    if (isPublic !== undefined) playlist.isPublic = Boolean(isPublic);

    await playlist.save();

    res.status(200).json({
      success: true,
      message: "Playlist updated successfully",
      playlist,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a song to playlist
// @route   POST /api/playlists/:id/songs
// @access  Private (owner or admin)
export const addSongToPlaylist = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { songId } = req.body;

    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(songId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid playlist ID or song ID",
      });
    }

    const [playlist, songExists] = await Promise.all([
      Playlist.findById(id),
      Song.exists({ _id: songId }),
    ]);

    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: "Playlist not found",
      });
    }

    if (!songExists) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    if (!canModify(playlist, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    // $addToSet duplicate song add hone se rokta hai
    const updated = await Playlist.findByIdAndUpdate(
      id,
      { $addToSet: { songs: songId } },
      { new: true }
    ).populate("songs");

    res.status(200).json({
      success: true,
      message: "Song added to playlist",
      playlist: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove a song from playlist
// @route   DELETE /api/playlists/:id/songs/:songId
// @access  Private (owner or admin)
export const removeSongFromPlaylist = async (req, res, next) => {
  try {
    const { id, songId } = req.params;

    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(songId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid playlist ID or song ID",
      });
    }

    const playlist = await Playlist.findById(id);
    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: "Playlist not found",
      });
    }

    if (!canModify(playlist, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const updated = await Playlist.findByIdAndUpdate(
      id,
      { $pull: { songs: songId } },
      { new: true }
    ).populate("songs");

    res.status(200).json({
      success: true,
      message: "Song removed from playlist",
      playlist: updated,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a playlist
// @route   DELETE /api/playlists/:id
// @access  Private (owner or admin)
export const deletePlaylist = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid playlist ID",
      });
    }

    const playlist = await Playlist.findById(id);
    if (!playlist) {
      return res.status(404).json({
        success: false,
        message: "Playlist not found",
      });
    }

    if (!canModify(playlist, req.user)) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    await playlist.deleteOne();

    res.status(200).json({
      success: true,
      message: "Playlist deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};