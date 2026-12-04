import { growthAtDay } from "@/lib/domain/phase-engine";
import type { Angle, Zone } from "@/lib/domain/types";

/**
 * Stylised stand-in for a patient photo. Demo only: hair density follows the
 * representative growth curve, healing marks fade over the first two weeks.
 * Never used with real data.
 */
type Props = {
  angle: Angle;
  /** Day after the procedure; 0 with preOp = baseline before surgery. */
  day: number;
  preOp?: boolean;
  zones?: Zone[];
  className?: string;
  label?: string;
  watermark?: boolean;
};

const SKIN = "#DDD2C3";
const SKIN_SHADE = "#CFC5B7";
const HAIR = "#5E574D";
const BG = "#E9E3D9";
const MARK = "#A0523D";

function dots(seed: number, count: number, x0: number, x1: number, y0: number, y1: number) {
  const out: [number, number][] = [];
  let s = seed;
  for (let i = 0; i < count; i++) {
    s = (s * 9301 + 49297) % 233280;
    const rx = s / 233280;
    s = (s * 9301 + 49297) % 233280;
    const ry = s / 233280;
    out.push([x0 + rx * (x1 - x0), y0 + ry * (y1 - y0)]);
  }
  return out;
}

export function HeadIllustration({ angle, day, preOp = false, zones = ["hairline"], className, label, watermark = true }: Props) {
  const density = preOp ? 0.14 : growthAtDay(day);
  const healing = preOp ? 0 : Math.max(0, 1 - day / 14);
  const redness = preOp ? 0 : Math.max(0, 1 - day / 30) * 0.22;
  const hairOpacity = 0.3 + 0.7 * density;

  return (
    <svg viewBox="0 0 200 240" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <rect width="200" height="240" fill={BG} />
      {angle === "front" && <Front density={density} healing={healing} redness={redness} hairOpacity={hairOpacity} grafted={zones.includes("hairline") && !preOp} />}
      {angle === "crown" && <Crown density={zones.includes("crown") ? density : 0.85} healing={zones.includes("crown") ? healing : 0} hairOpacity={zones.includes("crown") ? hairOpacity : 0.9} />}
      {angle === "donor" && <Donor day={preOp ? -1 : day} />}
      {watermark && (
        <text x="190" y="232" textAnchor="end" fontSize="10" fontFamily="IBM Plex Sans, sans-serif" fontWeight="600" letterSpacing="1.5" fill="#9C978D">
          DEMO
        </text>
      )}
    </svg>
  );
}

function Front({ density, healing, redness, hairOpacity, grafted }: { density: number; healing: number; redness: number; hairOpacity: number; grafted: boolean }) {
  const yh = 96 - density * 20;
  const hair = `M46 124 C40 72 68 50 100 50 C132 50 160 72 154 124 C148 110 142 ${yh + 10} 130 ${yh + 3} C116 ${yh - 2} 84 ${yh - 2} 70 ${yh + 3} C58 ${yh + 10} 52 110 46 124 Z`;
  return (
    <g>
      <path d="M18 240c6-44 38-66 82-66s76 22 82 66z" fill={SKIN_SHADE} />
      <rect x="80" y="170" width="40" height="34" fill="#D6CBBC" />
      <ellipse cx="47" cy="132" rx="7" ry="12" fill={SKIN_SHADE} />
      <ellipse cx="153" cy="132" rx="7" ry="12" fill={SKIN_SHADE} />
      <ellipse cx="100" cy="128" rx="54" ry="68" fill={SKIN} />
      {grafted && redness > 0 && <path d={`M62 ${yh + 16} C80 ${yh - 2} 120 ${yh - 2} 138 ${yh + 16} L138 ${yh + 4} C120 ${yh - 10} 80 ${yh - 10} 62 ${yh + 4} Z`} fill="#C96F5B" opacity={redness} />}
      <path d={hair} fill={HAIR} opacity={hairOpacity} />
      {grafted && healing > 0 && dots(7, 26, 66, 134, yh - 3, yh + 9).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill={MARK} opacity={0.85 * healing} />)}
      <path d="M78 122h14M108 122h14" stroke="#8F877B" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M100 128v18" stroke="#C9BFB1" strokeWidth="2" strokeLinecap="round" />
      <path d="M90 162c6 3 14 3 20 0" stroke="#B9AE9F" strokeWidth="2" strokeLinecap="round" fill="none" />
    </g>
  );
}

function Crown({ density, healing, hairOpacity }: { density: number; healing: number; hairOpacity: number }) {
  const thin = 46 * (1 - density) + 6;
  return (
    <g>
      <ellipse cx="100" cy="120" rx="80" ry="92" fill={SKIN} />
      <ellipse cx="100" cy="30" rx="12" ry="7" fill={SKIN_SHADE} />
      <ellipse cx="100" cy="120" rx="80" ry="92" fill={HAIR} opacity={hairOpacity} />
      <ellipse cx="102" cy="134" rx={thin} ry={thin * 1.1} fill={SKIN} opacity={0.88} />
      {healing > 0 && dots(11, 30, 102 - thin, 102 + thin, 134 - thin, 134 + thin).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.6" fill={MARK} opacity={0.85 * healing} />)}
      <path d="M102 134c8-2 10-10 4-14s-14 0-14 8 8 14 16 12" stroke={HAIR} strokeWidth="1.6" fill="none" opacity="0.5" />
    </g>
  );
}

function Donor({ day }: { day: number }) {
  const band = day < 0 ? 0 : Math.max(0, 1 - day / 90) * 0.55;
  const healing = day < 0 ? 0 : Math.max(0, 1 - day / 14);
  return (
    <g>
      <path d="M22 240c6-40 36-58 78-58s72 18 78 58z" fill={SKIN_SHADE} />
      <rect x="76" y="168" width="48" height="30" fill="#D6CBBC" />
      <ellipse cx="100" cy="116" rx="66" ry="78" fill={HAIR} opacity="0.92" />
      <ellipse cx="34" cy="128" rx="7" ry="13" fill={SKIN_SHADE} />
      <ellipse cx="166" cy="128" rx="7" ry="13" fill={SKIN_SHADE} />
      {band > 0 && <rect x="44" y="140" width="112" height="28" rx="12" fill={SKIN} opacity={band} />}
      {healing > 0 && dots(19, 40, 48, 152, 142, 166).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.3" fill={MARK} opacity={0.8 * healing} />)}
    </g>
  );
}
