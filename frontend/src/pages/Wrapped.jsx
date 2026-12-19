import { useEffect, useState } from "react";
import { BarChart3, Clock3, Music2, Disc3, Trophy } from "lucide-react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { usePlayer } from "../context/PlayerContext";

const Wrapped = () => {
  const { user } = useAuth();
  const { playSong } = usePlayer();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWrapped = async () => {
      try {
        const res = await api.get("/users/wrapped");
        setData(res.data.wrapped);
      } catch (err) {
        console.error("Wrapped error:", err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchWrapped();
  }, []);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto h-64 rounded-3xl bg-white/5 animate-pulse" />
    );
  }

  const maxArtistPlays = data?.topArtists?.[0]?.plays || 1;
  const maxGenrePlays = data?.topGenres?.[0]?.plays || 1;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Hero Card */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-violet-600/45 via-[#181818] to-emerald-500/30 p-8 md:p-10 shadow-2xl">
        <p className="text-[11px] uppercase tracking-[0.25em] text-emerald-300 font-semibold">
          KAZEON Wrapped
        </p>
        <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight mt-2">
          {user?.name?.split(" ")[0]}'s Sound Story
        </h1>
        <p className="text-sm text-white/70 mt-2">
          Your personal listening stats across KAZEON.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
          <div className="rounded-2xl bg-black/30 border border-white/10 p-4">
            <Clock3 size={18} className="text-emerald-300 mb-2" />
            <p className="text-2xl font-extrabold tabular-nums">
              {data?.totalMinutes ?? 0}
            </p>
            <p className="text-xs text-white/60">Minutes Played</p>
          </div>
          <div className="rounded-2xl bg-black/30 border border-white/10 p-4">
            <Music2 size={18} className="text-violet-300 mb-2" />
            <p className="text-2xl font-extrabold tabular-nums">
              {data?.totalPlays ?? 0}
            </p>
            <p className="text-xs text-white/60">Total Streams</p>
          </div>
          <div className="rounded-2xl bg-black/30 border border-white/10 p-4">
            <Trophy size={18} className="text-amber-300 mb-2" />
            <p className="text-lg font-extrabold truncate">
              {data?.topArtists?.[0]?.name || "—"}
            </p>
            <p className="text-xs text-white/60">Top Artist</p>
          </div>
          <div className="rounded-2xl bg-black/30 border border-white/10 p-4">
            <BarChart3 size={18} className="text-sky-300 mb-2" />
            <p className="text-lg font-extrabold truncate">
              {data?.topGenres?.[0]?.name || "—"}
            </p>
            <p className="text-xs text-white/60">Top Genre</p>
          </div>
        </div>
      </div>

      {data?.totalPlays === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-[#181818]/60 p-12 text-center">
          <p className="text-sm text-white/70">
            Play a few songs and your KAZEON Wrapped will light up!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Top 5 Songs */}
          <div className="rounded-2xl border border-white/10 bg-[#181818]/80 p-6">
            <h2 className="text-lg font-bold mb-4">Top Songs</h2>
            <div className="space-y-3">
              {data.topSongs.map(({ song, plays }, idx) => (
                <div
                  key={song._id}
                  onClick={() =>
                    playSong(
                      song,
                      data.topSongs.map((t) => t.song)
                    )
                  }
                  className="flex items-center gap-3 p-2 rounded-xl hover:bg-white/5 cursor-pointer transition"
                >
                  <span className="w-5 text-sm font-extrabold text-emerald-400">
                    {idx + 1}
                  </span>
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
                    <p className="text-sm font-semibold truncate">
                      {song.title}
                    </p>
                    <p className="text-xs text-[#a7a7a7] truncate">
                      {song.artist}
                    </p>
                  </div>
                  <span className="text-xs text-white/60 tabular-nums">
                    {plays}×
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Artists & Genres */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#181818]/80 p-6">
              <h2 className="text-lg font-bold mb-4">Top Artists</h2>
              <div className="space-y-3">
                {data.topArtists.map((artist) => (
                  <div key={artist.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium truncate">{artist.name}</span>
                      <span className="text-[#a7a7a7] tabular-nums">
                        {artist.plays} plays
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-emerald-400"
                        style={{
                          width: `${(artist.plays / maxArtistPlays) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#181818]/80 p-6">
              <h2 className="text-lg font-bold mb-4">Top Genres</h2>
              <div className="space-y-3">
                {data.topGenres.map((genre) => (
                  <div key={genre.name}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium">{genre.name}</span>
                      <span className="text-[#a7a7a7] tabular-nums">
                        {genre.plays} plays
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
                        style={{
                          width: `${(genre.plays / maxGenrePlays) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Wrapped;