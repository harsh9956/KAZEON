import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import {
  Radio,
  Users,
  Copy,
  Check,
  Send,
  Play,
  Pause,
  Disc3,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { usePlayer } from "../context/PlayerContext";
import { formatTime } from "../utils/helpers";

const SOCKET_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/api\/?$/, "");

const makeCode = () =>
  Math.random().toString(36).substring(2, 8).toUpperCase();

const JamRoom = () => {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { currentSong, isPlaying, currentTime, playSong, togglePlay, seekTo } =
    usePlayer();

  const socketRef = useRef(null);
  const chatEndRef = useRef(null);

  const [joinInput, setJoinInput] = useState("");
  const [members, setMembers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [chatText, setChatText] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!roomId) return;

    const socket = io(SOCKET_URL, { transports: ["websocket", "polling"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("join-room", {
        roomId,
        userName: user?.name || "Listener",
      });
    });

    socket.on("jam-state", (state) => {
      if (!state) return;
      setMembers(state.members || []);
      if (state.song) {
        playSong(state.song, [state.song]);
        if (state.currentTime > 0) {
          setTimeout(() => seekTo(state.currentTime), 400);
        }
      }
    });

    socket.on("jam-members", ({ members: list }) => {
      setMembers(list || []);
    });

    socket.on("jam-sync", (payload) => {
      if (payload.song && payload.song._id !== currentSong?._id) {
        playSong(payload.song, [payload.song]);
      }
      if (payload.currentTime !== undefined) {
        seekTo(payload.currentTime);
      }
      if (payload.isPlaying !== undefined && payload.isPlaying !== isPlaying) {
        togglePlay();
      }
    });

    socket.on("jam-chat", (msg) => {
      setMessages((prev) => [...prev, msg].slice(-60));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleBroadcastCurrent = () => {
    if (!socketRef.current || !currentSong) return;
    socketRef.current.emit("jam-sync", {
      roomId,
      song: currentSong,
      isPlaying,
      currentTime,
    });
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatText.trim() || !socketRef.current) return;
    socketRef.current.emit("jam-chat", {
      roomId,
      userName: user?.name || "Listener",
      text: chatText.trim(),
    });
    setChatText("");
  };

  const handleCopyInvite = async () => {
    const url = `${window.location.origin}/jam/${roomId.toUpperCase()}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      alert(url);
    }
  };

  // Lobby (no roomId yet)
  if (!roomId) {
    return (
      <div className="max-w-xl mx-auto py-10 space-y-6">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-violet-600/30 via-[#181818] to-emerald-500/20 p-8 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-white/10 flex items-center justify-center mx-auto">
            <Radio size={28} className="text-emerald-400" />
          </div>
          <h1 className="text-3xl font-extrabold">Listen Together</h1>
          <p className="text-sm text-[#a7a7a7]">
            Create a private Jam Room and listen in real-time sync with friends.
          </p>

          <button
            onClick={() => navigate(`/jam/${makeCode()}`)}
            className="w-full rounded-full bg-emerald-400 text-black font-bold py-3 text-sm hover:opacity-90 transition cursor-pointer"
          >
            Create New Jam Room
          </button>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (joinInput.trim()) {
                navigate(`/jam/${joinInput.trim().toUpperCase()}`);
              }
            }}
            className="flex gap-2 pt-2"
          >
            <input
              type="text"
              value={joinInput}
              onChange={(e) => setJoinInput(e.target.value)}
              placeholder="Enter room code (e.g. AB12CD)"
              className="flex-1 rounded-full bg-[#242424] border border-white/10 px-4 py-2.5 text-sm uppercase tracking-widest text-center focus:outline-none focus:border-emerald-400"
            />
            <button
              type="submit"
              className="rounded-full bg-white text-black font-semibold px-6 py-2.5 text-sm cursor-pointer"
            >
              Join
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-6">
      {/* Left: Room & Sync Controls */}
      <div className="lg:col-span-3 space-y-5">
        <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-violet-600/25 via-[#181818] to-emerald-500/15 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.25em] text-emerald-300 font-semibold flex items-center gap-1.5">
                <Radio size={13} />
                Live Jam Room
              </p>
              <h1 className="text-2xl font-extrabold tracking-widest mt-1">
                {roomId.toUpperCase()}
              </h1>
            </div>

            <button
              onClick={handleCopyInvite}
              className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              {copied ? (
                <>
                  <Check size={14} className="text-emerald-400" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy size={14} />
                  Copy Invite Link
                </>
              )}
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs text-white/70">
            <Users size={15} className="text-emerald-400" />
            <span>
              {members.length} listening: {members.join(", ") || "Connecting..."}
            </span>
          </div>
        </div>

        {/* Now Playing Sync Card */}
        <div className="rounded-2xl border border-white/10 bg-[#181818]/85 p-5 space-y-4">
          <h2 className="text-sm font-bold text-white/80">Your Active Track</h2>
          {currentSong ? (
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-xl overflow-hidden bg-[#242424] shrink-0 flex items-center justify-center">
                {currentSong.coverUrl ? (
                  <img
                    src={currentSong.coverUrl}
                    alt={currentSong.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Disc3 className="text-white/30" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-bold truncate">{currentSong.title}</p>
                <p className="text-xs text-[#a7a7a7] truncate">
                  {currentSong.artist} • {formatTime(currentTime)}
                </p>
              </div>
              <button
                onClick={togglePlay}
                className="h-10 w-10 rounded-full bg-white text-black flex items-center justify-center cursor-pointer"
              >
                {isPlaying ? (
                  <Pause size={18} fill="currentColor" />
                ) : (
                  <Play size={18} fill="currentColor" className="ml-0.5" />
                )}
              </button>
            </div>
          ) : (
            <p className="text-xs text-[#a7a7a7]">
              Play any song from Home/Search, then sync it with the room!
            </p>
          )}

          <button
            onClick={handleBroadcastCurrent}
            disabled={!currentSong}
            className="w-full rounded-full bg-emerald-400 text-black font-semibold py-2.5 text-sm disabled:opacity-40 cursor-pointer"
          >
            Sync My Song to Everyone in Room
          </button>
        </div>
      </div>

      {/* Right: Live Mini Chat */}
      <div className="lg:col-span-2 rounded-2xl border border-white/10 bg-[#181818]/90 flex flex-col h-[420px]">
        <div className="px-4 py-3 border-b border-white/10 text-sm font-bold">
          Jam Chat
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {messages.length === 0 ? (
            <p className="text-xs text-white/40 text-center pt-10">
              Say hi to your jam buddies!
            </p>
          ) : (
            messages.map((m) =>
              m.system ? (
                <p
                  key={m.id}
                  className="text-[11px] text-center text-emerald-300/70"
                >
                  {m.text}
                </p>
              ) : (
                <div key={m.id} className="text-sm">
                  <span className="font-semibold text-violet-300 mr-1.5">
                    {m.userName}:
                  </span>
                  <span className="text-white/90">{m.text}</span>
                </div>
              )
            )
          )}
          <div ref={chatEndRef} />
        </div>

        <form
          onSubmit={handleSendChat}
          className="p-3 border-t border-white/10 flex gap-2"
        >
          <input
            type="text"
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            placeholder="Message room..."
            className="flex-1 rounded-full bg-[#242424] border border-white/10 px-4 py-2 text-xs focus:outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            className="h-9 w-9 rounded-full bg-white text-black flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
};

export default JamRoom;