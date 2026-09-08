import { FLOATS } from "./dataset";
import type {
  ArgoFloat,
  FloatPin,
  ProfileSeries,
  StatItem,
  TimeseriesSeries,
  VizKind,
  VizPayload,
} from "./types";

const REGION_ALIASES: { keys: string[]; region: string }[] = [
  { keys: ["arabian"], region: "Arabian Sea" },
  { keys: ["bengal", "bob"], region: "Bay of Bengal" },
  { keys: ["equatorial indian"], region: "Equatorial Indian Ocean" },
  { keys: ["south-west indian", "southwest indian", "mascarene"], region: "South-West Indian Ocean" },
  { keys: ["south-east indian", "southeast indian"], region: "South-East Indian Ocean" },
  { keys: ["equatorial pacific", "nino", "enso"], region: "Equatorial Pacific" },
  { keys: ["western pacific", "warm pool"], region: "Western Pacific" },
  { keys: ["north pacific"], region: "North Pacific" },
  { keys: ["tropical atlantic"], region: "Tropical Atlantic" },
  { keys: ["north atlantic"], region: "North Atlantic" },
  { keys: ["south atlantic"], region: "South Atlantic" },
  { keys: ["southern ocean", "antarctic"], region: "Southern Ocean" },
];

function pin(f: ArgoFloat): FloatPin {
  return {
    id: f.id,
    lat: f.lat,
    lon: f.lon,
    region: f.region,
    ocean: f.ocean,
    status: f.status,
    bgc: f.bgc,
    surfaceTemp: f.surfaceTemp,
    surfaceSalinity: f.surfaceSalinity,
  };
}

function mean(nums: number[]) {
  if (nums.length === 0) return 0;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function fmt(n: number, d = 1) {
  return n.toFixed(d);
}

function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
  const toRad = (x: number) => (x * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function parseCoord(q: string): { lat: number; lon: number } | null {
  const compact = q.replace(/°/g, " ");
  const labeled =
    /(-?\d+(?:\.\d+)?)\s*([nNsS])[,\s]+(-?\d+(?:\.\d+)?)\s*([eEwW])/.exec(compact);
  if (labeled) {
    let lat = Number(labeled[1]);
    let lon = Number(labeled[3]);
    if (labeled[2].toLowerCase() === "s") lat *= -1;
    if (labeled[4].toLowerCase() === "w") lon *= -1;
    return { lat, lon };
  }
  const pair = /(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)/.exec(compact);
  if (pair) return { lat: Number(pair[1]), lon: Number(pair[2]) };
  return null;
}

function profileSeries(f: ArgoFloat, parameter: "temp" | "salinity" | "oxygen"): ProfileSeries | null {
  const points = f.profile
    .map((p) => ({
      pressure: p.pressure,
      value: parameter === "temp" ? p.temp : parameter === "salinity" ? p.salinity : (p.oxygen ?? NaN),
    }))
    .filter((p) => Number.isFinite(p.value));
  if (points.length === 0) return null;
  return { id: f.id, region: f.region, parameter, points };
}

function timeseriesSeries(f: ArgoFloat, parameter: "temp" | "salinity"): TimeseriesSeries {
  return {
    id: f.id,
    region: f.region,
    parameter,
    points: f.history.map((h) => ({
      date: h.date,
      value: parameter === "temp" ? h.surfaceTemp : h.surfaceSalinity,
    })),
  };
}

function statsFor(floats: ArgoFloat[]): StatItem[] {
  if (floats.length === 0) return [];
  const sst = floats.map((f) => f.surfaceTemp);
  const sss = floats.map((f) => f.surfaceSalinity);
  const mld = floats.map((f) => f.mixedLayerDepth);
  const items: StatItem[] = [
    { label: "Floats", value: String(floats.length), hint: `${floats.filter((f) => f.status === "active").length} active` },
    { label: "Mean SST", value: `${fmt(mean(sst))} °C`, hint: `${fmt(Math.min(...sst))}–${fmt(Math.max(...sst))}` },
    { label: "Mean SSS", value: `${fmt(mean(sss), 2)} PSU`, hint: `${fmt(Math.min(...sss), 2)}–${fmt(Math.max(...sss), 2)}` },
    { label: "Mean MLD", value: `${fmt(mean(mld), 0)} m` },
  ];
  const bgc = floats.filter((f) => f.bgc);
  if (bgc.length) items.push({ label: "BGC floats", value: String(bgc.length) });
  return items;
}

export type QueryResult = {
  viz: VizPayload;
  compact: unknown;
  matched: ArgoFloat[];
  coord: { lat: number; lon: number } | null;
  parameter: "temp" | "salinity" | "oxygen";
};

export function runQuery(raw: string): QueryResult {
  const q = raw.toLowerCase();
  const idMatches = [...raw.matchAll(/\b(\d{7})\b/g)].map((m) => m[1]);
  const byId = FLOATS.filter((f) => idMatches.includes(f.id));

  const oceans = (["indian", "pacific", "atlantic", "southern"] as const).filter((o) =>
    q.includes(o),
  );

  const regions = REGION_ALIASES.filter((a) => a.keys.some((k) => q.includes(k))).map(
    (a) => a.region,
  );

  const wantBgc = /\bbgc\b|biogeochem|oxygen|chlorophyll|nitrate/.test(q);
  const wantInactive = /inactive|dead|stopped/.test(q);
  const coord = parseCoord(raw);

  let matched: ArgoFloat[] = FLOATS;
  if (byId.length) matched = byId;
  else {
    if (regions.length) matched = matched.filter((f) => regions.includes(f.region));
    if (oceans.length) {
      matched = matched.filter((f) => oceans.some((o) => f.ocean.toLowerCase() === o));
    }
    if (wantBgc) matched = matched.filter((f) => f.bgc);
    if (wantInactive) matched = matched.filter((f) => f.status === "inactive");
    if (coord) {
      matched = [...matched]
        .map((f) => ({ f, d: haversine(coord.lat, coord.lon, f.lat, f.lon) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 5)
        .map((x) => x.f);
    }
  }

  const wantProfile = /profile|vs pressure|versus pressure|depth plot|plot the/.test(q);
  const wantTime = /over time|history|time[- ]series|trend/.test(q);
  const wantMap = /where|map|location|nearest|show me the floats|float locations/.test(q);
  const wantStats = /average|mean|compare|how many|summary/.test(q);
  const parameter: "temp" | "salinity" | "oxygen" = /salin/.test(q)
    ? "salinity"
    : /oxygen/.test(q)
      ? "oxygen"
      : "temp";

  let kind: VizKind = "map";
  if (wantTime) kind = "timeseries";
  else if (wantProfile || (matched.length <= 2 && byId.length > 0)) kind = "profile";
  else if (wantStats && !wantMap) kind = "stats";
  else if (matched.length === 1) kind = "profile";

  const profile =
    kind === "profile" || (kind === "stats" && matched.length <= 3)
      ? matched
          .slice(0, 4)
          .map((f) => profileSeries(f, parameter))
          .filter((s): s is ProfileSeries => Boolean(s))
      : undefined;

  const timeseries =
    kind === "timeseries"
      ? matched.slice(0, 4).map((f) => timeseriesSeries(f, parameter === "oxygen" ? "temp" : parameter))
      : undefined;

  const title = (() => {
    if (byId.length === 1) return `Float ${byId[0].id}`;
    if (regions.length === 1) return regions[0];
    if (oceans.length === 1) return `${oceans[0][0]?.toUpperCase()}${oceans[0].slice(1)} Ocean`;
    if (coord) return `Nearest to ${coord.lat.toFixed(1)}, ${coord.lon.toFixed(1)}`;
    if (wantBgc) return "BGC floats";
    if (matched.length === FLOATS.length) return "Full catalog";
    return "Matching floats";
  })();

  const viz: VizPayload = {
    kind,
    title,
    subtitle:
      kind === "profile"
        ? parameter === "temp"
          ? "Temperature vs pressure"
          : parameter === "salinity"
            ? "Salinity vs pressure"
            : "Dissolved oxygen vs pressure"
        : kind === "timeseries"
          ? "Surface values by cycle"
          : `${matched.length} float${matched.length === 1 ? "" : "s"}`,
    floats: matched.map(pin),
    profile,
    timeseries,
    stats: statsFor(matched),
  };

  const compact = {
    matched: matched.slice(0, 8).map((f) => ({
      id: f.id,
      region: f.region,
      ocean: f.ocean,
      lat: f.lat,
      lon: f.lon,
      status: f.status,
      lastCycle: f.lastCycle,
      cycles: f.cycles,
      institution: f.institution,
      platform: f.platform,
      bgc: f.bgc,
      surfaceTemp: f.surfaceTemp,
      surfaceSalinity: f.surfaceSalinity,
      mixedLayerDepth: f.mixedLayerDepth,
      surfaceChl: f.surfaceChl,
      at100: f.profile.find((p) => p.pressure === 100),
      at1000: f.profile.find((p) => p.pressure === 1000),
      at2000: f.profile.find((p) => p.pressure === 2000),
      historyFirst: f.history[0],
      historyLast: f.history[f.history.length - 1],
    })),
    truncated: matched.length > 8,
    totalMatched: matched.length,
    catalogSize: FLOATS.length,
    vizKind: kind,
    parameter,
  };

  return { viz, compact, matched, coord, parameter };
}

function unitFor(parameter: "temp" | "salinity" | "oxygen") {
  return parameter === "salinity" ? "PSU" : parameter === "oxygen" ? "µmol/kg" : "°C";
}

function valueAt(f: ArgoFloat, parameter: "temp" | "salinity" | "oxygen", pressure: number) {
  const row = f.profile.find((p) => p.pressure === pressure) ?? f.profile[0];
  if (!row) return null;
  const value = parameter === "temp" ? row.temp : parameter === "salinity" ? row.salinity : row.oxygen;
  return value ?? null;
}

export function narrate(query: string, result: QueryResult) {
  const q = query.trim().toLowerCase();
  const { viz, matched, coord, parameter } = result;

  if (/^(hi|hello|hey|thanks|thank you)\b/.test(q) || q.length < 3) {
    return "I’m FloatChat — a catalog of twenty ARGO profiling floats you can ask in English or by voice. Try a region such as the Arabian Sea, a seven-digit WMO id like 2902754, or “nearest to 15N 70E”.";
  }

  if (/how does (an )?argo|what is argo|explain argo|ten-day/.test(q)) {
    return "An ARGO float parks near 1000 dbar, then profiles toward 2000 dbar as it rises, measuring temperature, salinity, and pressure. At the surface it transmits and sinks again, about every ten days. Some platforms also carry biogeochemical sensors. This session uses a curated 20-float catalog rather than the live GDAC.";
  }

  if (matched.length === 0) {
    return "Nothing in this catalog matched that request. Ask for a region (Arabian Sea, Bay of Bengal, Southern Ocean), a 7-digit WMO id, or the nearest floats to a latitude and longitude.";
  }

  if (coord) {
    const lines = matched.slice(0, 5).map((f) => {
      const km = Math.round(haversine(coord.lat, coord.lon, f.lat, f.lon));
      return `${f.id} in the ${f.region}, ${km} km away, SST ${fmt(f.surfaceTemp)} °C.`;
    });
    return `Nearest catalog floats to ${coord.lat.toFixed(1)}°, ${coord.lon.toFixed(1)}°:\n\n- ${lines.join("\n- ")}`;
  }

  if (viz.kind === "profile" && matched[0]) {
    const f = matched[0];
    const u = unitFor(parameter);
    const surface = valueAt(f, parameter, 0);
    const mid = valueAt(f, parameter, 200);
    const deep = valueAt(f, parameter, 2000);
    const extra =
      f.bgc && parameter === "oxygen"
        ? ` This is a BGC float; the Arabian Sea oxygen-minimum layer is visible between about 150 and 800 dbar.`
        : f.bgc
          ? ` BGC sensors are aboard (${f.surfaceChl ? `surface chlorophyll ${f.surfaceChl} mg m⁻³` : "oxygen profile available"}).`
          : "";
    return `Float ${f.id} (${f.platform}, ${f.institution}) is ${f.status} in the ${f.region} at ${fmt(f.lat, 2)}°, ${fmt(f.lon, 2)}°, last cycle ${f.lastCycle}. ${parameter === "temp" ? "Temperature" : parameter === "salinity" ? "Salinity" : "Oxygen"} is ${surface ?? "n/a"} ${u} at the surface, ${mid ?? "n/a"} ${u} at 200 dbar, and ${deep ?? "n/a"} ${u} at 2000 dbar. Mixed layer about ${f.mixedLayerDepth} m.${extra} The depth plot is on the right.`;
  }

  if (viz.kind === "timeseries" && matched[0]) {
    const f = matched[0];
    const first = f.history[0];
    const last = f.history[f.history.length - 1];
    const field = parameter === "salinity" ? "surfaceSalinity" : "surfaceTemp";
    const u = parameter === "salinity" ? "PSU" : "°C";
    return `Float ${f.id} in the ${f.region} has ${f.history.length} cycles in this catalog, from ${first?.date} to ${last?.date}. Surface ${parameter === "salinity" ? "salinity" : "temperature"} moved from ${first ? fmt(first[field], 2) : "n/a"} to ${last ? fmt(last[field], 2) : "n/a"} ${u}. The time series is on the right.`;
  }

  const sst = mean(matched.map((f) => f.surfaceTemp));
  const sss = mean(matched.map((f) => f.surfaceSalinity));
  const ids = matched.slice(0, 6).map((f) => f.id);
  const more = matched.length > 6 ? ` and ${matched.length - 6} more` : "";

  if (parameter === "oxygen") {
    const bgc = matched.filter((f) => f.bgc);
    if (!bgc.length) {
      return `None of the matching floats in ${viz.title} carry oxygen sensors. BGC platforms in this catalog include 2902754 and 2902210 in the Arabian Sea.`;
    }
    const bits = bgc.slice(0, 4).map((f) => {
      const omz = f.profile.find((p) => p.pressure === 400);
      return `${f.id}: surface ${f.profile[0]?.oxygen ?? "n/a"} µmol/kg, 400 dbar ${omz?.oxygen ?? "n/a"} µmol/kg`;
    });
    return `Oxygen on BGC floats in ${viz.title}:\n\n- ${bits.join("\n- ")}\n\nArabian Sea profiles show a pronounced oxygen minimum around 200–800 dbar.`;
  }

  if (/salin/.test(q)) {
    const samples = matched
      .slice(0, 5)
      .map((f) => `${f.id} ${fmt(f.surfaceSalinity, 2)} PSU`)
      .join("; ");
    return `${viz.title}: mean surface salinity ${fmt(sss, 2)} PSU across ${matched.length} floats (${ids.join(", ")}${more}). ${samples}. Bay of Bengal values run fresher than the Arabian Sea because of river input.`;
  }

  return `${viz.title} currently holds ${matched.length} float${matched.length === 1 ? "" : "s"} (${ids.join(", ")}${more}). Mean surface temperature ${fmt(sst)} °C, mean salinity ${fmt(sss, 2)} PSU. Positions are on the map; pick a WMO id to open a depth profile.`;
}

export function fallbackNarrative(viz: VizPayload) {
  return narrate(viz.title, {
    viz,
    compact: {},
    matched: viz.floats
      .map((p) => FLOATS.find((f) => f.id === p.id))
      .filter((f): f is ArgoFloat => Boolean(f)),
    coord: null,
    parameter: "temp",
  });
}
