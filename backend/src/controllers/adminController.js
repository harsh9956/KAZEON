import User from "../models/User.js";
import Song from "../models/Song.js";
import Playlist from "../models/Playlist.js";

// @desc    Get Admin Dashboard stats
// @route   GET /api/admin/stats
// @access  Private/Admin
export const getAdminStats = async (req, res, next) => {
  try {
    const [totalSongs, totalUsers, totalPlaylists, playsAgg, topSongs, recentSongs] =
      await Promise.all([
        Song.countDocuments(),
        User.countDocuments(),
        Playlist.countDocuments(),
        Song.aggregate([
          { $group: { _id: null, totalPlays: { $sum: "$plays" } } },
        ]),
        Song.find()
          .sort({ plays: -1, createdAt: -1 })
          .limit(5)
          .select("title artist coverUrl plays duration"),
        Song.find()
          .sort({ createdAt: -1 })
          .limit(5)
          .select("title artist coverUrl plays createdAt"),
      ]);

    const totalPlays = playsAgg[0]?.totalPlays || 0;

    res.status(200).json({
      success: true,
      stats: {
        totalSongs,
        totalUsers,
        totalPlaylists,
        totalPlays,
      },
      topSongs,
      recentSongs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (for Admin Dashboard)
// @route   GET /api/admin/users
// @access  Private/Admin
export const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find()
      .sort({ createdAt: -1 })
      .select("name email role createdAt likedSongs");

    res.status(200).json({
      success: true,
      total: users.length,
      users,
    });
  } catch (error) {
    next(error);
  }
};