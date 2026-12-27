import React, { useId } from "react";

// Distant hills, a hilltop village and a cypress-lined road. All elements are local vectors.
export function Terraces({ hour }) {
  const prefix = useId().replaceAll(":", "");
  const fill = (k) => "url(#" + prefix + k + ")";
  const night = hour >= 20 || hour < 5,
    evening = hour >= 16 || hour < 9;
  const [
    sky,
    haze,
    sun,
    ridge,
    middle,
    hill,
    grass,
    light,
    shadow,
    tree,
    roof,
  ] = night
    ? [
        "#172442",
        "#786499",
        "#fbefca",
        "#655e91",
        "#424c7d",
        "#334b6b",
        "#214956",
        "#477069",
        "#172f44",
        "#0e2539",
        "#41395d",
      ]
    : evening
      ? [
          "#acafdb",
          "#ffcca3",
          "#fff4c7",
          "#ebada0",
          "#b67c8f",
          "#945d75",
          "#846969",
          "#eba15e",
          "#563f5d",
          "#363754",
          "#b75247",
        ]
      : [
          "#92cadd",
          "#fff2ce",
          "#fff9d9",
          "#b4c7be",
          "#88adaa",
          "#689990",
          "#74a881",
          "#bad588",
          "#367770",
          "#154c51",
          "#b8674c",
        ];
  const gradient = (id, a, b) => (
    <linearGradient id={prefix + id} x1="0" x2="0" y1="0" y2="1">
      <stop stopColor={a} />
      <stop offset="1" stopColor={b} />
    </linearGradient>
  );
  function house(x, y, s, i) {
    const walls = night ? "#686383" : i % 2 ? "#ffebbc" : "#fcdaac";
    return (
      <g key={i} transform={"translate(" + x + " " + y + ") scale(" + s + ")"}>
        <path fill={walls} d="M0 0v-18l9-8 9 8V0Z" />
        <path fill={night ? "#4c5171" : "#d29877"} d="M18 0v-18h18V0Z" />
        <path fill={roof} d="M8-27h20l10 10H17Z" />
        <path d="M-1-17 9-27l10 10" stroke={roof} strokeWidth="2" fill="none" />
        <rect x="7" y="-9" width="4" height="9" rx="1.8" fill={tree} />
        {[1, 2, 3, 4].map((n) => (
          <rect
            key={n}
            x={n === 1 ? 3 : n === 2 ? 12 : n === 3 ? 21 : 29}
            y="-15"
            width="2.5"
            height="4.5"
            fill={night && i % 3 !== 1 ? "#ffc476" : shadow}
          />
        ))}
      </g>
    );
  }
  function cypress(x, y, s, i) {
    return (
      <g key={i} transform={"translate(" + x + " " + y + ") scale(" + s + ")"}>
        <path fill={tree} d="M-1 0v-8C-10-10-5-50 0-62 5-51 11-11 1-8v8Z" />
        <path fill={light} opacity=".24" d="M-2-13Q-6-21 0-56Q-2-32-2-13" />
      </g>
    );
  }
  return (
    <svg
      className="harbor terraces"
      aria-hidden="true"
      viewBox="0 0 840 256"
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        {gradient("sky", sky, haze)}
        {gradient("hill", hill, shadow)}
        <linearGradient id={prefix + "fade"}>
          <stop stopColor="var(--mist)" />
          <stop offset=".27" stopColor="var(--mist)" stopOpacity=".87" />
          <stop offset=".58" stopColor="var(--mist)" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={prefix + "glow"}>
          <stop stopColor={sun} stopOpacity=".77" />
          <stop offset="1" stopColor={sun} stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill={fill("sky")} d="M0 0h840v165H0Z" />
      {night ? (
        Array.from({ length: 60 }, (_, i) => (
          <circle
            key={i}
            cx={260 + ((i * 127) % 580)}
            cy={3 + ((i * 937) % 108)}
            r={i % 3 === 0 ? 1.1 : 0.6}
            fill="#fff"
            opacity={0.3 + 0.1 * (i % 6)}
          />
        ))
      ) : (
        <path
          fill="#fff"
          opacity=".38"
          d="M329 57q20-2 34-9 27 6 48 4 33-1 64 5ZM652 46l33-4 18-7 22 6 15-2 33 6Z"
        />
      )}
      <circle
        cx="526"
        cy={night ? 54 : evening ? 90 : 72}
        r={night ? 55 : 109}
        fill={fill("glow")}
      />
      <circle
        cx="526"
        cy={night ? 54 : evening ? 90 : 72}
        r={night ? 15 : 30}
        fill={sun}
      />
      <path
        fill={ridge}
        d="M0 90Q272 99 347 80L401 103 475 92 514 110 631 70 689 93 750 75 840 95V180H0Z"
      />
      <path
        fill={middle}
        d="M0 83Q302 49 455 117C543 151 690 68 840 61V173H0Z"
      />
      <path
        fill={hill}
        d="M0 105C400 79 442 144 561 137S666 100 840 91V210H0Z"
      />
      <path
        fill={haze}
        opacity=".4"
        d="M365 132q144-3 184 10l-56 5 124 25-117-9 29-16Z"
      />
      {[0, 1, 2].map((i) => (
        <path
          key={i}
          transform={
            "translate(" +
            (597 + 17 * i) +
            " " +
            (38 + 10 * (i % 2) - 3 * i) +
            ") scale(" +
            (1 - 0.16 * i) +
            ")"
          }
          stroke={tree}
          strokeWidth="1.6"
          fill="none"
          strokeLinecap="round"
          d="M-6-3q4 0 6 3 2-4 7-5"
        />
      ))}
      {[
        [683, 128, 0.8],
        [699, 121, 1.1],
        [716, 115, 0.93],
        [770, 104, 0.92],
        [790, 103, 1.24],
        [816, 118, 1.2],
      ].map((v, i) => house(...v, i))}
      <g transform="translate(747 106)">
        <path fill={night ? "#6c6b86" : "#ffebbf"} d="M-9 0v-50H8V0Z" />
        <path fill={roof} d="M-11-50 0-69 10-50Z" />
        <path stroke={tree} d="M0-67v-7" />
        <rect
          x="-4"
          y="-46"
          width="7"
          height="10"
          rx="3"
          fill={night ? sun : shadow}
        />
        <path fill={shadow} opacity=".32" d="M2 0v-50h6V0Z" />
      </g>
      {[
        [640, 139, 0.8],
        [661, 132, 1],
        [696, 128, 1.3],
        [722, 120, 0.9],
        [747, 119, 1.1],
        [779, 128, 1.55],
        [805, 114, 0.95],
      ].map((v, i) => house(...v, 10 + i))}
      <path
        fill={grass}
        d="M0 180C398 174 542 165 651 130Q734 100 840 101V256H0Z"
      />
      <path fill={light} d="M353 199Q648 169 703 125Q625 170 427 170Z" />
      <path fill={fill("hill")} d="M0 126Q375 109 505 163T840 207V256H0Z" />
      <path fill={light} d="M232 152Q502 157 637 256H442Z" />
      <path fill={grass} d="M333 228C540 243 657 122 840 122V256H333Z" />
      <path
        fill={shadow}
        opacity=".55"
        d="M385 256Q605 189 840 136V157Q618 179 423 256ZM556 256Q691 191 840 179V201Q695 199 596 256Z"
      />
      <path
        fill={night ? "#a5a0ae" : "#f8d5a1"}
        d="M736 113C711 140 590 148 665 169C775 198 558 190 463 256H520C597 204 809 201 673 165C608 148 733 132 738 113Z"
      />
      {[
        [668, 134, 0.53],
        [650, 141, 0.67],
        [632, 150, 0.74],
        [612, 163, 0.95],
        [724, 188, 1.15],
        [749, 196, 1.45],
        [788, 209, 1.94],
        [816, 220, 2.56],
        [459, 220, 1.15],
        [431, 230, 1.66],
      ].map((v, i) => cypress(...v, i))}
      <path
        fill={tree}
        d="M0 164Q310 151 486 256H0ZM570 256Q743 226 840 193V256Z"
      />
      <path fill={fill("fade")} d="M0 0H840V256H0Z" />
    </svg>
  );
}
