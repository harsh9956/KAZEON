import { Directory, File, Paths } from "expo-file-system";
import AsyncStorage from "@react-native-async-storage/async-storage";

const INDEX_KEY = "kazeon_offline_songs";

const getOfflineDir = () => {
  const dir = new Directory(Paths.document, "kazeon_offline");
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
};

export const getDownloadedSongs = async () => {
  try {
    const raw = await AsyncStorage.getItem(INDEX_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    // Verify file still exists on disk
    const valid = list.filter((item) => {
      try {
        const f = new File(item.localAudioUri);
        return f.exists;
      } catch {
        return false;
      }
    });
    if (valid.length !== list.length) {
      await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(valid));
    }
    return valid;
  } catch {
    return [];
  }
};

export const getLocalAudioUri = async (songId) => {
  const list = await getDownloadedSongs();
  const found = list.find((s) => s._id === songId);
  return found ? found.localAudioUri : null;
};

export const downloadSongOffline = async (song) => {
  if (!song?._id || !song?.audioUrl) {
    throw new Error("Invalid song for download");
  }

  const dir = getOfflineDir();
  const destFile = new File(dir, `${song._id}.mp3`);

  const downloaded = await File.downloadFileAsync(song.audioUrl, destFile, {
    idempotent: true,
  });

  const entry = {
    _id: song._id,
    title: song.title,
    artist: song.artist,
    album: song.album || "Single",
    genre: song.genre || "Other",
    duration: song.duration || 0,
    coverUrl: song.coverUrl || "",
    accentColor: song.accentColor || "",
    lyrics: song.lyrics || "",
    audioUrl: song.audioUrl,
    localAudioUri: downloaded.uri,
    downloadedAt: Date.now(),
  };

  const current = await getDownloadedSongs();
  const updated = [entry, ...current.filter((s) => s._id !== song._id)];
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(updated));
  return entry;
};

export const deleteDownloadedSong = async (songId) => {
  try {
    const dir = getOfflineDir();
    const file = new File(dir, `${songId}.mp3`);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // ignore file delete errors
  }

  const current = await getDownloadedSongs();
  const updated = current.filter((s) => s._id !== songId);
  await AsyncStorage.setItem(INDEX_KEY, JSON.stringify(updated));
  return updated;
};