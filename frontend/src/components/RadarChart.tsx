"use client";

import { motion, useReducedMotion } from "motion/react";
import { RadarPoint } from "@/types/galaxy";

interface RadarChartProps {
  targetName: string;
  targetRadar: RadarPoint[];
  twinName: string;
  twinRadar: RadarPoint[];
}

function polarToCartesian(cx: number, cy: number, r: number, angleRad: number) {
  return {
    x: cx + r * Math.cos(angleRad),
    y: cy + r * Math.sin(angleRad),
  };
}

function buildPolygonPoints(
  radar: RadarPoint[],
  cx: number,
  cy: number,
  maxRadius: number
): string {
  const count = radar.length;
  return radar
    .map((point, idx) => {
      const angle = (Math.PI * 2 * idx) / count - Math.PI / 2;
      const radius = (Math.max(6, point.percentile) / 100) * maxRadius;
      const { x, y } = polarToCartesian(cx, cy, radius, angle);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function buildRingPath(
  axesCount: number,
  cx: number,
  cy: number,
  radius: number
): string {
  return (
    Array.from({ length: axesCount })
      .map((_, idx) => {
        const angle = (Math.PI * 2 * idx) / axesCount - Math.PI / 2;
        const { x, y } = polarToCartesian(cx, cy, radius, angle);
        return `${idx === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ") + " Z"
  );
}

export function RadarChart({
  targetName,
  targetRadar,
  twinName,
  twinRadar,
}: RadarChartProps) {
  const reducedMotion = useReducedMotion();
  const size = 315;
  const cx = size / 2;
  const cy = size / 2;
  const maxRadius = 96;
  const axesCount = targetRadar.length;

  const targetPoints = buildPolygonPoints(targetRadar, cx, cy, maxRadius);
  const twinPoints = buildPolygonPoints(twinRadar, cx, cy, maxRadius);

  const path100 = buildRingPath(axesCount, cx, cy, maxRadius);
  const path80 = buildRingPath(axesCount, cx, cy, maxRadius * 0.8);
  const path50 = buildRingPath(axesCount, cx, cy, maxRadius * 0.5);
  const path25 = buildRingPath(axesCount, cx, cy, maxRadius * 0.25);

  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div className="flex w-full flex-col items-center">
      <div className="mb-3 flex flex-wrap items-center justify-center gap-5 text-xs">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#f23636]" />
          <span className="font-medium text-[#eee9de]">{targetName}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full border border-dashed border-[#eee9de]/70 bg-[#457ba1]" />
          <span className="font-normal text-[#a9a9a9]">{twinName}</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="w-full max-w-[315px] overflow-visible"
        role="img"
        aria-label={`Percentile band radar comparison between ${targetName} and ${twinName}`}
      >
        {/* 80-100th percentile Elite band */}
        <path
          d={`${path100} ${path80}`}
          fill="rgb(69 123 161 / 0.14)"
          fillRule="evenodd"
        />
        <path
          d={`${path80} ${path50}`}
          fill="rgb(238 233 222 / 0.02)"
          fillRule="evenodd"
        />
        <path d={path50} fill="rgb(17 17 17 / 0.45)" />

        <path d={path100} fill="none" stroke="#484848" strokeWidth={1} />
        <path
          d={path80}
          fill="none"
          stroke="#457ba1"
          strokeWidth={0.9}
          strokeDasharray="3 2"
        />
        <path
          d={path50}
          fill="none"
          stroke="rgb(169 169 169 / 0.35)"
          strokeWidth={0.8}
          strokeDasharray="2 3"
        />
        <path d={path25} fill="none" stroke="rgb(72 72 72 / 0.5)" strokeWidth={0.7} />

        <text
          x={cx + 3}
          y={cy - maxRadius * 0.89}
          fontSize="7.5"
          className="fill-[#7cb0d6] font-medium"
        >
          80+ Elite
        </text>
        <text
          x={cx + 3}
          y={cy - maxRadius * 0.52}
          fontSize="7"
          className="fill-[#a9a9a9] font-normal"
        >
          50 Avg
        </text>

        {targetRadar.map((point, idx) => {
          const angle = (Math.PI * 2 * idx) / axesCount - Math.PI / 2;
          const end = polarToCartesian(cx, cy, maxRadius, angle);
          const labelPos = polarToCartesian(cx, cy, maxRadius + 24, angle);
          return (
            <g key={point.key}>
              <line
                x1={cx}
                y1={cy}
                x2={end.x}
                y2={end.y}
                stroke="rgb(72 72 72 / 0.65)"
                strokeWidth={0.8}
              />
              <text
                x={labelPos.x}
                y={labelPos.y - 4}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-[#eee9de] text-[9.5px] font-medium"
              >
                {point.axis}
              </text>
              <text
                x={labelPos.x}
                y={labelPos.y + 7}
                textAnchor="middle"
                dominantBaseline="middle"
                className="fill-[#a9a9a9] text-[8.5px] font-normal"
              >
                {Math.round(point.percentile)}p vs{" "}
                {Math.round(twinRadar[idx]?.percentile ?? 0)}p
              </text>
            </g>
          );
        })}

        {/* Twin series (#457ba1 steel blue dashed) */}
        <motion.polygon
          initial={false}
          animate={{ points: twinPoints }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.35, ease }}
          fill="rgb(69 123 161 / 0.22)"
          stroke="#457ba1"
          strokeWidth={1.8}
          strokeDasharray="4 2"
        />

        {/* Target series (#F23636 crimson solid) */}
        <motion.polygon
          initial={false}
          animate={{ points: targetPoints }}
          transition={reducedMotion ? { duration: 0 } : { duration: 0.35, ease }}
          fill="rgb(242 54 54 / 0.2)"
          stroke="#f23636"
          strokeWidth={2}
        />
      </svg>
    </div>
  );
}
