import mongoose from "mongoose";
import User from "../models/User.js";
import Song from "../models/Song.js";

// @desc    Like or unlike a song (toggle)
// @route   POST /api/users/likes/:songId
// @access  Private
export const toggleLikeSong = async (req, res, next) => {
  try {
    const { songId } = req.params;

    if (!mongoose.isValidObjectId(songId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid song ID",
      });
    }

    const songExists = await Song.exists({ _id: songId });
    if (!songExists) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    const user = await User.findById(req.user._id);
    const alreadyLiked = user.likedSongs.some(
      (id) => id.toString() === songId
    );

    if (alreadyLiked) {
      user.likedSongs = user.likedSongs.filter(
        (id) => id.toString() !== songId
      );
    } else {
      user.likedSongs.push(songId);
    }

    await user.save();

    res.status(200).json({
      success: true,
      liked: !alreadyLiked,
      likedSongs: user.likedSongs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's liked songs
// @route   GET /api/users/likes
// @access  Private
export const getLikedSongs = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate("likedSongs");

    res.status(200).json({
      success: true,
      songs: user.likedSongs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a song to user's recently played history (max 20)
// @route   POST /api/users/recent/:songId
// @access  Private
export const addRecentlyPlayed = async (req, res, next) => {
  try {
    const { songId } = req.params;

    if (!mongoose.isValidObjectId(songId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid song ID",
      });
    }

    const songExists = await Song.exists({ _id: songId });
    if (!songExists) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    const user = await User.findById(req.user._id);

    // Duplicate hatao taaki song sabse upar aa jaye
    user.recentlyPlayed = user.recentlyPlayed.filter(
      (entry) => entry.song.toString() !== songId
    );

    // Front (index 0) par add karo
    user.recentlyPlayed.unshift({ song: songId, playedAt: new Date() });

    // Max 20 recent songs rakho (DB light rahega)
    if (user.recentlyPlayed.length > 20) {
      user.recentlyPlayed = user.recentlyPlayed.slice(0, 20);
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: "Added to recently played",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get current user's recently played songs
// @route   GET /api/users/recent
// @access  Private
export const getRecentlyPlayed = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "recentlyPlayed.song"
    );

    // Deleted/null entries filter out karo
    const recent = user.recentlyPlayed.filter((entry) => entry.song);

    res.status(200).json({
      success: true,
      recent,
    });
  } catch (error) {
    next(error);
  }
};