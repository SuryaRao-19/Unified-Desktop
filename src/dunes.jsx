import React, { useId } from "react";
export function Dunes({ hour }) {
  const id = useId().replaceAll(":", "");
  const paint = (s) => "url(#" + id + s + ")";
  const night = hour < 5 || hour >= 20;
  const sunset = hour < 9 || hour >= 16;
  const [sky, glow, horizon, sun, far, mesa, lit, rim, dune, shade, deep, ink] =
    night
      ? [
          "#141634",
          "#494677",
          "#a37fa2",
          "#fff7d5",
          "#68618c",
          "#4d4778",
          "#907290",
          "#b38492",
          "#584977",
          "#373760",
          "#282947",
          "#131b37",
        ]
      : sunset
        ? [
            "#58548a",
            "#dd8798",
            "#ffc87c",
            "#ffebac",
            "#d47973",
            "#96455a",
            "#e58b60",
            "#ffb574",
            "#e48160",
            "#96475a",
            "#543450",
            "#312644",
          ]
        : [
            "#6498c7",
            "#ffc49d",
            "#ffdd9d",
            "#fff4c5",
            "#e5a38b",
            "#b96968",
            "#f6a16c",
            "#ffcc89",
            "#e88a58",
            "#b05455",
            "#763e55",
            "#422d47",
          ];
  function cactus(x, y, s, k) {
    return (
      <g
        key={k}
        transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
        stroke={ink}
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      >
        <path d="M0 0v-53m0 35q-14 1-14-10v-9m14 10q11 1 11-9v-9" />
        <path d="M-1 -51v48" stroke={rim} strokeWidth=".6" opacity=".58" />
      </g>
    );
  }
  function balloon(x, y, s, k) {
    return (
      <g key={k} transform={"translate(" + x + " " + y + ") scale(" + s + ")"}>
        <path d="M-5 16l2 9h6l2-9" stroke={ink} strokeWidth=".7" fill="none" />
        <path
          fill={shade}
          d="M-5 16C-10 7-18 4-18-8a18 18 0 0136 0C18 4 10 7 5 16Z"
        />
        <path
          d="M-3 16C-4 10-10 5-10-10Q-10-26 0-26C18-26 8 9 3 16Z"
          fill={sun}
        />
        <path d="M0-26Q6-15 1 16H-1Q-6-13 0-26" fill={dune} />
        <path d="M-4 23h8l-1 5h-6Z" fill={ink} />
      </g>
    );
  }
  return (
    <svg
      className="harbor dunes"
      viewBox="0 0 1200 450"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id + "sky"} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={sky} />
          <stop offset=".47" stopColor={glow} />
          <stop offset=".72" stopColor={horizon} />
        </linearGradient>
        <linearGradient id={id + "dune"} x1="0" y1="0" x2=".2" y2="1">
          <stop stopColor={rim} />
          <stop offset=".55" stopColor={dune} />
          <stop offset="1" stopColor={shade} />
        </linearGradient>
        <linearGradient id={id + "fade"}>
          <stop stopColor="var(--mist)" />
          <stop offset=".32" stopColor="var(--mist)" stopOpacity=".8" />
          <stop offset=".65" stopColor="var(--mist)" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={id + "sun"}>
          <stop stopColor={sun} stopOpacity=".72" />
          <stop offset="1" stopColor={sun} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill={paint("sky")} d="M0 0h1200v450H0z" />
      <circle cx="922" cy="159" r="180" fill={paint("sun")} />
      <circle cx="922" cy="159" r={night ? 31 : 57} fill={sun} />
      {night ? (
        Array.from({ length: 94 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 193) % 1200}
            cy={((i * 71) % 178) + 8}
            r={i % 4 === 0 ? 1.5 : 0.8}
            opacity={0.25 + (i % 6) * 0.13}
            fill="white"
          />
        ))
      ) : (
        <g fill={sun} opacity=".48">
          <path d="M680 95q64 0 78-10l30 4 20-3 47 9ZM980 116l47-5 22-8 25 5 36-2 41 10ZM215 82l65-8 40 4 49-14 120 18Z" />
        </g>
      )}
      <path
        fill={far}
        d="M0 152l150 15 90 52 58-15 61 19 92-48 30 28 30 6 40 43 64-18 54 11 70-54 16-27 35 2 9 35 42 20 30 26 67-53 21 2 45-33 22-30 108-2 66 36v245H0Z"
      />
      <path
        fill={mesa}
        d="M0 96l85 1 20 57 30 22 28 1 15 42 52 17 70 18 103-11 70 30 80-14 125 12 75-41 72 9 49 35 89-27 35-21 29-2 16-49 32-3 8-56 10-14 64-2 6 14 9 3 5 57 35 28v165H0Z"
      />
      <path
        fill={lit}
        d="M961 247l35-23 31-3 15-49 33-2 7-55 11-14 17-1-12 18-4 57-12 7-8 36-19 1-24 26Z"
      />
      <path
        fill={shade}
        opacity=".65"
        d="M1113 114h7l-5 66-5 9ZM1132 120l10 74-9-10ZM1057 182l6 1-9 36-11 2Z"
      />
      <path
        fill={paint("dune")}
        d="M0 213Q219 198 471 264T920 269Q1100 230 1200 262V450H0Z"
      />
      <path
        fill={shade}
        d="M0 269Q150 209 350 280T754 307Q877 252 988 268Q810 300 747 401H0Z"
      />
      <path
        fill={paint("dune")}
        d="M0 351Q318 306 578 336T955 311Q1112 240 1200 247V450H0Z"
      />
      <path fill={dune} d="M1200 247Q1052 273 1009 346T795 422L1200 440Z" />
      <path
        fill={deep}
        d="M0 313Q288 287 504 396Q743 418 938 371Q1099 304 1200 296V450H0Z"
      />
      <path d="M0 340Q202 280 467 404Q274 367 0 430Z" fill={rim} />
      <path
        fill={ink}
        d="M0 387Q180 348 380 409T890 422Q1020 401 1200 329V450H0Z"
      />
      {[
        [92, 375, 1.53],
        [132, 381, 0.9],
        [259, 388, 0.65],
        [1000, 401, 0.6],
        [1074, 379, 1.25],
        [1114, 366, 0.68],
        [1151, 357, 1.75],
      ].map((v, i) => cactus(...v, i))}
      {!night &&
        [
          [730, 117, 0.9],
          [824, 85, 0.58],
          [1045, 66, 0.42],
        ].map((v, i) => balloon(...v, i))}
      <path className="desertFade" d="M0 0H1200V450H0Z" fill={paint("fade")} />
    </svg>
  );
}
