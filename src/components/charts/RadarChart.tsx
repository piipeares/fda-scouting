"use client";

import { useRef, useState, useLayoutEffect, useCallback } from "react";
import { METRIC_LABELS } from "@/types/metrics";
import { formatMetricValue } from "@/lib/radar-utils";

// ─── Types ──────────────────────────────────────────────────
interface RadarDataPoint {
  metric: string;
  value: number;
  percentile: number;
}

interface RadarChartProps {
  data: RadarDataPoint[];
  playerName: string;
  color?: string;
  compareData?: RadarDataPoint[];
  compareName?: string;
  compareColor?: string;
  usePercentile?: boolean;
}

// ─── Colores ────────────────────────────────────────────────
const ZONE_FILLS = ["#0b0d12", "#11141a", "#0b0d12", "#11141a"];
const ZONE_STROKE = "#181c26";
const AXIS_STROKE = "#1e2230";
const SCALE_LABEL_COLOR = "#4a5060";
const METRIC_LABEL_COLOR = "#8a90a0";

// ─── Helpers ────────────────────────────────────────────────
function getMetricLabel(metric: string): string {
  return METRIC_LABELS[metric] ?? metric;
}

/** Divide labels largos en 2 líneas para mejor ajuste */
function splitLabel(label: string): string[] {
  if (label.length <= 20) return [label];
  const dash = label.indexOf(" — ");
  if (dash > 0 && dash < label.length - 4) return [label.slice(0, dash), label.slice(dash + 3)];
  const paren = label.indexOf(" (");
  if (paren > 0 && paren < label.length - 5) return [label.slice(0, paren), label.slice(paren)];
  const mid = Math.floor(label.length / 2);
  let sp = label.indexOf(" ", mid - 5);
  if (sp < 0 || sp > mid + 5) sp = label.indexOf(" ", mid);
  if (sp > 0 && sp < label.length - 1) return [label.slice(0, sp), label.slice(sp + 1)];
  return [label];
}

// ─── Tooltip ────────────────────────────────────────────────
interface TooltipData {
  x: number;
  y: number;
  label: string;
  playerValue: number;
  playerPct: number;
  compareValue?: number;
  comparePct?: number;
  compareName?: string;
}

// ─── Componente principal ───────────────────────────────────
export function RadarChartView({
  data,
  playerName,
  color = "#e2211c",
  compareData,
  compareName,
  compareColor = "#7c3aed",
  usePercentile = true,
}: RadarChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);

  // Medir contenedor — solo renderizar SVG cuando tenemos medidas reales
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setDims({ w: rect.width, h: rect.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const N = data.length;
  const hasData = N > 0 && dims !== null;

  // ── Geometría (seguro con null dims: valores dummy que no se renderizan) ──
  const pad = { top: 28, right: 50, bottom: 28, left: 50 };
  const drawW = dims ? Math.max(dims.w - pad.left - pad.right, 100) : 100;
  const drawH = dims ? Math.max(dims.h - pad.top - pad.bottom, 100) : 100;
  const cx = dims ? pad.left + drawW / 2 : 0;
  const cy = dims ? pad.top + drawH / 2 : 0;
  const outerR = dims ? Math.min(drawW, drawH) * 0.44 : 0;
  const angleStep = N > 0 ? (2 * Math.PI) / N : 0;
  const angles = N > 0 ? Array.from({ length: N }, (_, i) => -Math.PI / 2 + i * angleStep) : [];
  const ringRadii = dims ? [outerR * 0.25, outerR * 0.5, outerR * 0.75, outerR] : [];
  const dataMap = new Map(data.map((d) => [d.metric, d]));
  const compareMap = compareData ? new Map(compareData.map((d) => [d.metric, d])) : null;

  // ── Helpers geométricos (funciones puras, sin hooks) ──
  const pt = (r: number, angle: number) => ({
    x: cx + r * Math.cos(angle),
    y: cy + r * Math.sin(angle),
  });

  const ringPath = (r1: number, r2: number) => {
    const inner = angles.map((a) => `${pt(r1, a).x},${pt(r1, a).y}`).join(" L ");
    const outer = [...angles].reverse().map((a) => `${pt(r2, a).x},${pt(r2, a).y}`).join(" L ");
    return `M ${inner} L ${outer} Z`;
  };

  const dataPathFn = (sourceMap: Map<string, RadarDataPoint>) =>
    data
      .map((_, i) => {
        const m = data[i].metric;
        const dp = sourceMap.get(m);
        const pct = dp ? dp.percentile : 0;
        const r = (pct / 100) * outerR;
        return `${i === 0 ? "M" : "L"}${pt(r, angles[i]).x},${pt(r, angles[i]).y}`;
      })
      .join(" ") + " Z";

  // ── Tooltip handlers (funciones directas, sin useCallback) ──
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const dx = mx - cx;
    const dy = my - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > outerR * 1.15) {
      setTooltip(null);
      return;
    }

    let angleFromTop = Math.atan2(dy, dx) + Math.PI / 2;
    if (angleFromTop < 0) angleFromTop += 2 * Math.PI;

    const idx = Math.round(angleFromTop / angleStep) % N;
    const col = data[idx].metric;
    const label = getMetricLabel(col);
    const dp = dataMap.get(col);
    if (!dp) {
      setTooltip(null);
      return;
    }
    const cp = compareMap?.get(col);
    setTooltip({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      label,
      playerValue: dp.value,
      playerPct: dp.percentile,
      compareValue: cp?.value,
      comparePct: cp?.percentile,
      compareName: compareName,
    });
  };

  const handleMouseLeave = () => setTooltip(null);

  // ── Early return (después de TODOS los hooks) ──
  if (!hasData) {
    return (
      <div ref={containerRef} className="flex items-center justify-center w-full h-full min-h-[400px] text-muted-foreground text-sm">
        {!dims ? "" : "Sin datos para mostrar"}
      </div>
    );
  }

  // ── Render ──────────────────────────────────────────────
  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[400px] select-none">
      <svg
        className="w-full h-full"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ cursor: tooltip ? "pointer" : "default" }}
        viewBox={`0 0 ${dims.w} ${dims.h}`}
        preserveAspectRatio="xMidYMid meet"
      >
        {/* ─── Zonas concéntricas ──── */}
        {ringRadii.map((r, i) => {
          const rPrev = i === 0 ? 0 : ringRadii[i - 1];
          return (
            <path
              key={`zone-${i}`}
              d={ringPath(rPrev, r)}
              fill={ZONE_FILLS[i]}
              stroke={ZONE_STROKE}
              strokeWidth={0.4}
              strokeLinejoin="round"
            />
          );
        })}

        {/* ─── Ejes radiales ─── */}
        {angles.map((a, i) => {
          const p = pt(outerR, a);
          return (
            <line
              key={`axis-${i}`}
              x1={cx}
              y1={cy}
              x2={p.x}
              y2={p.y}
              stroke={AXIS_STROKE}
              strokeWidth={0.4}
            />
          );
        })}

        {/* ─── Labels de escala (25, 50, 75) ────── */}
        {/* Se renderizan sobre el eje superior derecho */}
        {[25, 50, 75].map((v, i) => {
          const r = (v / 100) * outerR;
          const p = pt(r, angles[Math.min(2, N - 1)]);
          return (
            <text
              key={`scale-${v}`}
              x={p.x + 5}
              y={p.y + 0.5}
              fill={SCALE_LABEL_COLOR}
              fontSize={8}
              fontFamily="JetBrains Mono, monospace"
              fontWeight={500}
              dominantBaseline="middle"
            >
              {v}
            </text>
          );
        })}

        {/* ─── Labels de métricas ── */}
        {data.map((d, i) => {
          const label = getMetricLabel(d.metric);
          const lines = splitLabel(label);
          const a = angles[i];
          const p = pt(outerR, a);

          // Ángulo normalizado 0-2π (0 = arriba)
          const na = ((a + Math.PI / 2) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);

          let textAnchor: "start" | "middle" | "end";
          let xOff: number;
          if (na < 0.35 || na > 2 * Math.PI - 0.35) {
            textAnchor = "middle";
            xOff = 0;
          } else if (na < Math.PI - 0.35) {
            textAnchor = "start";
            xOff = 6;
          } else {
            textAnchor = "end";
            xOff = -6;
          }

          const fs = lines[0].length > 18 ? 7 : 8;
          const lineH = 11;

          return (
            <text
              key={`label-${i}`}
              x={p.x + xOff}
              y={p.y - ((lines.length - 1) * lineH) / 2}
              fill={METRIC_LABEL_COLOR}
              fontSize={fs}
              fontWeight={500}
              textAnchor={textAnchor}
              fontFamily="Inter, sans-serif"
            >
              {lines.map((ln, li) => (
                <tspan
                  key={li}
                  x={p.x + xOff}
                  dy={li === 0 ? 0 : lineH}
                  dominantBaseline="middle"
                >
                  {ln}
                </tspan>
              ))}
            </text>
          );
        })}

        {/* ─── Polígono del jugador comparado ─── */}
        {compareMap && (
          <path
            d={dataPathFn(compareMap)}
            fill={compareColor}
            fillOpacity={0.1}
            stroke={compareColor}
            strokeWidth={1.5}
            strokeLinejoin="round"
            strokeDasharray="4 3"
            pointerEvents="none"
          />
        )}

        {/* ─── Polígono del jugador principal ─── */}
        <path
          d={dataPathFn(dataMap)}
          fill={color}
          fillOpacity={0.5}
          stroke={color}
          strokeWidth={1.8}
          strokeLinejoin="round"
          pointerEvents="all"
        />

        {/* ─── Puntos en cada vértice ─── */}
        {data.map((d, i) => {
          const dp = dataMap.get(d.metric);
          const pct = dp ? dp.percentile : 0;
          const r = (pct / 100) * outerR;
          const p = pt(r, angles[i]);
          return (
            <circle
              key={`dot-${i}`}
              cx={p.x}
              cy={p.y}
              r={2.5}
              fill={color}
              stroke="#07080a"
              strokeWidth={1}
            />
          );
        })}

        {/* ─── Puntos del comparado ─── */}
        {compareMap &&
          data.map((d, i) => {
            const dp = compareMap.get(d.metric);
            if (!dp) return null;
            const r = (dp.percentile / 100) * outerR;
            const p = pt(r, angles[i]);
            return (
              <circle
                key={`cdot-${i}`}
                cx={p.x}
                cy={p.y}
                r={2}
                fill={compareColor}
                stroke="#07080a"
                strokeWidth={1}
              />
            );
          })}
      </svg>

      {/* ─── Tooltip ─── */}
      {tooltip && (
        <div
          className="absolute pointer-events-none z-50"
          style={{
            left: Math.min(tooltip.x + 12, dims.w - 210),
            top: Math.max(tooltip.y - 70, 8),
          }}
        >
          <div className="bg-card border border-border rounded-lg px-3 py-2.5 text-xs shadow-xl max-w-[210px]">
            <p className="font-semibold text-foreground text-sm mb-1.5 pb-1 border-b border-border/50">
              {tooltip.label}
            </p>
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
              <span className="font-medium text-foreground text-xs">{playerName}</span>
            </div>
            <div className="pl-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-muted-foreground">
              <span className="text-[10px] uppercase tracking-wider">Valor</span>
              <span className="tabular-nums text-foreground font-mono text-[11px] text-right">
                {formatMetricValue(tooltip.playerValue)}
              </span>
              <span className="text-[10px] uppercase tracking-wider">Percentil</span>
              <span className="tabular-nums text-foreground font-mono text-[11px] text-right">
                {tooltip.playerPct}%
              </span>
            </div>
            {tooltip.compareName && tooltip.compareValue !== undefined && (
              <>
                <div className="flex items-center gap-1.5 mt-1.5 pt-1.5 border-t border-border/30">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: compareColor }} />
                  <span className="font-medium text-foreground text-xs">{tooltip.compareName}</span>
                </div>
                <div className="pl-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-muted-foreground">
                  <span className="text-[10px] uppercase tracking-wider">Valor</span>
                  <span className="tabular-nums text-foreground font-mono text-[11px] text-right">
                    {formatMetricValue(tooltip.compareValue)}
                  </span>
                  <span className="text-[10px] uppercase tracking-wider">Percentil</span>
                  <span className="tabular-nums text-foreground font-mono text-[11px] text-right">
                    {tooltip.comparePct}%
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
