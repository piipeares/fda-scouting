export interface MetricDefinition {
  key: string;
  label: string;
  category: MetricCategory;
  invertPercentile?: boolean;
}

export type MetricCategory =
  | "Valor agregado"
  | "Pases y construcción"
  | "Conducciones"
  | "Creación"
  | "Desequilibrio"
  | "Finalización"
  | "Defensivo"
  | "Juego aéreo"
  | "Otras métricas";

export interface PositionPreset {
  label: string;
  metrics: string[];
}

export const METRIC_LABELS: Record<string, string> = {
  Goal: "Goles",
  Ast: "Asistencias",
  Shot: "Tiros",
  SOG: "Tiros a puerta",
  PsCmp: "Pases completados",
  PsAtt: "Pases intentados",
  "Pass%": "Precisión de pase (%)",
  xPVAdded: "xPV Agregado",
  xPVPasses: "xPV Pases",
  xPVTakeOns: "xPV Regates",
  xPVTackle: "xPV Entradas",
  xPVInt: "xPV Intercepciones",
  xPVBallsLost: "xPV Pérdidas",
  xPVBallRecov: "xPV Recuperaciones",
  xPVCrosses: "xPV Centros",
  NPxG: "xG (sin penales)",
  TouchOpBox: "Toques en área rival",
  ChncOpnPl: "Chances creadas",
  PsCmpToA3: "Pases al último tercio",
  "Carry10+": "Conducciones 10m+",
  CarriesPer90: "Conducciones por 90",
  CarryDist: "Distancia en conducción",
  HighTurnoversOP: "Pérdidas en campo rival",
  FoulSuf: "Faltas recibidas",
  FoulCom: "Faltas cometidas",
  Aerials: "Duelos aéreos",
  "Aerial%": "Éxito aéreo (%)",
  Tckl: "Entradas",
  Int: "Intercepciones",
  Clrnce: "Despejes",
  ShtBlk: "Tiros bloqueados",
  "Duel%": "Éxito en duelos (%)",
  xGSeq: "xG en secuencias",
  Recovery: "Recuperaciones",
  ThrghBlCmp: "Pases filtrados",
  LgBallCp: "Balones largos",
  BldUpToShot: "Secuencias que terminan en remate",
  "Adj Tackles and Interceptions": "Entradas + Int. (aj. por posesión)",
  HighPrsrPerOppTouch: "Presiones altas por toque rival (%)",
};

export const METRICS_BY_CATEGORY: Record<MetricCategory, string[]> = {
  "Valor agregado": [
    "xPVAdded",
    "xPVPasses",
    "xPVTakeOns",
    "xPVTackle",
    "xPVInt",
    "xPVBallsLost",
    "xPVBallRecov",
    "xPVCrosses",
  ],
  "Pases y construcción": [
    "PsCmp",
    "PsCmpToA3",
    "Pass%",
    "Carry10+",
  ],
  Conducciones: ["CarriesPer90", "CarryDist"],
  Creación: ["ChncOpnPl", "TouchOpBox", "Ast"],
  Desequilibrio: ["FoulSuf", "Duel%"],
  Finalización: ["Goal", "Shot", "SOG", "NPxG", "xGSeq"],
  Defensivo: ["Tckl", "Int", "Clrnce", "ShtBlk", "FoulCom", "HighTurnoversOP"],
  "Juego aéreo": ["Aerials", "Aerial%"],
  "Otras métricas": [],
};

export const METRICS_BY_POSITION: Record<string, string[]> = {
  Arquero: [
    "xPVAdded",
    "ShtBlk",
    "Clrnce",
    "Aerials",
    "Aerial%",
    "xPVPasses",
    "Pass%",
    "xPVBallRecov",
    "Recovery",
    "LgBallCp",
  ],
  Zaguero: [
    "xPVAdded",
    "xPVTackle",
    "xPVInt",
    "Clrnce",
    "Aerials",
    "Aerial%",
    "ShtBlk",
    "xPVPasses",
    "Pass%",
    "Duel%",
    "Int",
    "Recovery",
  ],
  Lateral: [
    "xPVAdded",
    "xPVTackle",
    "xPVInt",
    "Aerial%",
    "Duel%",
    "xPVCrosses",
    "xPVTakeOns",
    "CarriesPer90",
    "ChncOpnPl",
    "TouchOpBox",
    "PsCmpToA3",
    "Pass%",
  ],
  Volante: [
    "xPVAdded",
    "xPVPasses",
    "PsCmpToA3",
    "Carry10+",
    "HighTurnoversOP",
    "xPVBallsLost",
    "FoulSuf",
    "xPVBallRecov",
    "Duel%",
    "Tckl",
    "Int",
    "Aerial%",
  ],
  "Volante Ofensivo": [
    "xPVAdded",
    "NPxG",
    "xPVPasses",
    "ChncOpnPl",
    "TouchOpBox",
    "xPVTakeOns",
    "xPVBallsLost",
    "FoulSuf",
    "xPVBallRecov",
    "Shot",
    "xGSeq",
    "ThrghBlCmp",
  ],
  Extremo: [
    "xPVAdded",
    "xPVTakeOns",
    "ChncOpnPl",
    "TouchOpBox",
    "xPVPasses",
    "CarryDist",
    "CarriesPer90",
    "FoulSuf",
    "xPVBallRecov",
    "xPVBallsLost",
    "NPxG",
    "Shot",
  ],
  Delantero: [
    "xPVAdded",
    "NPxG",
    "Shot",
    "SOG",
    "ChncOpnPl",
    "TouchOpBox",
    "xPVPasses",
    "Duel%",
    "Aerial%",
    "FoulSuf",
    "xPVBallRecov",
    "xGSeq",
  ],
};
