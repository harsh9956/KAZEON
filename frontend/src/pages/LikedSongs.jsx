import { useEffect, useState } from "react";
import { Heart, Play, Pause, Disc3 } from "lucide-react";
import api from "../api/axios";
import { usePlayer } from "../context/PlayerContext";
import { useAuth } from "../context/AuthContext";
import { formatTime } from "../utils/helpers";

const LikedSongs = () => {
  const { currentSong, isPlaying, playSong } = usePlayer();
  const { toggleLike } = useAuth();
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLiked = async () => {
      try {
        const { data } = await api.get("/users/likes");
        setSongs(data.songs || []);
      } catch (err) {
        console.error("Liked songs error:", err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchLiked();
  }, []);

  const handleUnlike = async (e, songId) => {
    e.stopPropagation();
    await toggleLike(songId);
    setSongs((prev) => prev.filter((s) => s._id !== songId));
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse max-w-5xl mx-auto">
        <div className="h-40 rounded-3xl bg-white/5" />
        <div className="h-14 rounded-xl bg-white/5" />
        <div className="h-14 rounded-xl bg-white/5" />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-violet-600/40 via-[#1b1b1b] to-pink-500/20 p-6 md:p-8 flex flex-col sm:flex-row sm:items-end gap-5">
        <div className="h-28 w-28 rounded-2xl bg-gradient-to-br from-violet-500 to-pink-500 flex items-center justify-center shadow-2xl shrink-0">
          <Heart className="h-12 w-12 text-white fill-white" />
        </div>
        <div className="flex-1">
          <p className="text-xs uppercase tracking-[0.2em] text-white/60">
            Collection
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold mt-1">
            Liked Songs
          </h1>
          <p className="text-sm text-[#a7a7a7] mt-1">{songs.length} songs</p>
        </div>

        {songs.length > 0 && (
          <button
            onClick={() => playSong(songs[0], songs)}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-400 text-black px-6 py-2.5 text-sm font-semibold hover:scale-[1.03] transition cursor-pointer shrink-0"
          >
            <Play size={16} fill="currentColor" />
            Play All
          </button>
        )}
      </div>

      {/* Track List */}
      {songs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#181818]/60 p-12 text-center">
          <p className="text-sm text-white/70">No liked songs yet.</p>
          <p className="text-xs text-[#a7a7a7] mt-1">
            Tap the heart icon on any track to save it here.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-white/5 bg-[#181818]/60 overflow-hidden">
          {songs.map((song, idx) => {
            const isCurrent = currentSong?._id === song._id;
            return (
              <div
                key={song._id}
                onClick={() => playSong(song, songs)}
                className={`group flex items-center gap-4 px-4 py-3 border-b border-white/5 last:border-b-0 cursor-pointer transition ${
                  isCurrent ? "bg-white/10" : "hover:bg-white/5"
                }`}
              >
                <div className="w-6 text-center text-xs text-[#a7a7a7] shrink-0">
                  {isCurrent && isPlaying ? (
                    <Pause size={14} className="mx-auto text-emerald-400" />
                  ) : (
                    <>
                      <span className="group-hover:hidden">{idx + 1}</span>
                      <Play
                        size={14}
                        fill="currentColor"
                        className="hidden group-hover:block mx-auto text-white"
                      />
                    </>
                  )}
                </div>

                <div className="h-10 w-10 rounded-lg overflow-hidden bg-[#242424] shrink-0 flex items-center justify-center">
                  {song.coverUrl ? (
                    <img
                      src={song.coverUrl}
                      alt={song.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Disc3 size={18} className="text-white/30" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-sm font-medium truncate ${
                      isCurrent ? "text-emerald-400" : "text-white"
                    }`}
                  >
                    {song.title}
                  </p>
                  <p className="text-xs text-[#a7a7a7] truncate">
                    {song.artist}
                  </p>
                </div>

                <span className="hidden sm:block text-xs text-white/40 truncate max-w-[140px]">
                  {song.album || "Single"}
                </span>

                <button
                  onClick={(e) => handleUnlike(e, song._id)}
                  title="Remove from Liked Songs"
                  className="p-1.5 text-emerald-400 hover:scale-110 transition cursor-pointer"
                >
                  <Heart size={16} fill="currentColor" />
                </button>

                <span className="text-xs text-[#a7a7a7] w-10 text-right tabular-nums">
                  {formatTime(song.duration)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default LikedSongs;