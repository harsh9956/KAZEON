// Seconds -> "3:45"
export const formatTime = (seconds) => {
  if (!seconds || Number.isNaN(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

// Time-based greeting for Home header
export const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  if (hour < 21) return "Good evening";
  return "Late night vibes";
};

// Subtle dark dynamic gradients for hero & active song glow
const GRADIENT_COLORS = [
  "rgba(124, 58, 237, 0.42)", // Violet
  "rgba(30, 215, 96, 0.30)",  // Emerald
  "rgba(14, 165, 233, 0.35)", // Sky Blue
  "rgba(236, 72, 153, 0.32)", // Rose
  "rgba(245, 158, 11, 0.28)", // Amber
  "rgba(20, 184, 166, 0.32)", // Teal
];

export const getAccentColor = (seed = "") => {
  if (!seed) return GRADIENT_COLORS[0];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % GRADIENT_COLORS.length;
  return GRADIENT_COLORS[index];
};