// Tema visual untuk tiap preset musik (nama preset sama dengan scripts/generate-music.mjs)
export const PRESET_IDS = [
  "deep-sleep",
  "calm-piano",
  "rain-night",
  "ocean-meditation",
] as const;

export type PresetId = (typeof PRESET_IDS)[number];

export type Theme = {
  label: string;
  /** warna gradasi latar: atas -> bawah */
  sky: [string, string, string];
  /** warna blob cahaya (aurora) */
  glows: [string, string, string];
  accent: string;
  text: string;
  scene: "stars" | "piano" | "rain" | "ocean";
};

export const THEMES: Record<PresetId, Theme> = {
  "deep-sleep": {
    label: "Deep Sleep",
    sky: ["#050816", "#0d1433", "#1b1f4b"],
    glows: ["#3b4bd6", "#7b4fd0", "#1f7ab8"],
    accent: "#c9d4ff",
    text: "#eef1ff",
    scene: "stars",
  },
  "calm-piano": {
    label: "Calm Piano",
    sky: ["#1a1020", "#3a2238", "#6b3d4a"],
    glows: ["#f0a37a", "#c2607a", "#f6d29a"],
    accent: "#ffe2c4",
    text: "#fff6ee",
    scene: "piano",
  },
  "rain-night": {
    label: "Rain Night",
    sky: ["#04090f", "#0b1a26", "#14303d"],
    glows: ["#2a7d8c", "#1d4e78", "#5a8f9e"],
    accent: "#bfe7ee",
    text: "#eaf8fb",
    scene: "rain",
  },
  "ocean-meditation": {
    label: "Ocean Meditation",
    sky: ["#03121c", "#073046", "#0d5a73"],
    glows: ["#1fb5c9", "#3e7fd6", "#7fe0d2"],
    accent: "#c8fbff",
    text: "#effdff",
    scene: "ocean",
  },
};
