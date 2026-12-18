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
} from "lucide-react";
import { usePlayer } from "../context/PlayerContext";
import { useAuth } from "../context/AuthContext";
import { formatTime, getAccentColor } from "../utils/helpers";

const PlayerBar = () => {
  const navigate = useNavigate();
  const { isLiked, toggleLike } = useAuth();
  const {
    currentSong,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    shuffle,
    repeatMode,
    togglePlay,
    nextSong,
    prevSong,
    seekTo,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
  } = usePlayer();

  const effectiveDuration = duration || currentSong?.duration || 0;
  const progressPercent =
    effectiveDuration > 0 ? (currentTime / effectiveDuration) * 100 : 0;
  const volumePercent = isMuted ? 0 : volume * 100;

  const handleLikeClick = async () => {
    if (!currentSong) return;
    const res = await toggleLike(currentSong._id);
    if (res?.requiresAuth) navigate("/login");
  };

  return (
    <footer
      className="h-[84px] shrink-0 bg-[#121212]/95 backdrop-blur-xl border-t border-white/10 px-4 md:px-6 flex items-center justify-between gap-4 relative z-30"
      style={{
        backgroundImage: currentSong
          ? `linear-gradient(90deg, ${getAccentColor(currentSong._id)} 0%, rgba(18,18,18,0.92) 32%, rgba(18,18,18,0.98) 100%)`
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
              <p className="text-xs font-medium text-white/50">KAZEON Player</p>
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

      {/* Right: Volume */}
      <div className="hidden md:flex items-center justify-end gap-2.5 w-[30%]">
        <button
          onClick={toggleMute}
          title={isMuted ? "Unmute" : "Mute"}
          className="text-[#a7a7a7] hover:text-white transition cursor-pointer"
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
          className="kz-slider w-24"
          style={{
            background: `linear-gradient(to right, #ffffff ${volumePercent}%, rgba(255,255,255,0.2) ${volumePercent}%)`,
          }}
        />
      </div>
    </footer>
  );
};

export default PlayerBar;