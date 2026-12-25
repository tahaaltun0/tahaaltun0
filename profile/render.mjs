import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as simpleIcons from "simple-icons";
import subsetFont from "subset-font";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_PATH = path.join(__dirname, "data", "github.json");
const CARDS_DIR = path.join(__dirname, "cards");
const FONTS_DIR = path.join(__dirname, "fonts");

// 5x7 pixel font for the animated Header name grid
const PIXEL_FONT = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10011", "10101", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["01110", "10000", "11110", "10001", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
  " ": ["000", "000", "000", "000", "000", "000", "000"],
};

// Custom line icons (24x24 viewBox) for tools/links not in simple-icons
const CUSTOM_ICONS = {
  sql: {
    type: "stroke",
    svg: `<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v13c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-13"/><path d="M4.5 12c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3"/>`,
  },
  llm: {
    type: "stroke",
    svg: `<path d="M12 3l2.2 5.3L19.5 10.5l-5.3 2.2L12 18l-2.2-5.3L4.5 10.5l5.3-2.2z"/><circle cx="19" cy="18.5" r="1.5"/><circle cx="5.5" cy="18.5" r="1.2"/>`,
  },
  ai: {
    type: "stroke",
    svg: `<rect x="5" y="5" width="14" height="14" rx="2.5"/><rect x="9" y="9" width="6" height="6" rx="1"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>`,
  },
  vscode: {
    type: "stroke",
    svg: `<path d="M16.5 3.5L21 5.8v12.4l-4.5 2.3L8.2 13.3 4.8 16l-1.8-1.1 3.3-2.9L3 9.1 4.8 8l3.4 2.7z"/><path d="M16.5 3.5v17"/>`,
  },
  windows: {
    type: "fill",
    svg: `<path d="M3 5.4l7.8-1.1v7.2H3V5.4zm8.9-1.2L21 3v8.5h-9.1V4.2zM3 12.6h7.8v7.1L3 18.6v-6zm8.9 0H21V21l-9.1-1.3v-7.1z"/>`,
  },
  linkedin: {
    type: "fill",
    svg: `<path d="M4.98 3.5C4.98 4.88 3.87 6 2.5 6S0 4.88 0 3.5 1.12 1 2.5 1s2.48 1.12 2.48 2.5zM.5 8h4v13h-4V8zm7.5 0h3.8v1.8h.05c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.78 2.65 4.78 6.1V21h-4v-6.3c0-1.5-.03-3.44-2.1-3.44-2.1 0-2.42 1.64-2.42 3.33V21h-4V8z"/>`,
  },
  mail: {
    type: "stroke",
    svg: `<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/>`,
  },
  fallback: {
    type: "stroke",
    svg: `<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9l-2.5 3L9 15M15 9l2.5 3-2.5 3M13 8l-2 8"/>`,
  },
};

function escapeXml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function shortHash(text) {
  return crypto.createHash("sha1").update(text).digest("hex").slice(0, 7);
}

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function hexToRgb(hex) {
  const h = hex.replace("#", "");
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex([r, g, b]) {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}

function mixHex(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  return rgbToHex([
    ca[0] + (cb[0] - ca[0]) * t,
    ca[1] + (cb[1] - ca[1]) * t,
    ca[2] + (cb[2] - ca[2]) * t,
  ]);
}

function buildSevenShades(squares) {
  // Expand 5 theme shades into 7 smooth shades (index 0 = empty, 1..6 = accent ramp)
  return [
    squares[0],
    mixHex(squares[0], squares[1], 0.55),
    squares[1],
    squares[2],
    mixHex(squares[2], squares[3], 0.55),
    squares[3],
    squares[4],
  ];
}

function getIconSvg(iconKey, color, size = 24) {
  if (iconKey.startsWith("custom:")) {
    const key = iconKey.slice("custom:".length);
    const custom = CUSTOM_ICONS[key] ?? CUSTOM_ICONS.fallback;
    if (custom.type === "fill") {
      return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}">${custom.svg}</svg>`;
    }
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${custom.svg}</svg>`;
  }

  // Find icon in simple-icons by slug
  const targetSlug = iconKey.toLowerCase();
  const match = Object.values(simpleIcons).find(
    (item) => item && typeof item === "object" && item.slug === targetSlug
  );
  if (match && match.path) {
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="${color}"><path d="${match.path}"/></svg>`;
  }

  const fb = CUSTOM_ICONS.fallback;
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${fb.svg}</svg>`;
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = "";
  let truncated = false;

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else if (lines.length < maxLines - 1) {
      if (current) lines.push(current);
      current = word;
    } else {
      truncated = true;
      break;
    }
  }
  if (current) lines.push(current);

  if (truncated && lines.length > 0) {
    const last = lines[lines.length - 1];
    lines[lines.length - 1] =
      last.length > maxChars - 1 ? last.slice(0, maxChars - 1) + "…" : last + "…";
  }
  return lines;
}

function formatDateShort(iso) {
  if (!iso) return "—";
  const d = new Date(iso + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function buildSampleData(config) {
  const rand = seededRandom(42026);
  const weeks = [];
  const end = new Date("2026-12-25T00:00:00Z");
  const start = new Date(end);
  start.setUTCDate(end.getUTCDate() - 52 * 7 + 1);

  let totalContributions = 0;
  const allDays = [];

  for (let w = 0; w < 52; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start);
      dt.setUTCDate(start.getUTCDate() + w * 7 + d);
      const iso = dt.toISOString().slice(0, 10);
      const dayIdx = w * 7 + d;

      // Create a visible 19-day longest streak around weeks 34-36 and a 5-day current streak
      let count = 0;
      if (dayIdx >= 238 && dayIdx <= 256) {
        count = 2 + Math.floor(rand() * 7);
      } else if (dayIdx >= 359 && dayIdx <= 363) {
        count = 1 + Math.floor(rand() * 5);
      } else {
        const r = rand();
        if (r > 0.62) count = 1 + Math.floor(rand() * 2);
        if (r > 0.84) count = 3 + Math.floor(rand() * 5);
        if (r > 0.95) count = 8 + Math.floor(rand() * 6);
      }

      const level =
        count === 0
          ? "NONE"
          : count <= 2
            ? "FIRST_QUARTILE"
            : count <= 4
              ? "SECOND_QUARTILE"
              : count <= 7
                ? "THIRD_QUARTILE"
                : "FOURTH_QUARTILE";

      totalContributions += count;
      const dayObj = { date: iso, contributionCount: count, contributionLevel: level };
      contributionDays.push(dayObj);
      allDays.push(dayObj);
    }
    weeks.push({ contributionDays });
  }

  return {
    isSample: true,
    username: config.username,
    stats: {
      commits: 248,
      prs: 19,
      issues: 14,
      stars: 27,
      repos: 12,
      followers: 18,
    },
    languages: [
      { name: "C", size: 34000, color: "#555555" },
      { name: "Python", size: 29000, color: "#3572A5" },
      { name: "TypeScript", size: 22000, color: "#3178C6" },
      { name: "JavaScript", size: 9000, color: "#F1E05A" },
      { name: "SQL", size: 6000, color: "#E38C00" },
    ],
    calendar: {
      totalContributions,
      weeks,
      streaks: {
        longest: 19,
        longestStart: allDays[238].date,
        longestEnd: allDays[256].date,
        current: 5,
        currentStart: allDays[359].date,
        currentEnd: allDays[363].date,
      },
    },
  };
}

let fontRegularBuf = null;
let fontBoldBuf = null;

async function loadFonts() {
  fontRegularBuf = await fs.readFile(path.join(FONTS_DIR, "JetBrainsMono-Regular.ttf"));
  fontBoldBuf = await fs.readFile(path.join(FONTS_DIR, "JetBrainsMono-Bold.ttf"));
}

async function buildFontFaceCss(usedText) {
  // Deduplicate characters used in this SVG
  const uniqueChars = [...new Set([...usedText, " "])].join("");
  const [regSub, boldSub] = await Promise.all([
    subsetFont(fontRegularBuf, uniqueChars, { targetFormat: "woff2" }),
    subsetFont(fontBoldBuf, uniqueChars, { targetFormat: "woff2" }),
  ]);
  return `
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 400;
      src: url(data:font/woff2;base64,${regSub.toString("base64")}) format('woff2');
    }
    @font-face {
      font-family: 'JetBrains Mono';
      font-style: normal;
      font-weight: 700;
      src: url(data:font/woff2;base64,${boldSub.toString("base64")}) format('woff2');
    }
  `;
}

function wrapSvg({ width, height, title, fontCss, styles, body, palette }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">
  <title>${escapeXml(title)}</title>
  <style>
    ${fontCss}
    .mono { font-family: 'JetBrains Mono', monospace; }
    ${styles}
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
    }
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${palette.card}" stroke="${palette.border}" stroke-width="1.5"/>
  ${body}
</svg>
`;
}

async function loadAvatarGrid(avatarPath) {
  // Crop slightly tighter toward face center and downsample to 40x40 grayscale
  const meta = await sharp(avatarPath).metadata();
  const minDim = Math.min(meta.width ?? 400, meta.height ?? 400);
  const cropSize = Math.round(minDim * 0.88);
  const left = Math.max(0, Math.round(((meta.width ?? cropSize) - cropSize) / 2));
  const top = Math.max(0, Math.round(((meta.height ?? cropSize) - cropSize) * 0.25));

  const { data } = await sharp(avatarPath)
    .extract({ left, top, width: cropSize, height: cropSize })
    .resize(40, 40, { fit: "cover" })
    .greyscale()
    .normalise()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // Estimate border luminance to detect whether background is light or dark
  let borderSum = 0;
  let borderCount = 0;
  for (let i = 0; i < 40; i++) {
    borderSum += data[i] + data[39 * 40 + i] + data[i * 40] + data[i * 40 + 39];
    borderCount += 4;
  }
  const avgBorder = borderSum / borderCount;
  const lightBg = avgBorder > 140;

  return { pixels: data, lightBg };
}

function sampleBadge(palette, x, y) {
  return `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="96" height="22" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
      <text x="48" y="14.5" text-anchor="middle" class="mono" font-size="10" font-weight="700" fill="${palette.secondary}">Sample data</text>
    </g>
  `;
}

// 1. HEADER CARD (1280x420)
async function renderHeader(config, palette, mode, avatarData) {
  const W = 1280;
  const H = 420;
  const shades = buildSevenShades(palette.squares);
  const { pixels, lightBg } = avatarData;

  // Left: 40x40 portrait grid (size 340x340 at x=40, y=40)
  const gridOriginX = 42;
  const gridOriginY = 40;
  const cell = 8.5;
  const sqSize = 6.8;

  const portraitRects = [];
  for (let r = 0; r < 40; r++) {
    for (let c = 0; c < 40; c++) {
      const lum = pixels[r * 40 + c] / 255; // 0 = dark, 1 = bright
      // Map background to empty (0) and flip tonal ramp between light and dark mode
      let shadeIdx;
      if (mode === "light") {
        // Light mode: darker features = richer red; bright background = empty
        const intensity = lightBg ? 1 - lum : lum;
        shadeIdx = intensity < 0.14 ? 0 : Math.min(6, Math.max(1, Math.round(intensity * 6)));
      } else {
        // Dark mode: invert contrast so highlights on face glow bright red while background stays empty
        const intensity = lightBg ? (lum > 0.86 ? 0 : 0.15 + (1 - lum) * 0.85) : lum;
        // Boost facial highlights for dark mode legibility
        const darkMapped =
          intensity === 0 ? 0 : Math.min(6, Math.max(1, Math.round(Math.pow(intensity, 0.85) * 6)));
        shadeIdx = darkMapped;
      }

      const x = (gridOriginX + c * cell).toFixed(1);
      const y = (gridOriginY + r * cell).toFixed(1);
      const delay = ((c * 0.025 + r * 0.018)).toFixed(2);
      const cls = shadeIdx === 0 ? "px-bg" : "px";
      portraitRects.push(
        `<rect class="${cls}" x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="1.6" fill="${shades[shadeIdx]}" style="animation-delay:${delay}s"/>`
      );
    }
  }

  // Right: 5x7 pixel font name on a contribution square grid
  const nameUpper = config.name.toUpperCase().slice(0, 8);
  const letterCols = [];
  for (let i = 0; i < nameUpper.length; i++) {
    const ch = nameUpper[i];
    const glyph = PIXEL_FONT[ch] ?? PIXEL_FONT[" "];
    const w = glyph[0].length;
    for (let cx = 0; cx < w; cx++) {
      const colBits = [];
      for (let ry = 0; ry < 7; ry++) colBits.push(glyph[ry][cx] === "1");
      letterCols.push(colBits);
    }
    if (i < nameUpper.length - 1) {
      letterCols.push([false, false, false, false, false, false, false]);
    }
  }

  const totalCols = Math.max(31, letterCols.length + 6);
  const totalRows = 9;
  const padLeft = Math.floor((totalCols - letterCols.length) / 2);
  const padTop = 1;

  const nameAreaX = 432;
  const nameAreaY = 58;
  const nameAreaW = 804;
  const nCell = Math.min(25, Math.floor(nameAreaW / totalCols));
  const nSq = Math.round(nCell * 0.8);
  const actualGridW = totalCols * nCell;
  const nStartX = nameAreaX + Math.floor((nameAreaW - actualGridW) / 2);

  const rand = seededRandom(1337);
  const nameRects = [];
  for (let c = 0; c < totalCols; c++) {
    for (let r = 0; r < totalRows; r++) {
      const lc = c - padLeft;
      const lr = r - padTop;
      const isName =
        lc >= 0 && lc < letterCols.length && lr >= 0 && lr < 7 && letterCols[lc][lr];

      const x = nStartX + c * nCell;
      const y = nameAreaY + r * nCell;
      const bgLevel = rand() < 0.58 ? 0 : rand() < 0.85 ? 1 : 2;
      const bgFill = palette.squares[bgLevel];
      const activeFill = mode === "dark" ? palette.squares[4] : palette.squares[3];
      const sweepFill = mode === "dark" ? palette.text : palette.squares[4];

      if (isName) {
        const delay = (0.35 + c * 0.045 + r * 0.015).toFixed(2);
        nameRects.push(
          `<rect x="${x}" y="${y}" width="${nSq}" height="${nSq}" rx="4" fill="${bgFill}"/>`,
          `<rect class="nm" x="${x}" y="${y}" width="${nSq}" height="${nSq}" rx="4" fill="${activeFill}" style="--sweep:${sweepFill};animation-delay:${delay}s"/>`
        );
      } else {
        const bgDelay = (c * 0.02 + r * 0.02).toFixed(2);
        nameRects.push(
          `<rect class="ng" x="${x}" y="${y}" width="${nSq}" height="${nSq}" rx="4" fill="${bgFill}" style="animation-delay:${bgDelay}s"/>`
        );
      }
    }
  }

  const metaY = nameAreaY + totalRows * nCell + 48;
  const handleText = `@${config.username}`;
  const usedText = `${config.name}${config.role}${config.location}${handleText}•`;
  const fontCss = await buildFontFaceCss(usedText);

  const styles = `
    .px {
      animation: popCycle 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
      transform-box: fill-box;
      transform-origin: center;
    }
    .px-bg {
      animation: bgCycle 12s ease-in-out infinite;
    }
    .ng {
      animation: bgCycle 12s ease-in-out infinite;
    }
    .nm {
      animation: nameCycle 12s ease-in-out infinite;
      transform-box: fill-box;
      transform-origin: center;
    }
    .meta-fade {
      animation: textCycle 12s ease-in-out infinite;
    }
    @keyframes popCycle {
      0%, 3% { opacity: 0; transform: scale(0.25); }
      11%, 86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes bgCycle {
      0%, 2% { opacity: 0.25; }
      10%, 88% { opacity: 1; }
      94%, 100% { opacity: 0.25; }
    }
    @keyframes nameCycle {
      0%, 5% { opacity: 0; transform: scale(0.35); }
      14% { opacity: 1; transform: scale(1.06); }
      20% { opacity: 1; transform: scale(1); }
      46% { opacity: 1; filter: brightness(1); }
      52% { opacity: 1; filter: brightness(1.38); }
      58%, 86% { opacity: 1; filter: brightness(1); transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.4); }
    }
    @keyframes textCycle {
      0%, 10% { opacity: 0; transform: translateY(6px); }
      18%, 86% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; transform: translateY(-4px); }
    }
  `;

  const body = `
    <rect x="30" y="28" width="364" height="364" rx="12" fill="${palette.card}" stroke="${palette.border}" stroke-width="1"/>
    <g>${portraitRects.join("")}</g>
    <g>${nameRects.join("")}</g>
    <g class="meta-fade">
      <text x="${nameAreaX + 4}" y="${metaY}" class="mono" font-size="24" font-weight="700" fill="${palette.text}">${escapeXml(config.role)}</text>
      <g transform="translate(${nameAreaX + 4}, ${metaY + 24})">
        <rect x="0" y="3" width="10" height="10" rx="2.5" fill="${palette.squares[3]}"/>
        <text x="18" y="13" class="mono" font-size="16" font-weight="400" fill="${palette.secondary}">${escapeXml(config.location)}  •  ${escapeXml(handleText)}</text>
      </g>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${config.name} — ${config.role}`,
    fontCss,
    styles,
    body,
    palette,
  });
}

// 2. ABOUT CARD (git log --graph) (1280x320)
async function renderAbout(config, palette) {
  const W = 1280;
  const commits = config.about;
  const rowH = 54;
  const startY = 96;
  const H = Math.max(300, startY + commits.length * rowH + 34);

  const headerLabel = "$ git log --graph --oneline -n " + commits.length;
  const refBadge = "(HEAD -> main)";
  let usedText = headerLabel + refBadge + "ABOUT";

  const branchX = 56;
  const lineTop = startY + 2;
  const lineBottom = startY + (commits.length - 1) * rowH + 2;
  const lineLen = Math.max(10, lineBottom - lineTop);

  const rows = commits.map((item, idx) => {
    const hash = shortHash(item.message + item.date);
    usedText += hash + item.message + item.date;
    const y = startY + idx * rowH;
    const delay = (0.35 + idx * 0.42).toFixed(2);
    const isHead = idx === 0;
    const nodeFill = isHead ? palette.squares[3] : palette.squares[2];

    return `
      <g class="commit-row" style="animation-delay:${delay}s">
        <rect x="${branchX - 7}" y="${y - 7}" width="14" height="14" rx="3.5" fill="${nodeFill}" stroke="${palette.card}" stroke-width="2.5"/>
        <text x="86" y="${y + 5}" class="mono" font-size="16" font-weight="700" fill="${palette.squares[3]}">${hash}</text>
        ${
          isHead
            ? `<text x="174" y="${y + 5}" class="mono" font-size="15" font-weight="700" fill="${palette.squares[4]}">${escapeXml(refBadge)}</text>`
            : ""
        }
        <text x="${isHead ? 318 : 174}" y="${y + 5}" class="mono" font-size="16" font-weight="400" fill="${palette.text}">${escapeXml(item.message)}</text>
        <text x="${W - 44}" y="${y + 5}" text-anchor="end" class="mono" font-size="14" font-weight="400" fill="${palette.secondary}">${escapeXml(item.date)}</text>
      </g>
    `;
  });

  const fontCss = await buildFontFaceCss(usedText);

  const styles = `
    .branch-line {
      stroke-dasharray: ${lineLen};
      stroke-dashoffset: 0;
      animation: drawBranch 12s ease-in-out infinite;
    }
    .commit-row {
      animation: rowPop 12s ease-in-out infinite;
    }
    @keyframes drawBranch {
      0%, 2% { stroke-dashoffset: ${lineLen}; }
      20%, 87% { stroke-dashoffset: 0; }
      94%, 100% { stroke-dashoffset: ${lineLen}; }
    }
    @keyframes rowPop {
      0%, 3% { opacity: 0; transform: translateX(-10px); }
      10%, 87% { opacity: 1; transform: translateX(0); }
      93%, 100% { opacity: 0; transform: translateX(-6px); }
    }
  `;

  const body = `
    <g transform="translate(40, 34)">
      <rect x="0" y="0" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="22" y="11" class="mono" font-size="13" font-weight="700" letter-spacing="1.4" fill="${palette.secondary}">ABOUT</text>
      <text x="${W - 84}" y="11" text-anchor="end" class="mono" font-size="13" font-weight="400" fill="${palette.secondary}">${escapeXml(headerLabel)}</text>
    </g>
    <line x1="40" y1="62" x2="${W - 40}" y2="62" stroke="${palette.border}" stroke-width="1"/>
    <line class="branch-line" x1="${branchX}" y1="${lineTop}" x2="${branchX}" y2="${lineBottom}" stroke="${palette.squares[2]}" stroke-width="3" stroke-linecap="round"/>
    ${rows.join("")}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: "About — git log",
    fontCss,
    styles,
    body,
    palette,
  });
}

// 3. STACK CARD (8 tiles per row, flipping in one by one)
async function renderStack(config, palette) {
  const W = 1280;
  const tools = config.stack.slice(0, 16);
  const cols = 8;
  const rowsCount = Math.ceil(tools.length / cols);
  const tileW = 136;
  const tileH = 110;
  const gapX = 16;
  const gapY = 16;
  const gridW = cols * tileW + (cols - 1) * gapX;
  const startX = Math.round((W - gridW) / 2);
  const startY = 82;
  const H = startY + rowsCount * tileH + (rowsCount - 1) * gapY + 34;

  let usedText = `STACK${tools.length} tools`;
  const tiles = [];

  for (let i = 0; i < tools.length; i++) {
    const tool = tools[i];
    usedText += tool.name;
    const r = Math.floor(i / cols);
    const c = i % cols;
    const rowItems = r === rowsCount - 1 ? tools.length - r * cols : cols;
    const rowW = rowItems * tileW + (rowItems - 1) * gapX;
    const rowOffsetX = Math.round((W - rowW) / 2);

    const x = rowOffsetX + c * (tileW + gapX);
    const y = startY + r * (tileH + gapY);
    const delay = (0.15 + i * 0.11).toFixed(2);
    const iconMarkup = getIconSvg(tool.icon, palette.squares[3], 34);

    tiles.push(`
      <g class="tile" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
        <rect x="${x + tileW - 18}" y="${y + 10}" width="8" height="8" rx="2" fill="${palette.squares[2]}"/>
        <g transform="translate(${x + (tileW - 34) / 2}, ${y + 22})">${iconMarkup}</g>
        <text x="${x + tileW / 2}" y="${y + 88}" text-anchor="middle" class="mono" font-size="14" font-weight="700" fill="${palette.text}">${escapeXml(tool.name)}</text>
      </g>
    `);
  }

  const fontCss = await buildFontFaceCss(usedText);
  const styles = `
    .tile {
      transform-box: fill-box;
      transform-origin: center;
      animation: flipTile 13s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes flipTile {
      0%, 2% { opacity: 0; transform: scaleX(0.1) scaleY(0.85); }
      10%, 87% { opacity: 1; transform: scaleX(1) scaleY(1); }
      93%, 100% { opacity: 0; transform: scaleX(0.1) scaleY(0.85); }
    }
  `;

  const body = `
    <g transform="translate(40, 34)">
      <rect x="0" y="0" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="22" y="11" class="mono" font-size="13" font-weight="700" letter-spacing="1.4" fill="${palette.secondary}">STACK</text>
      <text x="${W - 84}" y="11" text-anchor="end" class="mono" font-size="13" font-weight="400" fill="${palette.secondary}">${tools.length} tools</text>
    </g>
    <line x1="40" y1="62" x2="${W - 40}" y2="62" stroke="${palette.border}" stroke-width="1"/>
    ${tiles.join("")}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: "Tech Stack",
    fontCss,
    styles,
    body,
    palette,
  });
}

// 4. STATS CARD (630x350, half width, stacked block towers with log scale)
async function renderStats(data, palette) {
  const W = 630;
  const H = 350;
  const items = [
    { label: "Commits", value: data.stats.commits },
    { label: "PRs", value: data.stats.prs },
    { label: "Issues", value: data.stats.issues },
    { label: "Stars", value: data.stats.stars },
    { label: "Repos", value: data.stats.repos },
  ];

  const maxLog = Math.max(1, ...items.map((i) => Math.log10(i.value + 1)));
  const maxBlocks = 10;
  const blockW = 64;
  const blockH = 14;
  const blockGap = 4;
  const baseLineY = 294;
  const colSpacing = 108;
  const firstColX = 56;

  let usedText = "STATSSample data" + items.map((i) => i.label + String(i.value)).join("");

  const towers = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const x = firstColX + i * colSpacing;
    const ratio = item.value === 0 ? 0 : Math.log10(item.value + 1) / maxLog;
    const filledBlocks = item.value === 0 ? 0 : Math.max(1, Math.round(ratio * maxBlocks));

    for (let b = 0; b < maxBlocks; b++) {
      const y = baseLineY - (b + 1) * (blockH + blockGap);
      if (b < filledBlocks) {
        const shadeIdx = Math.min(4, 1 + Math.floor((b / maxBlocks) * 4));
        const delay = (0.18 + i * 0.14 + b * 0.06).toFixed(2);
        towers.push(
          `<rect class="blk" x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`
        );
      } else {
        towers.push(
          `<rect x="${x}" y="${y}" width="${blockW}" height="${blockH}" rx="3.5" fill="${palette.squares[0]}" opacity="0.55"/>`
        );
      }
    }

    const topY = baseLineY - Math.max(1, filledBlocks) * (blockH + blockGap) - 10;
    const numDelay = (0.3 + i * 0.14 + filledBlocks * 0.06).toFixed(2);
    towers.push(
      `<text class="num mono" x="${x + blockW / 2}" y="${topY}" text-anchor="middle" font-size="16" font-weight="700" fill="${palette.text}" style="animation-delay:${numDelay}s">${item.value}</text>`,
      `<text x="${x + blockW / 2}" y="${baseLineY + 24}" text-anchor="middle" class="mono" font-size="13" font-weight="400" fill="${palette.secondary}">${item.label}</text>`
    );
  }

  const fontCss = await buildFontFaceCss(usedText);
  const styles = `
    .blk {
      animation: dropBlock 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    .num {
      font-family: 'JetBrains Mono', monospace;
      animation: fadeNum 12s ease-in-out infinite;
    }
    @keyframes dropBlock {
      0%, 2% { opacity: 0; transform: translateY(-28px); }
      10%, 87% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; transform: translateY(8px); }
    }
    @keyframes fadeNum {
      0%, 4% { opacity: 0; }
      12%, 87% { opacity: 1; }
      93%, 100% { opacity: 0; }
    }
  `;

  const body = `
    <g transform="translate(32, 30)">
      <rect x="0" y="0" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="22" y="11" class="mono" font-size="13" font-weight="700" letter-spacing="1.4" fill="${palette.secondary}">STATS</text>
    </g>
    ${data.isSample ? sampleBadge(palette, W - 124, 24) : ""}
    <line x1="32" y1="58" x2="${W - 32}" y2="58" stroke="${palette.border}" stroke-width="1"/>
    ${towers.join("")}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: "GitHub Stats",
    fontCss,
    styles,
    body,
    palette,
  });
}

// 5. LANGUAGES CARD (630x350, half width, 10x10 grid = 100 squares)
async function renderLanguages(data, palette) {
  const W = 630;
  const H = 350;

  const rawLangs = data.languages.length
    ? data.languages
    : [{ name: "C", size: 100 }];

  // Take top 4 + Other if > 5
  let top = rawLangs.slice(0, 5);
  if (rawLangs.length > 5) {
    const otherSize = rawLangs.slice(4).reduce((s, l) => s + l.size, 0);
    top = [...rawLangs.slice(0, 4), { name: "Other", size: otherSize }];
  }

  const totalSize = Math.max(1, top.reduce((s, l) => s + l.size, 0));
  const counts = top.map((l) => Math.round((l.size / totalSize) * 100));
  // Ensure sum is exactly 100
  const diff = 100 - counts.reduce((a, b) => a + b, 0);
  if (counts.length > 0) counts[0] = Math.max(1, counts[0] + diff);

  // Assign distinct shades from theme palette (strongest to lightest)
  const langShades = [
    palette.squares[4],
    palette.squares[3],
    palette.squares[2],
    palette.squares[1],
    mixHex(palette.squares[0], palette.squares[1], 0.6),
  ];

  const squareColors = [];
  top.forEach((_, idx) => {
    for (let k = 0; k < counts[idx]; k++) {
      squareColors.push(langShades[idx % langShades.length]);
    }
  });
  while (squareColors.length < 100) squareColors.push(palette.squares[0]);

  const gridX = 36;
  const gridY = 82;
  const sq = 20;
  const gap = 4;

  const cells = [];
  for (let i = 0; i < 100; i++) {
    const r = Math.floor(i / 10);
    const c = i % 10;
    const x = gridX + c * (sq + gap);
    const y = gridY + r * (sq + gap);
    const delay = (0.12 + i * 0.022).toFixed(2);
    cells.push(
      `<rect x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${palette.squares[0]}"/>`,
      `<rect class="lsq" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="4" fill="${squareColors[i]}" style="animation-delay:${delay}s"/>`
    );
  }

  let usedText = "LANGUAGESSample data1 square = 1%";
  const legendX = 308;
  const legendY = 104;
  const legendItems = top.map((lang, idx) => {
    const pct = `${counts[idx]}%`;
    usedText += lang.name + pct;
    const y = legendY + idx * 42;
    return `
      <g transform="translate(${legendX}, ${y})">
        <rect x="0" y="-12" width="14" height="14" rx="3.5" fill="${langShades[idx % langShades.length]}"/>
        <text x="24" y="0" class="mono" font-size="15" font-weight="700" fill="${palette.text}">${escapeXml(lang.name)}</text>
        <text x="${W - legendX - 36}" y="0" text-anchor="end" class="mono" font-size="15" font-weight="400" fill="${palette.secondary}">${pct}</text>
      </g>
    `;
  });

  const fontCss = await buildFontFaceCss(usedText);
  const styles = `
    .lsq {
      transform-box: fill-box;
      transform-origin: center;
      animation: langPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes langPop {
      0%, 2% { opacity: 0; transform: scale(0.2); }
      8%, 87% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.2); }
    }
  `;

  const body = `
    <g transform="translate(32, 30)">
      <rect x="0" y="0" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="22" y="11" class="mono" font-size="13" font-weight="700" letter-spacing="1.4" fill="${palette.secondary}">LANGUAGES</text>
    </g>
    ${data.isSample ? sampleBadge(palette, W - 124, 24) : ""}
    <line x1="32" y1="58" x2="${W - 32}" y2="58" stroke="${palette.border}" stroke-width="1"/>
    ${cells.join("")}
    ${legendItems.join("")}
    <text x="${legendX}" y="${H - 28}" class="mono" font-size="12" font-weight="400" fill="${palette.secondary}">1 square = 1%</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: "Top Languages",
    fontCss,
    styles,
    body,
    palette,
  });
}

// 6. STREAK CARD (1280x320, full year graph + longest streak lighting up day by day)
async function renderStreak(data, palette, mode) {
  const W = 1280;
  const H = 310;
  const { weeks, totalContributions, streaks } = data.calendar;

  const levelMap = {
    NONE: 0,
    FIRST_QUARTILE: 1,
    SECOND_QUARTILE: 2,
    THIRD_QUARTILE: 3,
    FOURTH_QUARTILE: 4,
  };

  const graphX = 40;
  const graphY = 98;
  const sq = 13;
  const gap = 3.5;

  const startDate = streaks.longestStart;
  const endDate = streaks.longestEnd;
  let streakStep = 0;

  const squaresMarkup = [];
  const visibleWeeks = weeks.slice(-52);

  visibleWeeks.forEach((week, wIdx) => {
    week.contributionDays.forEach((day, dIdx) => {
      const x = (graphX + wIdx * (sq + gap)).toFixed(1);
      const y = (graphY + dIdx * (sq + gap)).toFixed(1);
      const lvl = levelMap[day.contributionLevel] ?? 0;
      const inLongest =
        startDate && endDate && day.date >= startDate && day.date <= endDate && day.contributionCount > 0;

      const baseDelay = (wIdx * 0.025 + dIdx * 0.015).toFixed(2);
      if (inLongest) {
        const hlDelay = (1.8 + streakStep * 0.11).toFixed(2);
        streakStep += 1;
        const glowColor = mode === "dark" ? palette.squares[4] : palette.squares[3];
        squaresMarkup.push(
          `<rect class="cal" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[Math.max(1, lvl)]}" style="animation-delay:${baseDelay}s"/>`,
          `<rect class="stk" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${glowColor}" stroke="${palette.text}" stroke-width="1" style="animation-delay:${hlDelay}s"/>`
        );
      } else {
        squaresMarkup.push(
          `<rect class="cal" x="${x}" y="${y}" width="${sq}" height="${sq}" rx="3" fill="${palette.squares[lvl]}" style="animation-delay:${baseDelay}s"/>`
        );
      }
    });
  });

  const panelX = 936;
  const longestRange =
    streaks.longest > 0
      ? `${formatDateShort(streaks.longestStart)} – ${formatDateShort(streaks.longestEnd)}`
      : "No streak yet";
  const currentRange =
    streaks.current > 0
      ? `${formatDateShort(streaks.currentStart)} – ${formatDateShort(streaks.currentEnd)}`
      : "0 days active";

  const totalText = String(totalContributions);
  const currentText = `${streaks.current}d`;
  const longestText = `${streaks.longest}d`;

  const usedText = `STREAKSample dataTotal contributionsCurrent streakLongest streakLast 12 months${totalText}${currentText}${longestText}${longestRange}${currentRange}`;
  const fontCss = await buildFontFaceCss(usedText);

  const styles = `
    .cal {
      animation: calFade 14s ease-in-out infinite;
    }
    .stk {
      transform-box: fill-box;
      transform-origin: center;
      animation: streakLight 14s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    @keyframes calFade {
      0%, 2% { opacity: 0.15; }
      10%, 88% { opacity: 1; }
      94%, 100% { opacity: 0.15; }
    }
    @keyframes streakLight {
      0%, 10% { opacity: 0; transform: scale(0.35); }
      17% { opacity: 1; transform: scale(1.18); }
      22%, 87% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.4); }
    }
  `;

  const body = `
    <g transform="translate(40, 32)">
      <rect x="0" y="0" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
      <text x="22" y="11" class="mono" font-size="13" font-weight="700" letter-spacing="1.4" fill="${palette.secondary}">STREAK</text>
      <text x="108" y="11" class="mono" font-size="12" font-weight="400" fill="${palette.secondary}">Last 12 months</text>
    </g>
    ${data.isSample ? sampleBadge(palette, W - 136, 26) : ""}
    <line x1="40" y1="60" x2="${W - 40}" y2="60" stroke="${palette.border}" stroke-width="1"/>
    <g>${squaresMarkup.join("")}</g>
    <line x1="${panelX - 24}" y1="84" x2="${panelX - 24}" y2="${H - 32}" stroke="${palette.border}" stroke-width="1"/>
    <g transform="translate(${panelX}, 94)">
      <text x="0" y="0" class="mono" font-size="12" font-weight="400" fill="${palette.secondary}">Total contributions</text>
      <text x="0" y="34" class="mono" font-size="30" font-weight="700" fill="${palette.text}">${escapeXml(totalText)}</text>

      <text x="0" y="74" class="mono" font-size="12" font-weight="400" fill="${palette.secondary}">Longest streak</text>
      <text x="0" y="106" class="mono" font-size="26" font-weight="700" fill="${palette.squares[3]}">${escapeXml(longestText)}</text>
      <text x="86" y="103" class="mono" font-size="12" font-weight="400" fill="${palette.secondary}">${escapeXml(longestRange)}</text>

      <text x="0" y="146" class="mono" font-size="12" font-weight="400" fill="${palette.secondary}">Current streak</text>
      <text x="0" y="178" class="mono" font-size="26" font-weight="700" fill="${palette.text}">${escapeXml(currentText)}</text>
      <text x="86" y="175" class="mono" font-size="12" font-weight="400" fill="${palette.secondary}">${escapeXml(currentRange)}</text>
    </g>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: "Contribution Streak",
    fontCss,
    styles,
    body,
    palette,
  });
}

// 7a. PROJECTS HEADING CARD (1280x74)
async function renderProjectsHeading(palette) {
  const W = 1280;
  const H = 74;
  const usedText = "PROJECTSSelected work";
  const fontCss = await buildFontFaceCss(usedText);

  const sqs = [];
  for (let i = 0; i < 8; i++) {
    const delay = (0.1 + i * 0.1).toFixed(2);
    const shade = palette.squares[(i % 4) + 1];
    sqs.push(
      `<rect class="hsq" x="${W - 40 - (8 - i) * 18}" y="30" width="12" height="12" rx="3" fill="${shade}" style="animation-delay:${delay}s"/>`
    );
  }

  const styles = `
    .hsq {
      animation: hPop 11s ease-in-out infinite;
    }
    @keyframes hPop {
      0%, 2% { opacity: 0.2; }
      10%, 86% { opacity: 1; }
      93%, 100% { opacity: 0.2; }
    }
  `;

  const body = `
    <rect x="40" y="31" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
    <text x="64" y="42" class="mono" font-size="15" font-weight="700" letter-spacing="1.6" fill="${palette.text}">PROJECTS</text>
    <text x="170" y="42" class="mono" font-size="13" font-weight="400" fill="${palette.secondary}">Selected work</text>
    ${sqs.join("")}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: "Projects",
    fontCss,
    styles,
    body,
    palette,
  });
}

// 7b. PROJECT CARD (630x220, half width)
async function renderProjectCard(project, idx, palette) {
  const W = 630;
  const H = 220;
  const descLines = wrapText(project.description, 48, 2);
  const tags = (project.tags ?? []).slice(0, 3);

  const usedText =
    project.name + descLines.join("") + project.language + tags.join("") + "↗";
  const fontCss = await buildFontFaceCss(usedText);

  // Decorative 3x3 animated contribution grid in top-right
  const rand = seededRandom(100 + idx * 31);
  const miniSquares = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const lvl = Math.floor(rand() * 5);
      const delay = (0.15 + (r * 3 + c) * 0.08).toFixed(2);
      miniSquares.push(
        `<rect class="msq" x="${W - 76 + c * 15}" y="${26 + r * 15}" width="11" height="11" rx="2.5" fill="${palette.squares[lvl]}" style="animation-delay:${delay}s"/>`
      );
    }
  }

  let tagX = 32;
  const tagPills = tags.map((tag, tIdx) => {
    const pillW = Math.max(54, tag.length * 9 + 22);
    const delay = (0.45 + tIdx * 0.14).toFixed(2);
    const markup = `
      <g class="ptag" style="animation-delay:${delay}s">
        <rect x="${tagX}" y="164" width="${pillW}" height="26" rx="6" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
        <text x="${tagX + pillW / 2}" y="181" text-anchor="middle" class="mono" font-size="12" font-weight="700" fill="${palette.secondary}">${escapeXml(tag)}</text>
      </g>
    `;
    tagX += pillW + 10;
    return markup;
  });

  const styles = `
    .msq {
      transform-box: fill-box;
      transform-origin: center;
      animation: projPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    .ptag {
      animation: tagFade 12s ease-in-out infinite;
    }
    @keyframes projPop {
      0%, 2% { opacity: 0; transform: scale(0.3); }
      10%, 87% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.3); }
    }
    @keyframes tagFade {
      0%, 4% { opacity: 0; transform: translateY(5px); }
      12%, 87% { opacity: 1; transform: translateY(0); }
      93%, 100% { opacity: 0; transform: translateY(4px); }
    }
  `;

  const body = `
    <rect x="32" y="30" width="12" height="12" rx="3" fill="${palette.squares[3]}"/>
    <text x="54" y="42" class="mono" font-size="20" font-weight="700" fill="${palette.text}">${escapeXml(project.name)}</text>
    ${miniSquares.join("")}
    ${descLines
      .map(
        (line, i) =>
          `<text x="32" y="${84 + i * 24}" class="mono" font-size="14" font-weight="400" fill="${palette.secondary}">${escapeXml(line)}</text>`
      )
      .join("")}
    <g transform="translate(32, 134)">
      <circle cx="5" cy="5" r="5" fill="${palette.squares[3]}"/>
      <text x="18" y="9" class="mono" font-size="13" font-weight="700" fill="${palette.text}">${escapeXml(project.language)}</text>
    </g>
    ${tagPills.join("")}
    <text x="${W - 32}" y="182" text-anchor="end" class="mono" font-size="16" font-weight="700" fill="${palette.squares[3]}">↗</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${project.name} — ${project.description}`,
    fontCss,
    styles,
    body,
    palette,
  });
}

// 8. LINK BUTTON CARD (300x104, 4 across at 23%)
async function renderLinkCard(link, idx, palette) {
  const W = 300;
  const H = 104;
  const usedText = link.label + link.handle;
  const fontCss = await buildFontFaceCss(usedText);
  const iconSvg = getIconSvg(link.icon, palette.squares[3], 28);

  const dots = [0, 1, 2].map((d) => {
    const delay = (0.2 + idx * 0.12 + d * 0.1).toFixed(2);
    return `<rect class="ldot" x="${W - 58 + d * 14}" y="20" width="10" height="10" rx="2.5" fill="${palette.squares[d + 1]}" style="animation-delay:${delay}s"/>`;
  });

  const styles = `
    .ldot {
      transform-box: fill-box;
      transform-origin: center;
      animation: linkPop 11s ease-in-out infinite;
    }
    @keyframes linkPop {
      0%, 2% { opacity: 0.2; transform: scale(0.4); }
      10%, 86% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0.2; transform: scale(0.4); }
    }
  `;

  const body = `
    <rect x="20" y="24" width="56" height="56" rx="12" fill="${palette.squares[0]}" stroke="${palette.border}" stroke-width="1"/>
    <g transform="translate(34, 38)">${iconSvg}</g>
    <text x="90" y="48" class="mono" font-size="16" font-weight="700" fill="${palette.text}">${escapeXml(link.label)}</text>
    <text x="90" y="70" class="mono" font-size="12" font-weight="400" fill="${palette.secondary}">${escapeXml(link.handle)}</text>
    ${dots.join("")}
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: `${link.label} (${link.handle})`,
    fontCss,
    styles,
    body,
    palette,
  });
}

// 9. FOOTER CARD (1280x110, git push origin main + progress bar of squares + Everything up-to-date)
async function renderFooter(palette) {
  const W = 1280;
  const H = 110;
  const cmdText = "$ git push origin main";
  const doneText = "Everything up-to-date";
  const usedText = cmdText + doneText;
  const fontCss = await buildFontFaceCss(usedText);

  const totalSq = 28;
  const barX = 330;
  const barY = 46;
  const sq = 16;
  const gap = 5;

  const barRects = [];
  for (let i = 0; i < totalSq; i++) {
    const x = barX + i * (sq + gap);
    const delay = (0.3 + i * 0.065).toFixed(2);
    const shadeIdx = i < 7 ? 1 : i < 15 ? 2 : i < 23 ? 3 : 4;
    barRects.push(
      `<rect x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="3.5" fill="${palette.squares[0]}"/>`,
      `<rect class="fsq" x="${x}" y="${barY}" width="${sq}" height="${sq}" rx="3.5" fill="${palette.squares[shadeIdx]}" style="animation-delay:${delay}s"/>`
    );
  }

  const styles = `
    .fsq {
      transform-box: fill-box;
      transform-origin: center;
      animation: fillBar 11s cubic-bezier(0.22, 1, 0.36, 1) infinite;
    }
    .fdone {
      animation: doneReveal 11s ease-in-out infinite;
    }
    @keyframes fillBar {
      0%, 2% { opacity: 0; transform: scale(0.25); }
      10%, 87% { opacity: 1; transform: scale(1); }
      93%, 100% { opacity: 0; transform: scale(0.25); }
    }
    @keyframes doneReveal {
      0%, 20% { opacity: 0; transform: translateX(-6px); }
      28%, 87% { opacity: 1; transform: translateX(0); }
      93%, 100% { opacity: 0; transform: translateX(-6px); }
    }
  `;

  const body = `
    <text x="40" y="60" class="mono" font-size="16" font-weight="700" fill="${palette.text}">${escapeXml(cmdText)}</text>
    <g>${barRects.join("")}</g>
    <text class="fdone mono" x="${W - 40}" y="60" text-anchor="end" font-size="15" font-weight="700" fill="${palette.squares[3]}">${escapeXml(doneText)}</text>
  `;

  return wrapSvg({
    width: W,
    height: H,
    title: "git push origin main — Everything up-to-date",
    fontCss,
    styles,
    body,
    palette,
  });
}

function pictureTag(name, alt, width) {
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="profile/cards/${name}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="profile/cards/${name}-light.svg"><img alt="${escapeXml(alt)}" src="profile/cards/${name}-dark.svg" width="${width}"></picture>`;
}

function buildReadme(config) {
  const projects = config.projects.slice(0, 4);
  const links = config.links.slice(0, 4);

  const projectLink = (p, i) =>
    `<a href="${escapeXml(p.url)}">${pictureTag(`project-${i}`, `${p.name}: ${p.description}`, "49%")}</a>`;

  const linkBtn = (l, i) =>
    `<a href="${escapeXml(l.url)}">${pictureTag(`link-${i}`, `${l.label} (${l.handle})`, "23%")}</a>`;

  return `<p align="center">
  ${pictureTag("header", `${config.name} — ${config.role}`, "100%")}
</p>

<p align="center">
  ${pictureTag("about", `About ${config.name} as a git log`, "100%")}
</p>

<p align="center">
  ${pictureTag("stack", `Tech stack of ${config.name}`, "100%")}
</p>

<p align="center">
  ${pictureTag("stats", `GitHub statistics for @${config.username}`, "49%")}
  &nbsp;
  ${pictureTag("languages", `Top programming languages for @${config.username}`, "49%")}
</p>

<p align="center">
  ${pictureTag("streak", `Contribution streak graph for @${config.username}`, "100%")}
</p>

<p align="center">
  ${pictureTag("projects-heading", "Selected projects", "100%")}
</p>

<p align="center">
  ${projectLink(projects[0], 0)}
  &nbsp;
  ${projectLink(projects[1], 1)}
</p>

<p align="center">
  ${projectLink(projects[2], 2)}
  &nbsp;
  ${projectLink(projects[3], 3)}
</p>

<p align="center">
  ${links.map((l, i) => linkBtn(l, i)).join("\n  &nbsp;\n  ")}
</p>

<p align="center">
  ${pictureTag("footer", "git push origin main — Everything up-to-date", "100%")}
</p>
`;
}

async function main() {
  const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));
  await loadFonts();

  let data;
  try {
    const raw = await fs.readFile(DATA_PATH, "utf8");
    data = { ...JSON.parse(raw), isSample: false };
    console.log("Using fetched GitHub data from profile/data/github.json");
  } catch {
    data = buildSampleData(config);
    console.log("No fetched data found; using sample data (labeled on cards).");
  }

  const avatarFullPath = path.resolve(ROOT, config.avatar);
  const avatarData = await loadAvatarGrid(avatarFullPath);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const outputs = [];
  for (const mode of ["light", "dark"]) {
    const palette = config.theme[mode];

    outputs.push([`header-${mode}.svg`, await renderHeader(config, palette, mode, avatarData)]);
    outputs.push([`about-${mode}.svg`, await renderAbout(config, palette)]);
    outputs.push([`stack-${mode}.svg`, await renderStack(config, palette)]);
    outputs.push([`stats-${mode}.svg`, await renderStats(data, palette)]);
    outputs.push([`languages-${mode}.svg`, await renderLanguages(data, palette)]);
    outputs.push([`streak-${mode}.svg`, await renderStreak(data, palette, mode)]);
    outputs.push([`projects-heading-${mode}.svg`, await renderProjectsHeading(palette)]);

    for (let i = 0; i < Math.min(4, config.projects.length); i++) {
      outputs.push([
        `project-${i}-${mode}.svg`,
        await renderProjectCard(config.projects[i], i, palette),
      ]);
    }
    for (let i = 0; i < Math.min(4, config.links.length); i++) {
      outputs.push([
        `link-${i}-${mode}.svg`,
        await renderLinkCard(config.links[i], i, palette),
      ]);
    }
    outputs.push([`footer-${mode}.svg`, await renderFooter(palette)]);
  }

  await Promise.all(
    outputs.map(([file, svg]) => fs.writeFile(path.join(CARDS_DIR, file), svg, "utf8"))
  );

  const readme = buildReadme(config);
  await fs.writeFile(path.join(ROOT, "README.md"), readme, "utf8");

  console.log(`Rendered ${outputs.length} SVG cards into profile/cards/ and updated README.md.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
