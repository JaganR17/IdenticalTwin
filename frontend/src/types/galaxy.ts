export type PositionCode = "FW" | "AM" | "MF" | "DM" | "DF" | "GK";

export type RoleFamily = "attack" | "midfield" | "defense" | "goalkeeper";

export interface RadarPoint {
  axis: string;
  key: string;
  value: number;
  percentile: number;
}

export interface MetricDetail {
  label: string;
  value: number;
  percentile: number;
  z: number;
}

export interface TwinReference {
  id: string;
  similarity: number;
  playstyleSimilarity: number;
  outputSimilarity: number;
  drivers: string[];
}

export interface PlayerNode {
  id: string;
  name: string;
  nation: string;
  position: PositionCode;
  positionLabel: string;
  roleFamily: RoleFamily;
  roleProfileTitle: string;
  age: number;
  squad: string;
  league: string;
  seasonsCount: number;
  seasons: string[];
  minutes: number;
  matches: number;
  goals: number;
  assists: number;
  radar: RadarPoint[];
  metrics: Record<string, MetricDetail>;
  twins: TwinReference[];
}

export interface GalaxyMeta {
  mode: string;
  similarityMode: string;
  weighting: string;
  minMinutesPerSeason: number;
  playerCount: number;
  positions: Record<string, string>;
  sourceFiles: string[];
}

export interface GalaxyBundle {
  meta: GalaxyMeta;
  players: PlayerNode[];
}

export const POSITION_COLORS: Record<PositionCode, string> = {
  FW: "#fb7185",
  AM: "#fbbf24",
  MF: "#34d399",
  DM: "#38bdf8",
  DF: "#818cf8",
  GK: "#94a3b8",
};
