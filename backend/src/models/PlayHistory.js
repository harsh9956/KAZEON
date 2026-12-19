import mongoose from "mongoose";

const playHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  song: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Song",
    required: true,
  },
  duration: {
    type: Number,
    default: 0,
  },
  playedAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

const PlayHistory = mongoose.model("PlayHistory", playHistorySchema);

export default PlayHistory;