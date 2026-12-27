export const palettes = {
  Porcelain: ["#ffffff", "#f6f7fc", "#e5e7f0", "#202339", "#636a80", "#6b52d9"],
  Sage: ["#fcfdfa", "#edf4ed", "#dce6dd", "#1c362e", "#526b60", "#25745c"],
  Sandstone: ["#fffdf8", "#f8f2e9", "#ebe1d4", "#3a2c26", "#776356", "#995636"],
  Glacier: ["#fcfeff", "#edf5fc", "#dae6f2", "#142e48", "#52687c", "#2363b6"],
  Blossom: ["#fffdfd", "#faf3f5", "#eee1e6", "#372633", "#785b6a", "#a93b69"],
  Fjord: ["#11242c", "#0b1c22", "#28454e", "#ecf8f8", "#a0bcc1", "#197977"],
  Midnight: ["#15182a", "#1c2037", "#313651", "#f0f2ff", "#afb6d1", "#7857d6"],
  Graphite: ["#202125", "#292b30", "#3b3e44", "#f8f8f9", "#bcbfc6", "#526fbd"],
  OLED: ["#000000", "#0c0c0e", "#28292b", "#fafafa", "#b8b8bf", "#276f69"],
};
export const darkPalette = (name) =>
  ["Midnight", "Graphite", "OLED", "Fjord"].includes(name);
export function colors(name) {
  const values = palettes[name];
  return Object.fromEntries(
    ["paper", "side", "line", "text", "dim", "accent"].map((k, i) => [
      "--" + k,
      values[i],
    ]),
  );
}
