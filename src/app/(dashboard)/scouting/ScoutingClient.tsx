"use client";

import { useState, useMemo, useRef, useEffect, memo, useDeferredValue } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { usePlayerData, type PlayerIndexEntry } from "@/hooks/usePlayerData";
import { RadarChartView } from "@/components/charts/RadarChart";
import { ScatterChartView } from "@/components/charts/ScatterChart";
import { PercentilesChartView } from "@/components/charts/PercentilesChart";
import { SimilarityChartView } from "@/components/charts/SimilarityChart";
import { getRadarMetrics, getPlayerRadarData, formatMetricValue } from "@/lib/radar-utils";
import { METRICS_BY_POSITION, METRIC_LABELS } from "@/types/metrics";
import {
  Crosshair,
  LineChart,
  Percent,
  Users,
  Search,
  Loader2,
  ChevronRight,
  Calendar,
  Trophy,
  Clock,
  User,
  ArrowUpDown,
  Settings2,
} from "lucide-react";

// ─── Skeleton ─────────────────────────────────────
function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse rounded-md bg-secondary ${className ?? ""}`} />;
}

function LoadingState() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-48" />
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-3 border-border bg-card">
            <Skeleton className="h-3 w-20 mb-2" />
            <Skeleton className="h-6 w-16" />
          </Card>
        ))}
      </div>
      <Skeleton className="h-10 w-full" />
      <Card className="border-border bg-card">
        <div className="px-4 py-3 border-b border-border">
          <Skeleton className="h-3 w-24" />
        </div>
        <div className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="w-7 h-7 rounded-full" />
              <div className="space-y-1.5 flex-1">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-56" />
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ─── Memoized Player Row (no framer-motion) ──────
const PlayerRow = memo(function PlayerRow({
  player,
  isSelected,
  onSelect,
}: {
  player: PlayerIndexEntry;
  isSelected: boolean;
  onSelect: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className={`
        flex items-center justify-between px-4 py-2.5 cursor-pointer
        transition-colors duration-100
        ${isSelected ? "bg-primary/10 border-l-2 border-l-primary" : "hover:bg-secondary/50 border-l-2 border-l-transparent"}
      `}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary/80 to-primary/30 flex items-center justify-center shrink-0">
          <span className="text-[11px] font-semibold text-white">
            {player.Player?.[0] ?? "?"}
          </span>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium truncate text-foreground">{player.Player}</p>
          <p className="text-[11px] text-muted-foreground truncate">
            {player.teamName} · {player.newestLeague}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0 ml-3">
        <Badge variant="outline" className="text-[10px] border-border text-muted-foreground font-normal">
          {player.PositionGen}
        </Badge>
        <ChevronRight
          className={`w-3.5 h-3.5 transition-all duration-100 ${
            isSelected ? "text-primary" : "text-border opacity-0 group-hover:opacity-100"
          }`}
        />
      </div>
    </div>
  );
});

// ─── Player Detail Card ──────────────────────────
function PlayerDetailCard({ player }: { player: PlayerIndexEntry | null }) {
  if (!player) return null;

  return (
    <Card className="border-border bg-card overflow-hidden">
      <div className="h-1.5 bg-gradient-to-r from-primary via-primary/60 to-transparent" />
      <div className="p-5 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-semibold text-foreground">{player.Player}</h3>
            <p className="text-sm text-muted-foreground">{player.teamName}</p>
          </div>
          <Badge className="bg-primary/15 text-primary border-primary/30 text-xs">
            {player.PositionGen}
          </Badge>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-secondary/50 rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
              <Calendar className="w-3 h-3" />
              <span className="text-[10px] uppercase tracking-wider font-medium">Edad</span>
            </div>
            <p className="text-lg font-semibold text-foreground">{player.Age ?? "—"}</p>
          </div>
          <div className="bg-secondary/50 rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
              <Clock className="w-3 h-3" />
              <span className="text-[10px] uppercase tracking-wider font-medium">Minutos</span>
            </div>
            <p className="text-lg font-semibold text-foreground">{player.Min ?? 0}</p>
          </div>
          <div className="bg-secondary/50 rounded-lg p-3 text-center">
            <div className="flex items-center justify-center gap-1.5 text-muted-foreground mb-1">
              <Trophy className="w-3 h-3" />
              <span className="text-[10px] uppercase tracking-wider font-medium">Partidos</span>
            </div>
            <p className="text-lg font-semibold text-foreground">{player.GM ?? 0}</p>
          </div>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1 border-t border-border">
          <span className="flex items-center gap-1.5">
            <Trophy className="w-3 h-3" /> {player.newestLeague}
          </span>
          <span>Temp. {player.Season}</span>
        </div>
      </div>
    </Card>
  );
}

// ─── Radar Tab (isolated to prevent re-renders) ──
function RadarTab({
  selectedPlayer,
  fullData,
  fullLoading,
}: {
  selectedPlayer: PlayerIndexEntry | null;
  fullData: Record<string, string | number | boolean | null | undefined>[];
  fullLoading: boolean;
}) {
  const [radarPosition, setRadarPosition] = useState("Volante");
  const [compareMode, setCompareMode] = useState(false);
  const [comparePlayerId, setComparePlayerId] = useState<string | null>(null);
  const [usePercentile, setUsePercentile] = useState(true);
  const [usePer90, setUsePer90] = useState(false);

  const positionOptions = Object.keys(METRICS_BY_POSITION);

  const currentPlayer = useMemo(() => {
    if (!selectedPlayer || fullData.length === 0) return null;
    return fullData.find((d) => String(d["playerId"]) === String(selectedPlayer.playerId)) ?? null;
  }, [selectedPlayer, fullData]);

  const comparePlayer = useMemo(() => {
    if (!comparePlayerId || fullData.length === 0) return null;
    return fullData.find((d) => String(d["playerId"]) === comparePlayerId) ?? null;
  }, [comparePlayerId, fullData]);

  // Auto-detect position from selected player
  useEffect(() => {
    if (selectedPlayer?.PositionGen && positionOptions.includes(selectedPlayer.PositionGen)) {
      setRadarPosition(selectedPlayer.PositionGen);
    }
  }, [selectedPlayer?.PositionGen]);

  const metrics = useMemo(() => getRadarMetrics(radarPosition), [radarPosition]);

  const playerRadarData = useMemo(() => {
    if (!currentPlayer || fullData.length === 0) return null;
    return getPlayerRadarData(currentPlayer, fullData, metrics, usePer90);
  }, [currentPlayer, fullData, metrics, usePer90]);

  const compareRadarData = useMemo(() => {
    if (!comparePlayer || fullData.length === 0) return null;
    return getPlayerRadarData(comparePlayer, fullData, metrics, usePer90);
  }, [comparePlayer, fullData, metrics, usePer90]);

  const comparisonOptions = useMemo(() => {
    if (!selectedPlayer || fullData.length === 0) return [];
    const pos = selectedPlayer.PositionGen;
    return fullData
      .filter((d) => d["PositionGen"] === pos && String(d["playerId"]) !== String(selectedPlayer.playerId))
      .map((d) => ({ id: String(d["playerId"]), name: String(d["Player"] ?? ""), team: String(d["teamName"] ?? "") }))
      .filter((d) => d.name)
      .slice(0, 30);
  }, [selectedPlayer, fullData]);

  if (!selectedPlayer) {
    return (
      <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4 text-muted-foreground">
          <div className="w-16 h-16 rounded-2xl bg-secondary flex items-center justify-center">
            <Crosshair className="w-7 h-7" />
          </div>
          <p className="text-sm font-medium text-foreground">Seleccioná un jugador</p>
          <p className="text-xs text-muted-foreground/60">Hacé clic en cualquier jugador para ver su radar</p>
        </div>
      </Card>
    );
  }

  if (fullLoading) {
    return (
      <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls bar */}
      <Card className="border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Settings2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <Select value={radarPosition} onValueChange={setRadarPosition}>
              <SelectTrigger className="w-32 h-7 text-xs border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-border bg-card">
                {positionOptions.map((p) => (
                  <SelectItem key={p} value={p} className="text-xs">{p}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Separator orientation="vertical" className="h-5 hidden sm:block" />

          <div className="flex gap-1">
            <Button variant={usePercentile ? "default" : "outline"} size="sm" className="h-7 text-[11px] px-2" onClick={() => setUsePercentile(true)}>
              %
            </Button>
            <Button variant={!usePercentile ? "default" : "outline"} size="sm" className="h-7 text-[11px] px-2" onClick={() => setUsePercentile(false)}>
              Valor
            </Button>
          </div>

          <Button variant={usePer90 ? "default" : "outline"} size="sm" className="h-7 text-[11px] px-2" onClick={() => setUsePer90(!usePer90)}>
            {usePer90 ? "/90" : "Total"}
          </Button>

          <Separator orientation="vertical" className="h-5 hidden sm:block" />

          <Button variant={compareMode ? "default" : "outline"} size="sm" className="h-7 text-[11px] gap-1 px-2" onClick={() => setCompareMode(!compareMode)}>
            <ArrowUpDown className="w-3 h-3" /> Comparar
          </Button>

          {compareMode && (
            <Select value={comparePlayerId ?? ""} onValueChange={setComparePlayerId}>
              <SelectTrigger className="w-44 h-7 text-xs border-border">
                <SelectValue placeholder="Jugador..." />
              </SelectTrigger>
              <SelectContent className="border-border bg-card max-h-48">
                {comparisonOptions.map((p) => (
                  <SelectItem key={p.id} value={p.id} className="text-xs">{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </Card>

      {/* Radar + Metric Table */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        {/* Radar chart */}
        <Card className="xl:col-span-3 border-border bg-card p-3 min-h-[460px]">
          {playerRadarData && (
            <RadarChartView
              data={playerRadarData}
              playerName={selectedPlayer.Player}
              color="#e2211c"
              compareData={compareRadarData ?? undefined}
              compareName={comparePlayer ? String(comparePlayer["Player"]) : undefined}
              compareColor="#7c3aed"
              usePercentile={usePercentile}
            />
          )}
        </Card>

        {/* Metric table — sin scroll, todo visible */}
        <Card className="xl:col-span-2 border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-3">
            <h4 className="text-xs font-medium text-foreground uppercase tracking-wider">
              Métricas
            </h4>
            <span className="text-[10px] text-muted-foreground">
              ({metrics.length})
            </span>
          </div>

          <div className="space-y-0 divide-y divide-border/30">
            {playerRadarData?.map((point) => {
              const label = METRIC_LABELS[point.metric] ?? point.metric;
              const pct = point.percentile;
              const barColor = pct >= 80 ? "#22c55e" : pct >= 40 ? "#f59e0b" : "#ef4444";

              return (
                <div key={point.metric} className="py-2 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-foreground font-medium truncate mr-2">
                      {label}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums shrink-0 ml-2">
                      {usePercentile ? `${pct}%` : formatMetricValue(point.value)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground/60 tabular-nums shrink-0">
                      {usePercentile ? formatMetricValue(point.value) : `p${pct}`}
                    </span>
                  </div>
                  <p className="text-[10px] text-muted-foreground/50 mt-0.5 leading-tight">
                    Mejor que el {pct}% de jugadores en esta posición
                  </p>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Scatter Tab ──────────────────────────────────
function ScatterTab({
  selectedPlayer,
  fullData,
  fullLoading,
}: {
  selectedPlayer: PlayerIndexEntry | null;
  fullData: Record<string, string | number | boolean | null | undefined>[];
  fullLoading: boolean;
}) {
  const [scatterPosition, setScatterPosition] = useState("Volante");

  const positionOptions = Object.keys(METRICS_BY_POSITION);

  // Auto-detect position
  useEffect(() => {
    if (selectedPlayer?.PositionGen && positionOptions.includes(selectedPlayer.PositionGen)) {
      setScatterPosition(selectedPlayer.PositionGen);
    }
  }, [selectedPlayer?.PositionGen]);

  if (!selectedPlayer) {
    return (
      <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4 text-muted-foreground">
          <LineChart className="w-7 h-7" />
          <p className="text-sm font-medium text-foreground">Seleccioná un jugador</p>
          <p className="text-xs text-muted-foreground/60">
            Hacé clic en cualquier jugador para ver su dispersión
          </p>
        </div>
      </Card>
    );
  }

  if (fullLoading) {
    return (
      <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card className="border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Settings2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <Select value={scatterPosition} onValueChange={setScatterPosition}>
            <SelectTrigger className="w-32 h-7 text-xs border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-border bg-card">
              {positionOptions.map((p) => (
                <SelectItem key={p} value={p} className="text-xs">
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">
            {selectedPlayer.Player}
          </span>
        </div>
      </Card>

      {/* Scatter */}
      <ScatterChartView
        fullData={fullData}
        selectedPlayerId={selectedPlayer.playerId}
        selectedPlayerName={selectedPlayer.Player}
        positionFilter={scatterPosition}
      />
    </div>
  );
}

// ─── Percentiles Tab ──────────────────────────────
function PercentilesTab({
  selectedPlayer,
  fullData,
  fullLoading,
}: {
  selectedPlayer: PlayerIndexEntry | null;
  fullData: Record<string, string | number | boolean | null | undefined>[];
  fullLoading: boolean;
}) {
  const [pctPosition, setPctPosition] = useState("Volante");
  const [pctUsePer90, setPctUsePer90] = useState(false);

  const positionOptions = Object.keys(METRICS_BY_POSITION);

  useEffect(() => {
    if (selectedPlayer?.PositionGen && positionOptions.includes(selectedPlayer.PositionGen)) {
      setPctPosition(selectedPlayer.PositionGen);
    }
  }, [selectedPlayer?.PositionGen]);

  const currentPlayer = useMemo(() => {
    if (!selectedPlayer || fullData.length === 0) return null;
    return fullData.find((d) => String(d["playerId"]) === String(selectedPlayer.playerId)) ?? null;
  }, [selectedPlayer, fullData]);

  if (!selectedPlayer) {
    return (
      <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4 text-muted-foreground">
          <Percent className="w-7 h-7" />
          <p className="text-sm font-medium text-foreground">Seleccioná un jugador</p>
          <p className="text-xs text-muted-foreground/60">Hacé clic en cualquier jugador para ver sus percentiles</p>
        </div>
      </Card>
    );
  }

  if (fullLoading || !currentPlayer) {
    return (
      <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card className="border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Settings2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <Select value={pctPosition} onValueChange={setPctPosition}>
            <SelectTrigger className="w-32 h-7 text-xs border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-border bg-card">
              {positionOptions.map((p) => (
                <SelectItem key={p} value={p} className="text-xs">{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Separator orientation="vertical" className="h-5" />

          <Button variant={pctUsePer90 ? "default" : "outline"} size="sm" className="h-7 text-[11px] px-2" onClick={() => setPctUsePer90(!pctUsePer90)}>
            {pctUsePer90 ? "/90" : "Total"}
          </Button>
        </div>
      </Card>

      <PercentilesChartView
        fullData={fullData}
        player={currentPlayer}
        position={pctPosition}
        usePer90={pctUsePer90}
      />
    </div>
  );
}

// ─── Similitud Tab ────────────────────────────────
function SimilitudTab({
  selectedPlayer,
  fullData,
  fullLoading,
}: {
  selectedPlayer: PlayerIndexEntry | null;
  fullData: Record<string, string | number | boolean | null | undefined>[];
  fullLoading: boolean;
}) {
  const [simPosition, setSimPosition] = useState("Volante");
  const [simPer90, setSimPer90] = useState(false);

  const positionOptions = Object.keys(METRICS_BY_POSITION);

  useEffect(() => {
    if (selectedPlayer?.PositionGen && positionOptions.includes(selectedPlayer.PositionGen)) {
      setSimPosition(selectedPlayer.PositionGen);
    }
  }, [selectedPlayer?.PositionGen]);

  const currentPlayer = useMemo(() => {
    if (!selectedPlayer || fullData.length === 0) return null;
    return fullData.find((d) => String(d["playerId"]) === String(selectedPlayer.playerId)) ?? null;
  }, [selectedPlayer, fullData]);

  if (!selectedPlayer) {
    return (
      <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4 text-muted-foreground">
          <Users className="w-7 h-7" />
          <p className="text-sm font-medium text-foreground">Seleccioná un jugador</p>
          <p className="text-xs text-muted-foreground/60">Hacé clic en cualquier jugador para buscar similares</p>
        </div>
      </Card>
    );
  }

  if (fullLoading || !currentPlayer) {
    return (
      <Card className="p-12 border-border bg-card flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card className="border-border bg-card p-3">
        <div className="flex flex-wrap items-center gap-2">
          <Settings2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <Select value={simPosition} onValueChange={setSimPosition}>
            <SelectTrigger className="w-32 h-7 text-xs border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="border-border bg-card">
              {positionOptions.map((p) => (
                <SelectItem key={p} value={p} className="text-xs">{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Separator orientation="vertical" className="h-5" />

          <Button variant={simPer90 ? "default" : "outline"} size="sm" className="h-7 text-[11px] px-2" onClick={() => setSimPer90(!simPer90)}>
            {simPer90 ? "/90" : "Total"}
          </Button>

          <span className="text-[10px] text-muted-foreground ml-auto tabular-nums">
            {selectedPlayer.Player}
          </span>
        </div>
      </Card>

      <SimilarityChartView
        fullData={fullData}
        player={currentPlayer}
        position={simPosition}
        usePer90={simPer90}
      />
    </div>
  );
}

// ─── Main Component ──────────────────────────────
export function ScoutingClient() {
  const { playerIndex, fullData, loading, fullLoading, error, seasons, leagues, positionsGen } = usePlayerData();

  const [activeTab, setActiveTab] = useState("radar");
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  // Usamos deferred value: la UI nunca se traba, la búsqueda se actualiza cuando hay tiempo libre
  const deferredSearch = useDeferredValue(search);
  const isSearchStale = search !== deferredSearch;

  // Jugador seleccionado (se mantiene estable aunque se tipee en la búsqueda)
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);

  useEffect(() => { searchRef.current?.focus(); }, []);

  // Filtrado con deferred value
  const filtered = useMemo(() => {
    if (!deferredSearch.trim()) return playerIndex.slice(0, 50);
    const q = deferredSearch.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return playerIndex.filter((p) => {
      const name = (p.Player ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const team = (p.teamName ?? "").toLowerCase();
      const league = (p.newestLeague ?? "").toLowerCase();
      return name.includes(q) || team.includes(q) || league.includes(q);
    });
  }, [deferredSearch, playerIndex]);

  const selectedPlayer = useMemo(
    () => playerIndex.find((p) => p.playerId === selectedPlayerId) ?? null,
    [selectedPlayerId, playerIndex]
  );

  if (loading) return <LoadingState />;

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="p-6 border-destructive/50 bg-destructive/10 backdrop-blur">
          <p className="text-sm text-destructive-foreground">Error: {error}</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Scouting</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Análisis contextual basado en datos por partido</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="text-[11px] text-muted-foreground border-border">{fullData.length} registros</Badge>
          <Badge variant="outline" className="text-[11px] text-muted-foreground border-border">{playerIndex.length} jugadores</Badge>
          <Badge variant="outline" className="text-[11px] text-muted-foreground border-border">{leagues.length} torneos</Badge>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Jugadores", value: playerIndex.length, icon: User },
          { label: "Temporadas", value: seasons.length, icon: Calendar },
          { label: "Torneos", value: leagues.length, icon: Trophy },
          { label: "Posiciones", value: positionsGen.length, icon: Crosshair },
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

      {/* Main layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: search + list */}
        <div className="lg:col-span-2 space-y-3">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              ref={searchRef}
              placeholder="Buscá por jugador, equipo o liga..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10 h-11 bg-card border-border text-sm focus-visible:ring-primary/30 placeholder:text-muted-foreground/60"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground text-xs"
              >
                ✕
              </button>
            )}
            {isSearchStale && (
              <div className="absolute right-10 top-1/2 -translate-y-1/2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
              </div>
            )}
          </div>

          <Card className="border-border bg-card overflow-hidden">
            <div className="px-4 py-2.5 border-b border-border flex items-center justify-between bg-secondary/20">
              <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                {deferredSearch ? `Resultados (${filtered.length})` : "Jugadores"}
              </span>
              <span className="text-[11px] text-muted-foreground tabular-nums">{filtered.length} de {playerIndex.length}</span>
            </div>

            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center mb-3">
                  <Search className="w-5 h-5 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground mb-1">Sin resultados</p>
                <p className="text-xs text-muted-foreground">Probá con otro nombre, equipo o liga</p>
              </div>
            ) : (
              <ScrollArea className="h-[440px]">
                <div className="divide-y divide-border/50">
                  {filtered.map((p) => (
                    <PlayerRow
                      key={p.playerId}
                      player={p}
                      isSelected={selectedPlayerId === p.playerId}
                      onSelect={() => setSelectedPlayerId(p.playerId)}
                    />
                  ))}
                </div>
              </ScrollArea>
            )}
          </Card>
        </div>

        {/* Right: player detail */}
        <div className="space-y-3">
          {selectedPlayer ? (
            <PlayerDetailCard player={selectedPlayer} />
          ) : (
            <Card className="border-border bg-card p-6 flex flex-col items-center justify-center text-center min-h-[300px]">
              <div className="w-14 h-14 rounded-2xl bg-secondary flex items-center justify-center mb-4">
                <User className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground mb-1">Seleccioná un jugador</p>
              <p className="text-xs text-muted-foreground max-w-[200px]">Hacé clic en cualquier jugador para ver su análisis</p>
            </Card>
          )}

          {fullLoading && (
            <Card className="border-border bg-card p-3 flex items-center gap-2.5">
              <Loader2 className="w-4 h-4 animate-spin text-primary shrink-0" />
              <p className="text-xs text-muted-foreground">Cargando datos completos...</p>
            </Card>
          )}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="bg-card border-border w-full sm:w-auto grid grid-cols-2 sm:flex">
          <TabsTrigger value="radar" className="gap-2 data-[state=active]:text-primary">
            <Crosshair className="w-4 h-4" /> <span>Radar</span>
          </TabsTrigger>
          <TabsTrigger value="scatter" className="gap-2 data-[state=active]:text-primary">
            <LineChart className="w-4 h-4" /> <span>Dispersión</span>
          </TabsTrigger>
          <TabsTrigger value="percentiles" className="gap-2 data-[state=active]:text-primary">
            <Percent className="w-4 h-4" /> <span>Percentiles</span>
          </TabsTrigger>
          <TabsTrigger value="similitud" className="gap-2 data-[state=active]:text-primary">
            <Users className="w-4 h-4" /> <span>Similitud</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="radar">
          <RadarTab selectedPlayer={selectedPlayer} fullData={fullData} fullLoading={fullLoading} />
        </TabsContent>

        <TabsContent value="scatter">
          <ScatterTab selectedPlayer={selectedPlayer} fullData={fullData} fullLoading={fullLoading} />
        </TabsContent>

        <TabsContent value="percentiles">
          <PercentilesTab selectedPlayer={selectedPlayer} fullData={fullData} fullLoading={fullLoading} />
        </TabsContent>

        <TabsContent value="similitud">
          <SimilitudTab selectedPlayer={selectedPlayer} fullData={fullData} fullLoading={fullLoading} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
