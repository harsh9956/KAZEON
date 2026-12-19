import mongoose from "mongoose";
import User from "../models/User.js";
import Song from "../models/Song.js";
import PlayHistory from "../models/PlayHistory.js";

export const toggleLikeSong = async (req, res, next) => {
  try {
    const { songId } = req.params;
    if (!mongoose.isValidObjectId(songId)) {
      return res.status(400).json({ success: false, message: "Invalid song ID" });
    }

    const songExists = await Song.exists({ _id: songId });
    if (!songExists) {
      return res.status(404).json({ success: false, message: "Song not found" });
    }

    const user = await User.findById(req.user._id);
    const alreadyLiked = user.likedSongs.some((id) => id.toString() === songId);

    if (alreadyLiked) {
      user.likedSongs = user.likedSongs.filter((id) => id.toString() !== songId);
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

export const getLikedSongs = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate("likedSongs");
    res.status(200).json({ success: true, songs: user.likedSongs });
  } catch (error) {
    next(error);
  }
};

export const addRecentlyPlayed = async (req, res, next) => {
  try {
    const { songId } = req.params;
    if (!mongoose.isValidObjectId(songId)) {
      return res.status(400).json({ success: false, message: "Invalid song ID" });
    }

    const song = await Song.findById(songId).select("duration");
    if (!song) {
      return res.status(404).json({ success: false, message: "Song not found" });
    }

    const user = await User.findById(req.user._id);

    user.recentlyPlayed = user.recentlyPlayed.filter(
      (entry) => entry.song.toString() !== songId
    );
    user.recentlyPlayed.unshift({ song: songId, playedAt: new Date() });

    if (user.recentlyPlayed.length > 20) {
      user.recentlyPlayed = user.recentlyPlayed.slice(0, 20);
    }

    await Promise.all([
      user.save(),
      PlayHistory.create({
        user: req.user._id,
        song: songId,
        duration: song.duration || 0,
      }),
    ]);

    res.status(200).json({ success: true, message: "Added to recently played" });
  } catch (error) {
    next(error);
  }
};

export const getRecentlyPlayed = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate(
      "recentlyPlayed.song"
    );
    const recent = user.recentlyPlayed.filter((entry) => entry.song);
    res.status(200).json({ success: true, recent });
  } catch (error) {
    next(error);
  }
};

export const getDailyMix = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate("likedSongs")
      .populate("recentlyPlayed.song");

    const genreScore = {};
    const artistScore = {};

    const addWeight = (song, weight) => {
      if (!song) return;
      if (song.genre) {
        genreScore[song.genre] = (genreScore[song.genre] || 0) + weight;
      }
      if (song.artist) {
        artistScore[song.artist] = (artistScore[song.artist] || 0) + weight;
      }
    };

    (user.likedSongs || []).forEach((song) => addWeight(song, 2));
    (user.recentlyPlayed || []).forEach((entry) => addWeight(entry.song, 1));

    const topGenres = Object.entries(genreScore)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([g]) => g);

    const topArtists = Object.entries(artistScore)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .map(([a]) => a);

    let recommended = [];

    if (topGenres.length > 0 || topArtists.length > 0) {
      recommended = await Song.find({
        $or: [
          ...(topGenres.length ? [{ genre: { $in: topGenres } }] : []),
          ...(topArtists.length ? [{ artist: { $in: topArtists } }] : []),
        ],
      })
        .sort({ plays: -1, createdAt: -1 })
        .limit(12);
    }

    if (recommended.length < 12) {
      const existingIds = recommended.map((s) => s._id);
      const fallback = await Song.find({ _id: { $nin: existingIds } })
        .sort({ plays: -1, createdAt: -1 })
        .limit(12 - recommended.length);
      recommended = [...recommended, ...fallback];
    }

    const mixName =
      topGenres.length > 0
        ? `Your ${topGenres.join(" & ")} Mix`
        : "Your KAZEON Daily Mix";

    res.status(200).json({
      success: true,
      mixName,
      topGenres,
      songs: recommended,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's personal listening stats (KAZEON Wrapped)
// @route   GET /api/users/wrapped
// @access  Private
export const getMyWrapped = async (req, res, next) => {
  try {
    const history = await PlayHistory.find({ user: req.user._id }).populate(
      "song",
      "title artist coverUrl genre duration"
    );

    const valid = history.filter((h) => h.song);
    const totalPlays = valid.length;
    const totalSeconds = valid.reduce((sum, h) => sum + (h.duration || 0), 0);
    const totalMinutes = Math.round(totalSeconds / 60);

    const songMap = {};
    const artistMap = {};
    const genreMap = {};

    valid.forEach((h) => {
      const s = h.song;
      const sid = s._id.toString();
      if (!songMap[sid]) {
        songMap[sid] = {
          song: s,
          plays: 0,
        };
      }
      songMap[sid].plays += 1;

      if (s.artist) artistMap[s.artist] = (artistMap[s.artist] || 0) + 1;
      if (s.genre) genreMap[s.genre] = (genreMap[s.genre] || 0) + 1;
    });

    const topSongs = Object.values(songMap)
      .sort((a, b) => b.plays - a.plays)
      .slice(0, 5);

    const topArtists = Object.entries(artistMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, plays]) => ({ name, plays }));

    const topGenres = Object.entries(genreMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, plays]) => ({ name, plays }));

    res.status(200).json({
      success: true,
      wrapped: {
        totalPlays,
        totalMinutes,
        topSongs,
        topArtists,
        topGenres,
      },
    });
  } catch (error) {
    next(error);
  }
};