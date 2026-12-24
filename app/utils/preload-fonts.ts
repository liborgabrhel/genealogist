const fontMap = {
  regular: "IBMPlexMono-Regular",
  text: "IBMPlexMono-Text",
  medium: "IBMPlexMono-Medium",
  semibold: "IBMPlexMono-SemiBold",
  bold: "IBMPlexMono-Bold",
}

/** The addresses of the fonts to preload, the same as in `fonts.css`. */
export const fontHrefs = (...fonts: (keyof typeof fontMap)[]) =>
  fonts.map((font) => `/fonts/${fontMap[font]}.woff2?v=1.1.0`)