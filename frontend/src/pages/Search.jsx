import { useEffect, useState } from "react";
import { Search as SearchIcon, X } from "lucide-react";
import api from "../api/axios";
import SongCard from "../components/SongCard";

const GENRES = [
  "All",
  "Lo-Fi",
  "Pop",
  "Hip-Hop",
  "Indie",
  "Rock",
  "Electronic",
  "Classical",
  "Other",
];

const Search = () => {
  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("All");
  const [sort, setSort] = useState("newest");
  const [songs, setSongs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set("search", query.trim());
        if (genre !== "All") params.set("genre", genre);
        params.set("sort", sort);
        params.set("limit", "40");

        const { data } = await api.get(`/songs?${params.toString()}`);
        setSongs(data.songs || []);
      } catch (err) {
        console.error("Search error:", err.message);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, genre, sort]);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Explore</h1>
        <p className="text-sm text-[#a7a7a7] mt-1">
          Search by title, artist, album, or pick your mood.
        </p>
      </div>

      {/* Search Input */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xl">
          <SearchIcon
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#a7a7a7]"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What do you want to listen to?"
            className="w-full rounded-full bg-[#242424] border border-white/10 pl-11 pr-10 py-3 text-sm text-white placeholder-white/40 focus:outline-none focus:border-white/30 transition"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a7a7a7] hover:text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="rounded-full bg-[#242424] border border-white/10 px-4 py-3 text-sm text-white focus:outline-none cursor-pointer"
        >
          <option value="newest">Newest First</option>
          <option value="popular">Most Played</option>
          <option value="oldest">Oldest First</option>
        </select>
      </div>

      {/* Genre Pills */}
      <div className="flex flex-wrap gap-2">
        {GENRES.map((item) => (
          <button
            key={item}
            onClick={() => setGenre(item)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              genre === item
                ? "bg-white text-black"
                : "bg-white/10 text-white/80 hover:bg-white/15"
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 animate-pulse">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-white/5" />
          ))}
        </div>
      ) : songs.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#181818]/60 p-12 text-center">
          <p className="text-sm text-white/70">No matching tracks found.</p>
          <p className="text-xs text-[#a7a7a7] mt-1">
            Try a different keyword or switch genre to All.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {songs.map((song) => (
            <SongCard key={song._id} song={song} list={songs} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Search;