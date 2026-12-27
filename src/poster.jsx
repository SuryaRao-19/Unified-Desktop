import React, { useId } from "react";
const palettes = [
  ["#305786", "#98c7dd", "#fff2d9", "#1c3459", "#f57552"],
  ["#07142d", "#195377", "#d48075", "#080f22", "#ffb985"],
  ["#2d9292", "#95ddbb", "#ffe68f", "#133f3a", "#ff8652"],
  ["#853f75", "#f28f87", "#ffdb98", "#351c49", "#ffb497"],
  ["#2d2458", "#b34440", "#fd972d", "#190f2c", "#ffd566"],
  ["#252552", "#7052b1", "#eb93bc", "#1e1646", "#8ef1ef"],
];
const many = (n, render) => Array.from({ length: n }, (_, i) => render(i));
const rand = (i) => Math.abs(Math.sin(i * 346.63 + 791.4));
function Skyline({ depth, color }) {
  return (
    <g fill={color}>
      {many(16, (i) => {
        const h = 25 + rand(i + depth) * 75;
        return (
          <g
            transform={
              "translate(" + i * 19 + " " + (310 - h + depth * 13) + ")"
            }
            key={i}
          >
            <path d="M0 120V0H21V120M6 0v-4h7v4M10-4v-12h1v12" />
            {many(10, (j) => (
              <rect
                key={j}
                x={(j % 2) * 8 + 5}
                y={Math.floor(j / 2) * 12 + 5}
                width="4"
                height="6"
                fill="#ffbf77"
                opacity={rand(i * 11 + j) > 0.65 ? 0.8 : 0.05}
              />
            ))}
          </g>
        );
      })}
    </g>
  );
}
function Pines({ fill }) {
  return (
    <g fill={fill}>
      {many(32, (i) => (
        <path
          key={i}
          transform={
            "translate(" +
            i * 10 +
            " " +
            (320 + rand(i) * 25) +
            ")scale(" +
            (rand(i * 5) + 0.45) +
            ")"
          }
          d="M0 0l-15-1 8-19-5 2 8-20h-5l9-36 9 36H4l8 20-5-2L15 0z"
        />
      ))}
    </g>
  );
}
export function Artwork({ variant }) {
  const id = useId().replaceAll(":", "");
  const [a, b, c, ink, light] = palettes[variant];
  return (
    <svg
      viewBox="0 0 300 420"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={a} />
          <stop offset=".51" stopColor={b} />
          <stop offset=".73" stopColor={c} />
        </linearGradient>
      </defs>
      <path d="M0 0h300v420H0z" fill={"url(#" + id + ")"} />
      {many(52, (i) => (
        <circle
          key={i}
          cx={rand(i) * 300}
          cy={rand(i + 55) * 225}
          r={i % 8 ? 0.7 : 1.6}
          fill="#fff5dc"
          opacity={rand(i * 6)}
        />
      ))}
      {variant === 0 && (
        <>
          <circle cx="108" cy="178" r="81" fill="#fff5d8" />
          {many(9, (i) => (
            <path
              key={i}
              transform={
                "translate(" +
                (rand(i) * 305 - 65) +
                " " +
                (rand(38 + i) * 180 + 98) +
                ")"
              }
              fill="#fff8e7"
              opacity=".85"
              d="M-70 0q12-8 31-5 13-17 31-8 18-27 37 5 15-5 41 8Z"
            />
          ))}
          <g transform="translate(166 157) rotate(-23)">
            <path fill="#eb5342" d="M-70-30L91 0-52 34-29 0Z" />
            <path fill="#ab3e47" d="M-29 0L91 0-20 9-35 23Z" />
            <path fill="#ff9871" d="M-70-30L91 0-29 0Z" />
          </g>
          <path fill="#587fab" d="M0 246l32 29 73 8 65 25 62-39 68-5v156H0z" />
          <path fill={ink} d="M0 290l44 7 97 31 61-19 98-28v139H0z" />
        </>
      )}
      {variant === 1 && (
        <>
          <circle cx="215" cy="120" r="45" fill="#ffe5c4" />
          <Skyline depth={1} color="#18314c" />
          <path
            fill={ink}
            d="M0 0H300V22L0 107ZM25 82h12v260H25zM107 59h7v222h-7zM171 45h4v211h-4zM0 420V278l300 46v96Z"
          />
          <path
            stroke="#ffd296"
            strokeWidth="4"
            d="M0 111L280 32M0 301l300 36"
          />
          <path fill="#182a40" d="M300 143L188 240v48l112 47z" />
          {many(6, (i) => (
            <path
              key={i}
              fill={light}
              d={
                "M" +
                (197 + i * i * 3) +
                " " +
                (243 - i * i * 2.65) +
                "l" +
                (3 + i * 2) +
                " " +
                (-2 - i) +
                "v" +
                (17 + i * i) +
                "l-" +
                (3 + i * 2) +
                " 0z"
              }
            />
          ))}
          <path stroke="#f8765a" strokeWidth="4" d="M188 273l112 25" />
          <g fill={ink}>
            <circle cx="92" cy="207" r="10" />
            <path d="M82 219l-12 52 10 1 4 37h6l2-37 7 38h6l-2-39h9l-11-52z" />
          </g>
          {many(67, (i) => (
            <path
              key={i}
              stroke="#a7d7ed"
              opacity=".23"
              d={"M" + rand(i * 5) * 300 + " " + rand(i + 9) * 373 + "l-4 15"}
            />
          ))}
        </>
      )}
      {variant === 2 && (
        <>
          <circle cx="188" cy="171" r="56" fill="#fff5ac" />
          <path fill="#6cac75" d="M0 224q68-35 130 10t170-40v226H0z" />
          <path fill="#428662" d="M0 208q83 61 159 51t141-22v183H0z" />
          <path
            fill="#ebcf75"
            d="M135 254q114 9 49 34t100 55H105q-32-28 43-53t-13-36z"
          />
          <g fill={ink}>
            <path d="M0 0h33l38 309L0 332zm300 0h-30l-20 287 50 43z" />
            {many(35, (i) => (
              <circle
                key={i}
                cx={i % 2 ? rand(i) * 80 : 300 - rand(i) * 49}
                cy={rand(i + 13) * 210}
                r={23 + (i % 8) * 4}
              />
            ))}
            <path d="M0 298q90-35 159 24t141-58v156H0z" />
          </g>
          {many(32, (i) => (
            <circle
              key={i}
              fill={i % 3 ? light : "#f9cd4d"}
              cx={i % 2 ? rand(i) * 95 : 300 - rand(i) * 60}
              cy={rand(i + 86) * 205}
              r={3 + (i % 4)}
            />
          ))}
        </>
      )}
      {variant === 3 && (
        <>
          <circle cx="135" cy="163" r="78" fill="#ffdf9b" />
          <path fill="#bd5f75" d="M0 280l83-48 42 13 97-100 78 83v192H0z" />
          <path fill="#854463" d="M0 223l104 76 92-48 104 29v140H0z" />
          <g fill={ink}>
            <path d="M185 71h3v174h-3z" />
            {many(5, (i) => (
              <path
                key={i}
                transform={
                  "translate(186 " +
                  (114 + i * 32) +
                  ")scale(" +
                  (1 + i * 0.16) +
                  ")"
                }
                d="M0-11q-34 26-58 19l14 9h15v18h58V17h15l14-9Q28 15 0-11"
              />
            ))}
            <path d="M0 326q127-35 173-56t127-17v167H0zM41 245h10v85H41zm60 0h10v76h-10zM16 228q64 13 118 0l-5 11H21zM27 245h96v7H27z" />
          </g>
          {many(34, (i) => (
            <ellipse
              key={i}
              transform={
                "translate(" +
                rand(i) * 150 +
                " " +
                rand(i + 7) * 190 +
                ")rotate(" +
                i * 31 +
                ")"
              }
              rx="6"
              ry="2"
              fill="#ffd3d4"
            />
          ))}
        </>
      )}
      {variant === 4 && (
        <>
          <circle cx="150" cy="184" r="111" fill="#ffc964" />
          {many(8, (i) => (
            <path
              key={i}
              stroke={b}
              strokeWidth={1 + i}
              d={"M0 " + (166 + i * 14) + "h300"}
            />
          ))}
          <path fill="#6d304a" d="M0 198l64 62 31-16 68 49 137-81v208H0z" />
          <Pines fill={ink} />
          <path
            fill={ink}
            d="M0 309h300v111H0zM140 121h6l12 191h-36zM111 129h62v20h-62zM98 129l45-21 44 21zM143 108V70h2v38z"
          />
          <path fill={light} d="M116 132h19v11h-19zm24 0h14v11h-14z" />
        </>
      )}
      {variant === 5 && (
        <>
          <circle cx="90" cy="144" r="67" fill="#c5f5fa" />
          <circle cx="115" cy="116" r="62" fill="#514187" />
          <path
            fill="none"
            stroke={light}
            strokeWidth="10"
            opacity=".45"
            d="M-30 265Q53 154 151 193T340 33"
          />
          <path fill="#5e57aa" d="M0 175l76 92 60-41 52 9 78-80 34 25v240H0Z" />
          <path fill={ink} d="M0 221l112 65 42-8 52 18 94-92v216H0Z" />
          {many(4, (i) => (
            <g
              key={i}
              transform={
                "translate(" +
                (70 + i * 58) +
                " " +
                (185 + Math.sin(i) * 45) +
                ")scale(" +
                (1 - i * 0.13) +
                ")"
              }
              fill={ink}
            >
              <path d="M-2 0h4l3 111H-5z" />
              {many(3, (j) => (
                <path
                  key={j}
                  transform={"rotate(" + (i * 40 + j * 120) + ")"}
                  d="M0 0l-4-29 8-42 1 44z"
                />
              ))}
            </g>
          ))}
        </>
      )}
    </svg>
  );
}
export function variantFor(t) {
  if (/^demo-[0-5]$/.test(t.id)) return +t.id.at(-1);
  return (
    Array.from(t.name).reduce((n, c) => (31 * n + c.codePointAt(0)) % 997, 0) %
    6
  );
}
export function Poster({ t }) {
  return (
    <div className="posterArt" aria-hidden="true">
      {t.poster ? (
        <img src={t.poster} alt="" />
      ) : (
        <>
          <Artwork variant={variantFor(t)} />
          <span data-caption={t.name} />
        </>
      )}
    </div>
  );
}
export async function localPoster(file) {
  if (
    !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
    file.size > 10 * 1024 * 1024
  )
    throw Error("Choose a PNG, JPEG or WebP up to 10 MB.");
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 360;
    canvas.height = 504;
    const scale = Math.max(
      canvas.width / image.width,
      canvas.height / image.height,
    );
    const w = image.width * scale,
      h = image.height * scale;
    canvas
      .getContext("2d")
      .drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    image.close();
  }
}
