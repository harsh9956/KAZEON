import { useEffect, useMemo, useRef } from "react";
import { X, Mic2 } from "lucide-react";
import { usePlayer } from "../context/PlayerContext";
import { parseLyrics, getActiveLyricIndex } from "../utils/helpers";
import { useCoverColor } from "../utils/color";

const LyricsPanel = ({ open, onClose }) => {
  const { currentSong, currentTime, seekTo } = usePlayer();
  const activeRef = useRef(null);
  const accent = useCoverColor(currentSong);

  const { synced, lines } = useMemo(
    () => parseLyrics(currentSong?.lyrics || ""),
    [currentSong?.lyrics]
  );

  const activeIndex = useMemo(
    () => (synced ? getActiveLyricIndex(lines, currentTime) : -1),
    [synced, lines, currentTime]
  );

  useEffect(() => {
    if (open && activeRef.current) {
      activeRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeIndex, open]);

  if (!open || !currentSong) return null;

  return (
    <div
      className="fixed inset-x-0 top-0 bottom-[84px] z-40 flex flex-col backdrop-blur-2xl transition-all duration-700"
      style={{
        background: `linear-gradient(180deg, ${accent} 0%, #121212 65%, #0b0b0b 100%)`,
      }}
    >
      <div className="flex items-center justify-between px-6 md:px-12 py-5 border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <Mic2 size={20} className="text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-base font-bold truncate">
              {currentSong.title}
            </h2>
            <p className="text-xs text-white/60 truncate">
              {currentSong.artist}
              {synced ? " • Synced Lyrics (click a line to jump)" : ""}
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20 transition cursor-pointer"
        >
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 md:px-16 py-12">
        <div className="max-w-3xl mx-auto space-y-5">
          {lines.length === 0 ? (
            <div className="text-center py-20 text-white/50">
              <Mic2 size={40} className="mx-auto mb-3 opacity-40" />
              <p className="text-lg font-semibold">No lyrics added yet</p>
              <p className="text-xs text-white/40 mt-1">
                Admin Dashboard → Edit Song mein plain ya .lrc lyrics add kar
                sakte ho.
              </p>
            </div>
          ) : (
            lines.map((line, idx) => {
              const isActive = synced && idx === activeIndex;
              const isPast = synced && activeIndex >= 0 && idx < activeIndex;
              return (
                <p
                  key={`${idx}-${line.text}`}
                  ref={isActive ? activeRef : null}
                  onClick={() => synced && seekTo(line.time)}
                  className={`text-2xl md:text-4xl font-extrabold leading-snug transition-all duration-300 ${
                    synced ? "cursor-pointer hover:text-white" : ""
                  } ${
                    isActive
                      ? "text-white scale-[1.02] origin-left drop-shadow"
                      : isPast
                      ? "text-white/45"
                      : synced
                      ? "text-white/30"
                      : "text-white/90"
                  }`}
                >
                  {line.text}
                </p>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default LyricsPanel;