import { METRICS_BY_POSITION } from "@/types/metrics";

type PlayerRecord = Record<string, string | number | boolean | null | undefined>;

/**
 * Obtiene las métricas de radar para una posición.
 * Si es "gk" usa metrics de Arquero, sino busca por PositionGen.
 */
export function getRadarMetrics(position: string): string[] {
  const pos = METRICS_BY_POSITION[position];
  if (pos) return pos;
  // Fallback: Volante
  return METRICS_BY_POSITION["Volante"] ?? [];
}

/**
 * Resuelve qué columna real usar:
 * - Si `usePer90` y existe `metric_per90`, usa esa.
 * - Sino usa la métrica base.
 */
export function resolveMetricColumn(
  metric: string,
  usePer90: boolean,
  columns: string[]
): string {
  if (usePer90) {
    const per90 = `${metric}_per90`;
    if (columns.includes(per90)) return per90;
  }
  return metric;
}

/**
 * Calcula percentiles para un conjunto de métricas.
 * Retorna un record con las métricas como keys y su percentil 0-100.
 * "invert" = true significa que menor valor es mejor (e.g. FoulCom, pérdidas).
 */
const INVERT_METRICS = new Set([
  "FoulCom",
  "HighTurnoversOP",
  "xPVBallsLost",
  "FoulCom_per90",
  "HighTurnoversOP_per90",
  "xPVBallsLost_per90",
]);

export function shouldInvertMetric(metric: string): boolean {
  return INVERT_METRICS.has(metric);
}

export function calcPercentiles(
  players: PlayerRecord[],
  metrics: string[]
): Map<string, Map<string, number>> {
  // metric -> array de valores válidos
  const valuesMap = new Map<string, number[]>();

  for (const m of metrics) {
    const vals: number[] = [];
    for (const p of players) {
      const v = p[m];
      if (typeof v === "number" && !isNaN(v) && isFinite(v)) {
        vals.push(v);
      }
    }
    if (vals.length > 0) {
      valuesMap.set(m, vals.sort((a, b) => a - b));
    }
  }

  // metric -> playerId -> percentile
  const result = new Map<string, Map<string, number>>();

  for (const m of metrics) {
    const sorted = valuesMap.get(m);
    if (!sorted || sorted.length === 0) continue;

    const invert = shouldInvertMetric(m);
    const pMap = new Map<string, number>();

    for (const p of players) {
      const v = p[m];
      if (typeof v !== "number" || isNaN(v)) continue;

      // Percentil correcto: cuenta cuántos valores cumplen la condición
      // Para métricas invertidas (menor = mejor): contar valores >= v
      // Para métricas normales (mayor = mejor): contar valores <= v
      const count = invert
        ? sorted.filter((x) => x >= v).length
        : sorted.filter((x) => x <= v).length;
      const pct = (count / sorted.length) * 100;

      const pid = p["playerId"];
      if (pid != null) {
        pMap.set(String(pid), Math.round(pct));
      }
    }

    result.set(m, pMap);
  }

  return result;
}

/**
 * Formatea un valor numérico para display:
 * - Entero → sin decimales
 * - |valor| >= 1 → 1 decimal
 * - |valor| < 1 → 2 decimales
 */
export function formatMetricValue(value: number): string {
  if (Number.isInteger(value)) {
    return value.toString();
  }
  if (Math.abs(value) >= 1) {
    return value.toFixed(1);
  }
  return value.toFixed(2);
}

/**
 * Obtiene los valores de radar para un jugador.
 * Retorna array de {metric, value, percentile, label}
 */
export function getPlayerRadarData(
  player: PlayerRecord,
  allPlayers: PlayerRecord[],
  metrics: string[],
  usePer90: boolean,
  position?: string
) {
  const columns = allPlayers.length > 0 ? Object.keys(allPlayers[0]) : [];
  const resolvedMetrics = metrics.map((m) => ({
    key: m,
    column: resolveMetricColumn(m, usePer90, columns),
  }));

  // Filtrar jugadores por posición para percentiles contextuales
  let positionPlayers = allPlayers;
  if (position) {
    const filtered = allPlayers.filter((p) => String(p["PositionGen"]) === position);
    if (filtered.length > 0) {
      positionPlayers = filtered;
    }
  }

  const actualCols = resolvedMetrics.map((r) => r.column);
  const percentiles = calcPercentiles(positionPlayers, actualCols);

  const pid = player["playerId"];
  const pidStr = pid != null ? String(pid) : "";

  return resolvedMetrics.map(({ key, column }) => {
    const value = typeof player[column] === "number" ? (player[column] as number) : 0;
    const pMap = percentiles.get(column);
    const percentile = pidStr ? (pMap?.get(pidStr) ?? 50) : 50;

    return {
      metric: key,
      value,
      percentile,
      label: key,
    };
  });
}
