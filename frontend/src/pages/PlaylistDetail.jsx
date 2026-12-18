import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Play,
  Pause,
  Trash2,
  Plus,
  ListMusic,
  Disc3,
  ArrowLeft,
} from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { usePlayer } from "../context/PlayerContext";
import { formatTime } from "../utils/helpers";

const PlaylistDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();
  const { currentSong, isPlaying, playSong } = usePlayer();

  const [playlist, setPlaylist] = useState(null);
  const [allSongs, setAllSongs] = useState([]);
  const [selectedSongId, setSelectedSongId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError("");
      try {
        const [plRes, songsRes] = await Promise.all([
          api.get(`/playlists/${id}`),
          api.get("/songs?limit=100"),
        ]);
        setPlaylist(plRes.data.playlist);
        setAllSongs(songsRes.data.songs || []);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load playlist");
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  const canEdit =
    playlist &&
    user &&
    (playlist.owner?._id === user.id || isAdmin);

  const handleAddSong = async (e) => {
    e.preventDefault();
    if (!selectedSongId) return;
    try {
      const { data } = await api.post(`/playlists/${id}/songs`, {
        songId: selectedSongId,
      });
      setPlaylist(data.playlist);
      setSelectedSongId("");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to add song");
    }
  };

  const handleRemoveSong = async (e, songId) => {
    e.stopPropagation();
    try {
      const { data } = await api.delete(`/playlists/${id}/songs/${songId}`);
      setPlaylist(data.playlist);
    } catch (err) {
      alert(err.response?.data?.message || "Failed to remove song");
    }
  };

  const handleDeletePlaylist = async () => {
    if (!window.confirm(`Delete playlist "${playlist.name}"?`)) return;
    try {
      await api.delete(`/playlists/${id}`);
      navigate("/library");
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete playlist");
    }
  };

  if (loading) {
    return (
      <div className="h-60 rounded-3xl bg-white/5 animate-pulse max-w-5xl mx-auto" />
    );
  }

  if (error || !playlist) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#181818]/60 p-10 text-center max-w-2xl mx-auto">
        <p className="text-sm text-red-300">{error || "Playlist not found"}</p>
        <button
          onClick={() => navigate("/library")}
          className="mt-4 text-xs text-white/70 hover:text-white cursor-pointer"
        >
          ← Back to Library
        </button>
      </div>
    );
  }

  const songs = playlist.songs || [];
  const existingIds = new Set(songs.map((s) => s._id));
  const availableSongs = allSongs.filter((s) => !existingIds.has(s._id));
  const cover = songs[0]?.coverUrl || playlist.coverUrl;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <button
        onClick={() => navigate("/library")}
        className="inline-flex items-center gap-1.5 text-xs text-[#a7a7a7] hover:text-white cursor-pointer"
      >
        <ArrowLeft size={14} />
        Back to Library
      </button>

      {/* Header */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-emerald-600/25 via-[#1a1a1a] to-violet-600/20 p-6 md:p-8 flex flex-col sm:flex-row sm:items-end gap-5">
        <div className="h-28 w-28 rounded-2xl overflow-hidden bg-[#242424] flex items-center justify-center shadow-2xl shrink-0">
          {cover ? (
            <img
              src={cover}
              alt={playlist.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <ListMusic className="h-12 w-12 text-white/35" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-xs uppercase tracking-[0.2em] text-white/60">
            {playlist.isPublic ? "Public Playlist" : "Private Playlist"}
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold truncate mt-1">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-sm text-[#a7a7a7] mt-1">{playlist.description}</p>
          )}
          <p className="text-xs text-white/50 mt-2">
            {playlist.owner?.name ? `By ${playlist.owner.name} • ` : ""}
            {songs.length} songs
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {songs.length > 0 && (
            <button
              onClick={() => playSong(songs[0], songs)}
              className="inline-flex items-center gap-2 rounded-full bg-emerald-400 text-black px-6 py-2.5 text-sm font-semibold hover:scale-[1.03] transition cursor-pointer"
            >
              <Play size={16} fill="currentColor" />
              Play
            </button>
          )}
          {canEdit && (
            <button
              onClick={handleDeletePlaylist}
              title="Delete Playlist"
              className="p-2.5 rounded-full bg-white/10 text-red-300 hover:bg-red-500/20 transition cursor-pointer"
            >
              <Trash2 size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Add Song Bar (Owner/Admin only) */}
      {canEdit && availableSongs.length > 0 && (
        <form
          onSubmit={handleAddSong}
          className="flex flex-col sm:flex-row gap-3 rounded-2xl bg-[#181818] border border-white/5 p-4"
        >
          <select
            value={selectedSongId}
            onChange={(e) => setSelectedSongId(e.target.value)}
            className="flex-1 rounded-xl bg-[#242424] border border-white/10 px-4 py-2.5 text-sm text-white focus:outline-none"
          >
            <option value="">Choose a song to add...</option>
            {availableSongs.map((s) => (
              <option key={s._id} value={s._id}>
                {s.title} — {s.artist}
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!selectedSongId}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-black px-5 py-2.5 text-sm font-semibold disabled:opacity-40 cursor-pointer"
          >
            <Plus size={16} />
            Add Song
          </button>
        </form>
      )}

      {/* Songs Table */}
      {songs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#181818]/60 p-12 text-center">
          <p className="text-sm text-white/70">This playlist is empty.</p>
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

                <span className="text-xs text-[#a7a7a7] w-10 text-right tabular-nums">
                  {formatTime(song.duration)}
                </span>

                {canEdit && (
                  <button
                    onClick={(e) => handleRemoveSong(e, song._id)}
                    title="Remove from playlist"
                    className="p-1.5 text-[#a7a7a7] hover:text-red-400 transition cursor-pointer"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PlaylistDetail;