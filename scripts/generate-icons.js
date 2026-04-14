/**
 * Quick script to create simple placeholder PNG icons for PWA.
 * Run once: node scripts/generate-icons.js
 * Replace public/icon-192.png and public/icon-512.png with your real icons.
 */
const { createCanvas } = require("canvas");
const fs = require("fs");
const path = require("path");

function createIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx    = canvas.getContext("2d");

  // Background
  ctx.fillStyle = "#0ea5e9";
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, size * 0.2);
  ctx.fill();

  // Letter
  ctx.fillStyle = "#ffffff";
  ctx.font      = `bold ${size * 0.55}px Arial`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("💌", size / 2, size / 2);

  return canvas.toBuffer("image/png");
}

const outDir = path.join(__dirname, "..", "public");
fs.mkdirSync(outDir, { recursive: true });

for (const size of [192, 512]) {
  fs.writeFileSync(path.join(outDir, `icon-${size}.png`), createIcon(size));
  console.log(`Generated icon-${size}.png`);
}
