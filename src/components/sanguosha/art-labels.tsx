"use client";
// English labels drawn over the printed Chinese on the original card and role art.
// They render only in English, so the Chinese pages keep their markup unchanged.
import { useLang } from "@/lib/i18n/react";

const SERIF = { fontFamily: "var(--table-serif, Georgia, serif)" };

/** Split a name into at most two lines of similar length. */
function lines(name: string) {
  const words = name.split(" ");
  if (name.length <= 12 || words.length < 2) return [name];
  let best = [name];
  let worst = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" "),
      b = words.slice(i).join(" ");
    const longest = Math.max(a.length, b.length);
    if (longest < worst) [best, worst] = [[a, b], longest];
  }
  return best;
}

/** A name banner over the title of a card face; x and y are the card's corner in the sprite. */
export function CardArtLabel({ x, y, name }: { x: number; y: number; name: string }) {
  const { lang } = useLang();
  if (lang === "zh") return null;
  const rows = lines(name);
  const longest = Math.max(...rows.map((r) => r.length));
  const size = Math.max(10, Math.min(18, 112 / (longest * 0.58)));
  const lineHeight = size * 1.1;
  const middle = y + 46;
  return (
    <g className="sg-art-label" aria-hidden="true">
      <rect x={x + 3} y={y + 3} width={130} height={68} rx={3} fill="#efe3c6" />
      <line x1={x + 12} x2={x + 124} y1={y + 71} y2={y + 71} stroke="#8a744d" strokeWidth={1} />
      <text
        x={x + 68}
        textAnchor="middle"
        fontSize={size}
        fontWeight={600}
        fill="#2b241c"
        style={SERIF}
      >
        {rows.map((row, i) => (
          <tspan
            key={i}
            x={x + 68}
            y={middle + (i - (rows.length - 1) / 2) * lineHeight}
            dominantBaseline="central"
          >
            {row}
          </tspan>
        ))}
      </text>
    </g>
  );
}

/** The role name over the medallion of a role card; x is the card's left edge in the sprite. */
export function RoleArtLabel({ x, name }: { x: number; name: string }) {
  const { lang } = useLang();
  if (lang === "zh") return null;
  return (
    <g className="sg-art-label" aria-hidden="true">
      <circle cx={x + 66.5} cy={104} r={47} fill="#2d1f1b" stroke="#d9c79f" strokeWidth={1.5} />
      <text
        x={x + 66.5}
        y={104}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={name.length > 7 ? 16 : 19}
        fontWeight={600}
        fill="#f3e6c4"
        style={SERIF}
      >
        {name}
      </text>
    </g>
  );
}
