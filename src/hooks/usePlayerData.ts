"use client";

import { useEffect, useState, useMemo } from "react";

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

type PlayerRecord = Record<string, string | number | boolean | null | undefined>;

export function usePlayerData() {
  const [playerIndex, setPlayerIndex] = useState<PlayerIndexEntry[]>([]);
  const [fullData, setFullData] = useState<PlayerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [fullLoading, setFullLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        // 1. Cargar índice liviano (rápido)
        const idxRes = await fetch("/data/_player_index.json");
        if (!idxRes.ok) throw new Error(`HTTP ${idxRes.status}`);
        const idx: PlayerIndexEntry[] = await idxRes.json();
        if (!cancelled) setPlayerIndex(idx);

        // 2. Cargar datos completos (pesado) en paralelo
        const fullRes = await fetch("/data/Streamlit_Argentina_2025_summary.json");
        if (!fullRes.ok) throw new Error(`HTTP ${fullRes.status}`);
        const full: PlayerRecord[] = await fullRes.json();
        if (!cancelled) {
          setFullData(full);
          setFullLoading(false);
        }
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load data");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const seasons = useMemo(() => {
    const s = new Set<string>();
    playerIndex.forEach((p) => s.add(String(p.Season)));
    return Array.from(s).sort();
  }, [playerIndex]);

  const leagues = useMemo(() => {
    const l = new Set<string>();
    playerIndex.forEach((p) => {
      if (p.newestLeague) l.add(p.newestLeague);
    });
    return Array.from(l).sort();
  }, [playerIndex]);

  const positionsGen = useMemo(() => {
    const p = new Set<string>();
    playerIndex.forEach((pl) => {
      if (pl.PositionGen) p.add(pl.PositionGen);
    });
    return Array.from(p).sort();
  }, [playerIndex]);

  return {
    playerIndex,
    fullData,
    loading,
    fullLoading,
    error,
    seasons,
    leagues,
    positionsGen,
  };
}

export type { PlayerIndexEntry, PlayerRecord };
