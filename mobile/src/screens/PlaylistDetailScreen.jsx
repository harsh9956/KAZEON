import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Modal,
  Alert,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/axios";
import { usePlayer } from "../context/PlayerContext";
import { COLORS } from "../constants/theme";
import { formatTime } from "../utils/helpers";

const PlaylistDetailScreen = ({ route, navigation }) => {
  const { playlistId } = route.params;
  const { currentSong, playSong } = usePlayer();

  const [playlist, setPlaylist] = useState(null);
  const [allSongs, setAllSongs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [plRes, songsRes] = await Promise.all([
        api.get(`/playlists/${playlistId}`),
        api.get("/songs?limit=100"),
      ]);
      setPlaylist(plRes.data.playlist);
      setAllSongs(songsRes.data.songs || []);
    } catch (err) {
      Alert.alert(
        "Error",
        err.response?.data?.message || "Could not load playlist."
      );
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  }, [playlistId, navigation]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddSong = async (songId) => {
    try {
      const { data } = await api.post(`/playlists/${playlistId}/songs`, {
        songId,
      });
      setPlaylist(data.playlist);
    } catch (err) {
      Alert.alert("Error", err.response?.data?.message || "Failed to add song");
    }
  };

  const handleRemoveSong = async (songId) => {
    try {
      const { data } = await api.delete(
        `/playlists/${playlistId}/songs/${songId}`
      );
      setPlaylist(data.playlist);
    } catch (err) {
      Alert.alert(
        "Error",
        err.response?.data?.message || "Failed to remove song"
      );
    }
  };

  const handleDeletePlaylist = () => {
    Alert.alert(
      "Delete Playlist",
      `Delete "${playlist?.name}" permanently?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/playlists/${playlistId}`);
              navigation.goBack();
            } catch (err) {
              Alert.alert(
                "Error",
                err.response?.data?.message || "Failed to delete playlist"
              );
            }
          },
        },
      ]
    );
  };

  if (loading || !playlist) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.accent} />
      </View>
    );
  }

  const songs = playlist.songs || [];
  const existingIds = new Set(songs.map((s) => s._id));
  const availableSongs = allSongs.filter((s) => !existingIds.has(s._id));

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <LinearGradient colors={["#4c1d95", COLORS.bg]} style={styles.header}>
        <View style={styles.topRow}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity onPress={handleDeletePlaylist}>
            <Ionicons name="trash-outline" size={22} color={COLORS.danger} />
          </TouchableOpacity>
        </View>

        <Text style={styles.badge}>
          {playlist.isPublic ? "PUBLIC PLAYLIST" : "PRIVATE PLAYLIST"}
        </Text>
        <Text style={styles.title}>{playlist.name}</Text>
        {playlist.description ? (
          <Text style={styles.desc}>{playlist.description}</Text>
        ) : null}
        <Text style={styles.count}>{songs.length} songs</Text>

        <View style={styles.actionsRow}>
          {songs.length > 0 && (
            <TouchableOpacity
              onPress={() => playSong(songs[0], songs)}
              style={styles.playBtn}
            >
              <Ionicons name="play" size={16} color="#000" />
              <Text style={styles.playBtnText}>Play All</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => setShowAddModal(true)}
            style={styles.addBtn}
          >
            <Ionicons name="add" size={18} color="#fff" />
            <Text style={styles.addBtnText}>Add Songs</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <FlatList
        data={songs}
        keyExtractor={(item) => item._id}
        contentContainerStyle={{ paddingBottom: 40 }}
        renderItem={({ item }) => {
          const isCurrent = currentSong?._id === item._id;
          return (
            <TouchableOpacity
              onPress={() => playSong(item, songs)}
              style={[styles.row, isCurrent && styles.activeRow]}
            >
              <View style={styles.coverWrap}>
                {item.coverUrl ? (
                  <Image source={{ uri: item.coverUrl }} style={styles.cover} />
                ) : (
                  <Ionicons
                    name="disc"
                    size={22}
                    color="rgba(255,255,255,0.3)"
                  />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.songTitle,
                    isCurrent && { color: COLORS.accent },
                  ]}
                >
                  {item.title}
                </Text>
                <Text numberOfLines={1} style={styles.songArtist}>
                  {item.artist}
                </Text>
              </View>
              <Text style={styles.duration}>{formatTime(item.duration)}</Text>
              <TouchableOpacity
                onPress={() => handleRemoveSong(item._id)}
                style={{ padding: 6 }}
              >
                <Ionicons
                  name="remove-circle-outline"
                  size={20}
                  color={COLORS.danger}
                />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            Playlist is empty. Tap “+ Add Songs” to fill it up!
          </Text>
        }
      />

      {/* Add Songs Picker Modal */}
      <Modal
        transparent
        visible={showAddModal}
        animationType="slide"
        onRequestClose={() => setShowAddModal(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowAddModal(false)}
          style={styles.modalBackdrop}
        >
          <View
            style={styles.modalSheet}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Songs</Text>
              <TouchableOpacity onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={22} color="#fff" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={availableSongs}
              keyExtractor={(item) => item._id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => handleAddSong(item._id)}
                  style={styles.addSongRow}
                >
                  <View style={{ flex: 1 }}>
                    <Text numberOfLines={1} style={styles.songTitle}>
                      {item.title}
                    </Text>
                    <Text numberOfLines={1} style={styles.songArtist}>
                      {item.artist}
                    </Text>
                  </View>
                  <Ionicons name="add-circle" size={24} color={COLORS.accent} />
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>
                  All available songs are already in this playlist.
                </Text>
              }
            />
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  loadingWrap: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  header: { padding: 18 },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 18,
  },
  badge: {
    color: "rgba(255,255,255,0.65)",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 2,
  },
  title: { color: "#fff", fontSize: 28, fontWeight: "800", marginTop: 4 },
  desc: { color: COLORS.muted, fontSize: 13, marginTop: 4 },
  count: { color: "rgba(255,255,255,0.55)", fontSize: 12, marginTop: 6 },
  actionsRow: { flexDirection: "row", gap: 10, marginTop: 16 },
  playBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 999,
  },
  playBtnText: { color: "#000", fontWeight: "700", fontSize: 13 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.14)",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  addBtnText: { color: "#fff", fontWeight: "600", fontSize: 13 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: 12,
  },
  activeRow: { backgroundColor: "rgba(255,255,255,0.07)" },
  coverWrap: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.elevated,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  cover: { width: "100%", height: "100%" },
  songTitle: { color: "#fff", fontSize: 14, fontWeight: "600" },
  songArtist: { color: COLORS.muted, fontSize: 12, marginTop: 1 },
  duration: { color: COLORS.subtle, fontSize: 11 },
  emptyText: {
    color: COLORS.muted,
    textAlign: "center",
    padding: 32,
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.68)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#1b1b1b",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "70%",
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTitle: { color: "#fff", fontSize: 18, fontWeight: "800" },
  addSongRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    gap: 10,
  },
});

export default PlaylistDetailScreen;