import type { TextStyle } from "react-native";

/** TikTok-inspired dark palette tuned for Prism-quality legibility. */
export const colors = {
  black: "#050507",
  ink: "#0B0B0F",
  surface: "#15151B",
  surface2: "#1E1E26",
  surface3: "#2A2A34",
  line: "rgba(255,255,255,0.12)",
  lineSoft: "rgba(255,255,255,0.07)",
  text: "#FFFFFF",
  textDim: "rgba(255,255,255,0.72)",
  textFaint: "rgba(255,255,255,0.46)",
  cyan: "#25F4EE",
  red: "#FE2C55",
  pink: "#FF3B6B",
  gold: "#FFD43B",
  green: "#3BE28B",
  white: "#FFFFFF",
} as const;

export const fonts = {
  bold: "DMSans_700Bold",
  semi: "DMSans_600SemiBold",
  medium: "DMSans_500Medium",
  body: "DMSans_400Regular",
  display: "BricolageGrotesque_700Bold",
  displayHeavy: "BricolageGrotesque_800ExtraBold",
  displaySemi: "BricolageGrotesque_600SemiBold",
} as const;

export const type = {
  caption: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: colors.text } as TextStyle,
  meta: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint } as TextStyle,
  title: { fontFamily: fonts.display, fontSize: 24, letterSpacing: -0.6, color: colors.text } as TextStyle,
  eyebrow: { fontFamily: fonts.bold, fontSize: 10, letterSpacing: 1.5, textTransform: "uppercase", color: colors.textFaint } as TextStyle,
};
