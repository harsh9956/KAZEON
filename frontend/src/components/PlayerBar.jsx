import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Repeat1,
  Volume2,
  Volume1,
  VolumeX,
  Heart,
  Disc3,
  Mic2,
  Moon,
  ListMusic,
  Sparkles,
} from "lucide-react";
import { usePlayer } from "../context/PlayerContext";
import { useAuth } from "../context/AuthContext";
import { formatTime } from "../utils/helpers";
import { useCoverColor } from "../utils/color";
import LyricsPanel from "./LyricsPanel";
import QueuePanel from "./QueuePanel";

const SLEEP_OPTIONS = [15, 30, 45, 60];
const SPEED_OPTIONS = [0.75, 0.85, 1, 1.25, 1.5];

const PlayerBar = () => {
  const navigate = useNavigate();
  const { isLiked, toggleLike } = useAuth();
  const [showLyrics, setShowLyrics] = useState(false);
  const [showQueue, setShowQueue] = useState(false);
  const [showSleepMenu, setShowSleepMenu] = useState(false);
  const [showFxMenu, setShowFxMenu] = useState(false);

  const {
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
    togglePlay,
    nextSong,
    prevSong,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();

  const accent = useCoverColor(currentSong);
  const effectiveDuration = duration || currentSong?.duration || 0;
  const progressPercent =
    effectiveDuration > 0 ? (currentTime / effectiveDuration) * 100 : 0;
  const volumePercent = isMuted ? 0 : volume * 100;
  const sleepActive = Boolean(sleepEndsAt || sleepEndOfSong);
  const fxActive = playbackRate !== 1 || reverbEnabled;

  const handleLikeClick = async () => {
    if (!currentSong) return;
    const res = await toggleLike(currentSong._id);
    if (res?.requiresAuth) navigate("/login");
  };

  return (
    <>
      <footer
        className="h-[84px] shrink-0 bg-[#121212]/95 backdrop-blur-xl border-t border-white/10 px-4 md:px-6 flex items-center justify-between gap-4 relative z-30 transition-all duration-700"
        style={{
          backgroundImage: currentSong
            ? `linear-gradient(90deg, ${accent} 0%, rgba(18,18,18,0.92) 34%, rgba(18,18,18,0.98) 100%)`
            : undefined,
        }}
      >
        {/* Left: Song info */}
        <div className="flex items-center gap-3 min-w-0 w-[30%]">
          {currentSong ? (
            <>
              <div className="h-12 w-12 rounded-lg overflow-hidden bg-[#242424] shrink-0 flex items-center justify-center shadow-md">
                {currentSong.coverUrl ? (
                  <img
                    src={currentSong.coverUrl}
                    alt={currentSong.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Disc3 className="h-6 w-6 text-white/40" />
                )}
              </div>

              <div className="min-w-0">
                <p className="text-sm font-medium text-white truncate">
                  {currentSong.title}
                </p>
                <p className="text-xs text-[#a7a7a7] truncate">
                  {currentSong.artist}
                </p>
              </div>

              <button
                onClick={handleLikeClick}
                title="Like song"
                className="ml-2 p-1.5 text-[#a7a7a7] hover:text-white transition cursor-pointer hidden sm:block"
              >
                <Heart
                  size={18}
                  className={
                    isLiked(currentSong._id)
                      ? "fill-emerald-400 text-emerald-400"
                      : ""
                  }
                />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3 text-white/35">
              <div className="h-12 w-12 rounded-lg bg-[#1c1c1c] border border-white/5 flex items-center justify-center shrink-0">
                <Disc3 className="h-5 w-5" />
              </div>
              <div className="hidden sm:block">
                <p className="text-xs font-medium text-white/50">
                  KAZEON Player
                </p>
                <p className="text-[11px] text-white/30">
                  Select a song to play
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Center: Controls & Seekbar */}
        <div className="flex flex-col items-center gap-1.5 w-[40%] max-w-xl">
          <div className="flex items-center gap-4">
            <button
              onClick={toggleShuffle}
              title="Shuffle"
              className={`transition cursor-pointer hidden sm:block ${
                shuffle ? "text-emerald-400" : "text-[#a7a7a7] hover:text-white"
              }`}
            >
              <Shuffle size={17} />
            </button>

            <button
              onClick={prevSong}
              disabled={!currentSong}
              title="Previous"
              className="text-[#a7a7a7] hover:text-white disabled:opacity-30 transition cursor-pointer"
            >
              <SkipBack size={20} fill="currentColor" />
            </button>

            <button
              onClick={togglePlay}
              disabled={!currentSong}
              title={isPlaying ? "Pause" : "Play"}
              className="h-9 w-9 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 active:scale-95 transition disabled:opacity-30 cursor-pointer"
            >
              {isPlaying ? (
                <Pause size={18} fill="currentColor" />
              ) : (
                <Play size={18} fill="currentColor" className="ml-0.5" />
              )}
            </button>

            <button
              onClick={nextSong}
              disabled={!currentSong}
              title="Next"
              className="text-[#a7a7a7] hover:text-white disabled:opacity-30 transition cursor-pointer"
            >
              <SkipForward size={20} fill="currentColor" />
            </button>

            <button
              onClick={cycleRepeat}
              title={`Repeat: ${repeatMode}`}
              className={`transition cursor-pointer hidden sm:block ${
                repeatMode !== "off"
                  ? "text-emerald-400"
                  : "text-[#a7a7a7] hover:text-white"
              }`}
            >
              {repeatMode === "one" ? (
                <Repeat1 size={17} />
              ) : (
                <Repeat size={17} />
              )}
            </button>
          </div>

          <div className="w-full flex items-center gap-2">
            <span className="text-[11px] text-[#a7a7a7] w-9 text-right tabular-nums">
              {formatTime(currentTime)}
            </span>

            <input
              type="range"
              min={0}
              max={effectiveDuration || 100}
              step={0.1}
              value={Math.min(currentTime, effectiveDuration || 100)}
              disabled={!currentSong}
              onChange={(e) => seekTo(parseFloat(e.target.value))}
              className="kz-slider w-full disabled:opacity-30"
              style={{
                background: `linear-gradient(to right, #ffffff ${progressPercent}%, rgba(255,255,255,0.2) ${progressPercent}%)`,
              }}
            />

            <span className="text-[11px] text-[#a7a7a7] w-9 tabular-nums">
              {formatTime(effectiveDuration)}
            </span>
          </div>
        </div>

        {/* Right: FX + Lyrics + Queue + Sleep + Volume */}
        <div className="flex items-center justify-end gap-1 w-[30%] relative">
          {/* Audio FX (Slowed + Reverb + Speed) */}
          <div className="relative">
            <button
              onClick={() => {
                setShowSleepMenu(false);
                setShowFxMenu((v) => !v);
              }}
              disabled={!currentSong}
              title="Slowed + Reverb & Speed"
              className={`p-1.5 transition cursor-pointer disabled:opacity-30 ${
                fxActive
                  ? "text-violet-400"
                  : "text-[#a7a7a7] hover:text-white"
              }`}
            >
              <Sparkles size={17} />
            </button>

            {showFxMenu && (
              <div className="absolute right-0 bottom-11 w-56 rounded-2xl bg-[#1e1e1e] border border-white/10 shadow-2xl p-3 z-50 space-y-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-white/40">
                  Vibe FX
                </p>

                <button
                  onClick={toggleSlowedReverbPreset}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-semibold border transition cursor-pointer ${
                    playbackRate === 0.85 && reverbEnabled
                      ? "bg-violet-500/20 border-violet-400/50 text-violet-200"
                      : "bg-white/5 border-white/10 text-white hover:bg-white/10"
                  }`}
                >
                  ✨ Slowed + Reverb
                </button>

                <div>
                  <p className="text-[11px] text-[#a7a7a7] mb-1.5">
                    Speed ({playbackRate}x)
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {SPEED_OPTIONS.map((rate) => (
                      <button
                        key={rate}
                        onClick={() => setPlaybackRate(rate)}
                        className={`px-2 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition ${
                          playbackRate === rate
                            ? "bg-white text-black"
                            : "bg-white/10 text-white/80 hover:bg-white/20"
                        }`}
                      >
                        {rate}x
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between text-xs text-white/80 cursor-pointer pt-1">
                  <span>Hall Reverb</span>
                  <input
                    type="checkbox"
                    checked={reverbEnabled}
                    onChange={toggleReverb}
                    className="accent-violet-400"
                  />
                </label>
              </div>
            )}
          </div>

          <button
            onClick={() => {
              setShowQueue(false);
              setShowLyrics((v) => !v);
            }}
            disabled={!currentSong}
            title="Lyrics"
            className={`p-1.5 transition cursor-pointer disabled:opacity-30 ${
              showLyrics
                ? "text-emerald-400"
                : "text-[#a7a7a7] hover:text-white"
            }`}
          >
            <Mic2 size={17} />
          </button>

          <button
            onClick={() => {
              setShowLyrics(false);
              setShowQueue((v) => !v);
            }}
            title="Up Next Queue"
            className={`p-1.5 transition cursor-pointer ${
              showQueue
                ? "text-emerald-400"
                : "text-[#a7a7a7] hover:text-white"
            }`}
          >
            <ListMusic size={18} />
          </button>

          <div className="relative">
            <button
              onClick={() => {
                setShowFxMenu(false);
                setShowSleepMenu((v) => !v);
              }}
              title="Sleep timer"
              className={`flex items-center gap-1 p-1.5 transition cursor-pointer ${
                sleepActive
                  ? "text-emerald-400"
                  : "text-[#a7a7a7] hover:text-white"
              }`}
            >
              <Moon size={17} />
              {sleepActive && (
                <span className="text-[10px] font-semibold tabular-nums hidden sm:inline">
                  {sleepEndOfSong ? "EOS" : formatTime(sleepRemainingSec)}
                </span>
              )}
            </button>

            {showSleepMenu && (
              <div className="absolute right-0 bottom-11 w-44 rounded-2xl bg-[#1e1e1e] border border-white/10 shadow-2xl p-1.5 z-50">
                <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/40">
                  Sleep Timer
                </p>
                {SLEEP_OPTIONS.map((mins) => (
                  <button
                    key={mins}
                    onClick={() => {
                      setSleepTimer(mins);
                      setShowSleepMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs rounded-xl hover:bg-white/10 transition cursor-pointer"
                  >
                    {mins} minutes
                  </button>
                ))}
                <button
                  onClick={() => {
                    setSleepAfterSong();
                    setShowSleepMenu(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs rounded-xl hover:bg-white/10 transition cursor-pointer ${
                    sleepEndOfSong ? "text-emerald-400 font-semibold" : ""
                  }`}
                >
                  End of this song
                </button>
                {sleepActive && (
                  <button
                    onClick={() => {
                      clearSleepTimer();
                      setShowSleepMenu(false);
                    }}
                    className="w-full text-left px-3 py-2 text-xs rounded-xl text-red-300 hover:bg-red-500/10 transition cursor-pointer mt-0.5"
                  >
                    Turn off timer
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            onClick={toggleMute}
            title={isMuted ? "Unmute" : "Mute"}
            className="hidden md:block text-[#a7a7a7] hover:text-white transition cursor-pointer"
          >
            {isMuted || volume === 0 ? (
              <VolumeX size={18} />
            ) : volume < 0.5 ? (
              <Volume1 size={18} />
            ) : (
              <Volume2 size={18} />
            )}
          </button>

          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={isMuted ? 0 : volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="kz-slider w-20 hidden md:block"
            style={{
              background: `linear-gradient(to right, #ffffff ${volumePercent}%, rgba(255,255,255,0.2) ${volumePercent}%)`,
            }}
          />
        </div>
      </footer>

      <LyricsPanel open={showLyrics} onClose={() => setShowLyrics(false)} />
      <QueuePanel open={showQueue} onClose={() => setShowQueue(false)} />
    </>
  );
};

export default PlayerBar;