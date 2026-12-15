import type { CSSProperties } from 'react';
import { DIY_BEACONS, DIY_REGIONS, DIY_VIEWBOX } from './diyRegions';
import styles from './DiyMap3D.module.css';

const { width: VB_W, height: VB_H } = DIY_VIEWBOX;
const VIEWBOX = `0 0 ${VB_W} ${VB_H}`;

const SHAPE_ID = 'eyespy-diy-shape';
const SHAPE_MASK_ID = 'eyespy-diy-mask';
const SURFACE_GRAD_ID = 'eyespy-diy-surface';
const SHEEN_GRAD_ID = 'eyespy-diy-sheen';
const DOTS_ID = 'eyespy-diy-dots';

/** Number of stacked silhouettes that form the slab's side wall. */
const EXTRUSION_LAYERS = 20;
/** Distance between stacked silhouettes, in CSS px. */
const LAYER_GAP = 1.3;

/** Side wall shades, from just below the surface down to the base. */
const SIDE_TOP: [number, number, number] = [147, 197, 253];
const SIDE_BOTTOM: [number, number, number] = [30, 64, 175];

/** Subtle per-region tints so the five kabupaten/kota read as separate pieces. */
const REGION_TINTS: Record<string, string> = {
  'kulon-progo': '#F4F9FF',
  sleman: '#FFFFFF',
  'kota-yogyakarta': '#DCEBFF',
  bantul: '#F8FBFF',
  'gunung-kidul': '#EDF5FF',
};

/** Radar sweep pivot: Tugu Jogja. */
const SWEEP_ORIGIN = DIY_BEACONS.find((b) => b.id === 'tugu') ?? { x: VB_W / 2, y: VB_H / 2 };
const SWEEP_RADIUS = 760;
/** Nested wedges that all share the leading edge; overlap builds a seamless fade. */
const SWEEP_WEDGES = 16;
const SWEEP_STEP_DEG = 3;
const SWEEP_WEDGE_OPACITY = 0.022;

/** Beam heights as a percentage of the map plane's height, so they scale with the map. */
const BEAM_HEIGHTS: Record<string, number> = {
  tugu: 21,
  kraton: 15,
  kaliurang: 16.5,
  prambanan: 14,
  wates: 12,
  parangtritis: 14,
  wonosari: 13,
};

function mixRgb(a: [number, number, number], b: [number, number, number], t: number) {
  const ch = (i: number) => Math.round(a[i] + (b[i] - a[i]) * t);
  return `rgb(${ch(0)} ${ch(1)} ${ch(2)})`;
}

function sweepWedge(index: number) {
  const { x: cx, y: cy } = SWEEP_ORIGIN;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  // Every wedge starts at the leading edge (0deg) and trails further counter-clockwise,
  // so opacity is densest at the edge and thins out behind it.
  const a0 = 0;
  const a1 = toRad(-(index + 1) * SWEEP_STEP_DEG);
  const p = (a: number) =>
    `${(cx + SWEEP_RADIUS * Math.cos(a)).toFixed(1)} ${(cy + SWEEP_RADIUS * Math.sin(a)).toFixed(1)}`;
  return `M${cx} ${cy}L${p(a0)}A${SWEEP_RADIUS} ${SWEEP_RADIUS} 0 0 0 ${p(a1)}Z`;
}

/**
 * Decorative, non-interactive semi-3D silhouette of D.I. Yogyakarta.
 * Pure CSS 3D (perspective + stacked SVG layers) so it ships no client JS.
 */
export function DiyMap3D() {
  return (
    <div className={styles.stage} aria-hidden="true">
      <div className={styles.glow} />

      {/* Shared geometry & paint servers, referenced by every layer below. */}
      <svg className={styles.defs} width="0" height="0" focusable="false">
        <defs>
          <g id={SHAPE_ID}>
            {DIY_REGIONS.map((region) => (
              <path key={region.id} d={region.d} />
            ))}
          </g>
          <mask id={SHAPE_MASK_ID} maskUnits="userSpaceOnUse" x="0" y="0" width={VB_W} height={VB_H}>
            <use href={`#${SHAPE_ID}`} fill="#fff" />
          </mask>
          <linearGradient id={SURFACE_GRAD_ID} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#BFDBFE" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id={SHEEN_GRAD_ID} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <pattern id={DOTS_ID} width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="8" cy="8" r="1.4" fill="#2563EB" fillOpacity="0.2" />
          </pattern>
        </defs>
      </svg>

      <div className={styles.tilt}>
        <svg className={styles.shadow} viewBox={VIEWBOX} preserveAspectRatio="xMidYMid meet">
          <use href={`#${SHAPE_ID}`} />
        </svg>

        <div className={styles.lift}>
          {Array.from({ length: EXTRUSION_LAYERS }, (_, i) => {
            const t = i / (EXTRUSION_LAYERS - 1);
            return (
              <svg
                key={i}
                className={styles.layer}
                viewBox={VIEWBOX}
                preserveAspectRatio="xMidYMid meet"
                style={{ '--z': `${-(i + 1) * LAYER_GAP}px` } as CSSProperties}
              >
                <use href={`#${SHAPE_ID}`} fill={mixRgb(SIDE_TOP, SIDE_BOTTOM, t)} />
              </svg>
            );
          })}

          <svg className={styles.surface} viewBox={VIEWBOX} preserveAspectRatio="xMidYMid meet">
            {/* Kabupaten/kota faces */}
            <g className={styles.regions}>
              {DIY_REGIONS.map((region) => (
                <path key={region.id} d={region.d} fill={REGION_TINTS[region.id] ?? '#FFFFFF'} />
              ))}
            </g>

            {/* Surface texture, sweep and sheen, all clipped to the DIY silhouette */}
            <g mask={`url(#${SHAPE_MASK_ID})`}>
              <rect width={VB_W} height={VB_H} fill={`url(#${SURFACE_GRAD_ID})`} />
              <rect width={VB_W} height={VB_H} fill={`url(#${DOTS_ID})`} />
              <g
                className={styles.sweep}
                style={{ transformOrigin: `${SWEEP_ORIGIN.x}px ${SWEEP_ORIGIN.y}px` }}
              >
                {Array.from({ length: SWEEP_WEDGES }, (_, i) => (
                  <path key={i} d={sweepWedge(i)} fill="#2563EB" fillOpacity={SWEEP_WEDGE_OPACITY} />
                ))}
              </g>
              <rect
                className={styles.sheen}
                x={-VB_W * 0.5}
                y="0"
                width={VB_W * 0.35}
                height={VB_H}
                fill={`url(#${SHEEN_GRAD_ID})`}
              />
            </g>

            {/* Region borders */}
            <g className={styles.borders}>
              {DIY_REGIONS.map((region) => (
                <path key={region.id} d={region.d} />
              ))}
            </g>

            {/* Pulsing rings at each "eye" */}
            {DIY_BEACONS.map((beacon, i) => (
              <g key={beacon.id} transform={`translate(${beacon.x} ${beacon.y})`}>
                <circle
                  className={styles.ring}
                  r="34"
                  style={{ animationDelay: `${i * -0.45}s` } as CSSProperties}
                />
                <circle
                  className={styles.ring}
                  r="34"
                  style={{ animationDelay: `${i * -0.45 - 1.4}s` } as CSSProperties}
                />
                <circle className={styles.dot} r="7" />
              </g>
            ))}
          </svg>

          {/* Light beams standing up from each landmark */}
          {DIY_BEACONS.map((beacon, i) => (
            <span
              key={beacon.id}
              className={styles.beam}
              style={
                {
                  left: `${(beacon.x / VB_W) * 100}%`,
                  top: `${(beacon.y / VB_H) * 100}%`,
                  '--h': `${BEAM_HEIGHTS[beacon.id] ?? 13}%`,
                  animationDelay: `${i * -0.7}s`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}
