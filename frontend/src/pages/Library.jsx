import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, ListMusic, Lock, Globe, X } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";

const PlaylistCard = ({ playlist }) => {
  const firstCover = playlist.songs?.[0]?.coverUrl || playlist.coverUrl;

  return (
    <Link
      to={`/playlist/${playlist._id}`}
      className="group rounded-2xl bg-[#181818]/90 border border-white/5 hover:bg-[#242424] hover:border-white/10 p-3.5 transition"
    >
      <div className="aspect-square w-full rounded-xl overflow-hidden bg-gradient-to-br from-violet-600/30 to-emerald-500/20 mb-3 flex items-center justify-center">
        {firstCover ? (
          <img
            src={firstCover}
            alt={playlist.name}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <ListMusic className="h-12 w-12 text-white/35" />
        )}
      </div>

      <h3 className="text-sm font-semibold text-white truncate">
        {playlist.name}
      </h3>
      <div className="flex items-center justify-between text-xs text-[#a7a7a7] mt-1">
        <span>{playlist.songs?.length || 0} songs</span>
        {playlist.isPublic ? (
          <Globe size={13} className="text-emerald-400" />
        ) : (
          <Lock size={13} className="text-white/40" />
        )}
      </div>
    </Link>
  );
};

const Library = () => {
  const { isAuthenticated } = useAuth();
  const [myPlaylists, setMyPlaylists] = useState([]);
  const [publicPlaylists, setPublicPlaylists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: "",
    description: "",
    isPublic: false,
  });
  const [creating, setCreating] = useState(false);

  const fetchPlaylists = async () => {
    setLoading(true);
    try {
      const pubRes = await api.get("/playlists/public");
      setPublicPlaylists(pubRes.data.playlists || []);

      if (isAuthenticated) {
        const myRes = await api.get("/playlists/my");
        setMyPlaylists(myRes.data.playlists || []);
      } else {
        setMyPlaylists([]);
      }
    } catch (err) {
      console.error("Library error:", err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlaylists();
  }, [isAuthenticated]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setCreating(true);
    try {
      const { data } = await api.post("/playlists", form);
      setMyPlaylists((prev) => [data.playlist, ...prev]);
      setForm({ name: "", description: "", isPublic: false });
      setShowCreate(false);
    } catch (err) {
      alert(err.response?.data?.message || "Could not create playlist");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Your Library
          </h1>
          <p className="text-sm text-[#a7a7a7] mt-1">
            Curate your personal vibe with custom playlists.
          </p>
        </div>

        {isAuthenticated && (
          <button
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-2 rounded-full bg-white text-black px-5 py-2.5 text-sm font-semibold hover:scale-[1.03] transition cursor-pointer shrink-0"
          >
            {showCreate ? <X size={16} /> : <Plus size={16} />}
            {showCreate ? "Close" : "New Playlist"}
          </button>
        )}
      </div>

      {/* Create Playlist Form */}
      {showCreate && (
        <form
          onSubmit={handleCreate}
          className="rounded-2xl bg-[#181818] border border-white/10 p-5 space-y-4 max-w-lg"
        >
          <h2 className="text-base font-semibold">Create Playlist</h2>
          <input
            type="text"
            required
            placeholder="Playlist name (e.g. Night Drive)"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-2.5 text-sm focus:outline-none focus:border-violet-400"
          />
          <input
            type="text"
            placeholder="Short description (optional)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl bg-[#242424] border border-white/10 px-4 py-2.5 text-sm focus:outline-none focus:border-violet-400"
          />
          <label className="flex items-center gap-2 text-xs text-[#a7a7a7] cursor-pointer">
            <input
              type="checkbox"
              checked={form.isPublic}
              onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
              className="accent-emerald-400"
            />
            Make this playlist public
          </label>
          <button
            type="submit"
            disabled={creating}
            className="rounded-full bg-emerald-400 text-black font-semibold px-5 py-2 text-sm hover:opacity-90 disabled:opacity-60 cursor-pointer"
          >
            {creating ? "Creating..." : "Create"}
          </button>
        </form>
      )}

      {/* My Playlists */}
      {isAuthenticated ? (
        <section>
          <h2 className="text-xl font-bold mb-4">My Playlists</h2>
          {loading ? (
            <div className="h-48 rounded-2xl bg-white/5 animate-pulse" />
          ) : myPlaylists.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/10 bg-[#181818]/60 p-10 text-center">
              <p className="text-sm text-white/70">No playlists yet.</p>
              <p className="text-xs text-[#a7a7a7] mt-1">
                Click "New Playlist" to build your first collection.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {myPlaylists.map((pl) => (
                <PlaylistCard key={pl._id} playlist={pl} />
              ))}
            </div>
          )}
        </section>
      ) : (
        <div className="rounded-2xl border border-white/10 bg-[#181818]/60 p-8 text-center">
          <p className="text-sm text-white/80">
            Sign in to create and save your own playlists.
          </p>
          <Link
            to="/login"
            className="inline-block mt-4 rounded-full bg-white text-black text-sm font-semibold px-6 py-2 hover:scale-[1.03] transition"
          >
            Log in
          </Link>
        </div>
      )}

      {/* Public Playlists */}
      {publicPlaylists.length > 0 && (
        <section>
          <h2 className="text-xl font-bold mb-4">Community Playlists</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {publicPlaylists.map((pl) => (
              <PlaylistCard key={pl._id} playlist={pl} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default Library;