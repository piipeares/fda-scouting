"use client";

import { useState, useMemo, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  Users,
  Loader2,
  User,
  Calendar,
  Trophy,
  Crosshair,
  Settings2,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { METRICS_BY_POSITION, METRIC_LABELS } from "@/types/metrics";

type PlayerRecord = Record<string, string | number | boolean | null | undefined>;

interface PlayerIndexEntry {
  playerId: string;
  Player: string;
  teamName: string;
  PositionGen: string;
  Season: number;
  Age: number;
  Min: number;
  GM: number;
}

function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-secondary ${className ?? ""}`} />;
}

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

export function EquipoClient() {
  const [playerIndex, setPlayerIndex] = useState<PlayerIndexEntry[]>([]);
  const [fullData, setFullData] = useState<PlayerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedTeam, setSelectedTeam] = useState("River Plate");
  const [selectedSeason, setSelectedSeason] = useState("");
  const [positionFilter, setPositionFilter] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [idxRes, fullRes] = await Promise.all([
          fetch("/data/_player_index.json"),
          fetch("/data/Streamlit_Argentina_2025_summary.json"),
        ]);
        if (!idxRes.ok) throw new Error(`Index HTTP ${idxRes.status}`);
        if (!fullRes.ok) throw new Error(`Full HTTP ${fullRes.status}`);
        const idx: PlayerIndexEntry[] = await idxRes.json();
        const full: PlayerRecord[] = await fullRes.json();
        if (!cancelled) { setPlayerIndex(idx); setFullData(full); }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const teams = useMemo(() => {
    const t = new Set<string>();
    playerIndex.forEach((p) => { if (p.teamName) t.add(p.teamName); });
    return Array.from(t).sort();
  }, [playerIndex]);

  const seasons = useMemo(() => {
    const s = new Set(playerIndex.map((p) => p.Season).filter(Boolean));
    return Array.from(s).sort((a, b) => b - a);
  }, [playerIndex]);

  const positions = Object.keys(METRICS_BY_POSITION).sort();

  // Squad data
  const squad = useMemo(() => {
    let filtered = playerIndex.filter((p) => p.teamName === selectedTeam);
    if (selectedSeason) filtered = filtered.filter((p) => String(p.Season) === selectedSeason);
    // Deduplicar por playerId si no hay filtro de season
    if (!selectedSeason) {
      const seen = new Map<string, PlayerIndexEntry>();
      for (const p of filtered) {
        const existing = seen.get(p.playerId);
        if (!existing || (p.Min ?? 0) > (existing.Min ?? 0)) {
          seen.set(p.playerId, p);
        }
      }
      filtered = Array.from(seen.values());
    }
    if (positionFilter) filtered = filtered.filter((p) => p.PositionGen === positionFilter);
    return filtered;
  }, [playerIndex, selectedTeam, selectedSeason, positionFilter]);

  // Squad joined with full data for metrics
  const squadWithData = useMemo(() => {
    return squad
      .map((p) => {
        const record = fullData.find((d) => String(d["playerId"]) === String(p.playerId));
        return { ...p, record };
      })
      .filter((p) => p.record);
  }, [squad, fullData]);

  // Position breakdown
  const positionBreakdown = useMemo(() => {
    const map = new Map<string, { count: number; totalMin: number; avgAge: number; players: string[] }>();
    squad.forEach((p) => {
      const pos = p.PositionGen || "Sin posición";
      const existing = map.get(pos) ?? { count: 0, totalMin: 0, avgAge: 0, players: [] };
      existing.count++;
      existing.totalMin += p.Min ?? 0;
      existing.avgAge += p.Age ?? 0;
      existing.players.push(p.Player);
      map.set(pos, existing);
    });
    return Array.from(map.entries())
      .map(([pos, data]) => ({
        position: pos,
        count: data.count,
        totalMin: data.totalMin,
        avgAge: Math.round((data.avgAge / data.count) * 10) / 10,
        players: data.players,
      }))
      .sort((a, b) => b.count - a.count);
  }, [squad]);

  // Average metrics by position (using key metrics)
  const metricsByPosition = useMemo(() => {
    const result: { position: string; [metric: string]: string | number }[] = [];

    for (const { position, players: playerNames } of positionBreakdown) {
      const posPlayers = squadWithData.filter(
        (p) => (p.PositionGen || "Sin posición") === position
      );
      if (posPlayers.length === 0) continue;

      // Take first 3 metrics from that position preset
      const posMetrics = (METRICS_BY_POSITION[position] ?? []).slice(0, 5);

      const entry: any = { position };
      for (const m of posMetrics) {
        const vals = posPlayers
          .map((p) => p.record?.[m])
          .filter((v): v is number => typeof v === "number" && isFinite(v));
        entry[m] = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
      }
      result.push(entry);
    }
    return result;
  }, [positionBreakdown, squadWithData]);

  // Metric selector
  const allMetrics = useMemo(() => {
    const set = new Set<string>();
    metricsByPosition.forEach((row) => {
      Object.keys(row).forEach((k) => {
        if (k !== "position" && typeof row[k] === "number") set.add(k);
      });
    });
    return Array.from(set);
  }, [metricsByPosition]);

  const [activeMetric, setActiveMetric] = useState("");

  useEffect(() => {
    if (!activeMetric && allMetrics.length > 0) setActiveMetric(allMetrics[0]);
  }, [allMetrics]);

  if (error) {
    return (
      <Card className="p-6 border-destructive/50 bg-destructive/10">
        <p className="text-sm text-destructive-foreground">Error: {error}</p>
      </Card>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-96" />
        <Skeleton className="h-[460px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2.5">
          <Users className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Análisis de Equipo</h1>
        </div>
        <p className="text-sm text-muted-foreground ml-1">
          Composición del plantel, distribución por posiciones y rendimiento colectivo
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3 border-border bg-card">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <User className="w-3.5 h-3.5" />
            <span className="text-[10px] uppercase tracking-widest font-medium">Jugadores</span>
          </div>
          <p className="text-xl font-semibold text-foreground tabular-nums">{squad.length}</p>
        </Card>
        <Card className="p-3 border-border bg-card">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Crosshair className="w-3.5 h-3.5" />
            <span className="text-[10px] uppercase tracking-widest font-medium">Posiciones</span>
          </div>
          <p className="text-xl font-semibold text-foreground tabular-nums">{positionBreakdown.length}</p>
        </Card>
        <Card className="p-3 border-border bg-card">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Calendar className="w-3.5 h-3.5" />
            <span className="text-[10px] uppercase tracking-widest font-medium">Edad prom.</span>
          </div>
          <p className="text-xl font-semibold text-foreground tabular-nums">
            {squad.length > 0
              ? (squad.reduce((s, p) => s + (p.Age ?? 0), 0) / squad.length).toFixed(1)
              : "—"}
          </p>
        </Card>
        <Card className="p-3 border-border bg-card">
          <div className="flex items-center gap-2 text-muted-foreground mb-1">
            <Trophy className="w-3.5 h-3.5" />
            <span className="text-[10px] uppercase tracking-widest font-medium">Min totales</span>
          </div>
          <p className="text-xl font-semibold text-foreground tabular-nums">
            {squad.reduce((s, p) => s + (p.Min ?? 0), 0).toLocaleString()}
          </p>
        </Card>
      </div>

      {/* Controls */}
      <Card className="border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Settings2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <Select value={selectedTeam} onValueChange={setSelectedTeam}>
            <SelectTrigger className="w-48 h-7 text-xs border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-border bg-card max-h-64">
              {teams.map((t) => (
                <SelectItem key={t} value={t} className="text-xs">{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>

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

          <Separator orientation="vertical" className="h-5" />

          <Select value={positionFilter} onValueChange={setPositionFilter}>
            <SelectTrigger className="w-32 h-7 text-xs border-border">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent className="border-border bg-card">
              <SelectItem value="" className="text-xs">Todas</SelectItem>
              {positions.map((p) => (
                <SelectItem key={p} value={p} className="text-xs">{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Position breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {/* Position cards */}
        <div className="space-y-2">
          <h3 className="text-xs font-medium text-foreground uppercase tracking-wider mb-2">Distribución por posición</h3>
          {positionBreakdown.map((pos) => (
            <Card key={pos.position} className="border-border bg-card p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] border-border font-normal">
                    {pos.position}
                  </Badge>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {pos.count} jug.
                  </span>
                </div>
                <span className="text-[10px] text-muted-foreground tabular-nums">
                  {pos.avgAge} años · {pos.totalMin.toLocaleString()}\u2019
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {pos.players.map((name) => (
                  <span
                    key={name}
                    className="text-[10px] text-muted-foreground bg-secondary/50 px-1.5 py-0.5 rounded"
                  >
                    {name}
                  </span>
                ))}
              </div>
            </Card>
          ))}
        </div>

        {/* Metric by position chart */}
        <div className="space-y-2">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-medium text-foreground uppercase tracking-wider">
              Promedio por posición
            </h3>
            {allMetrics.length > 0 && (
              <Select value={activeMetric} onValueChange={setActiveMetric}>
                <SelectTrigger className="w-40 h-7 text-xs border-border">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="border-border bg-card max-h-60">
                  {allMetrics.map((m) => (
                    <SelectItem key={m} value={m} className="text-xs">
                      {METRIC_LABELS[m] ?? m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <Card className="border-border bg-card p-3 min-h-[360px]">
            <ResponsiveContainer width="100%" height={340}>
              <BarChart
                data={metricsByPosition}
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
                  dataKey="position"
                  type="category"
                  tick={{ fontSize: 10, fill: "#8a90a0" }}
                  stroke="#1e2230"
                  tickLine={false}
                  width={100}
                />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
                <Bar dataKey={activeMetric} radius={[0, 3, 3, 0]} maxBarSize={20}>
                  {metricsByPosition.map((_, i) => (
                    <Cell
                      key={i}
                      fill={(() => {
                        if (!activeMetric) return "#3b82f6";
                        const vals = metricsByPosition.map((r) => r[activeMetric] as number);
                        const v = metricsByPosition[i][activeMetric] as number;
                        const max = Math.max(...vals);
                        return i === vals.indexOf(Math.max(...vals)) ? "#22c55e" : "#3b82f6";
                      })()}
                      fillOpacity={0.7}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </div>

      {/* Squad list */}
      <Card className="border-border bg-card overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border bg-secondary/20 flex items-center justify-between">
          <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
            Plantel
          </span>
          <Badge variant="outline" className="text-[10px] border-border text-muted-foreground font-normal">
            {squad.length} jugadores
          </Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border/50 bg-secondary/20">
                <th className="text-left px-4 py-2 text-muted-foreground font-medium">Jugador</th>
                <th className="text-left px-4 py-2 text-muted-foreground font-medium">Posición</th>
                <th className="text-right px-4 py-2 text-muted-foreground font-medium">Edad</th>
                <th className="text-right px-4 py-2 text-muted-foreground font-medium">Min</th>
                <th className="text-right px-4 py-2 text-muted-foreground font-medium">Part.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {squad.map((p) => (
                <tr key={p.playerId} className="hover:bg-secondary/30 transition-colors">
                  <td className="px-4 py-2.5 font-medium text-foreground">{p.Player}</td>
                  <td className="px-4 py-2.5 text-muted-foreground">{p.PositionGen}</td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground tabular-nums">{p.Age ?? "—"}</td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground tabular-nums">
                    {p.Min > 0 ? p.Min.toLocaleString() : "—"}
                  </td>
                  <td className="px-4 py-2.5 text-right text-muted-foreground tabular-nums">{p.GM ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
