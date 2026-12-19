import { useCallback, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  Switch,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/axios";
import SongRow from "../components/SongRow";
import { usePlayer } from "../context/PlayerContext";
import { getDownloadedSongs } from "../utils/offline";
import { COLORS } from "../constants/theme";

const LibraryScreen = ({ navigation }) => {
  const { playSong } = usePlayer();
  const [likedSongs, setLikedSongs] = useState([]);
  const [playlists, setPlaylists] = useState([]);
  const [offlineSongs, setOfflineSongs] = useState([]);
  const [tab, setTab] = useState("liked");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPublic, setIsPublic] = useState(false);
  const [creating, setCreating] = useState(false);

  const loadLibrary = useCallback(async () => {
    try {
      // Load local offline songs first (works even without internet!)
      const localList = await getDownloadedSongs();
      setOfflineSongs(localList);

      const [likeRes, plRes] = await Promise.all([
        api.get("/users/likes"),
        api.get("/playlists/my"),
      ]);
      setLikedSongs(likeRes.data.songs || []);
      setPlaylists(plRes.data.playlists || []);
    } catch (err) {
      console.log("Library error (offline mode ok):", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLibrary();
    }, [loadLibrary])
  );

  const handleCreatePlaylist = async () => {
    if (!name.trim()) {
      Alert.alert("Name required", "Please enter a playlist name.");
      return;
    }
    setCreating(true);
    try {
      const { data } = await api.post("/playlists", {
        name: name.trim(),
        description: description.trim(),
        isPublic,
      });
      setPlaylists((prev) => [data.playlist, ...prev]);
      setName("");
      setDescription("");
      setIsPublic(false);
      setShowCreate(false);
      setTab("playlists");
    } catch (err) {
      Alert.alert(
        "Error",
        err.response?.data?.message || "Could not create playlist."
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.heading}>Your Library</Text>
          <TouchableOpacity
            onPress={() => setShowCreate(true)}
            style={styles.newBtn}
          >
            <Ionicons name="add" size={18} color="#000" />
            <Text style={styles.newBtnText}>New</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.tabRow}>
          <TouchableOpacity
            onPress={() => setTab("liked")}
            style={[styles.tabBtn, tab === "liked" && styles.tabActive]}
          >
            <Text style={[styles.tabText, tab === "liked" && styles.tabTextActive]}>
              Liked ({likedSongs.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setTab("playlists")}
            style={[styles.tabBtn, tab === "playlists" && styles.tabActive]}
          >
            <Text
              style={[
                styles.tabText,
                tab === "playlists" && styles.tabTextActive,
              ]}
            >
              Playlists ({playlists.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setTab("offline")}
            style={[styles.tabBtn, tab === "offline" && styles.tabActive]}
          >
            <Text
              style={[
                styles.tabText,
                tab === "offline" && styles.tabTextActive,
              ]}
            >
              Offline ({offlineSongs.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={{ paddingTop: 40 }}>
          <ActivityIndicator color={COLORS.accent} />
        </View>
      ) : tab === "liked" ? (
        <FlatList
          data={likedSongs}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <SongRow song={item} list={likedSongs} />}
          contentContainerStyle={{ paddingBottom: 90 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadLibrary();
              }}
              tintColor="#fff"
            />
          }
          ListHeaderComponent={
            likedSongs.length > 0 ? (
              <TouchableOpacity
                onPress={() => playSong(likedSongs[0], likedSongs)}
                style={styles.playAllBtn}
              >
                <Ionicons name="play" size={16} color="#000" />
                <Text style={styles.playAllText}>Play All Liked</Text>
              </TouchableOpacity>
            ) : null
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No liked songs yet. Tap the heart icon on any track.
            </Text>
          }
        />
      ) : tab === "offline" ? (
        <FlatList
          data={offlineSongs}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <SongRow song={item} list={offlineSongs} />}
          contentContainerStyle={{ paddingBottom: 90 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadLibrary();
              }}
              tintColor="#fff"
            />
          }
          ListHeaderComponent={
            offlineSongs.length > 0 ? (
              <TouchableOpacity
                onPress={() => playSong(offlineSongs[0], offlineSongs)}
                style={styles.playAllBtn}
              >
                <Ionicons name="play" size={16} color="#000" />
                <Text style={styles.playAllText}>Play Offline</Text>
              </TouchableOpacity>
            ) : null
          }
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No downloaded songs yet. Tap the cloud icon on any song to save it
              for offline listening.
            </Text>
          }
        />
      ) : (
        <FlatList
          data={playlists}
          keyExtractor={(item) => item._id}
          contentContainerStyle={{ padding: 14, paddingBottom: 90, gap: 10 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadLibrary();
              }}
              tintColor="#fff"
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() =>
                navigation.navigate("PlaylistDetail", { playlistId: item._id })
              }
              style={styles.playlistRow}
            >
              <View style={styles.plIcon}>
                <Ionicons name="musical-notes" size={22} color="#fff" />
              </View>
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={styles.plName}>
                  {item.name}
                </Text>
                <Text style={styles.plCount}>
                  {item.songs?.length || 0} songs •{" "}
                  {item.isPublic ? "Public" : "Private"}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={COLORS.muted}
              />
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No playlists yet. Tap “+ New” to create one!
            </Text>
          }
        />
      )}

      <Modal
        transparent
        visible={showCreate}
        animationType="slide"
        onRequestClose={() => setShowCreate(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowCreate(false)}
          style={styles.modalBackdrop}
        >
          <View
            style={styles.modalSheet}
            onStartShouldSetResponder={() => true}
          >
            <Text style={styles.modalTitle}>Create Playlist</Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Playlist name (e.g. Night Drive)"
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={styles.input}
            />
            <TextInput
              value={description}
              onChangeText={setDescription}
              placeholder="Short description (optional)"
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={styles.input}
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>Make playlist public</Text>
              <Switch
                value={isPublic}
                onValueChange={setIsPublic}
                trackColor={{ false: "#333", true: COLORS.accent }}
                thumbColor="#fff"
              />
            </View>

            <TouchableOpacity
              onPress={handleCreatePlaylist}
              disabled={creating}
              style={styles.createBtn}
            >
              {creating ? (
                <ActivityIndicator color="#000" />
              ) : (
                <Text style={styles.createBtnText}>Create Playlist</Text>
              )}
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10 },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  heading: { color: "#fff", fontSize: 28, fontWeight: "800" },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  newBtnText: { color: "#000", fontWeight: "700", fontSize: 13 },
  tabRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  tabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.08)",
  },
  tabActive: { backgroundColor: "#fff" },
  tabText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  tabTextActive: { color: "#000" },
  playAllBtn: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: COLORS.accent,
    marginHorizontal: 14,
    marginVertical: 10,
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 999,
  },
  playAllText: { color: "#000", fontWeight: "700", fontSize: 13 },
  playlistRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  plIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.accentAlt,
    alignItems: "center",
    justifyContent: "center",
  },
  plName: { color: "#fff", fontSize: 15, fontWeight: "700" },
  plCount: { color: COLORS.muted, fontSize: 12, marginTop: 2 },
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
    paddingBottom: 34,
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  modalTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 14,
  },
  input: {
    backgroundColor: COLORS.elevated,
    color: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 10,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 8,
  },
  switchLabel: { color: COLORS.muted, fontSize: 14 },
  createBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: "center",
    marginTop: 10,
  },
  createBtnText: { color: "#000", fontSize: 15, fontWeight: "700" },
});

export default LibraryScreen;