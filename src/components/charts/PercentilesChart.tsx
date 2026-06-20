"use client";

import { useMemo } from "react";
import {
  METRIC_LABELS,
  METRICS_BY_CATEGORY,
  type MetricCategory,
} from "@/types/metrics";
import {
  getPlayerRadarData,
  getRadarMetrics,
  formatMetricValue,
} from "@/lib/radar-utils";
import { Card } from "@/components/ui/card";

type PlayerRecord = Record<string, string | number | boolean | null | undefined>;

interface PercentilesChartProps {
  fullData: PlayerRecord[];
  player: PlayerRecord;
  position: string;
  usePer90?: boolean;
}

// ─── Colores según rango de percentil ─────────────────────
function pctColor(pct: number): string {
  if (pct >= 90) return "#22c55e"; // verde brillante
  if (pct >= 80) return "#4ade80";
  if (pct >= 60) return "#86efac";
  if (pct >= 40) return "#fde047"; // amarillo
  if (pct >= 20) return "#fb923c"; // naranja
  return "#ef4444"; // rojo
}

function pctBgColor(pct: number): string {
  if (pct >= 80) return "bg-green-500/20";
  if (pct >= 40) return "bg-yellow-500/20";
  return "bg-red-500/20";
}

function pctLabel(pct: number): string {
  if (pct >= 90) return "Élite";
  if (pct >= 80) return "Muy bueno";
  if (pct >= 60) return "Bueno";
  if (pct >= 40) return "Promedio";
  if (pct >= 20) return "Bajo";
  return "Muy bajo";
}

// ─── Componente ──────────────────────────────────────────
export function PercentilesChartView({
  fullData,
  player,
  position,
  usePer90 = false,
}: PercentilesChartProps) {
  const metrics = useMemo(() => getRadarMetrics(position), [position]);

  const radarData = useMemo(
    () => getPlayerRadarData(player, fullData, metrics, usePer90, position),
    [player, fullData, metrics, usePer90, position]
  );

  const dataMap = useMemo(
    () => new Map(radarData.map((d) => [d.metric, d])),
    [radarData]
  );

  // Agrupar métricas por categoría
  const categories = useMemo(() => {
    const result: { category: MetricCategory; metrics: typeof radarData }[] = [];
    for (const [cat, metricKeys] of Object.entries(METRICS_BY_CATEGORY)) {
      const found = metricKeys
        .map((k) => dataMap.get(k))
        .filter((d): d is NonNullable<typeof d> => d !== undefined);
      if (found.length > 0) {
        // Ordenar por percentil descendente dentro de la categoría
        found.sort((a, b) => b.percentile - a.percentile);
        result.push({
          category: cat as MetricCategory,
          metrics: found,
        });
      }
    }
    return result;
  }, [dataMap]);

  if (radarData.length === 0) {
    return (
      <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[400px]">
        <p className="text-sm text-muted-foreground">No hay métricas disponibles para esta posición</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {categories.map(({ category, metrics: catMetrics }) => (
        <Card key={category} className="border-border bg-card overflow-hidden">
          {/* Categoría header */}
          <div className="px-4 py-2.5 bg-secondary/30 border-b border-border flex items-center gap-2">
            <span className="text-[11px] font-semibold text-foreground uppercase tracking-wider">
              {category}
            </span>
            <span className="text-[10px] text-muted-foreground/60 font-mono">
              {catMetrics.length}
            </span>
          </div>

          {/* Métricas */}
          <div className="px-4 py-3 space-y-3">
            {catMetrics.map((point) => {
              const label = METRIC_LABELS[point.metric] ?? point.metric;
              const pct = point.percentile;
              const color = pctColor(pct);

              return (
                <div key={point.metric} className="space-y-1">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <span className="text-xs text-foreground font-medium truncate">
                        {label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-3">
                      <span
                        className="text-[10px] font-medium tabular-nums"
                        style={{ color }}
                      >
                        p{pct}
                      </span>
                      <span className="text-[10px] text-muted-foreground tabular-nums">
                        {formatMetricValue(point.value)}
                      </span>
                    </div>
                  </div>

                  {/* Barra de percentil */}
                  <div className="relative h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: color,
                        opacity: 0.7,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ))}
    </div>
  );
}
