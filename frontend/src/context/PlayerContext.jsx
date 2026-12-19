import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "./AuthContext";

const PlayerContext = createContext(null);

// Synthetic stereo hall reverb impulse response
const createReverbImpulse = (audioCtx, duration = 2.6, decay = 2.4) => {
  const rate = audioCtx.sampleRate;
  const length = rate * duration;
  const impulse = audioCtx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      channelData[i] =
        (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return impulse;
};

export const PlayerProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const audioRef = useRef(null);
  const lastRecordedIdRef = useRef(null);

  // Web Audio graph refs for Reverb
  const audioCtxRef = useRef(null);
  const dryGainRef = useRef(null);
  const wetGainRef = useRef(null);

  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState("off");
  const [volume, setVolumeState] = useState(() => {
    const saved = localStorage.getItem("kazeon_volume");
    return saved !== null ? parseFloat(saved) : 0.8;
  });
  const [isMuted, setIsMuted] = useState(false);

  // Audio FX state (Speed + Reverb)
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [reverbEnabled, setReverbEnabled] = useState(false);

  // Sleep Timer state
  const [sleepEndsAt, setSleepEndsAt] = useState(null);
  const [sleepEndOfSong, setSleepEndOfSong] = useState(false);
  const [sleepRemainingSec, setSleepRemainingSec] = useState(0);

  const currentSong =
    currentIndex >= 0 && currentIndex < queue.length
      ? queue[currentIndex]
      : null;

  // Initialize Web Audio graph lazily on first Reverb use
  const ensureAudioGraph = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || audioCtxRef.current) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audio);
      const convolver = ctx.createConvolver();
      convolver.buffer = createReverbImpulse(ctx);

      const dryGain = ctx.createGain();
      const wetGain = ctx.createGain();
      dryGain.gain.value = 1;
      wetGain.gain.value = 0;

      source.connect(dryGain);
      dryGain.connect(ctx.destination);

      source.connect(convolver);
      convolver.connect(wetGain);
      wetGain.connect(ctx.destination);

      audioCtxRef.current = ctx;
      dryGainRef.current = dryGain;
      wetGainRef.current = wetGain;
    } catch {
      // Fallback safely if browser blocks Web Audio
    }
  }, []);

  // Apply playbackRate & pitch shift for authentic Slowed feel
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
    // Deep warm pitch when slowed
    if ("preservesPitch" in audio) audio.preservesPitch = playbackRate === 1;
    if ("mozPreservesPitch" in audio)
      audio.mozPreservesPitch = playbackRate === 1;
    if ("webkitPreservesPitch" in audio)
      audio.webkitPreservesPitch = playbackRate === 1;
  }, [playbackRate, currentSong]);

  // Apply Reverb wet/dry mix
  useEffect(() => {
    if (reverbEnabled) ensureAudioGraph();
    const ctx = audioCtxRef.current;
    if (ctx && ctx.state === "suspended" && isPlaying) {
      ctx.resume().catch(() => {});
    }
    if (dryGainRef.current && wetGainRef.current) {
      dryGainRef.current.gain.value = reverbEnabled ? 0.72 : 1;
      wetGainRef.current.gain.value = reverbEnabled ? 0.55 : 0;
    }
  }, [reverbEnabled, ensureAudioGraph, isPlaying]);

  const setPlaybackRate = useCallback((rate) => {
    setPlaybackRateState(rate);
  }, []);

  const toggleReverb = useCallback(() => {
    ensureAudioGraph();
    setReverbEnabled((prev) => !prev);
  }, [ensureAudioGraph]);

  const toggleSlowedReverbPreset = useCallback(() => {
    const alreadyOn = playbackRate === 0.85 && reverbEnabled;
    if (alreadyOn) {
      setPlaybackRateState(1);
      setReverbEnabled(false);
    } else {
      ensureAudioGraph();
      setPlaybackRateState(0.85);
      setReverbEnabled(true);
    }
  }, [playbackRate, reverbEnabled, ensureAudioGraph]);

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

  useEffect(() => {
    if (!sleepEndsAt) return;
    const interval = setInterval(() => {
      const remaining = Math.ceil((sleepEndsAt - Date.now()) / 1000);
      if (remaining <= 0) {
        audioRef.current?.pause();
        setIsPlaying(false);
        clearSleepTimer();
      } else {
        setSleepRemainingSec(remaining);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [sleepEndsAt, clearSleepTimer]);

  useEffect(() => {
    if (!isAuthenticated) {
      const audio = audioRef.current;
      if (audio) {
        audio.pause();
        audio.src = "";
      }
      setQueue([]);
      setCurrentIndex(-1);
      setIsPlaying(false);
      setCurrentTime(0);
      setDuration(0);
      lastRecordedIdRef.current = null;
      clearSleepTimer();
    }
  }, [isAuthenticated, clearSleepTimer]);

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

  const playSong = useCallback(
    (song, list = null) => {
      if (!song) return;

      if (!isAuthenticated) {
        navigate("/login", {
          state: { message: "Sign in to start playing music on KAZEON." },
        });
        return;
      }

      if (currentSong && currentSong._id === song._id) {
        const audio = audioRef.current;
        if (!audio) return;
        if (audio.paused) audio.play().catch(() => {});
        else audio.pause();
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
    [isAuthenticated, navigate, currentSong, queue]
  );

  const playNext = useCallback(
    (song) => {
      if (!song) return;
      if (!isAuthenticated) {
        navigate("/login", {
          state: { message: "Sign in to start playing music on KAZEON." },
        });
        return;
      }
      if (queue.length === 0 || currentIndex < 0) {
        setQueue([song]);
        setCurrentIndex(0);
        setCurrentTime(0);
        setIsPlaying(true);
        return;
      }
      setQueue((prev) => {
        const copy = prev.filter((s) => s._id !== song._id);
        const curIdx = copy.findIndex((s) => s._id === currentSong?._id);
        copy.splice(curIdx >= 0 ? curIdx + 1 : currentIndex + 1, 0, song);
        return copy;
      });
    },
    [isAuthenticated, navigate, queue.length, currentIndex, currentSong]
  );

  const addToQueue = useCallback(
    (song) => {
      if (!song) return;
      if (!isAuthenticated) {
        navigate("/login", {
          state: { message: "Sign in to start playing music on KAZEON." },
        });
        return;
      }
      if (queue.length === 0 || currentIndex < 0) {
        setQueue([song]);
        setCurrentIndex(0);
        setCurrentTime(0);
        setIsPlaying(true);
        return;
      }
      setQueue((prev) =>
        prev.some((s) => s._id === song._id) ? prev : [...prev, song]
      );
    },
    [isAuthenticated, navigate, queue.length, currentIndex]
  );

  const playAtIndex = useCallback(
    (idx) => {
      if (idx < 0 || idx >= queue.length) return;
      setCurrentIndex(idx);
      setCurrentTime(0);
      setIsPlaying(true);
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
    const audio = audioRef.current;
    if (!audio || !currentSong) return;
    if (audio.paused) audio.play().catch(() => {});
    else audio.pause();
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

  const toggleMute = useCallback(() => setIsMuted((prev) => !prev), []);
  const toggleShuffle = useCallback(() => setShuffle((prev) => !prev), []);
  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) =>
      prev === "off" ? "all" : prev === "all" ? "one" : "off"
    );
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentSong) return;

    audio.src = currentSong.audioUrl;
    audio.load();
    audio.play().catch(() => setIsPlaying(false));

    if (lastRecordedIdRef.current !== currentSong._id) {
      lastRecordedIdRef.current = currentSong._id;
      recordPlay(currentSong._id);
    }
  }, [currentSong, recordPlay]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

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
    if (sleepEndOfSong) {
      setIsPlaying(false);
      clearSleepTimer();
      return;
    }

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
        currentIndex,
        currentSong,
        isPlaying,
        currentTime,
        duration,
        volume,
        isMuted,
        shuffle,
        repeatMode,
        playbackRate,
        reverbEnabled,
        setPlaybackRate,
        toggleReverb,
        toggleSlowedReverbPreset,
        sleepEndsAt,
        sleepEndOfSong,
        sleepRemainingSec,
        setSleepTimer,
        setSleepAfterSong,
        clearSleepTimer,
        playSong,
        playNext,
        addToQueue,
        playAtIndex,
        removeFromQueue,
        moveQueueItem,
        clearUpcoming,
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

      <audio
        ref={audioRef}
        crossOrigin="anonymous"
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