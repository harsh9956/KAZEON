import "dotenv/config";
import http from "http";
import app from "./src/app.js";
import connectDB from "./src/config/db.js";
import initJamSocket from "./src/socket/jamSocket.js";

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  const httpServer = http.createServer(app);
  initJamSocket(httpServer);

  httpServer.listen(PORT, () => {
    console.log(`KAZEON server + Jam Socket running on http://localhost:${PORT}`);
  });
};

startServer();