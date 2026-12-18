import { useNavigate } from "react-router-dom";
import { Play, Pause, Heart, Disc3 } from "lucide-react";
import { usePlayer } from "../context/PlayerContext";
import { useAuth } from "../context/AuthContext";
import { formatTime } from "../utils/helpers";

const SongCard = ({ song, list }) => {
  const navigate = useNavigate();
  const { currentSong, isPlaying, playSong } = usePlayer();
  const { isLiked, toggleLike } = useAuth();

  const isCurrent = currentSong?._id === song._id;
  const isThisPlaying = isCurrent && isPlaying;
  const liked = isLiked(song._id);

  const handleLike = async (e) => {
    e.stopPropagation();
    const res = await toggleLike(song._id);
    if (res?.requiresAuth) navigate("/login");
  };

  return (
    <div
      onClick={() => playSong(song, list)}
      className={`group rounded-2xl p-3.5 transition-all duration-300 cursor-pointer border ${
        isCurrent
          ? "bg-[#222222] border-emerald-400/30 shadow-lg"
          : "bg-[#181818]/90 border-white/5 hover:bg-[#242424] hover:border-white/10"
      }`}
    >
      {/* Cover Art */}
      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#242424] mb-3 shadow-md flex items-center justify-center">
        {song.coverUrl ? (
          <img
            src={song.coverUrl}
            alt={song.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <Disc3 className="h-12 w-12 text-white/25" />
        )}

        {/* Floating Play/Pause Button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            playSong(song, list);
          }}
          className={`absolute right-2.5 bottom-2.5 h-11 w-11 rounded-full bg-emerald-400 text-black flex items-center justify-center shadow-xl transition-all duration-200 hover:scale-105 cursor-pointer ${
            isCurrent
              ? "opacity-100 translate-y-0"
              : "opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0"
          }`}
        >
          {isThisPlaying ? (
            <Pause size={20} fill="currentColor" />
          ) : (
            <Play size={20} fill="currentColor" className="ml-0.5" />
          )}
        </button>
      </div>

      {/* Info */}
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3
            className={`text-sm font-semibold truncate ${
              isCurrent ? "text-emerald-400" : "text-white"
            }`}
          >
            {song.title}
          </h3>
          <p className="text-xs text-[#a7a7a7] truncate mt-0.5">
            {song.artist}
          </p>
        </div>

        <button
          onClick={handleLike}
          title={liked ? "Unlike" : "Like"}
          className="p-1 text-[#a7a7a7] hover:text-white transition shrink-0 cursor-pointer"
        >
          <Heart
            size={15}
            className={liked ? "fill-emerald-400 text-emerald-400" : ""}
          />
        </button>
      </div>

      {/* Subtle meta line */}
      <div className="flex items-center justify-between text-[11px] text-white/35 mt-2">
        <span className="truncate">{song.genre || "Music"}</span>
        <span className="tabular-nums">{formatTime(song.duration)}</span>
      </div>
    </div>
  );
};

export default SongCard;