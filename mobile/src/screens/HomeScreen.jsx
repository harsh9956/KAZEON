import { useCallback, useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/axios";
import SongRow from "../components/SongRow";
import { useAuth } from "../context/AuthContext";
import { usePlayer } from "../context/PlayerContext";
import { COLORS } from "../constants/theme";
import { getAccentColor, getGreeting } from "../utils/helpers";

const HomeScreen = () => {
  const { user, logout } = useAuth();
  const { currentSong, playSong } = usePlayer();

  const [songs, setSongs] = useState([]);
  const [recent, setRecent] = useState([]);
  const [dailyMix, setDailyMix] = useState({ mixName: "", songs: [] });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [allRes, recRes, mixRes] = await Promise.all([
        api.get("/songs?sort=newest&limit=50"),
        api.get("/users/recent"),
        api.get("/users/daily-mix"),
      ]);
      setSongs(allRes.data.songs || []);
      setRecent(
        (recRes.data.recent || [])
          .map((e) => e.song)
          .filter(Boolean)
          .slice(0, 8)
      );
      setDailyMix({
        mixName: mixRes.data.mixName || "Your Daily Mix",
        songs: mixRes.data.songs || [],
      });
    } catch (err) {
      console.log("Home load error:", err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const accent = currentSong?.accentColor || getAccentColor(currentSong?._id || "kazeon");

  const renderHorizontal = (title, list, keyPrefix) =>
    list.length > 0 ? (
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <FlatList
          horizontal
          data={list}
          keyExtractor={(item) => `${keyPrefix}-${item._id}`}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 14, gap: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              onPress={() => playSong(item, list)}
              style={styles.recentCard}
            >
              <View style={styles.recentArtWrap}>
                {item.coverUrl ? (
                  <Image
                    source={{ uri: item.coverUrl }}
                    style={styles.recentArt}
                  />
                ) : (
                  <Ionicons
                    name="disc"
                    size={36}
                    color="rgba(255,255,255,0.25)"
                  />
                )}
              </View>
              <Text numberOfLines={1} style={styles.recentTitle}>
                {item.title}
              </Text>
              <Text numberOfLines={1} style={styles.recentArtist}>
                {item.artist}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>
    ) : null;

  const renderHeader = () => (
    <View>
      <LinearGradient colors={[accent, COLORS.bg]} style={styles.hero}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.brand}>KAZEON</Text>
            <Text style={styles.greeting}>
              {getGreeting()}
              {user?.name ? `, ${user.name.split(" ")[0]}` : ""}
            </Text>
          </View>
          <TouchableOpacity onPress={logout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={20} color="#fff" />
          </TouchableOpacity>
        </View>

        <Text style={styles.tagline}>Music. Feel. Freedom.</Text>

        {songs.length > 0 ? (
          <TouchableOpacity
            onPress={() => playSong(songs[0], songs)}
            activeOpacity={0.85}
            style={styles.playLatestBtn}
          >
            <Ionicons name="play" size={16} color="#000" />
            <Text style={styles.playLatestText}>Play Latest</Text>
          </TouchableOpacity>
        ) : null}
      </LinearGradient>

      {renderHorizontal(dailyMix.mixName || "Daily Mix", dailyMix.songs.slice(0, 8), "mix")}
      {renderHorizontal("Recently Played", recent, "rec")}

      <Text style={[styles.sectionTitle, { paddingHorizontal: 14, marginTop: 18 }]}>
        Latest Drops
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingWrap}>
        <ActivityIndicator size="large" color={COLORS.accent} />
        <Text style={styles.loadingText}>Waking up KAZEON...</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <FlatList
        data={songs}
        keyExtractor={(item) => item._id}
        ListHeaderComponent={renderHeader}
        renderItem={({ item }) => <SongRow song={item} list={songs} />}
        contentContainerStyle={{ paddingBottom: 90 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            tintColor="#fff"
          />
        }
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            No songs uploaded yet. Add songs from your Admin Dashboard.
          </Text>
        }
      />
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
  loadingText: { color: COLORS.muted, fontSize: 13, marginTop: 12 },
  hero: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 20 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  brand: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 3,
  },
  greeting: { color: "#fff", fontSize: 24, fontWeight: "800", marginTop: 4 },
  tagline: { color: COLORS.muted, fontSize: 13, marginTop: 4 },
  logoutBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  playLatestBtn: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fff",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    marginTop: 14,
  },
  playLatestText: { color: "#000", fontWeight: "700", fontSize: 13 },
  section: { marginTop: 10 },
  sectionTitle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  recentCard: { width: 124 },
  recentArtWrap: {
    width: 124,
    height: 124,
    borderRadius: 14,
    backgroundColor: COLORS.elevated,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  recentArt: { width: "100%", height: "100%" },
  recentTitle: { color: "#fff", fontSize: 13, fontWeight: "600" },
  recentArtist: { color: COLORS.muted, fontSize: 11, marginTop: 1 },
  emptyText: {
    color: COLORS.muted,
    textAlign: "center",
    padding: 32,
    fontSize: 13,
  },
});

export default HomeScreen;