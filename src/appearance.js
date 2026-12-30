export const palettes = {
  Obsidian: ["#0b0d10", "#171b22", "#30363d", "#f3f4f6", "#9ca3af", "#8b5cf6"],
  Midnight: ["#15182a", "#1c2037", "#313651", "#f0f2ff", "#afb6d1", "#7857d6"],
  Graphite: ["#202125", "#292b30", "#3b3e44", "#f8f8f9", "#bcbfc6", "#526fbd"],
  OLED: ["#000000", "#0c0c0e", "#28292b", "#fafafa", "#b8b8bf", "#276f69"],
  Fjord: ["#11242c", "#0b1c22", "#28454e", "#ecf8f8", "#a0bcc1", "#197977"],
  Nebula: ["#241c35", "#19142a", "#453857", "#f6efff", "#c5b2dc", "#8050c2"],
  Pine: ["#142921", "#0e1e19", "#304c40", "#effbf2", "#accab9", "#247557"],
  Espresso: ["#281f1c", "#1e1614", "#503d34", "#fff2df", "#cfb6a4", "#a35032"],
  Porcelain: ["#ffffff", "#f6f7fc", "#e5e7f0", "#202339", "#636a80", "#6b52d9"],
  Sage: ["#fcfdfa", "#edf4ed", "#dce6dd", "#1c362e", "#526b60", "#25745c"],
  Sandstone: ["#fffdf8", "#f8f2e9", "#ebe1d4", "#3a2c26", "#776356", "#995636"],
  Glacier: ["#fcfeff", "#edf5fc", "#dae6f2", "#142e48", "#52687c", "#2363b6"],
  Blossom: ["#fffdfd", "#faf3f5", "#eee1e6", "#372633", "#785b6a", "#a93b69"],
  Lavender: ["#fefcff", "#f2edfb", "#e3daf3", "#302344", "#69577b", "#7542b2"],
  Citrus: ["#fffffc", "#f7f8df", "#e5e7c8", "#303619", "#646842", "#587015"],
  Lagoon: ["#fbffff", "#e6f8f7", "#cce8e5", "#123437", "#476968", "#087174"],
};
export const darkNames = [
  "Obsidian",
  "Midnight",
  "Graphite",
  "OLED",
  "Fjord",
  "Nebula",
  "Pine",
  "Espresso",
];
export const lightNames = Object.keys(palettes).filter(
  (n) => !darkNames.includes(n),
);
export const darkPalette = (name) => darkNames.includes(name);
export function colors(name) {
  const values = palettes[name];
  return Object.fromEntries(
    ["paper", "side", "line", "text", "dim", "accent"].map((k, i) => [
      "--" + k,
      values[i],
    ]),
  );
}
