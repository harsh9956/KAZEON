import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  FlatList,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import api from "../api/axios";
import SongRow from "../components/SongRow";
import { COLORS } from "../constants/theme";

const GENRES = [
  "All",
  "Lo-Fi",
  "Pop",
  "Hip-Hop",
  "Indie",
  "Rock",
  "Electronic",
  "Classical",
  "Other",
];

const SearchScreen = () => {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("search", query.trim());
        if (genre !== "All") params.set("genre", genre);
        params.set("limit", "40");

        const { data } = await api.get(`/songs?${params.toString()}`);
        setSongs(data.songs || []);
      } catch (err) {
        console.log("Search error:", err.message);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, genre]);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.heading}>Explore</Text>

        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={COLORS.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search songs, artists, albums..."
            placeholderTextColor="rgba(255,255,255,0.4)"
            style={styles.input}
          />
          {query ? (
            <TouchableOpacity onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={18} color={COLORS.muted} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.genreRow}
        >
          {GENRES.map((item) => {
            const active = genre === item;
            return (
              <TouchableOpacity
                key={item}
                onPress={() => setGenre(item)}
                style={[styles.pill, active && styles.pillActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={{ paddingTop: 40 }}>
          <ActivityIndicator color={COLORS.accent} />
        </View>
      ) : (
        <FlatList
          data={songs}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <SongRow song={item} list={songs} />}
          contentContainerStyle={{ paddingBottom: 90 }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No matching tracks found.</Text>
          }
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8 },
  heading: { color: "#fff", fontSize: 28, fontWeight: "800", marginBottom: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.elevated,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  input: { flex: 1, color: "#fff", fontSize: 14, padding: 0 },
  genreRow: { gap: 8, paddingVertical: 12 },
  pill: {
    backgroundColor: "rgba(255,255,255,0.1)",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  pillActive: { backgroundColor: "#fff" },
  pillText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  pillTextActive: { color: "#000" },
  emptyText: {
    color: COLORS.muted,
    textAlign: "center",
    padding: 32,
    fontSize: 13,
  },
});

export default SearchScreen;