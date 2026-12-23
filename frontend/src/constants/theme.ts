import { useColorScheme } from "react-native";

/**
 * Trail yellow is reserved for the route itself and for starting to follow it.
 * Sign colors are the same in light and dark mode, as they are on a real sign.
 */
const shared = {
  sign: "#12462F",
  signDeep: "#0B2E1F",
  signText: "#F6F4EC",
  signTextMuted: "#BCD0C3",
  signLine: "rgba(246,244,236,0.55)",
  trail: "#F7BD1E",
  onTrail: "#1B2208",
};

export const palette = {
  light: {
    ...shared,
    ground: "#F3F2EB",
    surface: "#FFFFFF",
    raised: "#FFFFFF",
    fill: "#E9E9E0",
    ink: "#14231B",
    inkMuted: "#55635A",
    separator: "#DCDDD2",
    tint: "#17633F",
    onTint: "#FFFFFF",
    danger: "#B3261E",
    trailCasing: "#0B2E1F",
    tabBar: "rgba(255,255,255,0.72)",
    shadow: 0.16,
  },
  dark: {
    ...shared,
    ground: "#0D1411",
    surface: "#18211C",
    raised: "#2A3930",
    fill: "#2B3831",
    ink: "#EEF2EA",
    inkMuted: "#A4B3A9",
    separator: "#2C3932",
    tint: "#7FD3A4",
    onTint: "#0B2E1F",
    danger: "#FF8A80",
    trailCasing: "#050A07",
    tabBar: "rgba(20,28,24,0.72)",
    shadow: 0.5,
  },
};

export type Theme = typeof palette.light & { scheme: "light" | "dark" };

export const useTheme = (): Theme => {
  const scheme = useColorScheme() === "dark" ? "dark" : "light";
  return { ...palette[scheme], scheme };
};

/** Apple's text styles. React Native scales these with Dynamic Type. */
export const type = {
  largeTitle: { fontSize: 34, lineHeight: 41, fontWeight: "700" },
  title1: { fontSize: 28, lineHeight: 34, fontWeight: "700" },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: "700" },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
  body: { fontSize: 17, lineHeight: 22, fontWeight: "400" },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: "400" },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: "400" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "500" },
} as const;

/** Overpass, drawn from highway signs. Only used on signs and brand moments. */
export const signFont = {
  bold: "Overpass_700Bold",
  heavy: "Overpass_800ExtraBold",
} as const;

export const space = { xs: 4, s: 8, m: 12, l: 16, xl: 20, xxl: 32 } as const;
export const radius = { s: 10, m: 14, l: 22 } as const;

export const mapStyle = {
  light: "mapbox://styles/mapbox/outdoors-v12",
  dark: "mapbox://styles/mapbox/dark-v11",
} as const;

/** Cluj-Napoca, the only area the routing data covers. */
export const DEFAULT_CENTER: [number, number] = [23.5899, 46.7694];
