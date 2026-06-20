"use client";

import { useState, useMemo, useEffect } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Loader2, Settings2 } from "lucide-react";
import { METRIC_LABELS } from "@/types/metrics";

type PlayerRecord = Record<string, string | number | boolean | null | undefined>;

export interface MetricGroup {
  key: string;
  label: string;
  metrics: string[];
  color: string;
}

interface AnalyticsClientProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  metricGroups: MetricGroup[];
  /** Si true, usa gk_players_summary.json */
  useGkData?: boolean;
  /** Posiciones a filtrar (vacío = todas) */
  defaultPosition?: string;
}

// ─── Tooltip ──────────────────────────────────────────
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card border border-border rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-foreground text-sm mb-1">{label}</p>
      {payload.map((entry: any, i: number) => (
        <div key={i} className="flex items-center justify-between gap-4">
          <span className="text-muted-foreground">{entry.name}</span>
          <span className="tabular-nums text-foreground font-mono">
            {typeof entry.value === "number" ? entry.value.toFixed(2) : entry.value}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Componente principal ─────────────────────────────
export function AnalyticsClient({
  title,
  description,
  icon,
  metricGroups,
  useGkData = false,
  defaultPosition = "",
}: AnalyticsClientProps) {
  const [fullData, setFullData] = useState<PlayerRecord[]>([]);
  const [playerIndex, setPlayerIndex] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedTeam, setSelectedTeam] = useState("");
  const [selectedSeason, setSelectedSeason] = useState("");
  const [activeGroup, setActiveGroup] = useState(metricGroups[0]?.key ?? "");
  const [showAllTeams, setShowAllTeams] = useState(true);
  const [topN, setTopN] = useState(20);

  // Cargar datos
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const dataFile = useGkData
          ? "/data/gk_players_summary.json"
          : "/data/Streamlit_Argentina_2025_summary.json";
        const [fullRes, idxRes] = await Promise.all([
          fetch(dataFile),
          fetch("/data/_player_index.json").catch(() => null),
        ]);
        if (!fullRes.ok) throw new Error(`HTTP ${fullRes.status}`);
        const full: PlayerRecord[] = await fullRes.json();
        if (!cancelled) {
          setFullData(full);
          if (idxRes) {
            const idx = await idxRes.json();
            setPlayerIndex(idx);
          }
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [useGkData]);

  // Equipos y temporadas disponibles
  const teams = useMemo(() => {
    const t = new Set<string>();
    fullData.forEach((p) => { if (p["teamName"]) t.add(String(p["teamName"])); });
    return Array.from(t).sort();
  }, [fullData]);

  const seasons = useMemo(() => {
    const s = new Set<number>();
    fullData.forEach((p) => {
      const v = p["Season"];
      if (typeof v === "number") s.add(v);
    });
    return Array.from(s).sort((a, b) => b - a);
  }, [fullData]);

  // Grupo activo
  const group = metricGroups.find((g) => g.key === activeGroup) ?? metricGroups[0];

  // Filtrar datos
  const filtered = useMemo(() => {
    let result = fullData;
    if (!showAllTeams && selectedTeam) {
      result = result.filter((p) => String(p["teamName"]) === selectedTeam);
    }
    if (selectedSeason) {
      result = result.filter((p) => String(p["Season"]) === selectedSeason);
    }
    // Filtrar jugadores con al menos una métrica válida del grupo
    return result.filter((p) =>
      group.metrics.some((m) => typeof p[m] === "number" && isFinite(p[m] as number))
    );
  }, [fullData, showAllTeams, selectedTeam, selectedSeason, group]);

  // Primera métrica del grupo activo como default
  const defaultMetric = group.metrics[0];
  const [activeMetric, setActiveMetric] = useState(defaultMetric);

  // Reset metric when group changes
  useEffect(() => {
    setActiveMetric(group.metrics[0]);
  }, [activeGroup]);

  // Ranking
  const ranking = useMemo(() => {
    // Deduplicar por playerId: quedarse con el mejor valor
    const bestPerPlayer = new Map<string, { playerId: string; name: string; team: string; value: number }>();
    for (const p of filtered) {
      const v = p[activeMetric];
      if (typeof v !== "number" || !isFinite(v)) continue;
      const pid = String(p["playerId"] ?? "");
      const existing = bestPerPlayer.get(pid);
      if (!existing || (v as number) > existing.value) {
        bestPerPlayer.set(pid, {
          playerId: pid,
          name: String(p["Player"] ?? ""),
          team: String(p["teamName"] ?? ""),
          value: v as number,
        });
      }
    }
    return Array.from(bestPerPlayer.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, topN);
  }, [filtered, activeMetric, topN]);

  // Stats
  const stats = useMemo(() => {
    const uniqueCount = new Set(filtered.map((p) => String(p["playerId"] ?? ""))).size;
    const vals = ranking.map((r) => r.value as number);
    if (vals.length === 0) return { avg: 0, max: 0, min: 0, count: 0 };
    const sum = vals.reduce((a, b) => a + b, 0);
    return {
      avg: sum / vals.length,
      max: Math.max(...vals),
      min: Math.min(...vals),
      count: uniqueCount,
    };
  }, [ranking, filtered]);

  if (error) {
    return (
      <Card className="p-6 border-destructive/50 bg-destructive/10">
        <p className="text-sm text-destructive-foreground">Error: {error}</p>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const metricLabel = METRIC_LABELS[activeMetric] ?? activeMetric;
  const barColor = group.color;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2.5">
          {icon}
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        </div>
        <p className="text-sm text-muted-foreground ml-1">{description}</p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3 border-border bg-card">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1 font-medium">Jugadores</p>
          <p className="text-xl font-semibold text-foreground tabular-nums">{stats.count}</p>
        </Card>
        <Card className="p-3 border-border bg-card">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1 font-medium">Promedio</p>
          <p className="text-xl font-semibold text-foreground tabular-nums">{stats.avg.toFixed(2)}</p>
        </Card>
        <Card className="p-3 border-border bg-card">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1 font-medium">Máximo</p>
          <p className="text-xl font-semibold text-foreground tabular-nums">{stats.max.toFixed(2)}</p>
        </Card>
        <Card className="p-3 border-border bg-card">
          <p className="text-[10px] uppercase tracking-widest text-muted-foreground mb-1 font-medium">Mínimo</p>
          <p className="text-xl font-semibold text-foreground tabular-nums">{stats.min.toFixed(2)}</p>
        </Card>
      </div>

      {/* Controls */}
      <Card className="border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Settings2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />

          {/* Metric groups tabs */}
          <div className="flex gap-1">
            {metricGroups.map((g) => (
              <button
                key={g.key}
                onClick={() => setActiveGroup(g.key)}
                className={`px-2.5 py-1 text-[11px] rounded-md font-medium transition-colors ${
                  activeGroup === g.key
                    ? "bg-primary/20 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <Separator orientation="vertical" className="h-5" />

          {/* Metric selector */}
          <Select value={activeMetric} onValueChange={setActiveMetric}>
            <SelectTrigger className="w-44 h-7 text-xs border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-border bg-card max-h-60">
              {group.metrics.map((m) => (
                <SelectItem key={m} value={m} className="text-xs">
                  {METRIC_LABELS[m] ?? m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Separator orientation="vertical" className="h-5" />

          {/* Team filter */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setShowAllTeams(true)}
              className={`px-2 py-1 text-[11px] rounded-md font-medium transition-colors ${
                showAllTeams
                  ? "bg-secondary/60 text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Todas
            </button>
            <button
              onClick={() => { setShowAllTeams(false); if (!selectedTeam && teams.length > 0) setSelectedTeam(teams[0]); }}
              className={`px-2 py-1 text-[11px] rounded-md font-medium transition-colors ${
                !showAllTeams
                  ? "bg-secondary/60 text-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Equipo
            </button>
          </div>

          {!showAllTeams && (
            <Select value={selectedTeam} onValueChange={setSelectedTeam}>
              <SelectTrigger className="w-40 h-7 text-xs border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-border bg-card max-h-48">
                {teams.map((t) => (
                  <SelectItem key={t} value={t} className="text-xs">{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Select value={selectedSeason} onValueChange={setSelectedSeason}>
            <SelectTrigger className="w-24 h-7 text-xs border-border">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent className="border-border bg-card">
              <SelectItem value="" className="text-xs">Todas</SelectItem>
              {seasons.map((s) => (
                <SelectItem key={s} value={String(s)} className="text-xs">{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">
            {metricLabel}
          </span>
        </div>
      </Card>

      {/* Chart + Table */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        {/* Bar chart */}
        <Card className="xl:col-span-3 border-border bg-card p-3 min-h-[460px]">
          <ResponsiveContainer width="100%" height={460}>
            <BarChart
              data={ranking}
              layout="vertical"
              margin={{ top: 5, right: 20, bottom: 5, left: 10 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2230" strokeWidth={0.5} horizontal={false} />
              <XAxis
                type="number"
                tick={{ fontSize: 10, fill: "#4a5060" }}
                stroke="#1e2230"
                tickLine={false}
              />
              <YAxis
                dataKey="name"
                type="category"
                tick={{ fontSize: 10, fill: "#8a90a0" }}
                stroke="#1e2230"
                tickLine={false}
                width={140}
              />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
              <Bar dataKey="value" name={metricLabel} radius={[0, 3, 3, 0]} maxBarSize={14}>
                {ranking.map((entry, i) => (
                  <Cell
                    key={entry.playerId}
                    fill={barColor}
                    fillOpacity={Math.max(0.4, 1 - i / ranking.length * 0.7)}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Table */}
        <Card className="xl:col-span-2 border-border bg-card overflow-hidden">
          <div className="px-4 py-2.5 border-b border-border bg-secondary/20 flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">Ranking</span>
            <Badge variant="outline" className="text-[10px] border-border text-muted-foreground font-normal">
              {topN}
            </Badge>
          </div>
          <div className="divide-y divide-border/30 max-h-[460px] overflow-y-auto">
            {ranking.map((p, i) => (
              <div key={p.playerId} className="flex items-center justify-between px-4 py-2 hover:bg-secondary/30 transition-colors">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="text-[11px] text-muted-foreground font-mono tabular-nums w-5 shrink-0 text-right">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{p.name}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{p.team}</p>
                  </div>
                </div>
                <span className="text-xs tabular-nums font-mono text-foreground shrink-0 ml-3">
                  {(p.value as number).toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
