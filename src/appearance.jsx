import React from "react";
import { Check } from "lucide-react";
import { palettes, colors, darkPalette } from "./appearance.js";
export function Appearance({ prefs, pref }) {
  return (
    <article>
      <h3>Appearance</h3>
      <div className="paletteList">
        {Object.keys(palettes).map((name) => {
          const selected = prefs.palette === name;
          return (
            <button
              key={name}
              aria-pressed={selected}
              onClick={() =>
                pref({
                  palette: name,
                  theme: darkPalette(name) ? "Dark" : "Light",
                  customAccent: false,
                })
              }
            >
              <span style={colors(name)} className="paletteDemo">
                <span />
                <span />
                <span />
                <span />
              </span>
              <span>
                {name}
                {selected && <Check />}
              </span>
            </button>
          );
        })}
      </div>
      <div className="line wrap visualOptions">
        <label>
          Typeface
          <select
            value={prefs.font || "Inter"}
            onChange={(e) => pref({ font: e.target.value })}
          >
            <option>Inter</option>
            <option>System UI</option>
            <option>Serif headings</option>
          </select>
        </label>
        <label>
          Density
          <select
            value={prefs.density || "Comfortable"}
            onChange={(e) => pref({ density: e.target.value })}
          >
            <option>Comfortable</option>
            <option>Compact</option>
          </select>
        </label>
        <label className="checkLine">
          <input
            type="checkbox"
            checked={!!prefs.still}
            onChange={(e) => pref({ still: e.target.checked })}
          />
          Reduce motion
        </label>
      </div>
    </article>
  );
}
