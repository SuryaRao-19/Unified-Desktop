import React, { useId } from "react";

// Layered vector landscape. The warm sky shifts through four local daylight phases.
export function Valley({ hour }) {
  const id = useId().replaceAll(":", "");
  const paint = (name) => "url(#" + id + name + ")";
  const night = hour >= 20 || hour < 5;
  const phase = night
    ? "night"
    : hour < 10
      ? "dawn"
      : hour < 17
        ? "day"
        : "evening";
  return (
    <svg
      className={"harbor valley " + phase}
      viewBox="0 0 800 240"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor="var(--vSky)" />
          <stop offset=".62" stopColor="var(--vLight)" />
          <stop offset="1" stopColor="var(--vGlow)" />
        </linearGradient>
        <linearGradient id={id + "mist"}>
          <stop stopColor="var(--mist)" />
          <stop offset="1" stopColor="var(--mist)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={id + "forest"} x2="0" y2="1">
          <stop stopColor="var(--vNear)" />
          <stop offset="1" stopColor="var(--vDeep)" />
        </linearGradient>
        <radialGradient id={id + "sun"}>
          <stop stopColor="#fff9ce" />
          <stop offset="1" stopColor="#fff9ce" stopOpacity="0" />
        </radialGradient>
        <g id={id + "balloon"}>
          <path
            fill="currentColor"
            d="M0 -44C-31 -44 -42 -14 -28 8L-7 33H7L28 8C42 -14 31 -44 0 -44"
          />
          <path
            fill="#fff2cd"
            d="M-4 33L-18 4Q-31 -32 0 -44Q-16 -30 -9 4ZM4 33L18 4Q31 -32 0 -44Q16 -30 9 4Z"
          />
          <path
            fill="#74273f"
            opacity=".18"
            d="M0 -44C18 -41 20 -9 9 14L3 33H7L28 8C42 -14 31 -44 0 -44"
          />
          <path
            stroke="#493141"
            strokeWidth="1.8"
            fill="none"
            d="M-7 33L-4 42H4L7 33M-7 33H7"
          />
          <rect x="-5" y="41" width="10" height="7" rx="1" fill="#703f36" />
        </g>
        <path
          id={id + "fir"}
          d="M-1 0v-12l-10 2 7-11-5 2 6-13-3 1 6-22 6 22-3-1 6 13-5-2 7 11-10-2V0Z"
        />
      </defs>
      <path fill={paint("sky")} d="M0 0H800V240H0Z" />
      {night &&
        Array.from({ length: 82 }, (_, i) => (
          <circle
            key={i}
            fill="#fff8e1"
            opacity={0.5 + (i % 5) * 0.1}
            cx={200 + ((31 * i * i + 71 * i) % 599)}
            cy={4 + ((i * 37) % 126)}
            r={i % 8 === 0 ? 1.25 : 0.65}
          />
        ))}
      <circle
        cx="546"
        cy={night ? 58 : 89}
        r={night ? 70 : 125}
        fill={paint("sun")}
        opacity={night ? 0.26 : 0.69}
      />
      <circle
        cx="546"
        cy={night ? 58 : 89}
        r={night ? 22 : 38}
        fill="#fffce0"
      />
      <g fill="#fff6e2" opacity={night ? 0.1 : 0.6}>
        <path d="M201 68q82-8 139-5 51-23 87-1l68 6zM585 83q58-6 78-4 54-21 93-2l44 4v2zM416 97q42-12 66-5l80 5Z" />
      </g>
      <path
        fill="var(--vFar)"
        d="M0 108L170 73 246 91 297 69 355 104 382 93 438 123 487 113 520 133 578 102 607 109 671 78 737 121 800 87V240H0Z"
      />
      <path
        fill="var(--vMid)"
        d="M0 120L213 103 256 117 352 82 433 133 458 127 502 155 563 142 600 125 654 139 740 90 800 116V240H0Z"
      />
      <path
        fill="var(--vLight)"
        opacity=".77"
        d="M297 69L262 101 295 84 312 92 308 82 340 95ZM352 82L314 107 351 95 376 113 370 101 392 108ZM740 90L688 124 734 105 731 114 745 103 765 111Z"
      />
      <path
        fill="var(--vNear)"
        d="M0 127Q132 101 276 133T550 177Q686 150 800 133V240H0Z"
      />
      <path
        fill="var(--vGlow)"
        opacity=".87"
        d="M540 168Q635 160 576 178T534 201Q440 201 554 178T540 168"
      />
      <path
        fill={paint("forest")}
        d="M0 115Q189 123 366 171T599 240H0ZM800 147Q722 169 624 184T448 240H800Z"
      />
      {!night && (
        <g>
          <use
            href={"#" + id + "balloon"}
            transform="translate(681 55) scale(.82)"
            color="#dc694a"
          />
          <use
            href={"#" + id + "balloon"}
            transform="translate(434 80) scale(.34)"
            color="#c45d5c"
          />
          <use
            href={"#" + id + "balloon"}
            transform="translate(619 111) scale(.24)"
            color="#ac594f"
          />
        </g>
      )}
      <g fill="var(--vDeep)">
        {Array.from({ length: 44 }, (_, i) => {
          const x = i < 20 ? 254 + 9 * i : 586 + 9 * (i - 20);
          const y = i < 20 ? 164 + 2.4 * i : 217 - 2.25 * (i - 20);
          return (
            <use
              key={i}
              href={"#" + id + "fir"}
              transform={
                "translate(" +
                x +
                " " +
                y +
                ") scale(" +
                (0.34 + Math.abs(Math.sin(i * 21)) * 0.86) +
                ")"
              }
            />
          );
        })}
      </g>
      <path
        fill="var(--vDeep)"
        d="M0 151Q291 138 530 240H0ZM800 147Q678 197 610 204L499 240H800Z"
      />
      <path fill={paint("mist")} d="M0 0H377V240H0Z" />
    </svg>
  );
}
