const EqualizerBars = ({ active = true, size = "sm" }) => {
  const heightClass = size === "md" ? "h-5" : "h-3.5";
  const barWidth = size === "md" ? "w-[3px]" : "w-[2.5px]";
  const delays = ["0s", "0.22s", "0.45s", "0.12s"];

  return (
    <div
      className={`flex items-end gap-[2px] ${heightClass}`}
      aria-label="Playing"
    >
      {delays.map((delay, idx) => (
        <span
          key={idx}
          className={`${barWidth} h-full rounded-full bg-emerald-400 transition-transform duration-300 ${
            active ? "kz-eq-bar" : "scale-y-[0.25]"
          }`}
          style={active ? { animationDelay: delay } : undefined}
        />
      ))}
    </div>
  );
};

export default EqualizerBars;