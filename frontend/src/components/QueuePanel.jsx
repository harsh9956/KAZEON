import { X, ArrowUp, ArrowDown, Trash2, Disc3, ListMusic } from "lucide-react";
import { usePlayer } from "../context/PlayerContext";
import { formatTime } from "../utils/helpers";

const QueuePanel = ({ open, onClose }) => {
  const {
    queue,
    currentIndex,
    currentSong,
    playAtIndex,
    removeFromQueue,
    moveQueueItem,
    clearUpcoming,
  } = usePlayer();

  if (!open) return null;

  const upcoming = queue
    .map((song, index) => ({ song, index }))
    .filter(({ index }) => index > currentIndex);

  return (
    <aside className="fixed right-0 top-0 bottom-[84px] w-full max-w-sm bg-[#121212]/95 backdrop-blur-2xl border-l border-white/10 z-40 flex flex-col shadow-2xl">
      <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
        <div className="flex items-center gap-2">
          <ListMusic size={18} className="text-emerald-400" />
          <h2 className="text-base font-bold">Up Next Queue</h2>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-full hover:bg-white/10 cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {currentSong && (
          <div>
            <p className="text-[11px] uppercase tracking-widest text-white/40 font-semibold mb-2">
              Now Playing
            </p>
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-white/10 border border-emerald-400/20">
              <div className="h-11 w-11 rounded-lg overflow-hidden bg-[#242424] shrink-0 flex items-center justify-center">
                {currentSong.coverUrl ? (
                  <img
                    src={currentSong.coverUrl}
                    alt={currentSong.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Disc3 size={18} className="text-white/30" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-emerald-400 truncate">
                  {currentSong.title}
                </p>
                <p className="text-xs text-[#a7a7a7] truncate">
                  {currentSong.artist}
                </p>
              </div>
              <span className="text-[11px] text-[#a7a7a7] tabular-nums">
                {formatTime(currentSong.duration)}
              </span>
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] uppercase tracking-widest text-white/40 font-semibold">
              Next Up ({upcoming.length})
            </p>
            {upcoming.length > 0 && (
              <button
                onClick={clearUpcoming}
                className="text-xs text-[#a7a7a7] hover:text-white cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {upcoming.length === 0 ? (
            <p className="text-xs text-white/40 py-6 text-center">
              Queue empty. Hover any song and click “Play Next”.
            </p>
          ) : (
            <div className="space-y-1">
              {upcoming.map(({ song, index }, pos) => (
                <div
                  key={`${song._id}-${index}`}
                  onClick={() => playAtIndex(index)}
                  className="group flex items-center gap-2.5 p-2 rounded-xl hover:bg-white/5 transition cursor-pointer"
                >
                  <div className="h-9 w-9 rounded-lg overflow-hidden bg-[#242424] shrink-0 flex items-center justify-center">
                    {song.coverUrl ? (
                      <img
                        src={song.coverUrl}
                        alt={song.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Disc3 size={15} className="text-white/30" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{song.title}</p>
                    <p className="text-[11px] text-[#a7a7a7] truncate">
                      {song.artist}
                    </p>
                  </div>

                  <div
                    className="flex items-center gap-0.5 opacity-60 group-hover:opacity-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      disabled={pos === 0}
                      onClick={() => moveQueueItem(index, index - 1)}
                      className="p-1 hover:text-white disabled:opacity-20 cursor-pointer"
                      title="Move up"
                    >
                      <ArrowUp size={13} />
                    </button>
                    <button
                      disabled={pos === upcoming.length - 1}
                      onClick={() => moveQueueItem(index, index + 1)}
                      className="p-1 hover:text-white disabled:opacity-20 cursor-pointer"
                      title="Move down"
                    >
                      <ArrowDown size={13} />
                    </button>
                    <button
                      onClick={() => removeFromQueue(index)}
                      className="p-1 hover:text-red-400 cursor-pointer"
                      title="Remove"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};

export default QueuePanel;