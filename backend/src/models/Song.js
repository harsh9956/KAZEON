import mongoose from "mongoose";

const songSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Song title is required"],
      trim: true,
    },
    artist: {
      type: String,
      required: [true, "Artist name is required"],
      trim: true,
    },
    album: {
      type: String,
      default: "Single",
      trim: true,
    },
    genre: {
      type: String,
      default: "Other",
      trim: true,
    },
    duration: {
      type: Number,
      default: 0,
    },
    audioUrl: {
      type: String,
      required: [true, "Audio URL is required"],
    },
    audioPublicId: {
      type: String,
      required: [true, "Audio public ID is required"],
    },
    coverUrl: {
      type: String,
      default: "",
    },
    coverPublicId: {
      type: String,
      default: "",
    },
    accentColor: {
      type: String,
      default: "",
    },
    lyrics: {
      type: String,
      default: "",
    },
    plays: {
      type: Number,
      default: 0,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const Song = mongoose.model("Song", songSchema);

export default Song;