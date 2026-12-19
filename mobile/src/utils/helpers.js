// Seconds -> "3:45"
export const formatTime = (seconds) => {
  if (!seconds || Number.isNaN(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Late night vibes";
};

// Dynamic gradient glow colors (har song ke liye subtle unique tint)
const GRADIENT_COLORS = [
  "#4c1d95", // Deep Violet
  "#065f46", // Deep Emerald
  "#0c4a6e", // Deep Sky
  "#831843", // Deep Rose
  "#78350f", // Deep Amber
  "#134e4a", // Deep Teal
];

export const getAccentColor = (seed = "") => {
  if (!seed) return GRADIENT_COLORS[0];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return GRADIENT_COLORS[Math.abs(hash) % GRADIENT_COLORS.length];
};

// Parse plain text OR synced .lrc lyrics like "[01:23.45] Some line"
export const parseLyrics = (raw = "") => {
  if (!raw || !raw.trim()) return { synced: false, lines: [] };

  const rawLines = raw.split(/\r?\n/);
  const lrcRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;

  const syncedLines = [];
  rawLines.forEach((line) => {
    const match = line.match(lrcRegex);
    if (match) {
      const mins = parseInt(match[1], 10);
      const secs = parseInt(match[2], 10);
      const msRaw = match[3] || "0";
      const ms = parseInt(msRaw.padEnd(3, "0").slice(0, 3), 10);
      const time = mins * 60 + secs + ms / 1000;
      const text = match[4].trim();
      if (text) syncedLines.push({ time, text });
    }
  });

  if (syncedLines.length > 0) {
    syncedLines.sort((a, b) => a.time - b.time);
    return { synced: true, lines: syncedLines };
  }

  return {
    synced: false,
    lines: rawLines
      .map((t) => t.trim())
      .filter(Boolean)
      .map((text) => ({ time: null, text })),
  };
};

export const getActiveLyricIndex = (lines, currentTime) => {
  let active = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].time !== null && lines[i].time <= currentTime + 0.1) {
      active = i;
    } else if (lines[i].time > currentTime + 0.1) {
      break;
    }
  }
  return active;
};