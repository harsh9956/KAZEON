import { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Share,
  KeyboardAvoidingView,
  Platform,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { io } from "socket.io-client";
import { Ionicons } from "@expo/vector-icons";
import { API_URL } from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { usePlayer } from "../context/PlayerContext";
import { COLORS } from "../constants/theme";
import { formatTime } from "../utils/helpers";

const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");
const WEB_URL = "https://kazeon-1.onrender.com";

const makeCode = () =>
  Math.random().toString(36).substring(2, 8).toUpperCase();

const JamRoomScreen = () => {
  const { user } = useAuth();
  const { currentSong, isPlaying, currentTime, playSong, togglePlay, seekTo } =
    usePlayer();

  const socketRef = useRef(null);
  const currentSongRef = useRef(currentSong);
  const isPlayingRef = useRef(isPlaying);

  useEffect(() => {
    currentSongRef.current = currentSong;
    isPlayingRef.current = isPlaying;
  }, [currentSong, isPlaying]);

  const [roomId, setRoomId] = useState("");
  const [joinInput, setJoinInput] = useState("");
  const [members, setMembers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState("");

  useEffect(() => {
    if (!roomId) return;

    const socket = io(SOCKET_URL, {
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join-room", {
        roomId,
        userName: user?.name || "Listener",
      });
    });

    socket.on("jam-state", (state) => {
      if (!state) return;
      setMembers(state.members || []);
      if (state.song) {
        playSong(state.song, [state.song]);
        if (state.currentTime > 0) {
          setTimeout(() => seekTo(state.currentTime), 450);
        }
      }
    });

    socket.on("jam-members", ({ members: list }) => {
      setMembers(list || []);
    });

    socket.on("jam-sync", (payload) => {
      if (payload.song && payload.song._id !== currentSongRef.current?._id) {
        playSong(payload.song, [payload.song]);
      }
      if (payload.currentTime !== undefined) {
        seekTo(payload.currentTime);
      }
      if (
        payload.isPlaying !== undefined &&
        payload.isPlaying !== isPlayingRef.current
      ) {
        togglePlay();
      }
    });

    socket.on("jam-chat", (msg) => {
      setMessages((prev) => [...prev, msg].slice(-60));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  const handleBroadcast = () => {
    if (!socketRef.current || !currentSong) return;
    socketRef.current.emit("jam-sync", {
      roomId,
      song: currentSong,
      isPlaying,
      currentTime,
    });
  };

  const handleSendChat = () => {
    if (!chatText.trim() || !socketRef.current) return;
    socketRef.current.emit("jam-chat", {
      roomId,
      userName: user?.name || "Listener",
      text: chatText.trim(),
    });
    setChatText("");
  };

  const handleShareRoom = async () => {
    try {
      await Share.share({
        message: `Join my KAZEON Jam Room!\nCode: ${roomId}\nWeb Link: ${WEB_URL}/jam/${roomId}`,
      });
    } catch {
      // ignore
    }
  };

  const handleLeave = () => {
    setRoomId("");
    setMembers([]);
    setMessages([]);
  };

  if (!roomId) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <View style={styles.lobbyWrap}>
          <LinearGradient
            colors={["rgba(124,58,237,0.35)", COLORS.surface, "rgba(30,215,96,0.18)"]}
            style={styles.lobbyCard}
          >
            <View style={styles.lobbyIcon}>
              <Ionicons name="radio" size={32} color={COLORS.accent} />
            </View>
            <Text style={styles.lobbyTitle}>Listen Together</Text>
            <Text style={styles.lobbySub}>
              Create a Jam Room and listen in real-time sync with friends on web
              or mobile.
            </Text>

            <TouchableOpacity
              onPress={() => setRoomId(makeCode())}
              style={styles.createBtn}
            >
              <Text style={styles.createBtnText}>Create New Jam Room</Text>
            </TouchableOpacity>

            <View style={styles.joinRow}>
              <TextInput
                value={joinInput}
                onChangeText={setJoinInput}
                placeholder="Room code (e.g. AB12CD)"
                placeholderTextColor="rgba(255,255,255,0.35)"
                autoCapitalize="characters"
                style={styles.codeInput}
              />
              <TouchableOpacity
                onPress={() => {
                  if (joinInput.trim()) {
                    setRoomId(joinInput.trim().toUpperCase());
                    setJoinInput("");
                  }
                }}
                style={styles.joinBtn}
              >
                <Text style={styles.joinBtnText}>Join</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        {/* Room Header */}
        <LinearGradient
          colors={["rgba(124,58,237,0.35)", COLORS.surface]}
          style={styles.roomHeader}
        >
          <View style={styles.roomTopRow}>
            <View>
              <Text style={styles.liveLabel}>● LIVE JAM ROOM</Text>
              <Text style={styles.roomCode}>{roomId}</Text>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TouchableOpacity onPress={handleShareRoom} style={styles.chipBtn}>
                <Ionicons name="share-social-outline" size={16} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleLeave} style={styles.chipBtn}>
                <Ionicons name="exit-outline" size={16} color={COLORS.danger} />
              </TouchableOpacity>
            </View>
          </View>

          <Text style={styles.membersText} numberOfLines={1}>
            {members.length} listening: {members.join(", ") || "Connecting..."}
          </Text>

          {/* Sync Active Track */}
          <View style={styles.syncCard}>
            {currentSong ? (
              <View style={styles.syncRow}>
                <View style={styles.syncArtWrap}>
                  {currentSong.coverUrl ? (
                    <Image
                      source={{ uri: currentSong.coverUrl }}
                      style={{ width: "100%", height: "100%" }}
                    />
                  ) : (
                    <Ionicons
                      name="disc"
                      size={20}
                      color="rgba(255,255,255,0.4)"
                    />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={styles.syncTitle}>
                    {currentSong.title}
                  </Text>
                  <Text numberOfLines={1} style={styles.syncArtist}>
                    {currentSong.artist} • {formatTime(currentTime)}
                  </Text>
                </View>
                <TouchableOpacity onPress={togglePlay} style={{ padding: 6 }}>
                  <Ionicons
                    name={isPlaying ? "pause-circle" : "play-circle"}
                    size={30}
                    color="#fff"
                  />
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.syncHint}>
                Play a song from Home/Search, then sync it here!
              </Text>
            )}

            <TouchableOpacity
              onPress={handleBroadcast}
              disabled={!currentSong}
              style={[
                styles.syncBtn,
                !currentSong && { opacity: 0.4 },
              ]}
            >
              <Text style={styles.syncBtnText}>Sync My Song to Room</Text>
            </TouchableOpacity>
          </View>
        </LinearGradient>

        {/* Chat Messages */}
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.chatList}
          ListEmptyComponent={
            <Text style={styles.chatEmpty}>Say hi to your jam buddies!</Text>
          }
          renderItem={({ item }) =>
            item.system ? (
              <Text style={styles.sysMsg}>{item.text}</Text>
            ) : (
              <View style={styles.msgRow}>
                <Text style={styles.msgName}>{item.userName}: </Text>
                <Text style={styles.msgText}>{item.text}</Text>
              </View>
            )
          }
        />

        {/* Chat Input */}
        <View style={styles.chatInputBar}>
          <TextInput
            value={chatText}
            onChangeText={setChatText}
            placeholder="Message room..."
            placeholderTextColor="rgba(255,255,255,0.35)"
            onSubmitEditing={handleSendChat}
            style={styles.chatInput}
          />
          <TouchableOpacity onPress={handleSendChat} style={styles.sendBtn}>
            <Ionicons name="send" size={16} color="#000" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  lobbyWrap: { flex: 1, justifyContent: "center", padding: 20 },
  lobbyCard: {
    borderRadius: 28,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 26,
    alignItems: "center",
  },
  lobbyIcon: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  lobbyTitle: { color: "#fff", fontSize: 26, fontWeight: "800" },
  lobbySub: {
    color: COLORS.muted,
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
    marginBottom: 22,
  },
  createBtn: {
    width: "100%",
    backgroundColor: COLORS.accent,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
  },
  createBtnText: { color: "#000", fontSize: 15, fontWeight: "700" },
  joinRow: { flexDirection: "row", gap: 8, width: "100%", marginTop: 14 },
  codeInput: {
    flex: 1,
    backgroundColor: COLORS.elevated,
    color: "#fff",
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 11,
    textAlign: "center",
    letterSpacing: 2,
    fontSize: 13,
  },
  joinBtn: {
    backgroundColor: "#fff",
    borderRadius: 999,
    paddingHorizontal: 22,
    justifyContent: "center",
  },
  joinBtnText: { color: "#000", fontWeight: "700", fontSize: 14 },
  roomHeader: {
    padding: 16,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  roomTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  liveLabel: {
    color: COLORS.accent,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.5,
  },
  roomCode: { color: "#fff", fontSize: 22, fontWeight: "800", letterSpacing: 3 },
  chipBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  membersText: { color: COLORS.muted, fontSize: 12, marginTop: 6 },
  syncCard: {
    marginTop: 12,
    backgroundColor: "rgba(18,18,18,0.75)",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 10,
  },
  syncRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  syncArtWrap: {
    width: 42,
    height: 42,
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: COLORS.elevated,
    alignItems: "center",
    justifyContent: "center",
  },
  syncTitle: { color: "#fff", fontSize: 13, fontWeight: "700" },
  syncArtist: { color: COLORS.muted, fontSize: 11 },
  syncHint: { color: COLORS.muted, fontSize: 12, textAlign: "center" },
  syncBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 999,
    paddingVertical: 10,
    alignItems: "center",
  },
  syncBtnText: { color: "#000", fontSize: 13, fontWeight: "700" },
  chatList: { padding: 14, gap: 8, flexGrow: 1 },
  chatEmpty: { color: COLORS.subtle, textAlign: "center", marginTop: 40 },
  sysMsg: { color: COLORS.accent, fontSize: 11, textAlign: "center" },
  msgRow: { flexDirection: "row", flexWrap: "wrap" },
  msgName: { color: "#c4b5fd", fontWeight: "700", fontSize: 13 },
  msgText: { color: "#fff", fontSize: 13 },
  chatInputBar: {
    flexDirection: "row",
    gap: 8,
    padding: 10,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bgDark,
  },
  chatInput: {
    flex: 1,
    backgroundColor: COLORS.elevated,
    color: "#fff",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 13,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default JamRoomScreen;