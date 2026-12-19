import { useEffect, useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { usePlayer } from "../context/PlayerContext";
import { useAuth } from "../context/AuthContext";
import { COLORS } from "../constants/theme";
import { formatTime } from "../utils/helpers";
import {
  downloadSongOffline,
  deleteDownloadedSong,
  getLocalAudioUri,
} from "../utils/offline";
import EqualizerBars from "./EqualizerBars";

const SongRow = ({ song, list }) => {
  const { currentSong, isPlaying, playSong, playNext } = usePlayer();
  const { isLiked, toggleLike } = useAuth();

  const [downloaded, setDownloaded] = useState(Boolean(song.localAudioUri));
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let mounted = true;
    getLocalAudioUri(song._id).then((uri) => {
      if (mounted) setDownloaded(Boolean(uri));
    });
    return () => {
      mounted = false;
    };
  }, [song._id]);

  const handleDownloadToggle = async () => {
    if (downloaded) {
      Alert.alert("Remove Offline", `Remove "${song.title}" from downloads?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: async () => {
            await deleteDownloadedSong(song._id);
            setDownloaded(false);
          },
        },
      ]);
      return;
    }

    setDownloading(true);
    try {
      await downloadSongOffline(song);
      setDownloaded(true);
    } catch {
      Alert.alert("Download failed", "Check your connection and try again.");
    } finally {
      setDownloading(false);
    }
  };

  const isCurrent = currentSong?._id === song._id;
  const liked = isLiked(song._id);

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={() => playSong(song, list)}
      style={[styles.row, isCurrent && styles.activeRow]}
    >
      <View style={styles.coverWrap}>
        {song.coverUrl ? (
          <Image source={{ uri: song.coverUrl }} style={styles.cover} />
        ) : (
          <Ionicons name="disc" size={24} color="rgba(255,255,255,0.3)" />
        )}
      </View>

      <View style={styles.info}>
        <Text
          numberOfLines={1}
          style={[styles.title, isCurrent && { color: COLORS.accent }]}
        >
          {song.title}
        </Text>
        <Text numberOfLines={1} style={styles.artist}>
          {song.artist}
        </Text>
      </View>

      {isCurrent ? (
        <View style={{ marginRight: 6 }}>
          <EqualizerBars active={isPlaying} />
        </View>
      ) : null}

      <TouchableOpacity
        onPress={handleDownloadToggle}
        disabled={downloading}
        hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
        style={{ paddingHorizontal: 4 }}
      >
        {downloading ? (
          <ActivityIndicator size="small" color={COLORS.accent} />
        ) : (
          <Ionicons
            name={downloaded ? "checkmark-circle" : "cloud-download-outline"}
            size={19}
            color={downloaded ? COLORS.accent : COLORS.muted}
          />
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => playNext(song)}
        hitSlop={{ top: 10, bottom: 10, left: 4, right: 4 }}
        style={{ paddingHorizontal: 4 }}
      >
        <Ionicons name="add-circle-outline" size={19} color={COLORS.muted} />
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => toggleLike(song._id)}
        hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
        style={{ paddingHorizontal: 4 }}
      >
        <Ionicons
          name={liked ? "heart" : "heart-outline"}
          size={19}
          color={liked ? COLORS.accent : COLORS.muted}
        />
      </TouchableOpacity>

      <Text style={styles.duration}>{formatTime(song.duration)}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 14,
  },
  activeRow: {
    backgroundColor: "rgba(255,255,255,0.07)",
  },
  coverWrap: {
    width: 46,
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.elevated,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  cover: { width: "100%", height: "100%" },
  info: { flex: 1, marginRight: 6 },
  title: { color: "#fff", fontSize: 14, fontWeight: "600" },
  artist: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
  duration: {
    color: COLORS.subtle,
    fontSize: 11,
    width: 34,
    textAlign: "right",
  },
});

export default SongRow;