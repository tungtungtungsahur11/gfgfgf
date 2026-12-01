import { continueRender, delayRender, staticFile } from "remotion";
import { loadFont } from "@remotion/fonts";

const FILES: { family: string; file: string; weight: string }[] = [
  { family: "Inter", file: "inter-latin-400-normal.woff2", weight: "400" },
  { family: "Inter", file: "inter-latin-500-normal.woff2", weight: "500" },
  { family: "Inter", file: "inter-latin-600-normal.woff2", weight: "600" },
  { family: "Inter", file: "inter-latin-700-normal.woff2", weight: "700" },
  { family: "Inter", file: "inter-latin-800-normal.woff2", weight: "800" },
  { family: "Inter Tight", file: "inter-tight-latin-600-normal.woff2", weight: "600" },
  { family: "Inter Tight", file: "inter-tight-latin-700-normal.woff2", weight: "700" },
  { family: "Inter Tight", file: "inter-tight-latin-800-normal.woff2", weight: "800" },
  { family: "Inter Tight", file: "inter-tight-latin-900-normal.woff2", weight: "900" },
];

let loaded = false;
export const ensureFonts = () => {
  if (loaded) return;
  loaded = true;
  const handle = delayRender("Schriften laden");
  Promise.all(
    FILES.map((f) =>
      loadFont({ family: f.family, url: staticFile(`fonts/${f.file}`), weight: f.weight, format: "woff2" }),
    ),
  )
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error(err);
      continueRender(handle);
    });
};
