import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Upload,
  Music,
  Users,
  ArrowLeft,
  LogOut,
  Trash2,
  Pencil,
  Disc3,
  Play,
  X,
  CheckCircle2,
} from "lucide-react";
import api from "../../api/axios";
import { useAuth } from "../../context/AuthContext";
import { formatTime } from "../../utils/helpers";

const GENRES = [
  "Lo-Fi",
  "Pop",
  "Hip-Hop",
  "Indie",
  "Rock",
  "Electronic",
  "Classical",
  "Other",
];

const AdminDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [topSongs, setTopSongs] = useState([]);
  const [songs, setSongs] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Upload state
  const [uploadForm, setUploadForm] = useState({
    title: "",
    artist: "",
    album: "",
    genre: "Lo-Fi",
    lyrics: "",
  });
  const [audioFile, setAudioFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState({ type: "", text: "" });

  // Edit modal state
  const [editingSong, setEditingSong] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [editCover, setEditCover] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [statsRes, songsRes, usersRes] = await Promise.all([
        api.get("/admin/stats"),
        api.get("/songs?sort=newest&limit=100"),
        api.get("/admin/users"),
      ]);
      setStats(statsRes.data.stats);
      setTopSongs(statsRes.data.topSongs || []);
      setSongs(songsRes.data.songs || []);
      setUsers(usersRes.data.users || []);
    } catch (err) {
      console.error("Admin load error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCoverSelect = (e) => {
    const file = e.target.files?.[0];
    setCoverFile(file || null);
    if (file) {
      setCoverPreview(URL.createObjectURL(file));
    } else {
      setCoverPreview("");
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    setUploadMsg({ type: "", text: "" });

    if (!audioFile) {
      setUploadMsg({ type: "error", text: "Please select an audio file." });
      return;
    }

    const fd = new FormData();
    fd.append("title", uploadForm.title);
    fd.append("artist", uploadForm.artist);
    fd.append("album", uploadForm.album);
    fd.append("genre", uploadForm.genre);
    fd.append("lyrics", uploadForm.lyrics);
    fd.append("audio", audioFile);
    if (coverFile) fd.append("cover", coverFile);

    setUploading(true);
    setUploadProgress(0);

    try {
      await api.post("/songs", fd, {
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
          }
        },
      });

      setUploadMsg({
        type: "success",
        text: "Song uploaded to KAZEON successfully!",
      });
      setUploadForm({
        title: "",
        artist: "",
        album: "",
        genre: "Lo-Fi",
        lyrics: "",
      });
      setAudioFile(null);
      setCoverFile(null);
      setCoverPreview("");
      e.target.reset();
      await loadAll();
    } catch (err) {
      setUploadMsg({
        type: "error",
        text: err.response?.data?.message || "Upload failed. Please try again.",
      });
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDeleteSong = async (song) => {
    if (
      !window.confirm(
        `Delete "${song.title}" permanently from MongoDB & Cloudinary?`
      )
    ) {
      return;
    }
    try {
      await api.delete(`/songs/${song._id}`);
      await loadAll();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete song");
    }
  };

  const openEditModal = (song) => {
    setEditingSong(song);
    setEditForm({
      title: song.title || "",
      artist: song.artist || "",
      album: song.album || "",
      genre: song.genre || "Other",
      lyrics: song.lyrics || "",
    });
    setEditCover(null);
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editingSong) return;
    setSavingEdit(true);

    try {
      const fd = new FormData();
      fd.append("title", editForm.title);
      fd.append("artist", editForm.artist);
      fd.append("album", editForm.album);
      fd.append("genre", editForm.genre);
      fd.append("lyrics", editForm.lyrics);
      if (editCover) fd.append("cover", editCover);

      await api.put(`/songs/${editingSong._id}`, fd);
      setEditingSong(null);
      await loadAll();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to update song");
    } finally {
      setSavingEdit(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const tabs = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "upload", label: "Upload Song", icon: Upload },
    { id: "songs", label: `Manage Songs (${songs.length})`, icon: Music },
    { id: "users", label: `Users (${users.length})`, icon: Users },
  ];

  return (
    <div className="h-screen w-screen bg-[#121212] text-white flex flex-col md:flex-row overflow-hidden">
      {/* Admin Sidebar */}
      <aside className="w-full md:w-64 shrink-0 bg-[#0b0b0b] border-b md:border-b-0 md:border-r border-white/5 p-4 flex flex-col">
        <div className="flex items-center justify-between md:justify-start gap-2.5 px-2 mb-4 md:mb-8">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-emerald-400 to-violet-500 flex items-center justify-center">
              <Disc3 className="h-5 w-5 text-white" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-[0.18em]">KAZEON</p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-emerald-400">
                Admin Studio
              </p>
            </div>
          </div>
        </div>

        <nav className="flex md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0">
          {tabs.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  tab === item.id
                    ? "bg-white/10 text-white"
                    : "text-[#a7a7a7] hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon size={17} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto hidden md:flex flex-col gap-1 pt-6 border-t border-white/5">
          <p className="px-3 text-xs text-white/40 truncate mb-1">
            {user?.email}
          </p>
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm text-[#a7a7a7] hover:text-white hover:bg-white/5 transition"
          >
            <ArrowLeft size={16} />
            Back to Player
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-sm text-red-300 hover:bg-red-500/10 transition cursor-pointer"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-5 md:p-8 relative">
        <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_70%_70%_at_50%_0%,rgba(30,215,96,0.12),transparent_75%)]" />

        <div className="relative max-w-6xl mx-auto space-y-6">
          {/* Mobile back link */}
          <div className="flex items-center justify-between md:hidden">
            <Link to="/" className="text-xs text-[#a7a7a7] hover:text-white">
              ← Back to Player
            </Link>
            <button
              onClick={handleLogout}
              className="text-xs text-red-300 cursor-pointer"
            >
              Sign Out
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 animate-pulse">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-28 rounded-2xl bg-white/5" />
              ))}
            </div>
          ) : (
            <>
              {/* TAB 1: OVERVIEW */}
              {tab === "overview" && (
                <div className="space-y-8">
                  <div>
                    <h1 className="text-3xl font-extrabold tracking-tight">
                      Dashboard Overview
                    </h1>
                    <p className="text-sm text-[#a7a7a7] mt-1">
                      Live stats across your KAZEON music platform.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        label: "Total Songs",
                        value: stats?.totalSongs ?? 0,
                        accent: "from-violet-500/20",
                      },
                      {
                        label: "Total Plays",
                        value: stats?.totalPlays ?? 0,
                        accent: "from-emerald-500/20",
                      },
                      {
                        label: "Total Users",
                        value: stats?.totalUsers ?? 0,
                        accent: "from-sky-500/20",
                      },
                      {
                        label: "Playlists",
                        value: stats?.totalPlaylists ?? 0,
                        accent: "from-pink-500/20",
                      },
                    ].map((card) => (
                      <div
                        key={card.label}
                        className={`rounded-2xl border border-white/10 bg-gradient-to-br ${card.accent} to-[#181818] p-5`}
                      >
                        <p className="text-xs text-[#a7a7a7]">{card.label}</p>
                        <p className="text-3xl font-extrabold mt-2 tabular-nums">
                          {card.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <section className="rounded-2xl border border-white/10 bg-[#181818]/80 p-5">
                    <h2 className="text-lg font-bold mb-4">Top Played Songs</h2>
                    {topSongs.length === 0 ? (
                      <p className="text-sm text-[#a7a7a7]">
                        No songs uploaded yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-white/5">
                        {topSongs.map((s) => (
                          <div
                            key={s._id}
                            className="py-3 flex items-center gap-3"
                          >
                            <div className="h-10 w-10 rounded-lg overflow-hidden bg-[#242424] shrink-0 flex items-center justify-center">
                              {s.coverUrl ? (
                                <img
                                  src={s.coverUrl}
                                  alt={s.title}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Disc3 size={18} className="text-white/30" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium truncate">
                                {s.title}
                              </p>
                              <p className="text-xs text-[#a7a7a7] truncate">
                                {s.artist}
                              </p>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs text-emerald-300 tabular-nums">
                              <Play size={12} fill="currentColor" />
                              {s.plays}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {/* TAB 2: UPLOAD SONG */}
              {tab === "upload" && (
                <div className="max-w-2xl space-y-6">
                  <div>
                    <h1 className="text-3xl font-extrabold tracking-tight">
                      Upload New Song
                    </h1>
                    <p className="text-sm text-[#a7a7a7] mt-1">
                      Files go straight to Cloudinary (
                      <code className="text-white/70">kazeon/songs</code> &{" "}
                      <code className="text-white/70">kazeon/covers</code>).
                    </p>
                  </div>

                  {uploadMsg.text && (
                    <div
                      className={`rounded-xl px-4 py-3 text-sm border flex items-center gap-2 ${
                        uploadMsg.type === "success"
                          ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                          : "bg-red-500/10 border-red-500/30 text-red-300"
                      }`}
                    >
                      {uploadMsg.type === "success" && (
                        <CheckCircle2 size={17} />
                      )}
                      {uploadMsg.text}
                    </div>
                  )}

                  <form
                    onSubmit={handleUpload}
                    className="rounded-2xl border border-white/10 bg-[#181818]/90 p-6 space-y-4"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-[#a7a7a7] mb-1.5">
                          Song Title *
                        </label>
                        <input
                          type="text"
                          required
                          value={uploadForm.title}
                          onChange={(e) =>
                            setUploadForm({
                              ...uploadForm,
                              title: e.target.value,
                            })
                          }
                          placeholder="Midnight Echo"
                          className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-[#a7a7a7] mb-1.5">
                          Artist *
                        </label>
                        <input
                          type="text"
                          required
                          value={uploadForm.artist}
                          onChange={(e) =>
                            setUploadForm({
                              ...uploadForm,
                              artist: e.target.value,
                            })
                          }
                          placeholder="Artist name"
                          className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-[#a7a7a7] mb-1.5">
                          Album
                        </label>
                        <input
                          type="text"
                          value={uploadForm.album}
                          onChange={(e) =>
                            setUploadForm({
                              ...uploadForm,
                              album: e.target.value,
                            })
                          }
                          placeholder="Single"
                          className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-[#a7a7a7] mb-1.5">
                          Genre
                        </label>
                        <select
                          value={uploadForm.genre}
                          onChange={(e) =>
                            setUploadForm({
                              ...uploadForm,
                              genre: e.target.value,
                            })
                          }
                          className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-2.5 text-sm focus:outline-none"
                        >
                          {GENRES.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-[#a7a7a7] mb-1.5">
                        Lyrics (optional)
                      </label>
                      <textarea
                        rows={3}
                        value={uploadForm.lyrics}
                        onChange={(e) =>
                          setUploadForm({
                            ...uploadForm,
                            lyrics: e.target.value,
                          })
                        }
                        placeholder="Paste song lyrics here..."
                        className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-2.5 text-sm focus:outline-none focus:border-emerald-400 resize-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs text-[#a7a7a7] mb-1.5">
                          Audio File (MP3/WAV/M4A) *
                        </label>
                        <input
                          type="file"
                          accept="audio/*"
                          required
                          onChange={(e) =>
                            setAudioFile(e.target.files?.[0] || null)
                          }
                          className="block w-full text-xs text-[#a7a7a7] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-white/20 cursor-pointer"
                        />
                        {audioFile && (
                          <p className="text-[11px] text-emerald-300 mt-1 truncate">
                            {audioFile.name} (
                            {(audioFile.size / (1024 * 1024)).toFixed(2)} MB)
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs text-[#a7a7a7] mb-1.5">
                          Cover Image (optional)
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCoverSelect}
                          className="block w-full text-xs text-[#a7a7a7] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:text-xs file:font-medium file:text-white hover:file:bg-white/20 cursor-pointer"
                        />
                        {coverPreview && (
                          <img
                            src={coverPreview}
                            alt="Cover preview"
                            className="mt-2 h-20 w-20 rounded-xl object-cover border border-white/10"
                          />
                        )}
                      </div>
                    </div>

                    {uploading && (
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-[#a7a7a7]">
                          <span>Uploading to KAZEON...</span>
                          <span>{uploadProgress}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-violet-500 to-emerald-400 transition-all duration-200"
                            style={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={uploading}
                      className="w-full rounded-full bg-emerald-400 text-black font-semibold py-3 text-sm hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
                    >
                      {uploading ? "Uploading..." : "Upload Song"}
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 3: MANAGE SONGS */}
              {tab === "songs" && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-3xl font-extrabold tracking-tight">
                      Manage Songs
                    </h1>
                    <p className="text-sm text-[#a7a7a7] mt-1">
                      Edit metadata, swap cover images, or delete tracks.
                    </p>
                  </div>

                  {songs.length === 0 ? (
                    <div className="rounded-2xl border border-white/10 bg-[#181818]/60 p-10 text-center text-sm text-[#a7a7a7]">
                      No songs available yet.
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-white/10 bg-[#181818]/80 overflow-x-auto">
                      <table className="w-full text-sm min-w-[600px]">
                        <thead className="text-xs uppercase text-white/40 border-b border-white/10">
                          <tr>
                            <th className="text-left px-4 py-3 font-medium">
                              Track
                            </th>
                            <th className="text-left px-4 py-3 font-medium">
                              Genre
                            </th>
                            <th className="text-right px-4 py-3 font-medium">
                              Duration
                            </th>
                            <th className="text-right px-4 py-3 font-medium">
                              Plays
                            </th>
                            <th className="text-right px-4 py-3 font-medium">
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                          {songs.map((song) => (
                            <tr
                              key={song._id}
                              className="hover:bg-white/5 transition"
                            >
                              <td className="px-4 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="h-10 w-10 rounded-lg overflow-hidden bg-[#242424] shrink-0 flex items-center justify-center">
                                    {song.coverUrl ? (
                                      <img
                                        src={song.coverUrl}
                                        alt={song.title}
                                        className="h-full w-full object-cover"
                                      />
                                    ) : (
                                      <Disc3
                                        size={18}
                                        className="text-white/30"
                                      />
                                    )}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-medium truncate">
                                      {song.title}
                                    </p>
                                    <p className="text-xs text-[#a7a7a7] truncate">
                                      {song.artist}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs text-[#a7a7a7]">
                                {song.genre}
                              </td>
                              <td className="px-4 py-3 text-right text-xs text-[#a7a7a7] tabular-nums">
                                {formatTime(song.duration)}
                              </td>
                              <td className="px-4 py-3 text-right text-xs text-emerald-300 tabular-nums">
                                {song.plays}
                              </td>
                              <td className="px-4 py-3">
                                <div className="flex justify-end gap-2">
                                  <button
                                    onClick={() => openEditModal(song)}
                                    title="Edit"
                                    className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white/80 cursor-pointer"
                                  >
                                    <Pencil size={15} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteSong(song)}
                                    title="Delete"
                                    className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/25 text-red-300 cursor-pointer"
                                  >
                                    <Trash2 size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: USERS */}
              {tab === "users" && (
                <div className="space-y-6">
                  <div>
                    <h1 className="text-3xl font-extrabold tracking-tight">
                      Registered Users
                    </h1>
                    <p className="text-sm text-[#a7a7a7] mt-1">
                      Overview of all KAZEON accounts.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#181818]/80 overflow-x-auto">
                    <table className="w-full text-sm min-w-[520px]">
                      <thead className="text-xs uppercase text-white/40 border-b border-white/10">
                        <tr>
                          <th className="text-left px-4 py-3 font-medium">
                            Name
                          </th>
                          <th className="text-left px-4 py-3 font-medium">
                            Email
                          </th>
                          <th className="text-left px-4 py-3 font-medium">
                            Role
                          </th>
                          <th className="text-right px-4 py-3 font-medium">
                            Liked
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {users.map((u) => (
                          <tr key={u._id} className="hover:bg-white/5">
                            <td className="px-4 py-3 font-medium">{u.name}</td>
                            <td className="px-4 py-3 text-xs text-[#a7a7a7]">
                              {u.email}
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                  u.role === "admin"
                                    ? "bg-emerald-500/15 text-emerald-300"
                                    : "bg-white/10 text-white/70"
                                }`}
                              >
                                {u.role}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right text-xs text-[#a7a7a7] tabular-nums">
                              {u.likedSongs?.length || 0}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Edit Song Modal */}
      {editingSong && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg rounded-2xl bg-[#181818] border border-white/10 p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Edit Song</h2>
              <button
                type="button"
                onClick={() => setEditingSong(null)}
                className="text-[#a7a7a7] hover:text-white cursor-pointer"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Title"
                value={editForm.title}
                onChange={(e) =>
                  setEditForm({ ...editForm, title: e.target.value })
                }
                className="rounded-xl bg-[#242424] border border-white/10 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                required
                placeholder="Artist"
                value={editForm.artist}
                onChange={(e) =>
                  setEditForm({ ...editForm, artist: e.target.value })
                }
                className="rounded-xl bg-[#242424] border border-white/10 px-3.5 py-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Album"
                value={editForm.album}
                onChange={(e) =>
                  setEditForm({ ...editForm, album: e.target.value })
                }
                className="rounded-xl bg-[#242424] border border-white/10 px-3.5 py-2.5 text-sm"
              />
              <select
                value={editForm.genre}
                onChange={(e) =>
                  setEditForm({ ...editForm, genre: e.target.value })
                }
                className="rounded-xl bg-[#242424] border border-white/10 px-3.5 py-2.5 text-sm"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              rows={3}
              placeholder="Lyrics (optional)"
              value={editForm.lyrics}
              onChange={(e) =>
                setEditForm({ ...editForm, lyrics: e.target.value })
              }
              className="w-full rounded-xl bg-[#242424] border border-white/10 px-3.5 py-2.5 text-sm resize-none"
            />

            <div>
              <label className="block text-xs text-[#a7a7a7] mb-1">
                Replace Cover Image (optional)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setEditCover(e.target.files?.[0] || null)}
                className="block w-full text-xs text-[#a7a7a7] file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-xs file:text-white cursor-pointer"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingSong(null)}
                className="rounded-full px-5 py-2 text-sm text-[#a7a7a7] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-full bg-emerald-400 text-black font-semibold px-6 py-2 text-sm disabled:opacity-60 cursor-pointer"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;