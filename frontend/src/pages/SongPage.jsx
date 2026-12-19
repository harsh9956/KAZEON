import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  Play,
  Pause,
  Heart,
  Share2,
  Check,
  Disc3,
  ArrowLeft,
  Flame,
} from "lucide-react";
import api from "../api/axios";
import { usePlayer } from "../context/PlayerContext";
import { useAuth } from "../context/AuthContext";
import { formatTime } from "../utils/helpers";
import { useCoverColor } from "../utils/color";

const SongPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentSong, isPlaying, playSong } = usePlayer();
  const { isLiked, toggleLike } = useAuth();

  const [song, setSong] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const loadSong = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get(`/songs/${id}`);
        setSong(data.song);
      } catch (err) {
        setError(err.response?.data?.message || "Song not found");
      } finally {
        setLoading(false);
      }
    };
    loadSong();
  }, [id]);

  const accent = useCoverColor(song);
  const isCurrent = currentSong?._id === song?._id;
  const liked = song ? isLiked(song._id) : false;

  const handleShare = async () => {
    const url = window.location.href;
    const shareText = `Listen to "${song.title}" by ${song.artist} on KAZEON`;

    if (navigator.share) {
      try {
        await navigator.share({ title: song.title, text: shareText, url });
        return;
      } catch {
        // User cancelled or fallback to copy
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert(url);
    }
  };

  const handleLike = async () => {
    const res = await toggleLike(song._id);
    if (res?.requiresAuth) navigate("/login");
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto h-72 rounded-3xl bg-white/5 animate-pulse" />
    );
  }

  if (error || !song) {
    return (
      <div className="max-w-xl mx-auto rounded-2xl border border-white/10 bg-[#181818]/70 p-10 text-center">
        <p className="text-red-300 text-sm">{error || "Song not found"}</p>
        <Link
          to="/"
          className="inline-block mt-4 text-xs text-white/70 hover:text-white"
        >
          ← Back to KAZEON
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs text-[#a7a7a7] hover:text-white cursor-pointer"
      >
        <ArrowLeft size={14} />
        Back
      </button>

      {/* Hero Share Card */}
      <div
        className="rounded-3xl border border-white/10 p-6 md:p-10 flex flex-col sm:flex-row gap-6 sm:items-end shadow-2xl"
        style={{
          background: `linear-gradient(135deg, ${accent} 0%, #161616 70%, #0f0f0f 100%)`,
        }}
      >
        <div className="h-44 w-44 sm:h-52 sm:w-52 rounded-2xl overflow-hidden bg-[#242424] shadow-2xl shrink-0 flex items-center justify-center">
          {song.coverUrl ? (
            <img
              src={song.coverUrl}
              alt={song.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <Disc3 className="h-16 w-16 text-white/30" />
          )}
        </div>

        <div className="flex-1 min-w-0 space-y-3">
          <p className="text-[11px] uppercase tracking-[0.25em] text-white/60 font-semibold">
            {song.genre || "Single"} • KAZEON
          </p>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight break-words">
            {song.title}
          </h1>
          <p className="text-base text-white/80 font-medium">{song.artist}</p>

          <div className="flex flex-wrap items-center gap-3 text-xs text-white/55">
            <span>{song.album || "Single"}</span>
            <span>•</span>
            <span>{formatTime(song.duration)}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Flame size={13} />
              {song.plays || 0} plays
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => playSong(song, [song])}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-400 text-black px-7 py-2.5 text-sm font-bold hover:scale-[1.03] transition cursor-pointer"
            >
              {isCurrent && isPlaying ? (
                <>
                  <Pause size={16} fill="currentColor" />
                  Pause
                </>
              ) : (
                <>
                  <Play size={16} fill="currentColor" />
                  Play
                </>
              )}
            </button>

            <button
              onClick={handleLike}
              className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
              title="Like"
            >
              <Heart
                size={18}
                className={
                  liked ? "fill-emerald-400 text-emerald-400" : "text-white"
                }
              />
            </button>

            <button
              onClick={handleShare}
              className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-semibold transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check size={15} className="text-emerald-400" />
                  Link Copied!
                </>
              ) : (
                <>
                  <Share2 size={15} />
                  Share
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Lyrics Preview */}
      {song.lyrics && (
        <div className="rounded-2xl border border-white/10 bg-[#181818]/70 p-6 md:p-8">
          <h2 className="text-sm uppercase tracking-widest text-white/45 font-semibold mb-4">
            Lyrics
          </h2>
          <p className="text-sm md:text-base text-white/80 whitespace-pre-line leading-relaxed">
            {song.lyrics.replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]\s*/g, "")}
          </p>
        </div>
      )}
    </div>
  );
};

export default SongPage;