import Song from "../models/Song.js";
import mongoose from "mongoose";
import User from "../models/User.js";
import Playlist from "../models/Playlist.js";
import cloudinary, {
  uploadBufferToCloudinary,
} from "../config/cloudinary.js";

// @desc    Upload a new song (audio + optional cover image)
// @route   POST /api/songs
// @access  Private/Admin
export const uploadSong = async (req, res, next) => {
  let audioResult = null;
  let coverResult = null;

  try {
    const { title, artist, album, genre, lyrics } = req.body;

    // 1. Validate required text fields
    if (!title || !artist) {
      return res.status(400).json({
        success: false,
        message: "Song title and artist are required",
      });
    }

    // 2. Check audio file exists
    const audioFile = req.files?.audio?.[0];
    const coverFile = req.files?.cover?.[0];

    if (!audioFile) {
      return res.status(400).json({
        success: false,
        message: "Please upload an audio file",
      });
    }

    // 3. Upload audio to Cloudinary inside "kazeon/songs"
    // Note: Cloudinary audio ke liye resource_type: "video" use karta hai
    audioResult = await uploadBufferToCloudinary(audioFile.buffer, {
      resource_type: "video",
      folder: "kazeon/songs",
    });

    // 4. Upload cover image (optional) inside "kazeon/covers"
    if (coverFile) {
      coverResult = await uploadBufferToCloudinary(coverFile.buffer, {
        resource_type: "image",
        folder: "kazeon/covers",
      });
    }

    // 5. Save song details in MongoDB
    const song = await Song.create({
      title,
      artist,
      album: album || "Single",
      genre: genre || "Other",
      lyrics: lyrics || "",
      duration: Math.round(audioResult.duration || 0),
      audioUrl: audioResult.secure_url,
      audioPublicId: audioResult.public_id,
      coverUrl: coverResult ? coverResult.secure_url : "",
      coverPublicId: coverResult ? coverResult.public_id : "",
      uploadedBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Song uploaded successfully",
      song,
    });
  } catch (error) {
    // Cleanup: Agar MongoDB save ya cover upload fail ho jaye,
    // to already uploaded Cloudinary files delete kar do (no junk files!)
    if (audioResult?.public_id) {
      await cloudinary.uploader
        .destroy(audioResult.public_id, { resource_type: "video" })
        .catch(() => {});
    }
    if (coverResult?.public_id) {
      await cloudinary.uploader
        .destroy(coverResult.public_id, { resource_type: "image" })
        .catch(() => {});
    }

    next(error);
  }
};

// Helper: Escape special characters for safe regex search
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// @desc    Get all songs (with search, genre filter, sort, pagination)
// @route   GET /api/songs
// @access  Public
export const getAllSongs = async (req, res, next) => {
  try {
    const { search, genre, sort = "newest", page = 1, limit = 20 } = req.query;

    const filter = {};

    if (search) {
      const safeSearch = escapeRegex(search.trim());
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { artist: { $regex: safeSearch, $options: "i" } },
        { album: { $regex: safeSearch, $options: "i" } },
      ];
    }

    if (genre && genre.toLowerCase() !== "all") {
      filter.genre = { $regex: `^${escapeRegex(genre.trim())}$`, $options: "i" };
    }

    let sortOption = { createdAt: -1 }; // newest first
    if (sort === "popular") sortOption = { plays: -1, createdAt: -1 };
    if (sort === "oldest") sortOption = { createdAt: 1 };

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [songs, total] = await Promise.all([
      Song.find(filter)
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .populate("uploadedBy", "name"),
      Song.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      songs,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single song by ID
// @route   GET /api/songs/:id
// @access  Public
export const getSongById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid song ID",
      });
    }

    const song = await Song.findById(id).populate("uploadedBy", "name");

    if (!song) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    res.status(200).json({
      success: true,
      song,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Increment play count for a song
// @route   POST /api/songs/:id/play
// @access  Public
export const incrementPlayCount = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid song ID",
      });
    }

    const song = await Song.findByIdAndUpdate(
      id,
      { $inc: { plays: 1 } },
      { new: true }
    );

    if (!song) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    res.status(200).json({
      success: true,
      plays: song.plays,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update song details (and optional cover image)
// @route   PUT /api/songs/:id
// @access  Private/Admin
export const updateSong = async (req, res, next) => {
  let newCoverResult = null;

  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid song ID",
      });
    }

    const song = await Song.findById(id);
    if (!song) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    const { title, artist, album, genre, lyrics } = req.body;

    if (title !== undefined) song.title = title;
    if (artist !== undefined) song.artist = artist;
    if (album !== undefined) song.album = album;
    if (genre !== undefined) song.genre = genre;
    if (lyrics !== undefined) song.lyrics = lyrics;

    // Optional: replace cover image
    const coverFile = req.files?.cover?.[0];
    if (coverFile) {
      newCoverResult = await uploadBufferToCloudinary(coverFile.buffer, {
        resource_type: "image",
        folder: "kazeon/covers",
      });

      const oldCoverPublicId = song.coverPublicId;
      song.coverUrl = newCoverResult.secure_url;
      song.coverPublicId = newCoverResult.public_id;

      // Save first, then delete old cover
      await song.save();

      if (oldCoverPublicId) {
        await cloudinary.uploader
          .destroy(oldCoverPublicId, { resource_type: "image" })
          .catch(() => {});
      }
    } else {
      await song.save();
    }

    res.status(200).json({
      success: true,
      message: "Song updated successfully",
      song,
    });
  } catch (error) {
    if (newCoverResult?.public_id) {
      await cloudinary.uploader
        .destroy(newCoverResult.public_id, { resource_type: "image" })
        .catch(() => {});
    }
    next(error);
  }
};

// @desc    Delete song from Cloudinary & MongoDB
// @route   DELETE /api/songs/:id
// @access  Private/Admin
export const deleteSong = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid song ID",
      });
    }

    const song = await Song.findById(id);
    if (!song) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    // 1. Delete audio & cover from Cloudinary (only KAZEON files via public_id)
    if (song.audioPublicId) {
      await cloudinary.uploader
        .destroy(song.audioPublicId, { resource_type: "video" })
        .catch(() => {});
    }
    if (song.coverPublicId) {
      await cloudinary.uploader
        .destroy(song.coverPublicId, { resource_type: "image" })
        .catch(() => {});
    }

    // 2. Clean up references in User & Playlist collections
    await Promise.all([
      User.updateMany(
        {},
        {
          $pull: {
            likedSongs: song._id,
            recentlyPlayed: { song: song._id },
          },
        }
      ),
      Playlist.updateMany({}, { $pull: { songs: song._id } }),
      song.deleteOne(),
    ]);

    res.status(200).json({
      success: true,
      message: "Song deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};