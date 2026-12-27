import React from "react";
// Scalable layered illustration used on the lock screen and writing page.
export function Landscape() {
  return (
    <svg
      className="landscape"
      viewBox="0 0 900 250"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#c5cbef" />
          <stop offset=".58" stopColor="#fbdcce" />
          <stop offset="1" stopColor="#fff1d9" />
        </linearGradient>
        <linearGradient id="lake" x2=".15" y2="1">
          <stop stopColor="#ffecd5" />
          <stop offset="1" stopColor="#ada7dc" />
        </linearGradient>
        <radialGradient id="sunlight">
          <stop stopColor="#fff7cb" />
          <stop offset="1" stopColor="#fff4da" stopOpacity="0" />
        </radialGradient>
        <path
          id="pine"
          d="M0 0 L-4 10 L-2 9 L-7 17 L-4 16 L-9 25 L-5 24 L-11 33 L-2 30 L-1 39 L1 39 L2 30 L11 33 L5 24 L9 25 L4 16 L7 17 L2 9 L4 10Z"
        />
      </defs>
      <path fill="url(#sky)" d="M0 0H900V250H0z" />
      <circle fill="url(#sunlight)" cx="576" cy="106" r="168" />
      <circle fill="#fff9de" cx="576" cy="103" r="35" />
      <path
        fill="#d5bfce"
        d="M0 125L91 96L116 101L224 72L257 88L282 87L342 107L412 90L503 118L540 112L584 126L691 71L780 93L900 60V180H0Z"
      />
      <path
        fill="#afa6ce"
        d="M0 77L63 95L137 63L174 85L198 90L233 110L313 100L424 134L495 142L548 135L630 121L662 109L697 104L760 62L799 76L848 61L900 35V161H0Z"
      />
      <path
        fill="#8986ba"
        d="M0 70L55 80L72 88L139 103L186 118L254 126L287 135L326 133L394 148L485 150L520 159H0ZM610 157L653 137L738 123L780 100L810 99L900 63V166Z"
      />
      <path fill="url(#lake)" d="M0 156H900V250H0Z" />
      <path
        fill="#fff6dd"
        opacity=".93"
        d="M509 157H636L599 160H544ZM559 163H607L600 165H551ZM540 170H590L567 172H536ZM560 177H619L583 180H552ZM556 185H587L575 187H553ZM548 194H604L564 196H541ZM581 204H604L584 206H570Z"
      />
      <path
        fill="#67679c"
        d="M0 106Q120 120 180 150Q205 160 277 163L356 181L289 184L191 182L120 170L0 172ZM900 90L828 110L781 144L726 157L690 161L663 168L714 172L900 162Z"
      />
      <g fill="#464976">
        {Array.from({ length: 48 }, (_, i) => {
          const x = i * 6,
            y = 136 + x * 0.22,
            h =
              24 +
              Math.sin(i * 7.23) * 12 +
              Math.cos(i * 0.8) * 9 +
              (275 - x) * 0.16;
          return (
            <use
              key={i}
              href="#pine"
              transform={
                "translate(" + x + "," + (y - h) + ") scale(" + h / 36 + ")"
              }
            />
          );
        })}
      </g>
      <path
        fill="#464976"
        d="M0 117L131 154L195 172L260 187L349 202L427 215H0Z"
      />
      <path
        fill="#383e6c"
        d="M900 119L811 156L740 178L707 196L642 214L596 218L807 223L900 211ZM0 154Q190 204 362 224L542 250H0Z"
      />
      <g fill="#383e6c">
        {Array.from({ length: 32 }, (_, i) => {
          const x = 704 + i * 7,
            y = 202 - (x - 704) * 0.27,
            h = 18 + Math.sin(i * 5.1) * 9 + (x - 704) * 0.38;
          return (
            <use
              key={x}
              href="#pine"
              transform={
                "translate(" + x + "," + (y - h) + ") scale(" + h / 36 + ")"
              }
            />
          );
        })}
      </g>
      <g fill="none" stroke="#666284" strokeWidth="1.7" strokeLinecap="round">
        <path d="M427 62q7-2 10 4 4-7 12-7M465 47q5-1 8 3 3-5 8-5M452 79q4-2 7 2 3-4 7-4" />
      </g>
    </svg>
  );
}
