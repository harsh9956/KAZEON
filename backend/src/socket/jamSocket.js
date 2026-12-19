import { Server } from "socket.io";

const rooms = new Map(); // roomId -> { song, isPlaying, currentTime, updatedAt, members: Map }

const getRoomPayload = (roomId) => {
  const room = rooms.get(roomId);
  if (!room) return null;
  return {
    song: room.song,
    isPlaying: room.isPlaying,
    currentTime: room.currentTime,
    memberCount: room.members.size,
    members: Array.from(room.members.values()),
  };
};

const initJamSocket = (httpServer) => {
  const allowedOrigins = [
    "http://localhost:5173",
    process.env.CLIENT_URL,
  ].filter(Boolean);

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    socket.on("join-room", ({ roomId, userName }) => {
      if (!roomId) return;
      const code = roomId.toUpperCase().trim();
      socket.join(code);

      if (!rooms.has(code)) {
        rooms.set(code, {
          song: null,
          isPlaying: false,
          currentTime: 0,
          updatedAt: Date.now(),
          members: new Map(),
        });
      }

      const room = rooms.get(code);
      room.members.set(socket.id, userName || "Listener");

      // Naye joiner ko current song state bhejo
      socket.emit("jam-state", getRoomPayload(code));
      io.to(code).emit("jam-members", {
        memberCount: room.members.size,
        members: Array.from(room.members.values()),
      });

      socket.to(code).emit("jam-chat", {
        id: `${Date.now()}-${Math.random()}`,
        system: true,
        text: `${userName || "Someone"} joined the jam`,
        time: new Date().toISOString(),
      });
    });

    socket.on("jam-sync", ({ roomId, song, isPlaying, currentTime }) => {
      if (!roomId) return;
      const code = roomId.toUpperCase().trim();
      const room = rooms.get(code);
      if (!room) return;

      if (song !== undefined) room.song = song;
      if (isPlaying !== undefined) room.isPlaying = isPlaying;
      if (currentTime !== undefined) room.currentTime = currentTime;
      room.updatedAt = Date.now();

      socket.to(code).emit("jam-sync", {
        song: room.song,
        isPlaying: room.isPlaying,
        currentTime: room.currentTime,
      });
    });

    socket.on("jam-chat", ({ roomId, userName, text }) => {
      if (!roomId || !text?.trim()) return;
      const code = roomId.toUpperCase().trim();
      io.to(code).emit("jam-chat", {
        id: `${Date.now()}-${Math.random()}`,
        system: false,
        userName: userName || "Listener",
        text: text.trim().slice(0, 300),
        time: new Date().toISOString(),
      });
    });

    socket.on("disconnecting", () => {
      for (const code of socket.rooms) {
        if (code === socket.id || !rooms.has(code)) continue;
        const room = rooms.get(code);
        const name = room.members.get(socket.id);
        room.members.delete(socket.id);

        if (room.members.size === 0) {
          rooms.delete(code);
        } else {
          io.to(code).emit("jam-members", {
            memberCount: room.members.size,
            members: Array.from(room.members.values()),
          });
          if (name) {
            io.to(code).emit("jam-chat", {
              id: `${Date.now()}-${Math.random()}`,
              system: true,
              text: `${name} left the jam`,
              time: new Date().toISOString(),
            });
          }
        }
      }
    });
  });

  return io;
};

export default initJamSocket;