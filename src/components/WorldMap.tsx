import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import mapData from "../data/worldmap.json";
import climateOceanData from "../data/climate_ocean.json";
import climateGridRaw from "../data/climate_grid.json";
import tectonicsRaw from "../data/tectonics.json";
import {
  CLIMATE_ZONES,
  CLIMATE_ZONE_BY_CODE,
  type ClimateZoneMeta,
} from "../data/climate_meta";
import type { Continent, Country } from "../types";
import { CONTINENTS, continentMeta } from "../lib/continents";
import { continentLabel, displayName, useLang, useT, type StringKey } from "../lib/i18n";

interface MapData {
  w: number;
  h: number;
  land: string[];
  c: Record<string, string>;
  cont: Record<string, number[]>;
  cen: Record<string, number[]>;
  small: string[];
}

interface OceanCurrent {
  id: string;
  name: string;
  shortName: string;
  type: "warm" | "cold";
  gyre: string;
  examPoint: string;
  source: string;
  d: string;
  labelPos: [number, number];
}

interface LatitudeLine {
  id: string;
  lat: number;
  name: string;
  shortName: string;
  style: "solid" | "dashed" | "dotted";
  belt: string;
  examPoint: string;
  source: string;
  d: string;
  labelPos: [number, number];
}

interface ClimateOceanData {
  currents: OceanCurrent[];
  latitudes: LatitudeLine[];
}

interface ClimateGridData {
  w: number;
  h: number;
  mapW: number;
  mapH: number;
  source: string;
  dataBase64: string;
}

interface TectonicLine {
  id: string;
  name: string;
  shortName: string;
  plates: string;
  boundary: string;
  examPoint: string;
  source: string;
  d: string;
  labelPos: [number, number];
}

interface HotspotPoint {
  id: string;
  name: string;
  shortName: string;
  plate: string;
  examPoint: string;
  source: string;
  pos: [number, number];
}

interface TectonicsData {
  ridges: TectonicLine[];
  trenches: TectonicLine[];
  hotspots: HotspotPoint[];
}

const MAP = mapData as MapData;
const CLIMATE_OCEAN = climateOceanData as ClimateOceanData;
const CLIMATE_GRID = climateGridRaw as ClimateGridData;
const TECTONICS = tectonicsRaw as TectonicsData;

let decodedClimateBytes: Uint8Array | null = null;
function lookupClimateCode(ux: number, uy: number): number {
  if (!decodedClimateBytes) {
    const bin = atob(CLIMATE_GRID.dataBase64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    decodedClimateBytes = arr;
  }
  const gx = Math.floor((ux / CLIMATE_GRID.mapW) * CLIMATE_GRID.w);
  const gy = Math.floor((uy / CLIMATE_GRID.mapH) * CLIMATE_GRID.h);
  if (gx < 0 || gx >= CLIMATE_GRID.w || gy < 0 || gy >= CLIMATE_GRID.h) return 0;
  return decodedClimateBytes[gy * CLIMATE_GRID.w + gx] ?? 0;
}

type Zoom = Continent | "World";
type Box = [number, number, number, number];

const WORLD: Box = [0, 0, MAP.w, MAP.h];
const MINW = 90;
const WORLD_PAD_Y_FACTOR = 1.08;
const DEFAULT_CENTER_X_RATIO = 0.54;

function computeWorldBox(frameAspect: number | null): Box {
  if (!frameAspect || !Number.isFinite(frameAspect) || frameAspect <= 0) {
    return WORLD;
  }
  const targetH = MAP.h * WORLD_PAD_Y_FACTOR;
  const fullAspect = MAP.w / targetH;
  if (frameAspect >= fullAspect) {
    return WORLD;
  }
  const w = Math.max(MINW, Math.min(MAP.w, targetH * frameAspect));
  const h = targetH;
  const cx = MAP.w * DEFAULT_CENTER_X_RATIO;
  const x = Math.min(MAP.w - w, Math.max(0, cx - w / 2));
  const y = (MAP.h - h) / 2;
  return [x, y, w, h];
}

function continentBox(z: Zoom, worldBox: Box): Box {
  if (z === "World") return worldBox;
  const b = MAP.cont[z];
  if (!b) return worldBox;
  const [x, y, w, h] = b;
  const px = w * 0.14;
  const py = h * 0.14;
  return [x - px, y - py, w + px * 2, h + py * 2];
}

function clampPos(b: Box): Box {
  const [, , w, h] = b;
  const ox = MAP.w * 0.08;
  const oy = MAP.h * 0.08;
  const x =
    w >= MAP.w
      ? (MAP.w - w) / 2
      : Math.min(MAP.w + ox - w, Math.max(-ox, b[0]));
  const y =
    h >= MAP.h
      ? (MAP.h - h) / 2
      : Math.min(MAP.h + oy - h, Math.max(-oy, b[1]));
  return [x, y, w, h];
}

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const FB: Record<string, { fill: string; stroke: string }> = {
  correct: { fill: "#2f9e69", stroke: "#1e7a4f" },
  wrong: { fill: "#d2544a", stroke: "#a83a32" },
};
const EMPTY_FEEDBACK: Record<string, "correct" | "wrong"> = {};

type HeatLayerId = "population" | "gdp" | "area" | "births";
type HeatLayer = HeatLayerId | null;
const HEAT_LAYERS: HeatLayerId[] = ["population", "gdp", "area", "births"];

interface HeatConfig {
  getter: (c: Country) => number | null;
  hue: number;
  log: boolean;
  labelKey: StringKey;
}
const HEAT_CONFIGS: Record<HeatLayerId, HeatConfig> = {
  population: { getter: (c) => c.population, hue: 210, log: true, labelKey: "heat.population" },
  gdp: { getter: (c) => c.gdpPerCapita, hue: 140, log: true, labelKey: "heat.gdp" },
  area: { getter: (c) => c.landAreaKm2, hue: 25, log: true, labelKey: "heat.area" },
  births: { getter: (c) => c.birthsPerDay, hue: 290, log: false, labelKey: "heat.births" },
};

function heatColor(t: number, hue: number): string {
  const l = Math.round(85 - 60 * t);
  const s = Math.round(30 + 60 * t);
  return `hsl(${hue},${s}%,${l}%)`;
}

type OverlaySelection =
  | { kind: "current"; item: OceanCurrent }
  | { kind: "latitude"; item: LatitudeLine }
  | { kind: "climate"; item: ClimateZoneMeta; point: [number, number] }
  | { kind: "ridge"; item: TectonicLine }
  | { kind: "trench"; item: TectonicLine }
  | { kind: "hotspot"; item: HotspotPoint }
  | null;

export function WorldMap({
  countries,
  selectedIso,
  onSelect,
  feedback = EMPTY_FEEDBACK,
  forceMarkers = false,
  initialZoom = "World",
  showNeighbors = false,
}: {
  countries: Country[];
  selectedIso: string | null;
  onSelect: (iso: string) => void;
  feedback?: Record<string, "correct" | "wrong">;
  forceMarkers?: boolean;
  initialZoom?: Zoom;
  showNeighbors?: boolean;
}) {
  const byIso = useMemo(() => new Map(countries.map((c) => [c.iso2, c])), [countries]);
  const t = useT();
  const { lang } = useLang();
  const [heatLayer, setHeatLayer] = useState<HeatLayer>(null);
  const [showClimate, setShowClimate] = useState(false);
  const [showCurrents, setShowCurrents] = useState(false);
  const [showLatitudes, setShowLatitudes] = useState(false);
  const [showTectonics, setShowTectonics] = useState(false);
  const [overlaySelection, setOverlaySelection] = useState<OverlaySelection>(null);

  const neighborSet = useMemo(() => {
    if (!showNeighbors || !selectedIso) return new Set<string>();
    return new Set(byIso.get(selectedIso)?.neighbors ?? []);
  }, [showNeighbors, selectedIso, byIso]);

  const [frameAspect, setFrameAspect] = useState<number | null>(null);
  const worldBox = useMemo(() => computeWorldBox(frameAspect), [frameAspect]);
  const worldBoxRef = useRef<Box>(worldBox);
  worldBoxRef.current = worldBox;

  const [active, setActive] = useState<Zoom | null>(initialZoom);
  const activeRef = useRef<Zoom | null>(active);
  activeRef.current = active;

  const [vb, setVb] = useState<Box>(WORLD);
  const vbRef = useRef<Box>(vb);
  vbRef.current = vb;

  const svgRef = useRef<SVGSVGElement | null>(null);
  const raf = useRef<number | undefined>(undefined);
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const panLast = useRef<{ x: number; y: number } | null>(null);
  const pinchPrev = useRef<number | null>(null);
  const downPos = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const mounted = useRef(false);

  const stopAnim = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
  };

  const flyTo = useCallback((target: Box, activeName: Zoom | null) => {
    stopAnim();
    setActive(activeName);
    const start = vbRef.current;
    const t0 = performance.now();
    const dur = 550;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / dur);
      const e = easeInOut(p);
      setVb([
        start[0] + (target[0] - start[0]) * e,
        start[1] + (target[1] - start[1]) * e,
        start[2] + (target[2] - start[2]) * e,
        start[3] + (target[3] - start[3]) * e,
      ]);
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  }, []);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    const updateAspect = () => {
      const rect = svg.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const nextAspect = rect.width / rect.height;
        setFrameAspect((prev) =>
          prev != null && Math.abs(prev - nextAspect) < 0.01 ? prev : nextAspect
        );
      }
    };

    updateAspect();

    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(updateAspect);
      ro.observe(svg);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", updateAspect);
    return () => window.removeEventListener("resize", updateAspect);
  }, []);

  useEffect(() => {
    if (activeRef.current === "World") {
      setVb(worldBox);
    }
  }, [worldBox]);

  const userPoint = useCallback((clientX: number, clientY: number): [number, number] => {
    const ctm = svgRef.current?.getScreenCTM();
    if (!ctm) return [0, 0];
    return [(clientX - ctm.e) / ctm.a, (clientY - ctm.f) / ctm.d];
  }, []);

  const zoomAt = useCallback((factor: number, ux: number, uy: number) => {
    stopAnim();
    setActive(null);
    setVb((prev) => {
      const maxW = worldBoxRef.current[2];
      const maxH = worldBoxRef.current[3];
      let nw = prev[2] * factor;
      nw = Math.min(maxW, Math.max(MINW, nw));
      let s = nw / prev[2];
      let nh = prev[3] * s;
      if (nh > maxH) {
        nh = maxH;
        s = nh / prev[3];
        nw = prev[2] * s;
      }
      const nx = ux - (ux - prev[0]) * s;
      const ny = uy - (uy - prev[1]) * s;
      return clampPos([nx, ny, nw, nh]);
    });
  }, []);

  useEffect(() => {
    if (selectedIso) {
      const c = byIso.get(selectedIso);
      if (c) flyTo(continentBox(c.continent, worldBoxRef.current), c.continent);
    } else if (initialZoom !== "World") {
      flyTo(continentBox(initialZoom, worldBoxRef.current), initialZoom);
    }
    mounted.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mounted.current || !selectedIso) return;
    const c = byIso.get(selectedIso);
    const cen = MAP.cen[selectedIso];
    if (!c || !cen) return;
    const [x, y, w, h] = vbRef.current;
    const inside = cen[0] >= x && cen[0] <= x + w && cen[1] >= y && cen[1] <= y + h;
    if (!inside) flyTo(continentBox(c.continent, worldBoxRef.current), c.continent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIso]);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const [ux, uy] = userPoint(e.clientX, e.clientY);
      zoomAt(e.deltaY > 0 ? 1.12 : 0.89, ux, uy);
    };
    svg.addEventListener("wheel", onWheel, { passive: false });
    return () => svg.removeEventListener("wheel", onWheel);
  }, [userPoint, zoomAt]);

  useEffect(() => {
    if (!showCurrents && overlaySelection?.kind === "current") {
      setOverlaySelection(null);
    }
  }, [showCurrents, overlaySelection]);

  useEffect(() => {
    if (!showLatitudes && overlaySelection?.kind === "latitude") {
      setOverlaySelection(null);
    }
  }, [showLatitudes, overlaySelection]);

  useEffect(() => {
    if (!showClimate && overlaySelection?.kind === "climate") {
      setOverlaySelection(null);
    }
  }, [showClimate, overlaySelection]);

  useEffect(() => {
    if (
      !showTectonics &&
      (overlaySelection?.kind === "ridge" ||
        overlaySelection?.kind === "trench" ||
        overlaySelection?.kind === "hotspot")
    ) {
      setOverlaySelection(null);
    }
  }, [showTectonics, overlaySelection]);

  const handleClimateTapAt = useCallback(
    (clientX: number, clientY: number) => {
      if (!showClimate) return;
      const [ux, uy] = userPoint(clientX, clientY);
      const code = lookupClimateCode(ux, uy);
      if (code === 0) return;
      const meta = CLIMATE_ZONE_BY_CODE.get(code);
      if (meta) {
        setOverlaySelection({ kind: "climate", item: meta, point: [ux, uy] });
      }
    },
    [showClimate, userPoint]
  );

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) {
      downPos.current = { x: e.clientX, y: e.clientY };
      panLast.current = { x: e.clientX, y: e.clientY };
      dragged.current = false;
    } else if (pointers.current.size === 2) {
      const p = [...pointers.current.values()];
      pinchPrev.current = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      panLast.current = null;
      dragged.current = true;
      stopAnim();
      setActive(null);
      svgRef.current?.setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1 && panLast.current) {
      if (!dragged.current) {
        const d0 = downPos.current;
        const moved = d0 ? Math.hypot(e.clientX - d0.x, e.clientY - d0.y) : 0;
        if (moved < 4) return;
        dragged.current = true;
        stopAnim();
        setActive(null);
        svgRef.current?.setPointerCapture(e.pointerId);
      }
      const ctm = svgRef.current?.getScreenCTM();
      if (!ctm) return;
      const dx = (e.clientX - panLast.current.x) / ctm.a;
      const dy = (e.clientY - panLast.current.y) / ctm.d;
      panLast.current = { x: e.clientX, y: e.clientY };
      setVb((prev) => clampPos([prev[0] - dx, prev[1] - dy, prev[2], prev[3]]));
    } else if (pointers.current.size === 2) {
      const p = [...pointers.current.values()];
      const d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      const mx = (p[0].x + p[1].x) / 2;
      const my = (p[0].y + p[1].y) / 2;
      if (pinchPrev.current && d > 0) {
        const [ux, uy] = userPoint(mx, my);
        zoomAt(pinchPrev.current / d, ux, uy);
      }
      pinchPrev.current = d;
    }
  };

  const endPointer = (e: React.PointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinchPrev.current = null;
    if (pointers.current.size === 1) {
      const p = [...pointers.current.values()][0];
      panLast.current = { x: p.x, y: p.y };
    } else if (pointers.current.size === 0) {
      panLast.current = null;
    }
  };

  const onDoubleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const [ux, uy] = userPoint(e.clientX, e.clientY);
    zoomAt(0.55, ux, uy);
  };

  const heatMeta = useMemo(() => {
    if (!heatLayer) return null;
    const cfg = HEAT_CONFIGS[heatLayer];
    const vals = countries
      .map((c) => cfg.getter(c))
      .filter((v): v is number => v != null && v > 0);
    if (!vals.length) return null;
    const mn = Math.min(...vals);
    const mx = Math.max(...vals);
    return { cfg, min: mn, max: mx };
  }, [heatLayer, countries]);

  const landEls = useMemo(() => MAP.land.map((d, i) => <path key={i} d={d} />), []);

  const countryEls = useMemo(
    () =>
      Object.entries(MAP.c).map(([iso, d]) => {
        const country = byIso.get(iso);
        if (!country) return null;
        const meta = continentMeta(country.continent);
        const sel = iso === selectedIso;
        const fb = feedback[iso];

        let fill: string;
        let fillOpacity: number;
        if (fb) {
          fill = FB[fb].fill;
          fillOpacity = 0.9;
        } else if (showClimate) {
          fill = sel ? meta.color : "#f8fafc";
          fillOpacity = sel ? 0.35 : 0.15;
        } else if (heatMeta) {
          const raw = heatMeta.cfg.getter(country);
          if (raw == null || raw <= 0) {
            fill = "#bbbbbb";
            fillOpacity = sel ? 0.9 : 0.65;
          } else {
            let norm: number;
            if (heatMeta.cfg.log) {
              const mn = Math.max(1, heatMeta.min);
              const mx = Math.max(1, heatMeta.max);
              norm =
                mn >= mx
                  ? 0
                  : (Math.log(raw) - Math.log(mn)) / (Math.log(mx) - Math.log(mn));
            } else {
              norm =
                heatMeta.min >= heatMeta.max
                  ? 0
                  : (raw - heatMeta.min) / (heatMeta.max - heatMeta.min);
            }
            fill = heatColor(Math.min(1, Math.max(0, norm)), heatMeta.cfg.hue);
            fillOpacity = sel ? 1 : 0.88;
          }
        } else {
          fill = meta.color;
          fillOpacity = sel ? 0.92 : 0.5;
        }

        return (
          <path
            key={iso}
            d={d}
            className={`wmap__country${sel ? " wmap__country--sel" : ""}`}
            fill={fill}
            fillOpacity={fillOpacity}
            stroke={fb ? FB[fb].stroke : sel ? meta.color : showClimate ? "#475569" : "#ffffff"}
            strokeWidth={fb || sel ? 1.5 : showClimate ? 0.6 : 0.5}
            vectorEffect="non-scaling-stroke"
            tabIndex={0}
            role="button"
            aria-label={displayName(lang, country)}
            onClick={(e) => {
              if (dragged.current) return;
              if (showClimate) {
                handleClimateTapAt(e.clientX, e.clientY);
              } else {
                onSelect(iso);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect(iso);
              }
            }}
          />
        );
      }),
    [byIso, selectedIso, onSelect, feedback, lang, heatMeta, showClimate, handleClimateTapAt]
  );

  const markerR = vb[2] * 0.0045;
  const labelFontSize = Math.max(4.5, Math.min(11, vb[2] * 0.0095));
  const showMarkers = forceMarkers || vb[2] > worldBox[2] * 0.5;
  const selCen = selectedIso ? MAP.cen[selectedIso] : null;
  const selMeta = selectedIso
    ? continentMeta(byIso.get(selectedIso)?.continent ?? "Africa")
    : null;

  return (
    <div className="wmap">
      <div className="wmap__zooms" role="group" aria-label={t("a11y.zoom")}>
        <button
          type="button"
          className={`wmap__zoom${active === "World" ? " wmap__zoom--on" : ""}`}
          onClick={() => flyTo(worldBox, "World")}
        >
          {t("map.world")}
        </button>
        {CONTINENTS.map((c) => (
          <button
            key={c.name}
            type="button"
            className={`wmap__zoom${active === c.name ? " wmap__zoom--on" : ""}`}
            style={
              active === c.name ? { borderColor: c.color, background: c.tint } : undefined
            }
            onClick={() => flyTo(continentBox(c.name, worldBox), c.name)}
          >
            {c.emoji} {continentLabel(lang, c.name)}
          </button>
        ))}
      </div>

      <div className="wmap__heat-controls" role="group" aria-label={t("a11y.overlay")}>
        <button
          type="button"
          className={`wmap__heat-btn${heatLayer === null && !showClimate ? " wmap__heat-btn--on" : ""}`}
          onClick={() => {
            setHeatLayer(null);
            setShowClimate(false);
          }}
        >
          {t("heat.default")}
        </button>
        {HEAT_LAYERS.map((key) => (
          <button
            key={key}
            type="button"
            className={`wmap__heat-btn wmap__heat-btn--${key}${heatLayer === key ? " wmap__heat-btn--on" : ""}`}
            onClick={() => {
              setShowClimate(false);
              setHeatLayer(heatLayer === key ? null : key);
            }}
          >
            {t(HEAT_CONFIGS[key].labelKey)}
          </button>
        ))}
        <button
          type="button"
          className={`wmap__heat-btn wmap__heat-btn--overlay${showClimate ? " wmap__heat-btn--on" : ""}`}
          onClick={() => {
            setHeatLayer(null);
            setShowClimate((v) => !v);
          }}
        >
          🌡️ 気候区分
        </button>
        <button
          type="button"
          className={`wmap__heat-btn wmap__heat-btn--overlay${showCurrents ? " wmap__heat-btn--on" : ""}`}
          onClick={() => setShowCurrents((v) => !v)}
        >
          🌊 海流
        </button>
        <button
          type="button"
          className={`wmap__heat-btn wmap__heat-btn--overlay${showLatitudes ? " wmap__heat-btn--on" : ""}`}
          onClick={() => setShowLatitudes((v) => !v)}
        >
          🌐 緯線・気圧帯
        </button>
        <button
          type="button"
          className={`wmap__heat-btn wmap__heat-btn--overlay${showTectonics ? " wmap__heat-btn--on" : ""}`}
          onClick={() => setShowTectonics((v) => !v)}
        >
          🌋 プレート地形
        </button>
      </div>

      <div className="wmap__frame">
        <svg
          ref={svgRef}
          className="wmap__svg"
          viewBox={vb.map((n) => Math.round(n * 10) / 10).join(" ")}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={t("a11y.map")}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPointer}
          onPointerCancel={endPointer}
          onDoubleClick={onDoubleClick}
          onClick={(e) => {
            if (!dragged.current && showClimate) {
              handleClimateTapAt(e.clientX, e.clientY);
            }
          }}
        >
          <defs>
            <marker
              id="arrow-warm"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#dc2626" />
            </marker>
            <marker
              id="arrow-cold"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
            </marker>
          </defs>

          <g className="wmap__land">{landEls}</g>

          {/* ケッペン気候区分 ラスター重ね合わせ */}
          {showClimate && (
            <image
              href="./climate_koppen.png"
              x={0}
              y={0}
              width={MAP.w}
              height={MAP.h}
              preserveAspectRatio="none"
              opacity={0.82}
              pointerEvents="none"
            />
          )}

          {countryEls}

          {/* 気候タップ地点ピン */}
          {showClimate && overlaySelection?.kind === "climate" && (
            <circle
              cx={overlaySelection.point[0]}
              cy={overlaySelection.point[1]}
              r={markerR * 1.4}
              fill={overlaySelection.item.color}
              stroke="#0f172a"
              strokeWidth={1.6}
              vectorEffect="non-scaling-stroke"
              pointerEvents="none"
            />
          )}

          {/* 緯線・気圧帯レイヤー */}
          {showLatitudes && (
            <g className="wmap__latitudes">
              {CLIMATE_OCEAN.latitudes.map((lat) => {
                const isSel =
                  overlaySelection?.kind === "latitude" &&
                  overlaySelection.item.id === lat.id;
                const dash =
                  lat.style === "solid"
                    ? undefined
                    : lat.style === "dashed"
                    ? "6 4"
                    : "2 3";
                return (
                  <g key={lat.id}>
                    <path
                      d={lat.d}
                      fill="none"
                      stroke={isSel ? "#0f172a" : "#64748b"}
                      strokeWidth={isSel ? 2.0 : lat.style === "solid" ? 1.2 : 0.9}
                      strokeDasharray={dash}
                      vectorEffect="non-scaling-stroke"
                      opacity={isSel ? 0.95 : 0.7}
                      pointerEvents="none"
                    />
                    <path
                      d={lat.d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={12}
                      vectorEffect="non-scaling-stroke"
                      className="wmap__hit"
                      role="button"
                      tabIndex={0}
                      aria-label={lat.name}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragged.current) {
                          setOverlaySelection({ kind: "latitude", item: lat });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setOverlaySelection({ kind: "latitude", item: lat });
                        }
                      }}
                    />
                    <text
                      x={lat.labelPos[0]}
                      y={lat.labelPos[1]}
                      fontSize={labelFontSize * 0.9}
                      className={`wmap__lat-label${isSel ? " wmap__lat-label--sel" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragged.current) {
                          setOverlaySelection({ kind: "latitude", item: lat });
                        }
                      }}
                    >
                      {lat.shortName}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* 海流レイヤー */}
          {showCurrents && (
            <g className="wmap__currents">
              {CLIMATE_OCEAN.currents.map((cur) => {
                const isSel =
                  overlaySelection?.kind === "current" &&
                  overlaySelection.item.id === cur.id;
                const color = cur.type === "warm" ? "#dc2626" : "#2563eb";
                return (
                  <g key={cur.id}>
                    <path
                      d={cur.d}
                      fill="none"
                      stroke={color}
                      strokeWidth={isSel ? 3.4 : 2.1}
                      strokeDasharray={cur.type === "cold" ? "5 3" : undefined}
                      markerEnd={`url(#arrow-${cur.type})`}
                      vectorEffect="non-scaling-stroke"
                      opacity={isSel ? 1 : 0.85}
                      pointerEvents="none"
                    />
                    <path
                      d={cur.d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={16}
                      vectorEffect="non-scaling-stroke"
                      className="wmap__hit"
                      role="button"
                      tabIndex={0}
                      aria-label={`${cur.name}（${cur.type === "warm" ? "暖流" : "寒流"}）`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragged.current) {
                          setOverlaySelection({ kind: "current", item: cur });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setOverlaySelection({ kind: "current", item: cur });
                        }
                      }}
                    />
                    <text
                      x={cur.labelPos[0]}
                      y={cur.labelPos[1] - 4}
                      textAnchor="middle"
                      fontSize={labelFontSize}
                      className={`wmap__current-label wmap__current-label--${cur.type}${isSel ? " wmap__current-label--sel" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragged.current) {
                          setOverlaySelection({ kind: "current", item: cur });
                        }
                      }}
                    >
                      {cur.shortName}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {/* プレート地形レイヤー（海嶺・海溝・ホットスポット） */}
          {showTectonics && (
            <g className="wmap__tectonics">
              {/* 海嶺（広がる境界） */}
              {TECTONICS.ridges.map((r) => {
                const isSel =
                  overlaySelection?.kind === "ridge" &&
                  overlaySelection.item.id === r.id;
                return (
                  <g key={r.id}>
                    <path
                      d={r.d}
                      fill="none"
                      stroke="#ea580c"
                      strokeWidth={isSel ? 3.8 : 2.3}
                      strokeDasharray="7 3"
                      vectorEffect="non-scaling-stroke"
                      opacity={isSel ? 1 : 0.9}
                      pointerEvents="none"
                    />
                    <path
                      d={r.d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={16}
                      vectorEffect="non-scaling-stroke"
                      className="wmap__hit"
                      role="button"
                      tabIndex={0}
                      aria-label={`${r.name}（海嶺・広がる境界）`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragged.current) {
                          setOverlaySelection({ kind: "ridge", item: r });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setOverlaySelection({ kind: "ridge", item: r });
                        }
                      }}
                    />
                    <text
                      x={r.labelPos[0]}
                      y={r.labelPos[1] - 4}
                      textAnchor="middle"
                      fontSize={labelFontSize * 0.92}
                      className={`wmap__tect-label wmap__tect-label--ridge${isSel ? " wmap__tect-label--sel" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragged.current) {
                          setOverlaySelection({ kind: "ridge", item: r });
                        }
                      }}
                    >
                      {r.shortName}
                    </text>
                  </g>
                );
              })}

              {/* 海溝（狭まる境界） */}
              {TECTONICS.trenches.map((tr) => {
                const isSel =
                  overlaySelection?.kind === "trench" &&
                  overlaySelection.item.id === tr.id;
                return (
                  <g key={tr.id}>
                    <path
                      d={tr.d}
                      fill="none"
                      stroke="#7e22ce"
                      strokeWidth={isSel ? 4.0 : 2.5}
                      vectorEffect="non-scaling-stroke"
                      opacity={isSel ? 1 : 0.9}
                      pointerEvents="none"
                    />
                    <path
                      d={tr.d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={16}
                      vectorEffect="non-scaling-stroke"
                      className="wmap__hit"
                      role="button"
                      tabIndex={0}
                      aria-label={`${tr.name}（海溝・狭まる境界）`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragged.current) {
                          setOverlaySelection({ kind: "trench", item: tr });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setOverlaySelection({ kind: "trench", item: tr });
                        }
                      }}
                    />
                    <text
                      x={tr.labelPos[0]}
                      y={tr.labelPos[1] - 4}
                      textAnchor="middle"
                      fontSize={labelFontSize * 0.92}
                      className={`wmap__tect-label wmap__tect-label--trench${isSel ? " wmap__tect-label--sel" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragged.current) {
                          setOverlaySelection({ kind: "trench", item: tr });
                        }
                      }}
                    >
                      {tr.shortName}
                    </text>
                  </g>
                );
              })}

              {/* ホットスポット */}
              {TECTONICS.hotspots.map((hs) => {
                const isSel =
                  overlaySelection?.kind === "hotspot" &&
                  overlaySelection.item.id === hs.id;
                const r = isSel ? markerR * 1.9 : markerR * 1.35;
                return (
                  <g key={hs.id} transform={`translate(${hs.pos[0]}, ${hs.pos[1]})`}>
                    <circle
                      r={r}
                      fill="#e11d48"
                      stroke="#ffffff"
                      strokeWidth={1.4}
                      vectorEffect="non-scaling-stroke"
                      pointerEvents="none"
                    />
                    {/* iPad/スマホ用タップ判定エリア */}
                    <circle
                      r={Math.max(r * 2.2, 8)}
                      fill="transparent"
                      className="wmap__hit"
                      role="button"
                      tabIndex={0}
                      aria-label={`${hs.name}（ホットスポット）`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragged.current) {
                          setOverlaySelection({ kind: "hotspot", item: hs });
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setOverlaySelection({ kind: "hotspot", item: hs });
                        }
                      }}
                    />
                    <text
                      x={0}
                      y={-r - 3}
                      textAnchor="middle"
                      fontSize={labelFontSize * 0.9}
                      className={`wmap__tect-label wmap__tect-label--hotspot${isSel ? " wmap__tect-label--sel" : ""}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!dragged.current) {
                          setOverlaySelection({ kind: "hotspot", item: hs });
                        }
                      }}
                    >
                      {hs.shortName}
                    </text>
                  </g>
                );
              })}
            </g>
          )}

          {neighborSet.size > 0 && (
            <g className="wmap__nb" pointerEvents="none">
              {[...neighborSet].map((iso) => {
                const d = MAP.c[iso];
                return d ? (
                  <path
                    key={iso}
                    d={d}
                    fill="none"
                    stroke="#c2710a"
                    strokeWidth={1.7}
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                ) : null;
              })}
            </g>
          )}

          {showNeighbors && selectedIso && neighborSet.size > 0 && MAP.cen[selectedIso] && (
            <g className="wmap__nb-lines" pointerEvents="none">
              {[...neighborSet].map((iso) => {
                const nCen = MAP.cen[iso];
                const sCen = MAP.cen[selectedIso];
                if (!nCen || !sCen) return null;
                return (
                  <line
                    key={`nbline-${iso}`}
                    x1={sCen[0]}
                    y1={sCen[1]}
                    x2={nCen[0]}
                    y2={nCen[1]}
                    stroke="#c2710a"
                    strokeWidth={0.8}
                    strokeDasharray="3 2"
                    vectorEffect="non-scaling-stroke"
                    opacity={0.6}
                  />
                );
              })}
            </g>
          )}

          {showMarkers && !showClimate && (
            <g className="wmap__markers">
              {MAP.small.map((iso) => {
                const cen = MAP.cen[iso];
                const country = byIso.get(iso);
                if (!cen || !country) return null;
                const meta = continentMeta(country.continent);
                const sel = iso === selectedIso;
                const fb = feedback[iso];
                return (
                  <circle
                    key={iso}
                    cx={cen[0]}
                    cy={cen[1]}
                    r={sel || fb ? markerR * 1.5 : markerR}
                    className="wmap__marker"
                    fill={fb ? FB[fb].fill : meta.color}
                    stroke={fb ? FB[fb].stroke : "#ffffff"}
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                    tabIndex={0}
                    role="button"
                    aria-label={displayName(lang, country)}
                    onClick={() => {
                      if (!dragged.current) onSelect(iso);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelect(iso);
                      }
                    }}
                  />
                );
              })}
            </g>
          )}

          {selCen && selMeta && (
            <circle
              className="wmap__halo"
              cx={selCen[0]}
              cy={selCen[1]}
              r={markerR * 2}
              fill="none"
              stroke={selMeta.color}
              strokeWidth={1.6}
              vectorEffect="non-scaling-stroke"
            />
          )}
        </svg>
      </div>

      {/* 気候区分 13色凡例 */}
      {showClimate && (
        <div className="wmap__climate-legend" role="group" aria-label="ケッペン気候区分凡例">
          {CLIMATE_ZONES.map((z) => {
            const isSel =
              overlaySelection?.kind === "climate" && overlaySelection.item.code === z.code;
            return (
              <button
                key={z.id}
                type="button"
                className={`wmap__climate-chip${isSel ? " wmap__climate-chip--on" : ""}`}
                onClick={() =>
                  setOverlaySelection({
                    kind: "climate",
                    item: z,
                    point: [-999, -999],
                  })
                }
              >
                <span className="wmap__climate-swatch" style={{ background: z.color }} />
                <span>{z.id}</span>
              </button>
            );
          })}
          <span className="wmap__climate-hint">（地図上の陸地または区分をタップで解説）</span>
        </div>
      )}

      {/* 海流・緯線・プレート地形の凡例 */}
      {(showCurrents || showLatitudes || showTectonics) && (
        <div className="wmap__overlay-legend">
          {showCurrents && (
            <span>
              <strong style={{ color: "#dc2626" }}>━▶ 暖流</strong> ／{" "}
              <strong style={{ color: "#2563eb" }}>┅▶ 寒流</strong>
            </span>
          )}
          {showLatitudes && (
            <span>
              <strong>─ 赤道</strong> ／ <strong>┄ 回帰線・60°</strong> ／{" "}
              <strong>┈ 30°</strong>
            </span>
          )}
          {showTectonics && (
            <span>
              <strong style={{ color: "#ea580c" }}>┅ 海嶺（広がる）</strong> ／{" "}
              <strong style={{ color: "#7e22ce" }}>━ 海溝（狭まる）</strong> ／{" "}
              <strong style={{ color: "#e11d48" }}>● ホットスポット</strong>
              （タップで解説）
            </span>
          )}
        </div>
      )}

      {/* タップ解説パネル（海流・緯線・気候区分・プレート地形共通） */}
      {overlaySelection && (
        <div className="wmap__info-card" role="region" aria-live="polite">
          <div className="wmap__info-head">
            <div className="wmap__info-title">
              {overlaySelection.kind === "current" ? (
                <>
                  <span
                    className={`wmap__info-badge wmap__info-badge--${overlaySelection.item.type}`}
                  >
                    {overlaySelection.item.type === "warm" ? "暖流" : "寒流"}
                  </span>
                  <strong>{overlaySelection.item.name}</strong>
                  <span className="wmap__info-sub">（{overlaySelection.item.gyre}）</span>
                </>
              ) : overlaySelection.kind === "latitude" ? (
                <>
                  <span className="wmap__info-badge wmap__info-badge--lat">緯線・気圧帯</span>
                  <strong>{overlaySelection.item.name}</strong>
                  <span className="wmap__info-sub">（{overlaySelection.item.belt}）</span>
                </>
              ) : overlaySelection.kind === "ridge" ? (
                <>
                  <span className="wmap__info-badge wmap__info-badge--ridge">
                    海嶺・{overlaySelection.item.boundary}
                  </span>
                  <strong>{overlaySelection.item.name}</strong>
                  <span className="wmap__info-sub">（{overlaySelection.item.plates}）</span>
                </>
              ) : overlaySelection.kind === "trench" ? (
                <>
                  <span className="wmap__info-badge wmap__info-badge--trench">
                    海溝・{overlaySelection.item.boundary}
                  </span>
                  <strong>{overlaySelection.item.name}</strong>
                  <span className="wmap__info-sub">（{overlaySelection.item.plates}）</span>
                </>
              ) : overlaySelection.kind === "hotspot" ? (
                <>
                  <span className="wmap__info-badge wmap__info-badge--hotspot">
                    ホットスポット
                  </span>
                  <strong>{overlaySelection.item.name}</strong>
                  <span className="wmap__info-sub">（{overlaySelection.item.plate}）</span>
                </>
              ) : (
                <>
                  <span
                    className="wmap__info-badge"
                    style={{
                      background: overlaySelection.item.color,
                      color:
                        overlaySelection.item.id === "BS" || overlaySelection.item.id === "EF"
                          ? "#0f172a"
                          : "#ffffff",
                    }}
                  >
                    {overlaySelection.item.id}
                  </span>
                  <strong>{overlaySelection.item.name}</strong>
                  <span className="wmap__info-sub">（{overlaySelection.item.group}）</span>
                </>
              )}
            </div>
            <button
              type="button"
              className="wmap__info-close"
              onClick={() => setOverlaySelection(null)}
              aria-label="解説を閉じる"
            >
              ✕
            </button>
          </div>

          {overlaySelection.kind === "climate" ? (
            <div className="wmap__climate-details">
              <p className="wmap__info-body">{overlaySelection.item.examPoint}</p>
              <dl className="wmap__climate-dl">
                <div>
                  <dt>判定条件</dt>
                  <dd>{overlaySelection.item.criteria}</dd>
                </div>
                <div>
                  <dt>植生・土壌</dt>
                  <dd>
                    {overlaySelection.item.vegetation} ／ {overlaySelection.item.soil}
                  </dd>
                </div>
                <div>
                  <dt>代表都市</dt>
                  <dd>{overlaySelection.item.cities}</dd>
                </div>
              </dl>
              <p className="wmap__info-source">
                知識出典：{overlaySelection.item.source} ／ 分布データ：{CLIMATE_GRID.source}
              </p>
            </div>
          ) : (
            <>
              <p className="wmap__info-body">{overlaySelection.item.examPoint}</p>
              <p className="wmap__info-source">出典：{overlaySelection.item.source}</p>
            </>
          )}
        </div>
      )}

      {heatMeta && (
        <div className="wmap__legend">
          <span className="wmap__legend-lo">{t("heat.less")}</span>
          <div
            className="wmap__legend-bar"
            style={{
              background: `linear-gradient(to right, ${heatColor(0, heatMeta.cfg.hue)}, ${heatColor(1, heatMeta.cfg.hue)})`,
            }}
          />
          <span className="wmap__legend-hi">{t("heat.more")}</span>
        </div>
      )}

      <p className="wmap__hint">{t("map.hint")}</p>
    </div>
  );
}