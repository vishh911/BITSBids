import React from "react";
export function Campus() {
  return (
    <svg
      aria-hidden="true"
      className="campus"
      viewBox="0 0 500 215"
      fill="#ffdb5c"
      stroke="#152149"
      strokeWidth="2"
    >
      <circle cx="315" cy="124" r="95" />
      <path d="M30 156L400 98 540 158V225H0Z" fill="#9cbbff" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => (
        <g
          key={i}
          transform={
            "translate(" +
            i * 44 +
            " " +
            (i < 7 ? 171 - i * 6 : 129 + (i - 7) * 6) +
            ")"
          }
        >
          <path d="M0 0H45V100H0Z" fill="#ffad74" />
          <path d="M5 80V32a17 20 0 0 1 34 0V80" fill="#34377c" />
          <path d="M0 5h45" />
        </g>
      ))}
      <path fill="#ffae72" d="M265 216V57H343V216Z" />
      <path d="M343 57L366 70V216H343Z" fill="#da704a" />
      <path
        d="M260 56L291 24H319L349 56ZM291 24L305 4L319 24Z"
        fill="#fa8358"
      />
      <path d="M259 57H348V64H259ZM260 117H348V125H260Z" fill="#ffe8b9" />
      <circle cx="304" cy="90" r="21" fill="#fff8ec" />
      <path d="M304 74V90L316 95" strokeWidth="4" fill="none" />
      {[279, 299, 319].map((x) => (
        <rect
          key={x}
          x={x}
          y="137"
          width="11"
          height="64"
          rx="5"
          fill="#292c63"
        />
      ))}
      <path
        d="M0 211q9-50 45-22q22-65 65 0q45-15 50 34M384 220q-4-65 34-51q27-76 55-7q40-12 45 58"
        fill="#63bb93"
      />
      <path
        d="M120 56l11 6 10-11m-51 28l11 6 10-11m312-14l11 6 10-11"
        stroke="white"
        fill="none"
      />
    </svg>
  );
}
const pieces = [
  <g>
    <path d="M49 111C29 -12 210 -12 191 111" fill="none" strokeWidth="19" />
    <path
      d="M49 103C32 -10 208 -10 191 103"
      stroke="#635f75"
      strokeWidth="9"
      fill="none"
    />
    {[0, 1].map((i) => (
      <g key={i} transform={i ? "translate(240) scale(-1 1)" : ""}>
        <g transform="rotate(-15 60 126)">
          <rect x="31" y="86" width="53" height="77" rx="24" fill="#353441" />
          <rect x="56" y="83" width="33" height="83" rx="15" fill="#1e2032" />
          <path d="M67 94V150" stroke="#484a60" />
          <path d="M42 107V132" stroke="#eaddbc" />
        </g>
      </g>
    ))}
  </g>,
  <g fill="none">
    <circle cx="51" cy="124" r="42" strokeWidth="8" />
    <circle cx="189" cy="124" r="42" strokeWidth="8" />
    <path
      d="M51 124L93 64H165L111 129H51M111 129L87 47M189 124L155 38H174"
      stroke="#1c419f"
      strokeWidth="7"
    />
    <circle cx="111" cy="129" r="11" />
    <path d="M72 45h29m9 84 13 14h10" strokeWidth="7" />
  </g>,
  <g>
    <rect x="27" y="52" width="186" height="102" rx="10" fill="#38383e" />
    <path d="M28 83V54H89L104 30H151L164 54H212V83Z" fill="#f4e9d3" />
    <path d="M43 52V42H70V52" fill="#1e2130" />
    <rect x="115" y="40" width="24" height="12" fill="#26293a" />
    <circle cx="128" cy="105" r="58" fill="#aca7a6" />
    <circle cx="128" cy="105" r="51" fill="#363643" />
    <circle cx="128" cy="105" r="37" fill="#111428" />
    <circle cx="128" cy="105" r="27" fill="#366487" />
    <circle cx="120" cy="97" r="10" fill="#aecae3" />
    <circle cx="48" cy="67" r="6" fill="#fe6b49" />
  </g>,
  <g fill="#ff693b">
    <path d="M72 160L151 92L87 43" fill="none" strokeWidth="9" />
    <path d="M43 169Q42 143 108 154L115 169Z" />
    <circle cx="151" cy="92" r="10" />
    <path d="M32 44Q89 -6 103 40L109 90Z" />
    <path d="M33 44Q41 100 109 90Z" fill="#ffdc78" />
  </g>,
  <g>
    <rect x="61" y="17" width="121" height="155" rx="6" fill="#fc6846" />
    <path d="M73 18V172M84 43H159M84 53H146" />
    <circle cx="126" cy="110" r="34" fill="#fad974" />
    <path d="M94 110H158M126 76V144" />
  </g>,
  <g fill="#ed9d43">
    <path d="M84 77Q102 29 130 70Q158 122 119 123Q111 176 58 154Q-2 115 48 87Z" />
    <path d="M88 92L187 21L197 35L98 105Z" fill="#633527" />
    <path d="M180 22L206 5L217 23L193 39Z" />
    <circle cx="89" cy="96" r="19" fill="#34232a" />
    <path d="M53 106L72 133" strokeWidth="7" />
  </g>,
];
export function Photo({ item }) {
  if (item.photo?.startsWith("data:"))
    return <img src={item.photo} alt={item.title} />;
  let i = Number(item.photo.slice(3) || 0);
  return (
    <div
      className="art"
      style={{
        background: [
          "#d6cdfb",
          "#c1e8ca",
          "#ffd0ad",
          "#baddff",
          "#ffe394",
          "#efc5df",
        ][i],
      }}
    >
      {item.photo ? (
        <svg
          viewBox="0 0 240 190"
          stroke="#171a30"
          strokeWidth="3"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <g transform={i === 1 ? "" : "rotate(-10 120 95)"}>{pieces[i]}</g>
        </svg>
      ) : (
        <strong>{item.title.slice(0, 2).toUpperCase()}</strong>
      )}
    </div>
  );
}
