import { mkdirSync, copyFileSync } from "node:fs";
// Keep receipt recognition offline in both Vite and packaged Electron.
const dest = "public/assets/ocr";
mkdirSync(dest, { recursive: true });
for (const path of [
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
]) {
  copyFileSync("node_modules/" + path, dest + "/" + path.split("/").at(-1));
}
export default { base: "./" };
