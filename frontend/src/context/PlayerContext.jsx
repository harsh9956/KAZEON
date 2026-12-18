import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import api from "../api/axios";
import { useAuth } from "./AuthContext";

const PlayerContext = createContext(null);

export const PlayerProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const audioRef = useRef(null);
  const lastRecordedIdRef = useRef(null);

  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState("off"); // "off" | "all" | "one"
  const [volume, setVolumeState] = useState(() => {
    const saved = localStorage.getItem("kazeon_volume");
    return saved !== null ? parseFloat(saved) : 0.8;
  });
  const [isMuted, setIsMuted] = useState(false);

  const currentSong =
    currentIndex >= 0 && currentIndex < queue.length
      ? queue[currentIndex]
      : null;

  // Background tracking: play count + recently played
  const recordPlay = useCallback(
    (songId) => {
      if (!songId) return;
      api.post(`/songs/${songId}/play`).catch(() => {});
      if (isAuthenticated) {
        api.post(`/users/recent/${songId}`).catch(() => {});
      }
    },
    [isAuthenticated]
  );

  // Play a specific song (optionally replacing queue with current list)
  const playSong = useCallback(
    (song, list = null) => {
      if (!song) return;

      // Same song clicked -> toggle play/pause
      if (currentSong && currentSong._id === song._id) {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) {
          audio.play().catch(() => {});
        } else {
          audio.pause();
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

      setCurrentTime(0);
      setIsPlaying(true);
    },
    [currentSong, queue]
  );

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    if (audio.paused) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [currentSong]);

  const nextSong = useCallback(() => {
    if (queue.length === 0) return;

    if (shuffle && queue.length > 1) {
      let nextIdx = currentIndex;
      while (nextIdx === currentIndex) {
        nextIdx = Math.floor(Math.random() * queue.length);
      }
      setCurrentIndex(nextIdx);
      setCurrentTime(0);
      setIsPlaying(true);
      return;
    }

    if (currentIndex < queue.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setCurrentTime(0);
      setIsPlaying(true);
    } else if (repeatMode === "all") {
      setCurrentIndex(0);
      setCurrentTime(0);
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  }, [queue.length, shuffle, currentIndex, repeatMode]);

  const prevSong = useCallback(() => {
    const audio = audioRef.current;
    if (queue.length === 0) return;

    // 3 sec se aage ho to song restart karo (Spotify behavior)
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }

    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
      setCurrentTime(0);
      setIsPlaying(true);
    } else if (repeatMode === "all") {
      setCurrentIndex(queue.length - 1);
      setCurrentTime(0);
      setIsPlaying(true);
    } else if (audio) {
      audio.currentTime = 0;
      setCurrentTime(0);
    }
  }, [queue.length, currentIndex, repeatMode]);

  const seekTo = useCallback((time) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = time;
    setCurrentTime(time);
  }, []);

  const setVolume = useCallback((val) => {
    const clamped = Math.min(Math.max(val, 0), 1);
    setVolumeState(clamped);
    setIsMuted(clamped === 0);
    localStorage.setItem("kazeon_volume", String(clamped));
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const toggleShuffle = useCallback(() => {
    setShuffle((prev) => !prev);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) =>
      prev === "off" ? "all" : prev === "all" ? "one" : "off"
    );
  }, []);

  // Load & play when currentSong changes
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;

    audio.src = currentSong.audioUrl;
    audio.load();
    audio.play().catch(() => {
      setIsPlaying(false);
    });

    if (lastRecordedIdRef.current !== currentSong._id) {
      lastRecordedIdRef.current = currentSong._id;
      recordPlay(currentSong._id);
    }
  }, [currentSong, recordPlay]);

  // Sync volume & mute to <audio>
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  // Spacebar shortcut (Play/Pause)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code !== "Space") return;
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      e.preventDefault();
      togglePlay();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay]);

  // Browser Media Session API (keyboard media keys & lock-screen controls)
  useEffect(() => {
    if (!("mediaSession" in navigator) || !currentSong) return;

    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentSong.title,
      artist: currentSong.artist,
      album: currentSong.album || "KAZEON",
      artwork: currentSong.coverUrl
        ? [{ src: currentSong.coverUrl, sizes: "512x512", type: "image/jpeg" }]
        : [],
    });

    navigator.mediaSession.setActionHandler("play", () => togglePlay());
    navigator.mediaSession.setActionHandler("pause", () => togglePlay());
    navigator.mediaSession.setActionHandler("nexttrack", () => nextSong());
    navigator.mediaSession.setActionHandler("previoustrack", () => prevSong());
    navigator.mediaSession.setActionHandler("seekto", (details) => {
      if (details.seekTime !== undefined) seekTo(details.seekTime);
    });
  }, [currentSong, togglePlay, nextSong, prevSong, seekTo]);

  const handleEnded = () => {
    if (repeatMode === "one") {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
      return;
    }
    nextSong();
  };

  return (
    <PlayerContext.Provider
      value={{
        queue,
        currentSong,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        shuffle,
        repeatMode,
        playSong,
        togglePlay,
        nextSong,
        prevSong,
        seekTo,
        setVolume,
        toggleMute,
        toggleShuffle,
        cycleRepeat,
      }}
    >
      {children}

      {/* Single Persistent Audio Element */}
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
        onEnded={handleEnded}
      />
    </PlayerContext.Provider>
  );
};

export const usePlayer = () => {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
};