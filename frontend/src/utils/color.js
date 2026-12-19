import { useEffect, useState } from "react";
import { getAccentColor } from "./helpers";

const colorCache = new Map();

// Cover image se dominant vibrant color nikalna (Canvas API)
export const extractCoverColor = (imageUrl, fallback) => {
  return new Promise((resolve) => {
    if (!imageUrl) return resolve(fallback);
    if (colorCache.has(imageUrl)) return resolve(colorCache.get(imageUrl));

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const size = 16;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let r = 0;
        let g = 0;
        let b = 0;
        let count = 0;

        for (let i = 0; i < data.length; i += 4) {
          const pr = data[i];
          const pg = data[i + 1];
          const pb = data[i + 2];
          const brightness = (pr + pg + pb) / 3;
          // Bahut dark/black ya pure white pixels ignore karo
          if (brightness > 25 && brightness < 230) {
            r += pr;
            g += pg;
            b += pb;
            count++;
          }
        }

        if (count === 0) return resolve(fallback);

        const avgR = Math.round(r / count);
        const avgG = Math.round(g / count);
        const avgB = Math.round(b / count);
        const result = `rgba(${avgR}, ${avgG}, ${avgB}, 0.42)`;
        colorCache.set(imageUrl, result);
        resolve(result);
      } catch {
        resolve(fallback);
      }
    };
    img.onerror = () => resolve(fallback);
    img.src = imageUrl;
  });
};

// React Hook: song badalte hi smooth real cover color deta hai
export const useCoverColor = (song) => {
  const fallback = getAccentColor(song?._id || "kazeon");
  const [color, setColor] = useState(
    song?.accentColor ? `${song.accentColor}6b` : fallback
  );

  useEffect(() => {
    let cancelled = false;
    if (song?.accentColor) {
      setColor(`${song.accentColor}6b`);
      return;
    }
    if (!song?.coverUrl) {
      setColor(fallback);
      return;
    }
    extractCoverColor(song.coverUrl, fallback).then((c) => {
      if (!cancelled) setColor(c);
    });
    return () => {
      cancelled = true;
    };
  }, [song?._id, song?.coverUrl, song?.accentColor, fallback]);

  return color;
};