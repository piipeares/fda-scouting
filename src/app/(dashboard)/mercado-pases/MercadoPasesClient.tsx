"use client";

import { useState, useMemo, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { PercentilesChartView } from "@/components/charts/PercentilesChart";
import { SimilarityChartView } from "@/components/charts/SimilarityChart";
import {
  TrendingUp,
  Search,
  User,
  Loader2,
  ChevronRight,
  Filter,
  Crosshair,
  Target,
} from "lucide-react";
import { METRICS_BY_POSITION } from "@/types/metrics";

type PlayerRecord = Record<string, string | number | boolean | null | undefined>;

interface PlayerIndexEntry {
  playerId: string;
  Player: string;
  teamName: string;
  newestLeague: string;
  Season: number;
  Age: number;
  PositionGen: string;
  PositionSpec: string;
  Min: number;
  GM: number;
}

// ─── Loading ──────────────────────────────────────────
function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-secondary ${className ?? ""}`} />;
}

// ─── Mercado de Pases Client ──────────────────────────
export function MercadoPasesClient() {
  const [playerIndex, setPlayerIndex] = useState<PlayerIndexEntry[]>([]);
  const [fullData, setFullData] = useState<PlayerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedTeam, setSelectedTeam] = useState("River Plate");
  const [selectedSeason, setSelectedSeason] = useState("");
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Cargar datos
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
        if (!cancelled) {
          setPlayerIndex(idx);
          setFullData(full);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Error cargando datos");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  // Derivados
  const teams = useMemo(() => {
    const t = new Set<string>();
    playerIndex.forEach((p) => { if (p.teamName) t.add(p.teamName); });
    return Array.from(t).sort();
  }, [playerIndex]);

  const seasons = useMemo(() => {
    const s = new Set(playerIndex.map((p) => p.Season).filter(Boolean));
    return Array.from(s).sort((a, b) => b - a);
  }, [playerIndex]);

  const squad = useMemo(() => {
    let filtered = playerIndex.filter((p) => p.teamName === selectedTeam);
    if (selectedSeason) {
      filtered = filtered.filter((p) => String(p.Season) === selectedSeason);
    }
    // Deduplicar por playerId: si no hay filtro de season, quedarse con la entry de más minutos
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
    if (search.trim()) {
      const q = search.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      filtered = filtered.filter((p) => {
        const name = (p.Player ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        return name.includes(q);
      });
    }
    return filtered;
  }, [playerIndex, selectedTeam, selectedSeason, search]);

  const selectedPlayer = useMemo(
    () => playerIndex.find((p) => p.playerId === selectedPlayerId) ?? null,
    [selectedPlayerId, playerIndex]
  );

  const selectedRecord = useMemo(() => {
    if (!selectedPlayer) return null;
    return fullData.find((d) => String(d["playerId"]) === String(selectedPlayer.playerId)) ?? null;
  }, [selectedPlayer, fullData]);

  // Excluir jugadores del mismo equipo para búsqueda de refuerzos
  const otherTeamsData = useMemo(() => {
    return fullData.filter((d) => String(d["teamName"]) !== selectedTeam);
  }, [fullData, selectedTeam]);

  // Posición para los charts
  const chartPosition = selectedPlayer?.PositionGen ?? "Volante";
  const validPosition = Object.keys(METRICS_BY_POSITION).includes(chartPosition)
    ? chartPosition
    : "Volante";

  // ── Render ──
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="p-6 border-destructive/50 bg-destructive/10">
          <p className="text-sm text-destructive-foreground">Error: {error}</p>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-5 w-56" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-1 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-[400px] w-full" />
          </div>
          <div className="lg:col-span-2">
            <Skeleton className="h-[460px] w-full" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Mercado de Pases
        </h1>
        <p className="text-sm text-muted-foreground">
          Análisis de plantel y búsqueda de potenciales refuerzos por similitud
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Equipos", value: teams.length, icon: TrendingUp },
          { label: "Jugadores", value: playerIndex.length, icon: User },
          { label: "Temporadas", value: seasons.length, icon: Filter },
          { label: "Plantel actual", value: squad.length, icon: Crosshair },
        ].map((kpi) => (
          <Card key={kpi.label} className="p-3 border-border bg-card">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <kpi.icon className="w-3.5 h-3.5" />
              <span className="text-[10px] uppercase tracking-widest font-medium">{kpi.label}</span>
            </div>
            <p className="text-xl font-semibold text-foreground tabular-nums">{kpi.value}</p>
          </Card>
        ))}
      </div>

      {/* Controls */}
      <Card className="border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-3">
          <Select value={selectedTeam} onValueChange={(v) => { setSelectedTeam(v); setSelectedPlayerId(null); }}>
            <SelectTrigger className="w-52 h-8 text-xs border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-border bg-card max-h-64">
              {teams.map((t) => (
                <SelectItem key={t} value={t} className="text-xs">{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedSeason} onValueChange={(v) => { setSelectedSeason(v); setSelectedPlayerId(null); }}>
            <SelectTrigger className="w-28 h-8 text-xs border-border">
              <SelectValue placeholder="Todas" />
            </SelectTrigger>
            <SelectContent className="border-border bg-card">
              <SelectItem value="" className="text-xs">Todas</SelectItem>
              {seasons.map((s) => (
                <SelectItem key={s} value={String(s)} className="text-xs">{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Buscar jugador..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs bg-background border-border"
            />
          </div>

          <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">
            {squad.length} jugadores
          </span>
        </div>
      </Card>

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Squad list */}
        <Card className="lg:col-span-1 border-border bg-card overflow-hidden">
          <div className="px-4 py-2.5 border-b border-border bg-secondary/20 flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
              Plantel
            </span>
            <Badge variant="outline" className="text-[10px] border-border text-muted-foreground font-normal">
              {selectedTeam}
            </Badge>
          </div>

          <ScrollArea className="h-[520px]">
            <div className="divide-y divide-border/50">
              {squad.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <Search className="w-5 h-5 text-muted-foreground mb-2" />
                  <p className="text-xs text-muted-foreground">Sin resultados</p>
                </div>
              ) : (
                squad.map((p) => (
                  <div
                    key={p.playerId}
                    onClick={() => setSelectedPlayerId(p.playerId)}
                    className={`
                      flex items-center justify-between px-4 py-2.5 cursor-pointer transition-colors
                      ${selectedPlayerId === p.playerId
                        ? "bg-primary/10 border-l-2 border-l-primary"
                        : "hover:bg-secondary/50 border-l-2 border-l-transparent"
                      }
                    `}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/80 to-primary/30 flex items-center justify-center shrink-0">
                        <span className="text-[11px] font-semibold text-white">
                          {p.Player?.[0] ?? "?"}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate text-foreground">{p.Player}</p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {p.PositionGen} · {p.Age ?? "—"} años
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      <Badge variant="outline" className="text-[10px] border-border text-muted-foreground font-normal">
                        {p.Min > 0 ? `${p.Min}\u2019` : "—"}
                      </Badge>
                      <ChevronRight className={`w-3 h-3 transition-colors ${selectedPlayerId === p.playerId ? "text-primary" : "text-border"}`} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </Card>

        {/* Right: Player detail / potential targets */}
        <div className="lg:col-span-2 space-y-4">
          {!selectedPlayer ? (
            <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[460px]">
              <div className="flex flex-col items-center gap-4 text-muted-foreground">
                <Target className="w-8 h-8" />
                <p className="text-sm font-medium text-foreground">Seleccioná un jugador</p>
                <p className="text-xs text-muted-foreground/60 text-center max-w-[280px]">
                  Hacé clic en cualquier jugador del plantel para ver su perfil y potenciales refuerzos similares
                </p>
              </div>
            </Card>
          ) : !selectedRecord ? (
            <Card className="p-12 border-border bg-card flex items-center justify-center">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </Card>
          ) : (
            <>
              {/* Player profile */}
              <Card className="border-border bg-card overflow-hidden">
                <div className="h-1.5 bg-gradient-to-r from-primary via-primary/60 to-transparent" />
                <div className="p-5">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">{selectedPlayer.Player}</h2>
                      <p className="text-sm text-muted-foreground">{selectedPlayer.teamName} · {selectedPlayer.newestLeague}</p>
                    </div>
                    <Badge className="bg-primary/15 text-primary border-primary/30 text-xs">
                      {selectedPlayer.PositionGen}
                    </Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-3 mb-4">
                    {[
                      { label: "Edad", value: selectedPlayer.Age },
                      { label: "Minutos", value: selectedPlayer.Min },
                      { label: "Partidos", value: selectedPlayer.GM },
                    ].map((s) => (
                      <div key={s.label} className="bg-secondary/50 rounded-lg p-3 text-center">
                        <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">{s.label}</p>
                        <p className="text-lg font-semibold text-foreground">{s.value ?? "—"}</p>
                      </div>
                    ))}
                  </div>

                  {/* Percentiles del jugador */}
                  <div>
                    <PercentilesChartView
                      fullData={fullData}
                      player={selectedRecord}
                      position={validPosition}
                    />
                  </div>
                </div>
              </Card>

              {/* Potential targets */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Target className="w-4 h-4 text-muted-foreground" />
                  <h3 className="text-sm font-medium text-foreground">
                    Potenciales refuerzos similares
                  </h3>
                  <span className="text-[10px] text-muted-foreground">
                    ({validPosition})
                  </span>
                </div>

                <SimilarityChartView
                  fullData={otherTeamsData}
                  player={selectedRecord}
                  position={validPosition}
                  topN={15}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
