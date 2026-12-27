import { Dunes } from "./dunes";
import { Terraces } from "./terraces";
import { Valley } from "./valley";
import React, { useId } from "react";
import { Sunrise } from "./sunrise";

export function Scene({ name = "Harbor", hour = new Date().getHours() }) {
  if (name === "Dunes") return <Dunes hour={hour} />;
  if (name === "Terraces") return <Terraces hour={hour} />;
  if (name === "Valley") return <Valley hour={hour} />;
  if (name === "Lake") return <Sunrise />;
  if (name === "Quiet")
    return <div aria-hidden="true" className="quietRings" />;
  return <Harbor />;
}

function Harbor() {
  const uid = useId().replaceAll(":", "");
  const paint = (id) => "url(#" + uid + id + ")";
  return (
    <svg
      className="harbor"
      aria-hidden="true"
      viewBox="0 0 800 240"
      preserveAspectRatio="xMaxYMid slice"
    >
      <defs>
        <linearGradient id={uid + "sky"} x2="0" y2="1">
          <stop stopColor="var(--sky)" />
          <stop offset=".45" stopColor="var(--glow)" />
          <stop offset=".66" stopColor="var(--sunset)" />
        </linearGradient>
        <linearGradient id={uid + "water"} x2="0" y2="1">
          <stop stopColor="var(--foam)" />
          <stop offset="1" stopColor="var(--deep)" />
        </linearGradient>
        <linearGradient id={uid + "blend"}>
          <stop stopColor="var(--mist)" />
          <stop offset="1" stopColor="var(--mist)" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={uid + "sunlight"}>
          <stop stopColor="#fffbd1" />
          <stop offset="1" stopColor="#fff3c3" stopOpacity="0" />
        </radialGradient>
        <g id={uid + "pine"}>
          <path d="M0 0l-2-20-10 4 8-16-6 3 7-17-4 2 7-28 7 28-4-2 7 17-6-3 8 16-10-4L1 0z" />
        </g>
        <g id={uid + "bird"}>
          <path d="M-9 1Q-2 1 0 5 Q2-1 11-2 Q3 1 0 8 Q-4 3-9 1Z" />
        </g>
      </defs>
      <path fill={paint("sky")} d="M0 0h800v240H0z" />
      <g className="harborStars">
        {Array.from({ length: 60 }, (_, i) => (
          <circle
            key={i}
            fill="#fffaed"
            cx={245 + ((51 * i * i + 71 * i) % 556)}
            cy={5 + ((i * 19) % 113)}
            r={i % 9 === 0 ? 1.5 : 0.7}
          />
        ))}
      </g>
      <circle
        cx="524"
        cy="102"
        r="116"
        fill={paint("sunlight")}
        opacity=".51"
      />
      <circle cx="524" cy="102" r="42" fill="#fffade" />
      <g fill="#fff3e4" className="harborClouds">
        <path d="M194 69q44-5 74-4 41-14 58-8 29-20 57 2 20 0 33 6l68 3-80 3z" />
        <path d="M530 47l68-5q11-7 22-5 11-9 26-5 14-18 43 0 31-2 37 7l89 3-2 5zM421 91l58-3 53 5zM634 87l53-6 23 3 80-1z" />
      </g>
      <path
        fill="var(--far)"
        d="M0 96l150-12 57 29 39-8 35 9 71-27 19 3 37 26 39-7 63 30 50-3 70-26 41-3 44-20 85 15v70H0z"
      />
      <path
        fill="var(--mid)"
        d="M0 97l70-12 93 15 73-30 47 35 76 21 34-5 47 8 56 19h53l55-17 34 4 37-16 16-13 29 1 80-51v113H0z"
      />
      <path
        fill="var(--near)"
        d="M0 60l125 17 82 26 91 14 56 24 72 5 39 10h106l18-4 13 2 45-13 28-17 66-2 59-35v112H0z"
      />
      <path fill={paint("water")} d="M0 157h800v83H0z" />
      {Array.from({ length: 42 }, (_, i) => (
        <path
          key={i}
          d={
            "M" +
            (484 + Math.sin(i * 73) * 26 + i * 0.64) +
            " " +
            (158 + i * 1.9) +
            "h" +
            (51 + Math.sin(i * 15) * 24 - i * 0.53)
          }
          stroke={i % 4 ? "#fff6d0" : "#ffd59f"}
          strokeWidth={i % 3 === 0 ? 2 : 0.9}
          opacity={0.9 - i * 0.019}
        />
      ))}
      <g stroke="#faf0da" opacity=".56">
        {Array.from({ length: 31 }, (_, i) => (
          <path
            key={i}
            d={
              "M" +
              (280 + ((i * 119) % 435)) +
              " " +
              (159 + ((i * i * 19) % 79)) +
              "h" +
              (11 + ((i * 13) % 52))
            }
          />
        ))}
      </g>
      <g fill="var(--cliff)">
        <path d="M800 128l-42 8-24 9-46-3-12 6-29-1-14 8-22 5-9 14-16 4 52 2 54 8 108 1Z" />
        <path d="M0 66l143 35 98 31 91 9 30 19 36 5 35 16-95 6-338-6z" />
      </g>
      <g fill="var(--cliff)">
        {Array.from({ length: 29 }, (_, i) => (
          <use
            key={i}
            href={"#" + uid + "pine"}
            transform={
              "translate(" +
              (i < 18 ? 210 + i * 9 : 702 + (i - 18) * 10) +
              " " +
              (i < 18 ? 143 + i * 1.35 : 157 - (i - 18) * 2) +
              ")scale(" +
              (0.24 + Math.abs(Math.cos(i * 36)) * 0.62) +
              ")"
            }
          />
        ))}
      </g>
      <g transform="translate(663 66)">
        <path fill="#33365a" d="M-19 85l7-61h23l8 61z" />
        <path fill="#fff1d7" d="M-21 84l7-60H2l3 60z" />
        <path fill="#ed7853" d="M-16 41H2l1 13h-21zM-19 66H4v10h-24z" />
        <path fill="#a84345" d="M2 41h11l2 13H3zM4 66h13l2 10H4z" />
        <path
          fill="#323651"
          d="M-17 21h32v5h-32zM-11 6H9v16h-20zM-14 6l13-9L12 6zM-2-10h2v9h-2zM-10 30h4v7h-4zM-12 57h4v7h-4zM-13 77h6v7h-6z"
        />
        <path fill="#ffdc7f" d="M-9 8h6v10h-6zM0 8h6v10H0z" />
        <path stroke="#353955" fill="none" d="M-17 22v-6h32v6m-28-6v6m23-6v6" />
        <path fill="#fff2d8" d="M15 71h27v11H15z" />
        <path fill="#cb5d44" d="M12 72l7-9h21l6 9z" />
        <path
          fill="#3a3652"
          d="M20 75h5v7h-5zM31 75h6v4h-6zM36 72l4-9 7 9v10H36z"
        />
      </g>
      <g className="beam">
        <path fill="#fff8c2" opacity=".23" d="M654 75L392 34l-11 37 272 9z" />
      </g>
      <g fill="#383b62">
        <use
          href={"#" + uid + "bird"}
          transform="translate(429 44) rotate(-16)"
        />
        <use
          href={"#" + uid + "bird"}
          transform="translate(453 36)scale(.63)"
        />
        <use
          href={"#" + uid + "bird"}
          transform="translate(463 54)scale(.53) rotate(12)"
        />
      </g>
      <g transform="translate(459 159)">
        <path fill="#353459" d="M-20 33h34l-6 6h-21zM0 0h1v32H0z" />
        <path fill="#fff6e3" d="M-2 2v29h-16zM3 7l10 23H3z" />
        <path fill="#fff4da" opacity=".5" d="M-8 42h14l-9 13z" />
      </g>
      <path
        fill="var(--inkrock)"
        d="M0 104l132 12 94 38 26 4 46 6 84 47 62 29H0zM800 149l-45 10-41 28-24 4-27 16-36 12-26 21h199z"
      />
      <g fill="var(--inkrock)">
        {Array.from({ length: 23 }, (_, i) => (
          <use
            key={i}
            href={"#" + uid + "pine"}
            transform={
              "translate(" +
              (i < 10 ? 265 + i * 11 : 669 + (i - 10) * 12) +
              " " +
              (i < 10 ? 179 + i * 4 : 222 - (i - 10) * 5) +
              ")scale(" +
              (0.5 + Math.abs(Math.sin(i * 11)) * (i < 10 ? 1.2 : 0.72)) +
              ")"
            }
          />
        ))}
      </g>
      <path fill={paint("blend")} d="M0 0h395v240H0z" />
    </svg>
  );
}
