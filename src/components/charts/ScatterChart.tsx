"use client";

import { useMemo, useState } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Legend,
} from "recharts";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { METRIC_LABELS } from "@/types/metrics";

type PlayerRecord = Record<string, string | number | boolean | null | undefined>;

interface ScatterChartProps {
  fullData: PlayerRecord[];
  selectedPlayerId: string | null;
  selectedPlayerName: string;
  positionFilter: string;
}

// ─── Axis selector ───────────────────────────────────────────
function AxisSelector({
  value,
  onChange,
  side,
}: {
  value: string;
  onChange: (v: string) => void;
  side: "X" | "Y";
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium shrink-0">
        {side}:
      </span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-52 h-7 text-xs border-border">
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="border-border bg-card max-h-60">
          {Object.entries(METRIC_LABELS)
            .filter(([k]) => !k.includes("_per90"))
            .sort(([, a], [, b]) => a.localeCompare(b))
            .map(([key, label]) => (
              <SelectItem key={key} value={key} className="text-xs">
                {label}
              </SelectItem>
            ))}
        </SelectContent>
      </Select>
    </div>
  );
}

// ─── Tooltip personalizado ───────────────────────────────────
function ChartTooltip({ active, payload }: { active?: boolean; payload?: any[] }) {
  if (!active || !payload?.length) return null;
  const entry = payload[0];
  const d = entry.payload;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2.5 text-xs shadow-xl max-w-[220px]">
      <p className="font-semibold text-foreground text-sm mb-0.5">{d.name}</p>
      <p className="text-muted-foreground mb-1.5 text-[11px]">{d.team}</p>
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-muted-foreground">
        <span className="text-[10px] uppercase tracking-wider">X</span>
        <span className="tabular-nums text-foreground font-mono text-[11px] text-right">
          {d.x != null ? Number(d.x).toFixed(2) : "—"}
        </span>
        <span className="text-[10px] uppercase tracking-wider">Y</span>
        <span className="tabular-nums text-foreground font-mono text-[11px] text-right">
          {d.y != null ? Number(d.y).toFixed(2) : "—"}
        </span>
      </div>
    </div>
  );
}

// ─── Scatter chart color ──────────────────────────────────────
const DOT_FILL = "#3b3f4a";
const DOT_STROKE = "#1e2230";
const SEL_FILL = "#e2211c";
const SEL_STROKE = "#ffffff";

// ─── Componente principal ─────────────────────────────────────
export function ScatterChartView({
  fullData,
  selectedPlayerId,
  selectedPlayerName,
  positionFilter,
}: ScatterChartProps) {
  const [xMetric, setXMetric] = useState("xPVAdded");
  const [yMetric, setYMetric] = useState("NPxG");

  // ── Preparar datos: filtrar por posición + validar valores ──
  const allPoints = useMemo(() => {
    return fullData
      .filter((p) => String(p["PositionGen"]) === positionFilter)
      .map((p) => ({
        playerId: String(p["playerId"]),
        name: String(p["Player"] ?? ""),
        team: String(p["teamName"] ?? ""),
        x: typeof p[xMetric] === "number" ? (p[xMetric] as number) : null,
        y: typeof p[yMetric] === "number" ? (p[yMetric] as number) : null,
      }))
      .filter(
        (p): p is typeof p & { x: number; y: number } =>
          p.x !== null && p.y !== null && isFinite(p.x) && isFinite(p.y)
      );
  }, [fullData, positionFilter, xMetric, yMetric]);

  // Separar jugador seleccionado del resto
  const selectedPoint = allPoints.find((p) => p.playerId === selectedPlayerId);
  const otherPoints = useMemo(
    () => allPoints.filter((p) => p.playerId !== selectedPlayerId),
    [allPoints, selectedPlayerId]
  );

  // Medianas para las líneas de cuadrante
  const xMedian = useMemo(() => {
    const vals = allPoints.map((p) => p.x).sort((a, b) => a - b);
    return vals.length > 0 ? vals[Math.floor(vals.length / 2)] : 0;
  }, [allPoints]);

  const yMedian = useMemo(() => {
    const vals = allPoints.map((p) => p.y).sort((a, b) => a - b);
    return vals.length > 0 ? vals[Math.floor(vals.length / 2)] : 0;
  }, [allPoints]);

  const xLabel = METRIC_LABELS[xMetric] ?? xMetric;
  const yLabel = METRIC_LABELS[yMetric] ?? yMetric;

  return (
    <div className="space-y-3">
      {/* ── Controls ── */}
      <Card className="border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-3">
          <AxisSelector value={xMetric} onChange={setXMetric} side="X" />
          <AxisSelector value={yMetric} onChange={setYMetric} side="Y" />
          <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">
            {allPoints.length} jugadores · {positionFilter}
          </span>
        </div>
      </Card>

      {/* ── Chart ── */}
      <Card className="border-border bg-card p-1 min-h-[460px]">
        <ResponsiveContainer width="100%" height={460}>
          <ScatterChart margin={{ top: 20, right: 20, bottom: 30, left: 30 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e2230" strokeWidth={0.5} />

            <XAxis
              dataKey="x"
              tick={{ fontSize: 10, fill: "#4a5060" }}
              stroke="#1e2230"
              tickLine={false}
              type="number"
              label={{
                value: xLabel,
                position: "bottom",
                offset: 5,
                style: { fontSize: 10, fill: "#8a90a0" },
              }}
            />
            <YAxis
              dataKey="y"
              tick={{ fontSize: 10, fill: "#4a5060" }}
              stroke="#1e2230"
              tickLine={false}
              type="number"
              label={{
                value: yLabel,
                angle: -90,
                position: "left",
                offset: -5,
                style: { fontSize: 10, fill: "#8a90a0" },
              }}
            />

            <Tooltip content={<ChartTooltip />} cursor={{ strokeDasharray: "3 3", stroke: "#4a5060" }} />

            {/* Líneas de cuadrante (medianas) */}
            <ReferenceLine x={xMedian} stroke="#4a5060" strokeDasharray="4 4" strokeWidth={0.5} />
            <ReferenceLine y={yMedian} stroke="#4a5060" strokeDasharray="4 4" strokeWidth={0.5} />

            {/* Todos los jugadores */}
            <Scatter
              data={otherPoints}
              fill={DOT_FILL}
              stroke={DOT_STROKE}
              strokeWidth={0.5}
              shape="circle"
              legendType="circle"
              name={`Jugadores (${otherPoints.length})`}
            />

            {/* Jugador seleccionado (más grande, color primario) */}
            {selectedPoint && (
              <Scatter
                data={[selectedPoint]}
                fill={SEL_FILL}
                stroke={SEL_STROKE}
                strokeWidth={2}
                shape="circle"
                legendType="circle"
                name={selectedPlayerName}
              />
            )}

            {/* Text label para el jugador seleccionado */}
            {selectedPoint && (
              <text
                x={selectedPoint.x}
                y={selectedPoint.y - 14}
                textAnchor="middle"
                fill="#e2211c"
                fontSize={11}
                fontWeight={600}
                fontFamily="Inter, sans-serif"
              >
                {selectedPoint.name}
              </text>
            )}

            <Legend
              wrapperStyle={{ fontSize: 11, color: "#8a90a0" }}
              iconSize={8}
              formatter={(value: string) => (
                <span style={{ color: "#8a90a0", fontSize: 11 }}>{value}</span>
              )}
            />
          </ScatterChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
