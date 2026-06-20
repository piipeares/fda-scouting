"use client";

import { useMemo } from "react";
import { getRadarMetrics } from "@/lib/radar-utils";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users } from "lucide-react";

type PlayerRecord = Record<string, string | number | boolean | null | undefined>;

interface SimilarityChartProps {
  fullData: PlayerRecord[];
  player: PlayerRecord;
  position: string;
  usePer90?: boolean;
  topN?: number;
}

// ─── Cálculo de similitud (distancia euclídea inversa) ─────
interface SimilarPlayer {
  playerId: string;
  name: string;
  team: string;
  league: string;
  age: number;
  min: number;
  similarity: number; // 0-100, más alto = más similar
  dotColor: string;
}

function calcSimilarity(
  source: PlayerRecord,
  candidates: PlayerRecord[],
  metrics: string[],
  usePer90?: boolean
): SimilarPlayer[] {
  // Resolver columnas (per90)
  const columns = candidates.length > 0 ? Object.keys(candidates[0]) : [];
  const resolveCol = (m: string) => {
    if (usePer90) {
      const per90 = `${m}_per90`;
      if (columns.includes(per90)) return per90;
    }
    return m;
  };

  const values = metrics.map((m) => {
    const col = resolveCol(m);
    const v = source[col];
    return typeof v === "number" && isFinite(v) ? v : 0;
  });

  if (values.every((v) => v === 0)) return [];

  // Deduplicar por playerId: quedarse con la entry de más minutos
  const seen = new Map<string, PlayerRecord>();
  for (const p of candidates) {
    const pid = String(p["playerId"]);
    if (pid === String(source["playerId"])) continue;
    const existing = seen.get(pid);
    const pMin = typeof p["Min"] === "number" ? p["Min"] : 0;
    const eMin = existing ? (typeof existing["Min"] === "number" ? existing["Min"] : 0) : -1;
    if (!existing || pMin > eMin) {
      seen.set(pid, p);
    }
  }

  const uniqueCandidates = Array.from(seen.values());

  const results: SimilarPlayer[] = [];

  for (const p of uniqueCandidates) {
    const pid = String(p["playerId"]);

    const pvals = metrics.map((m) => {
      const col = resolveCol(m);
      const v = p[col];
      return typeof v === "number" && isFinite(v) ? v : 0;
    });

    // Distancia euclídea normalizada
    let sumSq = 0;
    for (let i = 0; i < metrics.length; i++) {
      // Usamos valores originales — la magnitud importa
      const diff = values[i] - pvals[i];
      sumSq += diff * diff;
    }
    const dist = Math.sqrt(sumSq / metrics.length);

    // Convertir a score 0-100 (menor distancia = mayor similitud)
    // Ajuste práctico: la mayoría de métricas están en rangos 0-5 o 0-100
    const score = Math.max(0, Math.min(100, Math.round((1 - dist / 50) * 100)));

    results.push({
      playerId: pid,
      name: String(p["Player"] ?? ""),
      team: String(p["teamName"] ?? ""),
      league: String(p["newestLeague"] ?? ""),
      age: typeof p["Age"] === "number" ? p["Age"] : 0,
      min: typeof p["Min"] === "number" ? p["Min"] : 0,
      similarity: score,
      dotColor: score >= 85 ? "#22c55e" : score >= 70 ? "#4ade80" : score >= 50 ? "#fde047" : "#fb923c",
    });
  }

  return results.sort((a, b) => b.similarity - a.similarity).slice(0, 50);
}

// ─── Componente ────────────────────────────────────────────
export function SimilarityChartView({
  fullData,
  player,
  position,
  usePer90 = false,
  topN = 20,
}: SimilarityChartProps) {
  const metrics = useMemo(() => getRadarMetrics(position), [position]);

  const similarPlayers = useMemo(
    () => calcSimilarity(player, fullData, metrics, usePer90),
    [player, fullData, metrics, usePer90]
  );

  const topResults = useMemo(
    () => similarPlayers.slice(0, topN),
    [similarPlayers, topN]
  );

  if (similarPlayers.length === 0) {
    return (
      <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Users className="w-7 h-7" />
          <p className="text-sm text-foreground font-medium">Sin datos suficientes</p>
          <p className="text-xs text-muted-foreground/60">
            No se encontraron jugadores similares para esta posición
          </p>
        </div>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Cabecera */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            {similarPlayers.length} jugadores evaluados
          </span>
        </div>
        <span className="text-[10px] text-muted-foreground/60">{position}</span>
      </div>

      {/* Lista de similares */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
        {topResults.map((sp) => (
          <div
            key={sp.playerId}
            className="group flex items-center justify-between px-3 py-2.5 rounded-lg bg-card border border-border hover:border-primary/30 transition-colors cursor-default"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              {/* Indicador de similitud */}
              <div className="relative w-8 h-8 shrink-0">
                <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                  <circle cx="18" cy="18" r="15.5" fill="none" stroke="#1e2230" strokeWidth="2" />
                  <circle
                    cx="18"
                    cy="18"
                    r="15.5"
                    fill="none"
                    stroke={sp.dotColor}
                    strokeWidth="2"
                    strokeDasharray={`${sp.similarity} ${100 - sp.similarity}`}
                    strokeLinecap="round"
                    style={{ transition: "stroke-dasharray 0.5s ease" }}
                  />
                  <text
                    x="18" y="18"
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={sp.dotColor}
                    fontSize="8"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {sp.similarity}
                  </text>
                </svg>
              </div>

              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {sp.name}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {sp.team} · {sp.league}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-2">
              <span className="text-[10px] text-muted-foreground tabular-nums">{sp.age} a</span>
              <Badge variant="outline" className="text-[10px] border-border text-muted-foreground font-normal">
                {sp.min > 0 ? `${sp.min}\u2019` : "—"}
              </Badge>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
