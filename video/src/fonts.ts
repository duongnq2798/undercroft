import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

// the same OFL files the web client ships
export const fontsReady = Promise.all([
  loadFont({ family: "Young Serif", url: staticFile("fonts/young-serif-latin-400-normal.woff2"), weight: "400" }),
  loadFont({ family: "Courier Prime", url: staticFile("fonts/courier-prime-latin-400-normal.woff2"), weight: "400" }),
  loadFont({ family: "Courier Prime", url: staticFile("fonts/courier-prime-latin-700-normal.woff2"), weight: "700" }),
  loadFont({ family: "Courier Prime", url: staticFile("fonts/courier-prime-latin-400-italic.woff2"), weight: "400", style: "italic" }),
  loadFont({ family: "Atkinson Hyperlegible", url: staticFile("fonts/atkinson-hyperlegible-latin-400-normal.woff2"), weight: "400" }),
  loadFont({ family: "Atkinson Hyperlegible", url: staticFile("fonts/atkinson-hyperlegible-latin-700-normal.woff2"), weight: "700" }),
]);
