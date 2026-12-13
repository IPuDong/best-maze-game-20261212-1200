// The five depths of Lanterndeep. Each one is bigger, darker and less
// forgiving than the last, and each teaches one new thing to fear or use.

export const LEVELS = [
  {
    name: "Mosslight Entry",
    subtitle: "Learn the lantern. Find the brass key.",
    cols: 15, rows: 11, par: 75,
    stars: 5, oilFlasks: 2, traps: 3, wardens: 0, portals: false, braid: 0.10,
    palette: {
      floorA: "#24382c", floorB: "#1d2f24", wall: "#4a6b52", wallDark: "#2c4634",
      wallTop: "#6f9778", accent: "#9fe870", glow: "#ffd97a", fog: "#050a07",
      panel: "#101b13", ink: "#eaf6df",
    },
  },
  {
    name: "Ember Halls",
    subtitle: "A warden walks these halls. Do not let it touch you.",
    cols: 19, rows: 13, par: 110,
    stars: 7, oilFlasks: 3, traps: 6, wardens: 1, portals: false, braid: 0.12,
    palette: {
      floorA: "#3a2721", floorB: "#2e1f1a", wall: "#7a4a38", wallDark: "#4c2c20",
      wallTop: "#a9745a", accent: "#ffb35c", glow: "#ffe08a", fog: "#0d0503",
      panel: "#1d100b", ink: "#fdeedd",
    },
  },
  {
    name: "Frostbound Deep",
    subtitle: "Moon gates fold the deep in two. Cracked ice costs time.",
    cols: 23, rows: 15, par: 145,
    stars: 9, oilFlasks: 3, traps: 9, wardens: 2, portals: true, braid: 0.14,
    palette: {
      floorA: "#22384a", floorB: "#1a2c3c", wall: "#4d7594", wallDark: "#2d4a61",
      wallTop: "#86b4cf", accent: "#8fe8ff", glow: "#fff0b3", fog: "#040a12",
      panel: "#0b1722", ink: "#e6f5ff",
    },
  },
  {
    name: "The Violet Warren",
    subtitle: "Two wardens, thin oil, and a key that hides far from the gate.",
    cols: 27, rows: 17, par: 185,
    stars: 11, oilFlasks: 4, traps: 12, wardens: 2, portals: true, braid: 0.16,
    palette: {
      floorA: "#332544", floorB: "#281c38", wall: "#644a86", wallDark: "#3e2c56",
      wallTop: "#9478b8", accent: "#d9a7ff", glow: "#ffe6a3", fog: "#090512",
      panel: "#150d24", ink: "#f3eaff",
    },
  },
  {
    name: "Heart of Lanterndeep",
    subtitle: "Three wardens guard the last gate. Keep the flame alive.",
    cols: 31, rows: 19, par: 235,
    stars: 13, oilFlasks: 4, traps: 16, wardens: 3, portals: true, braid: 0.18,
    palette: {
      floorA: "#3d3420", floorB: "#2f2817", wall: "#8a743f", wallDark: "#57471f",
      wallTop: "#c2a55e", accent: "#ffd94d", glow: "#fff3b0", fog: "#0c0903",
      panel: "#1c1608", ink: "#fff6da",
    },
  },
];

export const TUNING = {
  walkSpeed: 5.4,          // cells per second
  sprintSpeed: 7.8,
  wardenSpeed: 2.3,
  wardenScent: 4,          // corridor distance at which a warden starts hunting
  oilDrainPerSecond: 0.5,  // a full lantern lasts about three minutes
  oilSprintExtra: 1.1,
  oilFlaskRefill: 38,
  trapTimePenalty: 5,
  trapOilPenalty: 8,
  wardenTimePenalty: 10,
  wardenOilPenalty: 15,
  starScore: 150,
  levelBaseScore: 1000,
};
