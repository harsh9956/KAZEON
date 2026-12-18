import multer from "multer";

// Store files temporarily in RAM (no leftover temp files on disk)
const storage = multer.memoryStorage();

const ALLOWED_AUDIO_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/ogg",
  "audio/mp4",
  "audio/aac",
  "audio/x-m4a",
  "audio/flac",
];

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

const fileFilter = (req, file, cb) => {
  if (file.fieldname === "audio") {
    if (ALLOWED_AUDIO_TYPES.includes(file.mimetype)) {
      return cb(null, true);
    }
    const err = new Error("Only audio files (mp3, wav, ogg, m4a, aac, flac) are allowed");
    err.statusCode = 400;
    return cb(err, false);
  }

  if (file.fieldname === "cover") {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      return cb(null, true);
    }
    const err = new Error("Only image files (jpg, jpeg, png, webp) are allowed");
    err.statusCode = 400;
    return cb(err, false);
  }

  const err = new Error(`Unexpected file field: ${file.fieldname}`);
  err.statusCode = 400;
  return cb(err, false);
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB max per file
  },
});

export const uploadSongFiles = upload.fields([
  { name: "audio", maxCount: 1 },
  { name: "cover", maxCount: 1 },
]);