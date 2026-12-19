import { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  ScrollView,
  Modal,
  Share,
  Animated,
  PanResponder,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Slider from "@react-native-community/slider";
import { Ionicons } from "@expo/vector-icons";
import { usePlayer } from "../context/PlayerContext";
import { useAuth } from "../context/AuthContext";
import {
  formatTime,
  getAccentColor,
  parseLyrics,
  getActiveLyricIndex,
} from "../utils/helpers";
import { COLORS } from "../constants/theme";

const { width } = Dimensions.get("window");
const ART_SIZE = Math.min(width - 56, 340);
const SLEEP_OPTIONS = [15, 30, 45, 60];
const WEB_URL = "https://kazeon-1.onrender.com";

const NowPlayingScreen = ({ navigation }) => {
  const {
    queue,
    currentIndex,
    currentSong,
    isPlaying,
    currentTime,
    duration,
    shuffle,
    repeatMode,
    sleepEndsAt,
    sleepEndOfSong,
    sleepRemainingSec,
    setSleepTimer,
    setSleepAfterSong,
    clearSleepTimer,
    playAtIndex,
    removeFromQueue,
    moveQueueItem,
    clearUpcoming,
    togglePlay,
    nextSong,
    prevSong,
    seekTo,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();
  const { isLiked, toggleLike } = useAuth();

  const [showLyrics, setShowLyrics] = useState(false);
  const [showSleepModal, setShowSleepModal] = useState(false);
  const [showQueueModal, setShowQueueModal] = useState(false);
  const scrollRef = useRef(null);

  // Smooth swipe animation refs for cover artwork
  const panX = useRef(new Animated.Value(0)).current;
  const artOpacity = useRef(new Animated.Value(1)).current;
  const nextSongRef = useRef(nextSong);
  const prevSongRef = useRef(prevSong);

  useEffect(() => {
    nextSongRef.current = nextSong;
    prevSongRef.current = prevSong;
  }, [nextSong, prevSong]);

  const animateTrackChange = (direction) => {
    // direction: -1 (next / swipe left), +1 (prev / swipe right)
    Animated.parallel([
      Animated.timing(panX, {
        toValue: direction * width,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(artOpacity, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (direction < 0) nextSongRef.current();
      else prevSongRef.current();

      // Bring new artwork smoothly from opposite side
      panX.setValue(-direction * 90);
      Animated.parallel([
        Animated.spring(panX, {
          toValue: 0,
          friction: 7,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.timing(artOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) =>
        Math.abs(gesture.dx) > 12 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderMove: (_, gesture) => {
        panX.setValue(gesture.dx * 0.75);
      },
      onPanResponderRelease: (_, gesture) => {
        const swipeThreshold = 65;
        const velocityThreshold = 0.5;

        if (gesture.dx < -swipeThreshold || gesture.vx < -velocityThreshold) {
          animateTrackChange(-1); // Swipe Left -> Next song
        } else if (
          gesture.dx > swipeThreshold ||
          gesture.vx > velocityThreshold
        ) {
          animateTrackChange(1); // Swipe Right -> Previous song
        } else {
          // Chhota swipe -> center pe wapas spring
          Animated.spring(panX, {
            toValue: 0,
            friction: 6,
            useNativeDriver: true,
          }).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.spring(panX, {
          toValue: 0,
          friction: 6,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  const sleepActive = Boolean(sleepEndsAt || sleepEndOfSong);
  const upcoming = queue
    .map((song, index) => ({ song, index }))
    .filter(({ index }) => index > currentIndex);

  const { synced, lines } = useMemo(
    () => parseLyrics(currentSong?.lyrics || ""),
    [currentSong?.lyrics]
  );

  const activeIndex = useMemo(
    () => (synced ? getActiveLyricIndex(lines, currentTime) : -1),
    [synced, lines, currentTime]
  );

  useEffect(() => {
    if (showLyrics && activeIndex >= 0 && scrollRef.current) {
      scrollRef.current.scrollTo({
        y: Math.max(activeIndex * 54 - 120, 0),
        animated: true,
      });
    }
  }, [activeIndex, showLyrics]);

  if (!currentSong) {
    return (
      <View style={styles.empty}>
        <Text style={{ color: COLORS.muted }}>No track selected</Text>
      </View>
    );
  }

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Listen to "${currentSong.title}" by ${currentSong.artist} on KAZEON!\n${WEB_URL}/song/${currentSong._id}`,
      });
    } catch {
      // ignore
    }
  };

  const accent = currentSong.accentColor || getAccentColor(currentSong._id);
  const liked = isLiked(currentSong._id);

  return (
    <LinearGradient colors={[accent, "#121212", "#0b0b0b"]} style={styles.bg}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.headerBtn}
          >
            <Ionicons name="chevron-down" size={28} color="#fff" />
          </TouchableOpacity>

          <View style={{ alignItems: "center", flex: 1, paddingHorizontal: 8 }}>
            <Text style={styles.playingLabel}>
              {showLyrics ? "LYRICS" : "PLAYING FROM KAZEON"}
            </Text>
            <Text numberOfLines={1} style={styles.albumText}>
              {currentSong.album || "Single"}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setShowLyrics((v) => !v)}
            style={[styles.headerBtn, { alignItems: "flex-end" }]}
          >
            <Ionicons
              name={showLyrics ? "disc" : "musical-notes"}
              size={22}
              color={showLyrics ? COLORS.accent : "#fff"}
            />
          </TouchableOpacity>
        </View>

        {showLyrics ? (
          <ScrollView
            ref={scrollRef}
            style={styles.lyricsScroll}
            contentContainerStyle={styles.lyricsContent}
            showsVerticalScrollIndicator={false}
          >
            {lines.length === 0 ? (
              <View style={styles.noLyrics}>
                <Ionicons
                  name="musical-notes-outline"
                  size={44}
                  color="rgba(255,255,255,0.25)"
                />
                <Text style={styles.noLyricsText}>No lyrics added yet.</Text>
              </View>
            ) : (
              lines.map((line, idx) => {
                const active = synced && idx === activeIndex;
                const past = synced && activeIndex >= 0 && idx < activeIndex;
                return (
                  <TouchableOpacity
                    key={`${idx}-${line.text}`}
                    disabled={!synced}
                    onPress={() => synced && seekTo(line.time)}
                    activeOpacity={0.7}
                  >
                    <Text
                      style={[
                        styles.lyricLine,
                        active && styles.lyricLineActive,
                        past && styles.lyricLinePast,
                        synced && !active && !past && styles.lyricLineFuture,
                      ]}
                    >
                      {line.text}
                    </Text>
                  </TouchableOpacity>
                );
              })
            )}
          </ScrollView>
        ) : (
          <View style={styles.artContainer} {...panResponder.panHandlers}>
            <Animated.View
              style={[
                styles.artBox,
                {
                  opacity: artOpacity,
                  transform: [
                    { translateX: panX },
                    {
                      rotate: panX.interpolate({
                        inputRange: [-width, 0, width],
                        outputRange: ["-6deg", "0deg", "6deg"],
                      }),
                    },
                  ],
                },
              ]}
            >
              {currentSong.coverUrl ? (
                <Image
                  source={{ uri: currentSong.coverUrl }}
                  style={styles.art}
                />
              ) : (
                <Ionicons
                  name="disc"
                  size={110}
                  color="rgba(255,255,255,0.22)"
                />
              )}
            </Animated.View>
          </View>
        )}

        <View style={styles.metaRow}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text numberOfLines={1} style={styles.title}>
              {currentSong.title}
            </Text>
            <Text numberOfLines={1} style={styles.artist}>
              {currentSong.artist}
            </Text>
          </View>
          <TouchableOpacity onPress={() => toggleLike(currentSong._id)}>
            <Ionicons
              name={liked ? "heart" : "heart-outline"}
              size={28}
              color={liked ? COLORS.accent : "#fff"}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.sliderWrap}>
          <Slider
            minimumValue={0}
            maximumValue={duration > 0 ? duration : 1}
            value={Math.min(currentTime, duration > 0 ? duration : 1)}
            onSlidingComplete={(val) => seekTo(val)}
            minimumTrackTintColor="#ffffff"
            maximumTrackTintColor="rgba(255,255,255,0.25)"
            thumbTintColor="#ffffff"
          />
          <View style={styles.timeRow}>
            <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
            <Text style={styles.timeText}>{formatTime(duration)}</Text>
          </View>
        </View>

        <View style={styles.controls}>
          <TouchableOpacity onPress={toggleShuffle}>
            <Ionicons
              name="shuffle"
              size={24}
              color={shuffle ? COLORS.accent : "rgba(255,255,255,0.65)"}
            />
          </TouchableOpacity>

          <TouchableOpacity onPress={prevSong}>
            <Ionicons name="play-skip-back" size={34} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={togglePlay}
            activeOpacity={0.85}
            style={styles.playCircle}
          >
            <Ionicons
              name={isPlaying ? "pause" : "play"}
              size={34}
              color="#000"
              style={!isPlaying ? { marginLeft: 3 } : undefined}
            />
          </TouchableOpacity>

          <TouchableOpacity onPress={nextSong}>
            <Ionicons name="play-skip-forward" size={34} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity onPress={cycleRepeat} style={styles.repeatWrap}>
            <Ionicons
              name="repeat"
              size={24}
              color={
                repeatMode !== "off" ? COLORS.accent : "rgba(255,255,255,0.65)"
              }
            />
            {repeatMode === "one" ? (
              <Text style={styles.repeatOne}>1</Text>
            ) : null}
          </TouchableOpacity>
        </View>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            onPress={() => setShowSleepModal(true)}
            style={styles.bottomBtn}
          >
            <Ionicons
              name={sleepActive ? "moon" : "moon-outline"}
              size={18}
              color={sleepActive ? COLORS.accent : "rgba(255,255,255,0.7)"}
            />
            <Text
              style={[
                styles.bottomBtnText,
                sleepActive && { color: COLORS.accent },
              ]}
            >
              {sleepEndOfSong
                ? "EOS"
                : sleepActive
                ? formatTime(sleepRemainingSec)
                : "Sleep"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity onPress={handleShare} style={styles.bottomBtn}>
            <Ionicons
              name="share-social-outline"
              size={18}
              color="rgba(255,255,255,0.7)"
            />
            <Text style={styles.bottomBtnText}>Share</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => setShowQueueModal(true)}
            style={styles.bottomBtn}
          >
            <Ionicons name="list" size={19} color="rgba(255,255,255,0.7)" />
            <Text style={styles.bottomBtnText}>Queue ({upcoming.length})</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      {/* Sleep Timer Modal */}
      <Modal
        transparent
        visible={showSleepModal}
        animationType="fade"
        onRequestClose={() => setShowSleepModal(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowSleepModal(false)}
          style={styles.modalBackdrop}
        >
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Sleep Timer</Text>
            {SLEEP_OPTIONS.map((mins) => (
              <TouchableOpacity
                key={mins}
                onPress={() => {
                  setSleepTimer(mins);
                  setShowSleepModal(false);
                }}
                style={styles.modalOption}
              >
                <Text style={styles.modalOptionText}>{mins} minutes</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              onPress={() => {
                setSleepAfterSong();
                setShowSleepModal(false);
              }}
              style={styles.modalOption}
            >
              <Text
                style={[
                  styles.modalOptionText,
                  sleepEndOfSong && { color: COLORS.accent },
                ]}
              >
                End of this song
              </Text>
            </TouchableOpacity>
            {sleepActive && (
              <TouchableOpacity
                onPress={() => {
                  clearSleepTimer();
                  setShowSleepModal(false);
                }}
                style={styles.modalOption}
              >
                <Text style={[styles.modalOptionText, { color: COLORS.danger }]}>
                  Turn off timer
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Queue Modal */}
      <Modal
        transparent
        visible={showQueueModal}
        animationType="slide"
        onRequestClose={() => setShowQueueModal(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowQueueModal(false)}
          style={styles.modalBackdrop}
        >
          <View
            style={[styles.modalSheet, { maxHeight: "65%" }]}
            onStartShouldSetResponder={() => true}
          >
            <View style={styles.queueHeader}>
              <Text style={[styles.modalTitle, { marginBottom: 0 }]}>
                Up Next ({upcoming.length})
              </Text>
              {upcoming.length > 0 && (
                <TouchableOpacity onPress={clearUpcoming}>
                  <Text style={{ color: COLORS.muted, fontSize: 13 }}>
                    Clear
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {upcoming.length === 0 ? (
                <Text style={styles.queueEmpty}>
                  Tap + on any song to play it next.
                </Text>
              ) : (
                upcoming.map(({ song, index }, pos) => (
                  <TouchableOpacity
                    key={`${song._id}-${index}`}
                    onPress={() => playAtIndex(index)}
                    style={styles.queueRow}
                  >
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={styles.queueTitle}>
                        {song.title}
                      </Text>
                      <Text numberOfLines={1} style={styles.queueArtist}>
                        {song.artist}
                      </Text>
                    </View>
                    <TouchableOpacity
                      disabled={pos === 0}
                      onPress={() => moveQueueItem(index, index - 1)}
                    >
                      <Ionicons
                        name="arrow-up"
                        size={18}
                        color={pos === 0 ? "rgba(255,255,255,0.15)" : "#fff"}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={pos === upcoming.length - 1}
                      onPress={() => moveQueueItem(index, index + 1)}
                    >
                      <Ionicons
                        name="arrow-down"
                        size={18}
                        color={
                          pos === upcoming.length - 1
                            ? "rgba(255,255,255,0.15)"
                            : "#fff"
                        }
                      />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => removeFromQueue(index)}>
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color={COLORS.danger}
                      />
                    </TouchableOpacity>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  bg: { flex: 1 },
  safe: { flex: 1, paddingHorizontal: 24, justifyContent: "space-between" },
  empty: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
  },
  headerBtn: { width: 40, height: 40, justifyContent: "center" },
  playingLabel: {
    color: "rgba(255,255,255,0.6)",
    fontSize: 10,
    letterSpacing: 1.8,
    fontWeight: "600",
  },
  albumText: { color: "#fff", fontSize: 13, fontWeight: "700", marginTop: 2 },
  artContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 12,
  },
  artBox: {
    width: ART_SIZE,
    height: ART_SIZE,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
    elevation: 18,
    shadowColor: "#000",
    shadowOpacity: 0.55,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
  },
  art: { width: "100%", height: "100%" },
  lyricsScroll: { flex: 1, marginVertical: 12 },
  lyricsContent: { paddingVertical: 20, gap: 16 },
  noLyrics: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 10,
  },
  noLyricsText: { color: "rgba(255,255,255,0.45)", fontSize: 14 },
  lyricLine: {
    fontSize: 20,
    fontWeight: "800",
    lineHeight: 30,
    color: "rgba(255,255,255,0.9)",
  },
  lyricLineActive: { fontSize: 24, color: "#ffffff" },
  lyricLinePast: { color: "rgba(255,255,255,0.42)" },
  lyricLineFuture: { color: "rgba(255,255,255,0.28)" },
  metaRow: { flexDirection: "row", alignItems: "center", marginTop: 6 },
  title: { color: "#fff", fontSize: 22, fontWeight: "800" },
  artist: { color: "rgba(255,255,255,0.7)", fontSize: 15, marginTop: 3 },
  sliderWrap: { marginTop: 12 },
  timeRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 2,
  },
  timeText: { color: "rgba(255,255,255,0.6)", fontSize: 12 },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 12,
  },
  playCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  repeatWrap: { position: "relative" },
  repeatOne: {
    position: "absolute",
    top: -5,
    right: -6,
    fontSize: 10,
    fontWeight: "800",
    color: COLORS.accent,
  },
  bottomBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
    paddingTop: 8,
  },
  bottomBtn: { flexDirection: "row", alignItems: "center", gap: 6 },
  bottomBtnText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontWeight: "600",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#1b1b1b",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  modalTitle: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 10,
    textAlign: "center",
  },
  modalOption: {
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
  },
  modalOptionText: { color: "#fff", fontSize: 15, textAlign: "center" },
  queueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  queueEmpty: {
    color: COLORS.muted,
    textAlign: "center",
    paddingVertical: 24,
    fontSize: 13,
  },
  queueRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    gap: 12,
  },
  queueTitle: { color: "#fff", fontSize: 14, fontWeight: "600" },
  queueArtist: { color: COLORS.muted, fontSize: 12, marginTop: 1 },
});

export default NowPlayingScreen;