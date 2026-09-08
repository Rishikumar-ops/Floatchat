export type Ocean = "Indian" | "Pacific" | "Atlantic" | "Southern";

export type DepthSample = {
  pressure: number;
  temp: number;
  salinity: number;
  oxygen?: number;
};

export type CycleSample = {
  date: string;
  lat: number;
  lon: number;
  surfaceTemp: number;
  surfaceSalinity: number;
};

export type ArgoFloat = {
  id: string;
  region: string;
  ocean: Ocean;
  lat: number;
  lon: number;
  status: "active" | "inactive";
  lastCycle: string;
  cycles: number;
  institution: string;
  platform: "APEX" | "SOLO" | "ARVOR" | "NOVA";
  bgc: boolean;
  surfaceTemp: number;
  surfaceSalinity: number;
  mixedLayerDepth: number;
  surfaceChl?: number;
  profile: DepthSample[];
  history: CycleSample[];
};

export type VizKind = "map" | "profile" | "timeseries" | "stats";

export type ProfileSeries = {
  id: string;
  region: string;
  parameter: "temp" | "salinity" | "oxygen";
  points: { pressure: number; value: number }[];
};

export type TimeseriesSeries = {
  id: string;
  region: string;
  parameter: "temp" | "salinity";
  points: { date: string; value: number }[];
};

export type StatItem = {
  label: string;
  value: string;
  hint?: string;
};

export type FloatPin = {
  id: string;
  lat: number;
  lon: number;
  region: string;
  ocean: Ocean;
  status: "active" | "inactive";
  bgc: boolean;
  surfaceTemp: number;
  surfaceSalinity: number;
};

export type VizPayload = {
  kind: VizKind;
  title: string;
  subtitle?: string;
  floats: FloatPin[];
  profile?: ProfileSeries[];
  timeseries?: TimeseriesSeries[];
  stats?: StatItem[];
};

export type ChatTurn = {
  role: "user" | "assistant";
  content: string;
};
