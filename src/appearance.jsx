import React from "react";
import { Check } from "lucide-react";
import {
  darkNames,
  lightNames,
  colors,
  darkPalette,
} from "./appearance.js";

function PaletteGroup({ title, names, prefs, pref }) {
  return (
    <div className="paletteGroup">
      <div className="paletteGroupLabel">{title}</div>
      <div className="paletteList">
        {names.map((name) => {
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
    </div>
  );
}

export function Appearance({ prefs, pref }) {
  return (
    <article>
      <h3>Appearance</h3>
      <div className="line themeModeRow">
        {["Dark", "Light", "System"].map((t) => (
          <button
            key={t}
            className={!prefs.palette && prefs.theme === t ? "active" : "outline"}
            onClick={() => pref({ theme: t, palette: undefined })}
          >
            {t}
          </button>
        ))}
      </div>
      <PaletteGroup title="Dark themes" names={darkNames} prefs={prefs} pref={pref} />
      <PaletteGroup title="Light themes" names={lightNames} prefs={prefs} pref={pref} />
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

export function QuickThemePicker({ prefs, pref, close }) {
  const apply = (name) => {
    pref({
      palette: name,
      theme: darkPalette(name) ? "Dark" : "Light",
      customAccent: false,
    });
    close?.();
  };
  return (
    <div className="themePopover" role="dialog" aria-label="Color themes">
      <div className="paletteGroupLabel">Dark</div>
      <div className="swatchGrid">
        {darkNames.map((name) => {
          const c = colors(name);
          const active = prefs.palette === name;
          return (
            <button
              key={name}
              className={"swatchBtn" + (active ? " active" : "")}
              onClick={() => apply(name)}
            >
              <span
                className="swatchDot"
                style={{
                  background: `linear-gradient(135deg, ${c["--paper"]} 50%, ${c["--accent"]} 50%)`,
                  borderColor: c["--line"],
                }}
              />
              {name}
            </button>
          );
        })}
      </div>
      <div className="paletteGroupLabel" style={{ marginTop: 10 }}>
        Light
      </div>
      <div className="swatchGrid">
        {lightNames.map((name) => {
          const c = colors(name);
          const active = prefs.palette === name;
          return (
            <button
              key={name}
              className={"swatchBtn" + (active ? " active" : "")}
              onClick={() => apply(name)}
            >
              <span
                className="swatchDot"
                style={{
                  background: `linear-gradient(135deg, ${c["--paper"]} 50%, ${c["--accent"]} 50%)`,
                  borderColor: c["--line"],
                }}
              />
              {name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
