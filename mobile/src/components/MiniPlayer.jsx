import { View, Text, Image, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { usePlayer } from "../context/PlayerContext";
import { useAuth } from "../context/AuthContext";
import { getAccentColor } from "../utils/helpers";
import { COLORS } from "../constants/theme";

const MiniPlayer = ({ onOpen }) => {
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    togglePlay,
    stopAndClear,
  } = usePlayer();
  const { isLiked, toggleLike } = useAuth();

  if (!currentSong) return null;

  const progress = duration > 0 ? Math.min(currentTime / duration, 1) : 0;
  const liked = isLiked(currentSong._id);
  const bgColor = currentSong.accentColor || getAccentColor(currentSong._id);

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={onOpen}
      style={[styles.container, { backgroundColor: bgColor }]}
    >
      <View style={styles.overlay}>
        <View style={styles.coverWrap}>
          {currentSong.coverUrl ? (
            <Image
              source={{ uri: currentSong.coverUrl }}
              style={styles.cover}
            />
          ) : (
            <Ionicons name="disc" size={22} color="rgba(255,255,255,0.5)" />
          )}
        </View>

        <View style={styles.info}>
          <Text numberOfLines={1} style={styles.title}>
            {currentSong.title}
          </Text>
          <Text numberOfLines={1} style={styles.artist}>
            {currentSong.artist}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => toggleLike(currentSong._id)}
          style={styles.iconBtn}
        >
          <Ionicons
            name={liked ? "heart" : "heart-outline"}
            size={20}
            color={liked ? COLORS.accent : "#fff"}
          />
        </TouchableOpacity>

        <TouchableOpacity onPress={togglePlay} style={styles.iconBtn}>
          <Ionicons
            name={isPlaying ? "pause" : "play"}
            size={23}
            color="#fff"
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={stopAndClear}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
          style={styles.iconBtn}
        >
          <Ionicons name="close" size={21} color="rgba(255,255,255,0.75)" />
        </TouchableOpacity>
      </View>

      <View style={styles.progressTrack}>
        <View
          style={[styles.progressFill, { width: `${progress * 100}%` }]}
        />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 8,
    marginBottom: 6,
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  overlay: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "rgba(18,18,18,0.52)",
  },
  coverWrap: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: COLORS.elevated,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  cover: { width: "100%", height: "100%" },
  info: { flex: 1, marginRight: 4 },
  title: { color: "#fff", fontSize: 13, fontWeight: "700" },
  artist: { color: "rgba(255,255,255,0.72)", fontSize: 11, marginTop: 1 },
  iconBtn: { padding: 6 },
  progressTrack: { height: 2, backgroundColor: "rgba(255,255,255,0.18)" },
  progressFill: { height: 2, backgroundColor: "#fff" },
});

export default MiniPlayer;