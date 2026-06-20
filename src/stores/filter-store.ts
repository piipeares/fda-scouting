import { create } from "zustand";
import type {
  FilterState,
  PositionLevel,
  DataScale,
  HomeAwayFilter,
} from "@/types/player";

interface FilterStore extends FilterState {
  // Actions
  setSeasons: (seasons: string[]) => void;
  setLeagues: (leagues: string[]) => void;
  setHomeAway: (use: boolean, value?: HomeAwayFilter) => void;
  setPositionLevel: (level: PositionLevel) => void;
  setPositionsGen: (positions: string[]) => void;
  setPositionsSpec: (positions: string[]) => void;
  setAgeRange: (range: [number, number]) => void;
  setMinRange: (range: [number, number]) => void;
  setDataScale: (scale: DataScale) => void;
  reset: () => void;
}

const initialState: FilterState = {
  seasons: [],
  leagues: [],
  homeAway: "Todos",
  useHomeAway: false,
  positionLevel: "General",
  positionsGen: [],
  positionsSpec: [],
  ageRange: [15, 45],
  minRange: [0, 5000],
  dataScale: "Por 90",
};

export const useFilterStore = create<FilterStore>((set) => ({
  ...initialState,

  setSeasons: (seasons) => set({ seasons }),
  setLeagues: (leagues) => set({ leagues }),

  setHomeAway: (use, value) =>
    set({ useHomeAway: use, homeAway: value ?? "Todos" }),

  setPositionLevel: (level) =>
    set({
      positionLevel: level,
      positionsGen: level === "General" ? [] : [],
      positionsSpec: level === "Específica" ? [] : [],
    }),

  setPositionsGen: (positions) => set({ positionsGen: positions }),
  setPositionsSpec: (positions) => set({ positionsSpec: positions }),
  setAgeRange: (range) => set({ ageRange: range }),
  setMinRange: (range) => set({ minRange: range }),
  setDataScale: (scale) => set({ dataScale: scale }),

  reset: () => set(initialState),
}));
