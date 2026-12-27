import React from "react";
// A layered lake at dawn. The left edge blends into the dashboard surface.
export function Sunrise() {
  return (
    <svg
      className="sunrise"
      viewBox="0 0 670 220"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        <linearGradient id="dawn" x2="0" y2="1">
          <stop stopColor="#c7c5ff" />
          <stop offset=".42" stopColor="#ffd7c4" />
          <stop offset=".63" stopColor="#ffefc9" />
          <stop offset="1" stopColor="#a3b7f8" />
        </linearGradient>
        <linearGradient id="lake" x2="0" y2="1">
          <stop stopColor="#ffddb9" />
          <stop offset="1" stopColor="#8685dc" />
        </linearGradient>
        <linearGradient id="haze">
          <stop stopColor="var(--mist)" />
          <stop offset="1" stopColor="var(--mist)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path fill="url(#dawn)" d="M0 0H670V220H0z" />
      <circle cx="448" cy="98" r="62" fill="#fff8db" opacity=".23" />
      <circle cx="448" cy="98" r="42" fill="#fff9df" />
      <g fill="#fff6eb" opacity=".65">
        <path d="M180 57l92-6 33-5 56 8zM485 78l43-6 33 3 45-1-54 4zM364 95l38-3 45 4zM524 29l64-7 38 4z" />
      </g>
      <path
        fill="#e5adb6"
        d="M0 120L186 96l40 6 76-33 22 10 16-2 57 32 18-4 42 13 86-31 58 16 69-21v66H0z"
      />
      <path
        fill="#bb99ca"
        d="M0 121l94-58 63 37 31-7 76 25 62-24 20 8 19-5 64 29 48-12 18-1 42-16 32-1 101-28v82H0z"
      />
      <path
        fill="#9789c7"
        d="M0 95l85-32 82 20 52-16 77 39 17-1 50 20 57 10 91-19 83-49 16 1 60-31v118H0z"
      />
      <path
        fill="#736db5"
        d="M0 78l104 12 37-7 59 22 17-4 83 22 37 1 58 15 86-4 88-26 101-65v105H0z"
      />
      <path fill="url(#lake)" d="M0 138h670v82H0z" />
      {Array.from({ length: 33 }, (_, i) => (
        <path
          key={i}
          stroke={i % 3 ? "#fff6cc" : "#ffdcc9"}
          opacity={1 - i / 39}
          strokeWidth={i % 2 ? 1 : 2}
          d={
            "M" +
            (416 + Math.sin(i * 73) * 23) +
            " " +
            (139 + i * 2.5) +
            "h" +
            (45 + Math.sin(i * 15) * 30)
          }
        />
      ))}
      <path
        fill="#565291"
        d="M670 82l-42 15-47 28-73 17 162 5zM0 68l211 38 24 14 61 7 67 20-363 8z"
      />
      <path
        fill="#393968"
        d="M0 117l272 42 53 11 41 20-366 19zM670 126l-40 10-39 17-65 13 144 1z"
      />
      <g transform="translate(487 147)">
        <path fill="#48375c" d="M-11 24h28l-6 5h-18zM0 0h1v24H0z" />
        <path fill="#fff9ed" d="M-1 3v19h-10zM2 6l12 16H2z" />
      </g>
      <path
        d="M338 46q6 0 10 5 1-7 11-10m8-7q5 0 7 4 2-5 7-6m-26 25q5 0 7 4 1-5 6-6"
        fill="none"
        stroke="#574d82"
        strokeWidth="1.6"
      />
      <g fill="#27284d">
        <path d="M670 158l-64 9-32 12-80 16-74 25h250zM0 120l270 47 37 12 77 41H0z" />
        {Array.from({ length: 46 }, (_, i) => {
          const x = i < 28 ? 680 - i * 6 : 307 - (i - 28) * 8;
          const s =
            0.2 + Math.abs(Math.sin(123 * i)) * 0.7 + Math.abs(x - 455) / 245;
          return (
            <path
              key={i}
              transform={
                "translate(" +
                x +
                " " +
                (208 - Math.abs(x - 470) * 0.18) +
                ")scale(" +
                s +
                ")"
              }
              d="M0-53l-5 19 3-2-6 15 4-2-7 17 10-3V4h2V-9l10 3-7-17 4 2-6-15 3 2z"
            />
          );
        })}
      </g>
      <path fill="url(#haze)" d="M0 0h345v220H0z" />
    </svg>
  );
}
