import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  useAudioPlayer,
  useAudioPlayerStatus,
  setAudioModeAsync,
} from "expo-audio";
import api from "../api/axios";
import { useAuth } from "./AuthContext";
import { getLocalAudioUri } from "../utils/offline";

const PlayerContext = createContext(null);

export const PlayerProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const player = useAudioPlayer(null);
  const status = useAudioPlayerStatus(player);

  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState("off");

  const [sleepEndsAt, setSleepEndsAt] = useState(null);
  const [sleepEndOfSong, setSleepEndOfSong] = useState(false);
  const [sleepRemainingSec, setSleepRemainingSec] = useState(0);

  const lastRecordedIdRef = useRef(null);
  const handledFinishRef = useRef(false);
  const lockTimerRef = useRef(null);

  const currentSong =
    currentIndex >= 0 && currentIndex < queue.length
      ? queue[currentIndex]
      : null;

  const clearSleepTimer = useCallback(() => {
    setSleepEndsAt(null);
    setSleepEndOfSong(false);
    setSleepRemainingSec(0);
  }, []);

  const setSleepTimer = useCallback((minutes) => {
    setSleepEndOfSong(false);
    setSleepEndsAt(Date.now() + minutes * 60 * 1000);
    setSleepRemainingSec(minutes * 60);
  }, []);

  const setSleepAfterSong = useCallback(() => {
    setSleepEndsAt(null);
    setSleepRemainingSec(0);
    setSleepEndOfSong(true);
  }, []);

  // Stop playback, hide lock-screen controls & dismiss Mini Player (× button)
  const stopAndClear = useCallback(() => {
    if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
    try {
      player.pause();
      player.setActiveForLockScreen(false);
    } catch {
      // ignore
    }
    setQueue([]);
    setCurrentIndex(-1);
    lastRecordedIdRef.current = null;
    clearSleepTimer();
  }, [player, clearSleepTimer]);

  useEffect(() => {
    if (!sleepEndsAt) return;
    const interval = setInterval(() => {
      const remaining = Math.ceil((sleepEndsAt - Date.now()) / 1000);
      if (remaining <= 0) {
        try {
          player.pause();
        } catch {
          // ignore
        }
        clearSleepTimer();
      } else {
        setSleepRemainingSec(remaining);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [sleepEndsAt, player, clearSleepTimer]);

  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: "doNotMix",
    }).catch(() => {});
  }, []);

  const updateLockScreen = useCallback(
    (song) => {
      if (lockTimerRef.current) clearTimeout(lockTimerRef.current);
      lockTimerRef.current = setTimeout(() => {
        try {
          if (song) {
            player.setActiveForLockScreen(
              true,
              {
                title: song.title,
                artist: song.artist,
                albumTitle: song.album || "KAZEON",
                artworkUrl: song.coverUrl || undefined,
              },
              {
                showSeekForward: true,
                showSeekBackward: true,
              }
            );
          } else {
            player.setActiveForLockScreen(false);
          }
        } catch {
          // ignore in Expo Go
        }
      }, 250);
    },
    [player]
  );

  const recordPlay = useCallback(
    (songId) => {
      if (!songId || !isAuthenticated) return;
      api.post(`/songs/${songId}/play`).catch(() => {});
      api.post(`/users/recent/${songId}`).catch(() => {});
    },
    [isAuthenticated]
  );

  useEffect(() => {
    if (!isAuthenticated) {
      stopAndClear();
    }
  }, [isAuthenticated, stopAndClear]);

  useEffect(() => {
    if (!currentSong) return;
    let cancelled = false;
    handledFinishRef.current = false;

    const startPlayback = async () => {
      const localUri =
        currentSong.localAudioUri || (await getLocalAudioUri(currentSong._id));
      const uri = localUri || currentSong.audioUrl;
      if (cancelled || !uri) return;

      try {
        player.replace({ uri });
        player.play();
        updateLockScreen(currentSong);
      } catch (err) {
        console.error("Audio play error:", err);
      }

      if (lastRecordedIdRef.current !== currentSong._id) {
        lastRecordedIdRef.current = currentSong._id;
        recordPlay(currentSong._id);
      }
    };

    startPlayback();
    return () => {
      cancelled = true;
    };
  }, [currentSong, player, updateLockScreen, recordPlay]);

  const playSong = useCallback(
    (song, list = null) => {
      if (!song || (!song.audioUrl && !song.localAudioUri) || !isAuthenticated)
        return;

      if (currentSong && currentSong._id === song._id) {
        if (status.playing) {
          player.pause();
        } else {
          player.play();
          updateLockScreen(song);
        }
        return;
      }

      if (Array.isArray(list) && list.length > 0) {
        const idx = list.findIndex((s) => s._id === song._id);
        setQueue(list);
        setCurrentIndex(idx >= 0 ? idx : 0);
      } else {
        const existingIdx = queue.findIndex((s) => s._id === song._id);
        if (existingIdx >= 0) {
          setCurrentIndex(existingIdx);
        } else {
          setQueue((prev) => [...prev, song]);
          setCurrentIndex(queue.length);
        }
      }
    },
    [isAuthenticated, currentSong, queue, status.playing, player, updateLockScreen]
  );

  const playNext = useCallback(
    (song) => {
      if (!song || (!song.audioUrl && !song.localAudioUri) || !isAuthenticated)
        return;
      if (queue.length === 0 || currentIndex < 0) {
        setQueue([song]);
        setCurrentIndex(0);
        return;
      }
      setQueue((prev) => {
        const copy = prev.filter((s) => s._id !== song._id);
        const curIdx = copy.findIndex((s) => s._id === currentSong?._id);
        copy.splice(curIdx >= 0 ? curIdx + 1 : currentIndex + 1, 0, song);
        return copy;
      });
    },
    [isAuthenticated, queue.length, currentIndex, currentSong]
  );

  const playAtIndex = useCallback(
    (idx) => {
      if (idx < 0 || idx >= queue.length) return;
      setCurrentIndex(idx);
    },
    [queue.length]
  );

  const removeFromQueue = useCallback(
    (idx) => {
      setQueue((prev) => {
        if (idx < 0 || idx >= prev.length || idx === currentIndex) return prev;
        const next = prev.filter((_, i) => i !== idx);
        if (idx < currentIndex) setCurrentIndex((c) => Math.max(c - 1, 0));
        return next;
      });
    },
    [currentIndex]
  );

  const moveQueueItem = useCallback(
    (fromIdx, toIdx) => {
      setQueue((prev) => {
        if (
          fromIdx < 0 ||
          toIdx < 0 ||
          fromIdx >= prev.length ||
          toIdx >= prev.length ||
          fromIdx === toIdx
        )
          return prev;
        const next = [...prev];
        const [moved] = next.splice(fromIdx, 1);
        next.splice(toIdx, 0, moved);
        if (currentSong) {
          const newCur = next.findIndex((s) => s._id === currentSong._id);
          if (newCur >= 0) setCurrentIndex(newCur);
        }
        return next;
      });
    },
    [currentSong]
  );

  const clearUpcoming = useCallback(() => {
    setQueue((prev) => (currentSong ? [currentSong] : prev));
    setCurrentIndex(currentSong ? 0 : -1);
  }, [currentSong]);

  const togglePlay = useCallback(() => {
    if (!currentSong) return;
    if (status.playing) {
      player.pause();
    } else {
      player.play();
      updateLockScreen(currentSong);
    }
  }, [currentSong, status.playing, player, updateLockScreen]);

  const nextSong = useCallback(() => {
    if (queue.length === 0) return;

    if (shuffle && queue.length > 1) {
      let nextIdx = currentIndex;
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * queue.length);
      }
      setCurrentIndex(nextIdx);
      return;
    }

    if (currentIndex < queue.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (repeatMode === "all") {
      setCurrentIndex(0);
    }
  }, [queue.length, shuffle, currentIndex, repeatMode]);

  const prevSong = useCallback(() => {
    if (queue.length === 0) return;

    if ((status.currentTime || 0) > 3) {
      player.seekTo(0);
      return;
    }

    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    } else if (repeatMode === "all") {
      setCurrentIndex(queue.length - 1);
    } else {
      player.seekTo(0);
    }
  }, [queue.length, currentIndex, repeatMode, status.currentTime, player]);

  const seekTo = useCallback(
    (seconds) => {
      try {
        player.seekTo(seconds);
      } catch {
        // ignore
      }
    },
    [player]
  );

  const toggleShuffle = useCallback(() => setShuffle((prev) => !prev), []);
  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) =>
      prev === "off" ? "all" : prev === "all" ? "one" : "off"
    );
  }, []);

  useEffect(() => {
    if (status.didJustFinish && !handledFinishRef.current) {
      handledFinishRef.current = true;
      if (sleepEndOfSong) {
        try {
          player.pause();
        } catch {
          // ignore
        }
        clearSleepTimer();
        return;
      }

      if (repeatMode === "one") {
        player.seekTo(0);
        player.play();
        setTimeout(() => {
          handledFinishRef.current = false;
        }, 500);
      } else {
        nextSong();
      }
    }
    if (!status.didJustFinish && status.playing) {
      handledFinishRef.current = false;
    }
  }, [
    status.didJustFinish,
    status.playing,
    sleepEndOfSong,
    repeatMode,
    player,
    nextSong,
    clearSleepTimer,
  ]);

  return (
    <PlayerContext.Provider
      value={{
        queue,
        currentIndex,
        currentSong,
        isPlaying: Boolean(status.playing),
        currentTime: status.currentTime || 0,
        duration: status.duration || currentSong?.duration || 0,
        shuffle,
        repeatMode,
        sleepEndsAt,
        sleepEndOfSong,
        sleepRemainingSec,
        setSleepTimer,
        setSleepAfterSong,
        clearSleepTimer,
        stopAndClear,
        playSong,
        playNext,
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
      }}
    >
      {children}
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
};