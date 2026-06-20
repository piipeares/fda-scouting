export interface PlayerData {
  playerId: string;
  Player: string;
  teamName: string;
  newestLeague: string;
  Season: number;
  Age: number;
  Min: number;
  GM: number;
  HomeAway: "Local" | "Visitante" | "Todos";
  Position_Principal: string;
  PositionSpec: string;
  PositionGen: string;
  Posiciones_Detalle: string;

  // Metrics (base)
  Goal: number;
  Ast: number;
  Shot: number;
  SOG: number;
  PsCmp: number;
  PsAtt: number;
  Pass: number;
  // ... more metrics will be added as needed

  // Per90 variants
  [key: string]: string | number | boolean | undefined;
}

export type PositionLevel = "General" | "Específica";
export type DataScale = "Totales" | "Por 90";
export type HomeAwayFilter = "Todos" | "Local" | "Visitante";

export interface FilterState {
  seasons: string[];
  leagues: string[];
  homeAway: HomeAwayFilter;
  useHomeAway: boolean;
  positionLevel: PositionLevel;
  positionsGen: string[];
  positionsSpec: string[];
  ageRange: [number, number];
  minRange: [number, number];
  dataScale: DataScale;
}
