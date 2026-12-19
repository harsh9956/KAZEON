import mongoose from "mongoose";
import Song from "../models/Song.js";
import User from "../models/User.js";
import Playlist from "../models/Playlist.js";
import cloudinary, {
  uploadBufferToCloudinary,
} from "../config/cloudinary.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Pick a clean hex color from Cloudinary's colors response
const extractAccentHex = (coverResult) => {
  const hex =
    coverResult?.colors?.[0]?.[0] ||
    coverResult?.predominant?.google?.[0]?.[0] ||
    "";
  return typeof hex === "string" && hex.startsWith("#") ? hex : "";
};

export const uploadSong = async (req, res, next) => {
  let audioResult = null;
  let coverResult = null;

  try {
    const { title, artist, album, genre, lyrics } = req.body;

    if (!title || !artist) {
      return res.status(400).json({
        success: false,
        message: "Song title and artist are required",
      });
    }

    const audioFile = req.files?.audio?.[0];
    const coverFile = req.files?.cover?.[0];

    if (!audioFile) {
      return res.status(400).json({
        success: false,
        message: "Please upload an audio file",
      });
    }

    audioResult = await uploadBufferToCloudinary(audioFile.buffer, {
      resource_type: "video",
      folder: "kazeon/songs",
    });

    if (coverFile) {
      coverResult = await uploadBufferToCloudinary(coverFile.buffer, {
        resource_type: "image",
        folder: "kazeon/covers",
        colors: true,
      });
    }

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
      accentColor: coverResult ? extractAccentHex(coverResult) : "",
      uploadedBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Song uploaded successfully",
      song,
    });
  } catch (error) {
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
      filter.genre = {
        $regex: `^${escapeRegex(genre.trim())}$`,
        $options: "i",
      };
    }

    let sortOption = { createdAt: -1 };
    if (sort === "popular") sortOption = { plays: -1, createdAt: -1 };
    if (sort === "oldest") sortOption = { createdAt: 1 };

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const hiddenFields = req.user ? "" : "-audioUrl -audioPublicId";

    const [songs, total] = await Promise.all([
      Song.find(filter)
        .select(hiddenFields)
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

export const getSongById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid song ID",
      });
    }

    const hiddenFields = req.user ? "" : "-audioUrl -audioPublicId";
    const song = await Song.findById(id)
      .select(hiddenFields)
      .populate("uploadedBy", "name");

    if (!song) {
      return res.status(404).json({
        success: false,
        message: "Song not found",
      });
    }

    res.status(200).json({ success: true, song });
  } catch (error) {
    next(error);
  }
};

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

    res.status(200).json({ success: true, plays: song.plays });
  } catch (error) {
    next(error);
  }
};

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

    const coverFile = req.files?.cover?.[0];
    if (coverFile) {
      newCoverResult = await uploadBufferToCloudinary(coverFile.buffer, {
        resource_type: "image",
        folder: "kazeon/covers",
        colors: true,
      });

      const oldCoverPublicId = song.coverPublicId;
      song.coverUrl = newCoverResult.secure_url;
      song.coverPublicId = newCoverResult.public_id;
      song.accentColor = extractAccentHex(newCoverResult);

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