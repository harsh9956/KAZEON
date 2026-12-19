import { useEffect, useState } from "react";
import { Play, Flame, Clock3, Music2, Sparkles } from "lucide-react";
import api from "../api/axios";
import SongCard from "../components/SongCard";
import { usePlayer } from "../context/PlayerContext";
import { useAuth } from "../context/AuthContext";
import { getGreeting } from "../utils/helpers";

const Home = () => {
  const { user, isAuthenticated } = useAuth();
  const { playSong } = usePlayer();

  const [songs, setSongs] = useState([]);
  const [trending, setTrending] = useState([]);
  const [recent, setRecent] = useState([]);
  const [dailyMix, setDailyMix] = useState({ mixName: "", songs: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHomeData = async () => {
      try {
        const [allRes, trendRes] = await Promise.all([
          api.get("/songs?sort=newest&limit=24"),
          api.get("/songs?sort=popular&limit=6"),
        ]);
        setSongs(allRes.data.songs || []);
        setTrending(trendRes.data.songs || []);

        if (isAuthenticated) {
          const [recRes, mixRes] = await Promise.all([
            api.get("/users/recent"),
            api.get("/users/daily-mix"),
          ]);
          const recSongs = (recRes.data.recent || [])
            .map((entry) => entry.song)
            .filter(Boolean)
            .slice(0, 6);
          setRecent(recSongs);
          setDailyMix({
            mixName: mixRes.data.mixName || "Your Daily Mix",
            songs: mixRes.data.songs || [],
          });
        } else {
          setRecent([]);
          setDailyMix({ mixName: "", songs: [] });
        }
      } catch (err) {
        console.error("Home load error:", err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchHomeData();
  }, [isAuthenticated]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-36 rounded-3xl bg-white/5" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-64 rounded-2xl bg-white/5" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 max-w-7xl mx-auto">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-violet-600/25 via-[#1a1a1a] to-emerald-500/15 p-6 md:p-8">
        <p className="text-[11px] uppercase tracking-[0.25em] text-emerald-300 font-semibold">
          Music. Feel. Freedom.
        </p>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight mt-2">
          {getGreeting()}
          {user ? `, ${user.name.split(" ")[0]}` : ""}
        </h1>
        <p className="text-sm text-[#a7a7a7] mt-2 max-w-xl">
          A new way to experience music. Press play, turn off the noise, and let
          KAZEON carry the vibe.
        </p>

        {songs.length > 0 && (
          <button
            onClick={() => playSong(songs[0], songs)}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-white text-black px-6 py-2.5 text-sm font-semibold hover:scale-[1.03] active:scale-[0.98] transition cursor-pointer"
          >
            <Play size={16} fill="currentColor" />
            Play Latest
          </button>
        )}
      </section>

      {/* Auto Daily Mix */}
      {dailyMix.songs.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Sparkles size={18} className="text-violet-400" />
              <h2 className="text-xl font-bold tracking-tight">
                {dailyMix.mixName}
              </h2>
            </div>
            <button
              onClick={() => playSong(dailyMix.songs[0], dailyMix.songs)}
              className="text-xs text-emerald-300 hover:underline font-semibold cursor-pointer"
            >
              Play Mix →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {dailyMix.songs.slice(0, 6).map((song) => (
              <SongCard key={song._id} song={song} list={dailyMix.songs} />
            ))}
          </div>
        </section>
      )}

      {/* Recently Played */}
      {recent.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Clock3 size={18} className="text-[#a7a7a7]" />
            <h2 className="text-xl font-bold tracking-tight">Recently Played</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {recent.map((song) => (
              <SongCard key={song._id} song={song} list={recent} />
            ))}
          </div>
        </section>
      )}

      {/* Trending / Most Played */}
      {trending.length > 0 && (
        <section>
          <div className="flex items-center gap-2 mb-4">
            <Flame size={18} className="text-emerald-400" />
            <h2 className="text-xl font-bold tracking-tight">Most Played</h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {trending.map((song) => (
              <SongCard key={song._id} song={song} list={trending} />
            ))}
          </div>
        </section>
      )}

      {/* All Tracks */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Music2 size={18} className="text-violet-400" />
            <h2 className="text-xl font-bold tracking-tight">Latest Drops</h2>
          </div>
          <span className="text-xs text-[#a7a7a7]">{songs.length} tracks</span>
        </div>

        {songs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/10 bg-[#181818]/60 p-12 text-center">
            <Music2 className="h-10 w-10 text-white/25 mx-auto mb-3" />
            <p className="text-sm text-white/70 font-medium">
              No songs uploaded yet
            </p>
            <p className="text-xs text-[#a7a7a7] mt-1">
              Log in as Admin to upload your first KAZEON track.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {songs.map((song) => (
              <SongCard key={song._id} song={song} list={songs} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default Home;