import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type WheelEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  currentMissions,
  findWorld,
  galaxyRelationships,
  galaxyWorlds,
  isWordmark,
  searchWorlds,
  worldLabel,
  worldByName,
  worldField,
  fieldOrder,
  fieldTitle,
  journeyById,
  parentWorld,
  worldDepth,
  worldMaterials,
  type GalaxyWorld,
  type JourneyId,
} from "@/lib/universe/catalog";
import { CelestialBody } from "@/components/universe/CelestialBody";
import { UniverseField } from "@/components/universe/UniverseField";
import { getAtmosphereProfile, readWorldSignal, type WorldSignalSnapshot } from "@/lib/universe/atmosphere";
import { growthOf } from "@/lib/universe/growth";
import { readTraveller } from "@/lib/universe/traveller";

export type NavIntent = "map" | "worlds" | "search" | "about" | null;

type View = { x: number; y: number; zoom: number };

function hash(n: number) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

const starColors = ["#f4f1ea", "#f4f1ea", "#e7eefc"];

function makeStars(count: number, seed: number, size: [number, number], opacity: [number, number]) {
  return Array.from({ length: count }, (_, index) => {
    const roll = hash(seed + index * 3.17);
    const s = size[0] + roll * (size[1] - size[0]);
    return {
      left: `${(hash(seed + index * 1.13) * 100).toFixed(2)}%`,
      top: `${(hash(seed + index * 2.71 + 9) * 100).toFixed(2)}%`,
      opacity: opacity[0] + hash(seed + index * 5.9) * (opacity[1] - opacity[0]),
      size: Number(s.toFixed(2)),
      delay: `${(-(hash(seed + index) * 6)).toFixed(2)}s`,
      color: starColors[Math.floor(hash(seed + index * 8.2) * starColors.length)],
    };
  });
}

const dustStars = makeStars(70, 11, [0.4, 0.8], [0.18, 0.38]);
const midStars = makeStars(22, 41, [0.9, 1.3], [0.45, 0.7]);
const brightStars = makeStars(7, 88, [1.4, 1.9], [0.75, 0.95]);
const warpRays = Array.from({ length: 26 }, (_, index) => index * (360 / 26));

const volumeZ: Record<string, number> = {
  cdxi: 80,
  corporate: 30,
  outside: 0,
  "origin-atlas": -200,
  fourtee2: 60,
  travel: -40,
  you: -50,
  fourtee2media: -180,
  fourtee2digital: -150,
  music: -360,
  others: -400,
  cinevo: -380,
  fourtee2labs: -480,
  fleshsesh: 20,
  academy: -200,
  meat: -160,
  "sinorgy-models": -420,
  fleshvu: -460,
};

const frameMembers = {
  cluster: ["cdxi", "corporate", "outside", "origin-atlas"],
  family: ["cdxi", "fourtee2", "music", "travel", "others", "fourtee2media", "you", "fourtee2digital", "cinevo", "fourtee2labs"],
  void: ["fleshsesh", "academy", "meat", "sinorgy-models", "fleshvu"],
} as const;

type Frame = "all" | keyof typeof frameMembers;

const frameScale: Record<Frame, number> = { all: 1, cluster: 3.15, family: 1.58, void: 2.65 };
const frameLine: Record<Frame, string> = {
  all: "THE fourtee2 UNIVERSE",
  cluster: "THE CLUSTER / CLIENT WORK",
  family: "THE CONSTELLATION / fourtee2",
  void: "THE VOID / NEW WORLDS",
};

function inFrame(frame: Frame, id: string) {
  if (frame === "all") return true;
  return (frameMembers[frame] as readonly string[]).includes(id);
}

function openWorld(navigate: ReturnType<typeof useNavigate>, world: GalaxyWorld) {
  if (world.url.startsWith("http")) {
    window.location.assign(world.url);
    return;
  }
  if (world.id === "music" || world.id === "others") {
    void navigate({
      to: "/worlds/$slug",
      params: { slug: "fourtee2media" },
      hash: world.id === "music" ? "studio" : "podcasts",
    });
    return;
  }
  if (world.url === "/music") void navigate({ to: "/music" });
  else if (world.url === "/you") void navigate({ to: "/you" });
  else void navigate({ to: "/worlds/$slug", params: { slug: world.id } });
}

export function GalaxyExplorer({
  journey,
  navIntent,
  onIntentHandled,
  onPanel,
}: {
  journey?: JourneyId;
  navIntent: NavIntent;
  onIntentHandled: () => void;
  onPanel?: (panel: Exclude<NavIntent, null>) => void;
}) {
  const navigate = useNavigate();
  const [view, setView] = useState<View>({ x: 0, y: 0, zoom: 1 });
  const [frame, setFrame] = useState<Frame>(journey ?? "all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [departing, setDeparting] = useState<string | null>(null);
  const [inFlight, setInFlight] = useState(false);
  const [caption, setCaption] = useState<{ kicker: string; title: string; line: string } | null>(null);
  const [cruise, setCruise] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [worldSignal, setWorldSignal] = useState<WorldSignalSnapshot | null>(null);
  const mapRef = useRef<HTMLDivElement>(null);
  const [mapSize, setMapSize] = useState({ w: 960, h: 640 });
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const drag = useRef<{ x: number; y: number; originX: number; originY: number; moved: boolean } | null>(null);
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const flightTimer = useRef<number | null>(null);
  const enterTimer = useRef<number | null>(null);

  function flyTo(world: GalaxyWorld, kicker?: string) {
    if (flightTimer.current) window.clearTimeout(flightTimer.current);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const reach = worldDepth(world.id);
    setDeparting(null);
    setSelectedId(world.id);
    if (calm) {
      setInFlight(false);
      setCaption(null);
      return;
    }
    setInFlight(true);
    setCaption({
      kicker: kicker ?? fieldTitle[worldField(world.id)],
      title: world.name,
      line: reachLabel(reach),
    });
    flightTimer.current = window.setTimeout(() => {
      setInFlight(false);
      setCaption(null);
      flightTimer.current = null;
    }, 900);
  }

  useEffect(() => () => {
    if (enterTimer.current) window.clearTimeout(enterTimer.current);
  }, []);

  useEffect(() => {
    if (journey) setFrame(journey);
    setSelectedId(null);
    setDeparting(null);
    setView({ x: 0, y: 0, zoom: 1 });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const route = journeyById(journey);
    const traveller = readTraveller();
    if (calm) {
      setCruise(false);
      setInFlight(false);
      setCaption(null);
      return;
    }
    setCruise(true);
    if (route) {
      setCaption({
        kicker: traveller ? `${traveller.name.toUpperCase()} ABOARD` : "SHUTTLE LOCKED",
        title: route.title,
        line: traveller?.from ? `${traveller.from} → ${route.line}` : route.line,
      });
    } else if (traveller) {
      setCaption({ kicker: "ABOARD", title: traveller.name, line: traveller.from ? `${traveller.from} → the whole field` : "The whole field, from the shuttle." });
    }
    const release = window.setTimeout(() => setCruise(false), 90);
    const done = window.setTimeout(() => setCaption(null), traveller || route ? 1400 : 800);
    return () => {
      window.clearTimeout(release);
      window.clearTimeout(done);
    };
  }, [journey]);

  useEffect(() => {
    const node = mapRef.current;
    if (!node) return;
    const measure = () => setMapSize({ w: node.clientWidth, h: node.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setWorldSignal(readWorldSignal());
  }, []);

  useEffect(() => {
    const refresh = () => setWorldSignal(readWorldSignal());
    window.addEventListener("fourtee2:world-signal", refresh);
    return () => window.removeEventListener("fourtee2:world-signal", refresh);
  }, []);

  useEffect(() => {
    const node = mapRef.current;
    if (!node) return;
    const onWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY > 0 ? -0.08 : 0.08;
      setView((current) => ({ ...current, zoom: clampZoom(current.zoom + delta) }));
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, []);

  function look(next: Frame) {
    if (flightTimer.current) window.clearTimeout(flightTimer.current);
    setFrame(next);
    setSelectedId(null);
    setDeparting(null);
    setInFlight(false);
    setCaption(null);
    setView({ x: 0, y: 0, zoom: 1 });
  }

  function recenter() {
    look("all");
  }

  useEffect(() => {
    if (!navIntent) return;
    if (navIntent === "map") {
      setListOpen(false);
      setSearchOpen(false);
      setAboutOpen(false);
      recenter();
    }
    if (navIntent === "worlds") {
      setSearchOpen(false);
      setAboutOpen(false);
      setListOpen(true);
    }
    if (navIntent === "search") {
      setListOpen(false);
      setAboutOpen(false);
      setQuery("");
      setSearchOpen(true);
    }
    if (navIntent === "about") {
      setListOpen(false);
      setSearchOpen(false);
      setAboutOpen(true);
    }
    onIntentHandled();
  }, [navIntent, onIntentHandled]);

  useEffect(() => {
    const panel = listOpen ? "worlds" : searchOpen ? "search" : aboutOpen ? "about" : "map";
    onPanel?.(panel);
  }, [aboutOpen, listOpen, onPanel, searchOpen]);

  useEffect(() => {
    if (searchOpen) window.setTimeout(() => searchRef.current?.focus(), 40);
  }, [searchOpen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (searchOpen) setSearchOpen(false);
      else if (listOpen) setListOpen(false);
      else if (aboutOpen) setAboutOpen(false);
      else if (selectedId) setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [aboutOpen, listOpen, searchOpen, selectedId]);

  const matches = useMemo(() => searchWorlds(query), [query]);
  const arrivals = useMemo(
    () => galaxyWorlds.filter((world) => {
      const stage = growthOf(world.id).stage;
      return stage === "SPARK" || stage === "FORMING";
    }),
    [],
  );
  const matchIds = useMemo(() => new Set(matches.map((world) => world.id)), [matches]);
  const selected = selectedId ? findWorld(selectedId) : undefined;
  const atmosphere = worldSignal ? getAtmosphereProfile(worldSignal.vibe, worldSignal.isDay) : getAtmosphereProfile("night", false);
  const passenger = readTraveller();
  const style = {
    "--signal-sky": atmosphere.sky,
    "--signal-glow": atmosphere.glow,
    "--signal-horizon": atmosphere.horizon,
    "--signal-stars": String(atmosphere.starOpacity),
  } as CSSProperties;

  function selectWorld(world: GalaxyWorld) {
    if (drag.current?.moved) return;
    if (selectedId === world.id && !inFlight) return;
    flyTo(world);
  }

  function enterWorld(world: GalaxyWorld) {
    if (enterTimer.current) window.clearTimeout(enterTimer.current);
    setSelectedId(world.id);
    setDeparting(world.id);
    enterTimer.current = window.setTimeout(() => {
      enterTimer.current = null;
      openWorld(navigate, world);
    }, 620);
  }

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button, a, input")) {
      if ((event.target as HTMLElement).closest(".planet")) return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 1) drag.current = { x: event.clientX, y: event.clientY, originX: view.x, originY: view.y, moved: false };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.zoom };
      drag.current = null;
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--lx", `${((event.clientX - rect.left) / rect.width) * 100}%`);
    event.currentTarget.style.setProperty("--ly", `${((event.clientY - rect.top) / rect.height) * 100}%`);
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const next = clampZoom(pinch.current.zoom * (distance / pinch.current.distance));
      setView((current) => ({ ...current, zoom: next }));
      return;
    }
    if (!drag.current) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    if (Math.hypot(dx, dy) > 6) drag.current.moved = true;
    const originX = drag.current.originX;
    const originY = drag.current.originY;
    setView((current) => ({ ...current, x: originX + dx * 0.7, y: originY + dy * 0.7 }));
  }

  function onPointerEnd(event: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) {
      setDragging(false);
      window.setTimeout(() => { drag.current = null; }, 0);
    }
  }

  const hotIds = useMemo(() => {
    if (!hoveredId) return null;
    const ids = new Set<string>([hoveredId]);
    for (const link of galaxyRelationships) {
      if (link.source === hoveredId) ids.add(link.target);
      if (link.target === hoveredId) ids.add(link.source);
    }
    return ids;
  }, [hoveredId]);
  const points = useMemo(() => {
    const next = new Map<string, { x: number; y: number }>();
    for (const world of galaxyWorlds) next.set(world.id, { x: world.x, y: world.y });
    return next;
  }, []);
  const searching = searchOpen && query.trim().length > 0;
  const focusId = selectedId ?? hoveredId;
  const focus = focusId ? findWorld(focusId) : undefined;
  const depth = focus ? worldDepth(focus.id) : 0;
  const focusPoint = focusId ? points.get(focusId) : undefined;
  const follow = frame === "void" ? points.get("fleshsesh") : frame === "all" ? undefined : points.get("cdxi");
  const aim = departing ? 1 : selectedId ? 0.86 : hoveredId && frame === "all" ? 0.2 : 0;
  const travelZoom = departing ? 1.35 + depth * 0.16 : selectedId ? 1.08 + depth * 0.18 : 1;
  const zoom = cruise ? 0.92 : Math.min(frame === "all" ? 2.4 : 4.2, view.zoom * frameScale[frame] * travelZoom);
  const framed = frame !== "all";
  const anchor = framed ? ((selectedId || departing) && focusPoint ? focusPoint : follow) : focusPoint;
  const camX = framed ? ((50 - (anchor?.x ?? 50)) / 100) * mapSize.w * zoom : view.x + ((50 - (focusPoint?.x ?? 50)) / 100) * mapSize.w * aim;
  const camY = framed ? ((46 - (anchor?.y ?? 46)) / 100) * mapSize.h * zoom : view.y * 0.35 + ((40 - (focusPoint?.y ?? 40)) / 100) * mapSize.h * aim * 0.55;
  const camZ = cruise ? 0 : departing ? 160 + depth * 50 : selectedId ? 70 + depth * 55 : 70;
  const pitch = cruise ? 58 : departing ? 28 : selectedId ? Math.max(32, 50 - depth * 4) : 54;
  const yaw = framed ? 0 : Math.max(-12, Math.min(12, view.x * 0.01 - ((focusPoint?.x ?? 50) - 50) * aim * 0.08));
  const depthLabel = reachLabel(depth);
  const pathIds = useMemo(() => {
    const ids = new Set<string>();
    if (!focusId) return ids;
    ids.add(focusId);
    let cursor = parentWorld(focusId);
    while (cursor) {
      ids.add(cursor.id);
      cursor = parentWorld(cursor.id);
    }
    return ids;
  }, [focusId]);

  const routeIndex = journeyById(journey)?.stops.indexOf(selectedId ?? "") ?? -1;

  return (
    <section
      id="galaxy"
      className={`galaxy${searching ? " is-searching" : ""}${departing ? " is-departing" : ""}${inFlight ? " is-flight" : ""}${cruise ? " is-arriving" : ""}${depth > 0 ? " is-travelling" : ""}${dragging ? " is-dragging" : ""}${frame !== "all" ? " is-framed" : ""}`}
      style={{ ...style, "--travel": String(depth + (departing ? 1.4 : 0)), "--pitch": String(pitch), "--ox": `${focusPoint?.x ?? 50}%`, "--oy": `${focusPoint?.y ?? 40}%` } as CSSProperties}
      aria-label="fourtee2 universe"
    >
      <div className="galaxy-topline">
        <span>THE fourtee2 UNIVERSE</span>
        <span>
          {frameLine[frame]} / {galaxyWorlds.length} WORLDS{focus ? ` / ${depthLabel}` : ""}
        </span>
      </div>
      <div
        className="galaxy-map"
        ref={mapRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onWheel={(event: WheelEvent) => event.preventDefault()}
      >
        <UniverseField
          frame={frame}
          selectedId={selectedId}
          hoveredId={hoveredId}
          zoom={view.zoom}
          panX={view.x}
          panY={view.y}
          onHover={setHoveredId}
          onSelect={selectWorld}
          onOpen={enterWorld}
        />
        {false ? (
        <div className="galaxy-scene">
        <div
          className="galaxy-field"
          style={{
            transform: `translate3d(${camX}px, ${camY}px, ${camZ}px) rotateX(${pitch}deg) rotateY(${yaw}deg) scale(${zoom})`,
          }}
        >
          <div className="volume-floor" aria-hidden="true" />
          <div className="galaxy-disk" aria-hidden="true" />
          <div className="cine-horizon" aria-hidden="true" />
          <div className="starfield starfield--far" aria-hidden="true">
            {dustStars.map((star, index) => (
              <i key={index} className="star" style={{ left: star.left, top: star.top, opacity: star.opacity, width: star.size, height: star.size, background: star.color, animationDelay: star.delay }} />
            ))}
          </div>
          <div className="starfield starfield--mid" aria-hidden="true">
            {midStars.map((star, index) => (
              <i key={index} className="star" style={{ left: star.left, top: star.top, opacity: star.opacity, width: star.size, height: star.size, background: star.color, animationDelay: star.delay }} />
            ))}
          </div>
          <div className="starfield starfield--near" aria-hidden="true">
            {brightStars.map((star, index) => (
              <i key={index} className="star star--bright" style={{ left: star.left, top: star.top, opacity: star.opacity, width: star.size, height: star.size, background: star.color, animationDelay: star.delay }} />
            ))}
          </div>
          <div className="travel-wash" aria-hidden="true" />
          <div className="region region--cluster" aria-hidden="true">
            <span>THE CLUSTER</span>
          </div>
          <div className="region region--void" aria-hidden="true">
            <span>THE VOID</span>
          </div>
          <div className="region region--family" aria-hidden="true">
            <span>THE CONSTELLATION</span>
          </div>
          <div className="links3d" aria-hidden="true">
            {galaxyRelationships.map((link) => {
              const source = points.get(link.source) ?? findWorld(link.source);
              const target = points.get(link.target) ?? findWorld(link.target);
              const sourceWorld = findWorld(link.source);
              const targetWorld = findWorld(link.target);
              if (!source || !target || !sourceWorld || !targetWorld) return null;
              const za = depthZ(worldDepth(sourceWorld.id));
              const zb = depthZ(worldDepth(targetWorld.id));
              const dx = ((target.x - source.x) / 100) * mapSize.w;
              const dy = ((target.y - source.y) / 100) * mapSize.h;
              const midZ = (za + zb) / 2;
              const length = Math.hypot(dx, dy) || 1;
              const kind =
                sourceWorld.type === "star" || targetWorld.type === "star"
                  ? " is-cluster"
                  : sourceWorld.type === "world" || targetWorld.type === "world"
                    ? " is-void"
                    : "";
              const hot = (selectedId === link.source || selectedId === link.target) || (hotIds?.has(link.source) && hotIds.has(link.target));
              const offFrame = !inFrame(frame, link.source) || !inFrame(frame, link.target);
              return (
                <i
                  key={`${link.source}-${link.target}`}
                  className={`link3d${hot ? " is-active" : ""}${kind}${offFrame ? " is-off" : ""}`}
                  style={{
                    left: `${source.x}%`,
                    top: `${source.y}%`,
                    width: `${length}px`,
                    transform: `translateZ(${midZ}px) rotateZ(${Math.atan2(dy, dx)}rad)`,
                  }}
                />
              );
            })}
          </div>
          {galaxyWorlds.map((world) => {
            const dimmed = searching && !matchIds.has(world.id);
            const framedOut = !inFrame(frame, world.id);
            const quiet = framedOut || Boolean(hotIds && !hotIds.has(world.id));
            const offPath = depth > 0 && !pathIds.has(world.id);
            const reach = worldDepth(world.id);
            return (
              <button
                key={world.id}
                type="button"
                className={`planet planet--${world.type}${selectedId === world.id ? " is-selected" : ""}${dimmed ? " is-dimmed" : ""}${quiet ? " is-quiet" : ""}${offPath ? " is-offpath" : ""}`}
                style={{ left: `${points.get(world.id)?.x ?? world.x}%`, top: `${points.get(world.id)?.y ?? world.y}%`, "--accent": world.color, "--scale": String(world.scale), "--depth": String(reach), "--z": String(volumeZ[world.id] ?? depthZ(reach)) } as CSSProperties}
                onClick={() => selectWorld(world)}
                onDoubleClick={() => enterWorld(world)}
                onPointerEnter={() => setHoveredId(world.id)}
                onPointerLeave={(event) => {
                  setHoveredId(null);
                  event.currentTarget.style.removeProperty("--tilt-x");
                  event.currentTarget.style.removeProperty("--tilt-y");
                }}
                onPointerMove={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  const x = (event.clientX - rect.left) / rect.width - 0.5;
                  const y = (event.clientY - rect.top) / rect.height - 0.5;
                  event.currentTarget.style.setProperty("--tilt-y", `${(x * 16).toFixed(1)}deg`);
                  event.currentTarget.style.setProperty("--tilt-x", `${(-y * 12).toFixed(1)}deg`);
                }}
                aria-pressed={selectedId === world.id}
              >
                <CelestialBody world={world} />
                <span className="planet-label">
                  <b className={isWordmark(worldLabel(world)) ? "wordmark" : undefined}>{worldLabel(world)}</b>
                  <small>{fieldTitle[worldField(world.id)]}</small>
                </span>
              </button>
            );
          })}
        </div>
        <div className="warp" aria-hidden="true">
          {warpRays.map((ray) => (
            <i key={ray} style={{ "--r": `${ray}deg`, animationDelay: `${(ray / 360) * 0.7}s` } as CSSProperties} />
          ))}
        </div>
        </div>
        ) : null}
        <svg className="glass-defs" aria-hidden="true">
          <filter id="cockpit-refract" x="-8%" y="-8%" width="116%" height="116%" colorInterpolationFilters="sRGB">
            <feTurbulence type="turbulence" baseFrequency="0.007 0.014" numOctaves="2" seed="8" result="noise" />
            <feGaussianBlur in="noise" stdDeviation="1.4" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="14" xChannelSelector="R" yChannelSelector="B" />
          </filter>
          <filter id="rim-refract" x="-40%" y="-40%" width="180%" height="180%" colorInterpolationFilters="sRGB">
            <feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="1" seed="4" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="12" xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
        <div className="cockpit-glass" aria-hidden="true" />
        <div className="vessel-mark" aria-hidden="true">
          <img src="/universe/start.png?v=rear" alt="" width={3840} height={6693} />
        </div>
        <div className="cine-grain" aria-hidden="true" />
        <div className="flare" aria-hidden="true" />
        <div className="reel reel--top" aria-hidden="true" />
        <div className="reel reel--bottom" aria-hidden="true" />
        {caption ? (
          <div className="pass" key={caption.title}>
            <p className="eyebrow">{caption.kicker}</p>
            <h2 className={isWordmark(caption.title) ? "wordmark" : undefined}>{caption.title}</h2>
            <p>{caption.line}</p>
          </div>
        ) : null}
      </div>
      {journeyById(journey) ? (
        <div className="journey" aria-label="Chosen journey">
          <span>{journeyById(journey)?.title}</span>
          <ol>
            {journeyById(journey)?.stops.map((id) => {
              const world = findWorld(id);
              if (!world) return null;
              return (
                <li key={id}>
                  <button type="button" className={selectedId === id ? "is-on" : ""} onClick={() => flyTo(world, journeyById(journey)?.title)} disabled={inFlight}>
                    {worldLabel(world)}
                  </button>
                </li>
              );
            })}
          </ol>
          <button
            type="button"
            className="journey-next"
            disabled={inFlight || routeIndex < 0 || routeIndex >= (journeyById(journey)?.stops.length ?? 1) - 1}
            onClick={() => {
              const route = journeyById(journey);
              if (!route) return;
              const index = route.stops.indexOf(selectedId ?? "");
              const next = route.stops[Math.min(route.stops.length - 1, index + 1)];
              const world = next ? findWorld(next) : undefined;
              if (world && world.id !== selectedId) flyTo(world, route.title);
            }}
          >
            FURTHER
          </button>
        </div>
      ) : null}
      <div className="frames" role="tablist" aria-label="Zoom into a field">
        {(["cluster", "family", "void", "all"] as const).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={frame === id} className={frame === id ? "is-on" : ""} onClick={() => look(id)}>
            {id === "all" ? "WHOLE GALAXY" : id === "cluster" ? "THE CLUSTER" : id === "family" ? "THE CONSTELLATION" : "THE VOID"}
          </button>
        ))}
      </div>
      <div className="galaxy-controls" aria-label="Galaxy controls">
        <button type="button" onClick={() => setView((current) => ({ ...current, zoom: clampZoom(current.zoom + 0.12) }))} aria-label="Zoom in">+</button>
        <button type="button" onClick={() => setView((current) => ({ ...current, zoom: clampZoom(current.zoom - 0.12) }))} aria-label="Zoom out">−</button>
        <button type="button" onClick={recenter}>CENTER</button>
      </div>
      <p className="galaxy-help">
        <span>DRAG · PINCH · SCROLL · DOUBLE-CLICK TO OPEN</span>
        <span>ZOOM {Math.round(view.zoom * 100)}%{focus ? ` · ${depthLabel}` : ""}</span>
        <span>{worldSignal ? `${worldSignal.location} / ${worldSignal.vibe.toUpperCase()}` : passenger ? `${passenger.name} / ABOARD` : "ABOARD THE SHIP"}</span>
      </p>
      <aside className="missions" aria-label="Current missions">
        <p>ON THE JOURNEY</p>
        {currentMissions.map((mission) => {
          const world = findWorld(mission.worldId);
          if (!world) return null;
          return (
            <button key={mission.worldId} type="button" onClick={() => selectWorld(world)}>
              <i style={{ background: world.color }} />
              <span>
                <b className={isWordmark(world.name) ? "wordmark" : undefined}>{world.name}</b>
                <small>{mission.detail}</small>
              </span>
              <em>{growthOf(mission.worldId).stage}</em>
            </button>
          );
        })}
      </aside>
      {selected && !inFlight && (
        <aside className="inspector" aria-live="polite">
          <button type="button" className="inspector-close" onClick={() => setSelectedId(null)} aria-label="Close world preview">
            CLOSE
          </button>
          <p className="eyebrow">
            {fieldTitle[worldField(selected.id)]} / {selected.type.toUpperCase()} / {growthOf(selected.id).stage} {growthOf(selected.id).formed}%
          </p>
          <h2 className={isWordmark(selected.name) ? "wordmark" : undefined}>{selected.name}</h2>
          <p className="eyebrow">NOW</p>
          <p>{growthOf(selected.id).now}</p>
          <div className="growth-bar" aria-hidden="true" style={{ "--accent": selected.color } as CSSProperties}>
            <i style={{ width: `${growthOf(selected.id).formed}%` }} />
          </div>
          <ul className="growth-log">
            {growthOf(selected.id).marks.map((mark) => (
              <li key={mark.when}>
                <b>{mark.when}</b>
                <span>{mark.change}</span>
              </li>
            ))}
          </ul>
          <p className="eyebrow">HOW IT CONNECTS</p>
          <p>{selected.description}</p>
          {parentWorld(selected.id) ? (
            <p className="eyebrow">
              THROUGH{" "}
              <button type="button" className="text-link" onClick={() => {
                const parent = parentWorld(selected.id);
                if (parent) selectWorld(parent);
              }}>
                {parentWorld(selected.id)?.name}
              </button>
            </p>
          ) : (
            <p className="eyebrow">OFF THE SHIP</p>
          )}
          <div className="connect-row">
            {selected.children.map((name) => {
              const child = worldByName(name);
              if (!child) return null;
              return (
                <button key={child.id} type="button" className="text-link" onClick={() => selectWorld(child)}>
                  {worldLabel(child)}
                </button>
              );
            })}
          </div>
          <blockquote>{worldMaterials[selected.id]?.observation}</blockquote>
          {selected.url.startsWith("http") ? (
            <a className="enter" href={selected.url} target="_blank" rel="noreferrer">
              {selected.url.replace(/^https:\/\//, "")} <b>↗</b>
            </a>
          ) : (
            <button type="button" className="enter" onClick={() => enterWorld(selected)} disabled={Boolean(departing)}>
              {departing ? "APPROACHING" : "OPEN WORLD"} <b>→</b>
            </button>
          )}
        </aside>
      )}
      {searchOpen && (
        <section className="overlay" role="dialog" aria-modal="true" aria-label="Search the universe">
          <button type="button" className="overlay-close" onClick={() => setSearchOpen(false)}>CLOSE</button>
          <p className="eyebrow">SEARCH THE UNIVERSE</p>
          <input ref={searchRef} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="world, product, idea" aria-label="Search worlds" />
          <small>{query.trim() ? `${matches.length} SIGNALS` : "TYPE TO SEARCH"}</small>
          <div className="overlay-list">
            {!query.trim() ? <p className="empty">SEARCH A WORLD, A FIELD, OR A NAME.</p> : null}
            {query.trim() && matches.length === 0 ? <p className="empty">NO SIGNAL MATCHES THAT NAME.</p> : null}
            {query.trim()
              ? matches.map((world) => (
              <button
                key={world.id}
                type="button"
                onClick={() => {
                  setSelectedId(world.id);
                  setSearchOpen(false);
                }}
              >
                <i style={{ background: world.color }} />
                <span className={isWordmark(world.name) ? "wordmark" : undefined}>{world.name}</span>
                <em>
                  {fieldTitle[worldField(world.id)]} / {world.type.toUpperCase()}
                </em>
              </button>
            ))
              : null}
          </div>
        </section>
      )}
      {listOpen && (
        <section className="overlay" role="dialog" aria-modal="true" aria-label="All worlds">
          <button type="button" className="overlay-close" onClick={() => setListOpen(false)}>CLOSE</button>
          <p className="eyebrow">ALL WORLDS</p>
          <div className="overlay-list">
            {fieldOrder.map((field) => (
              <div key={field}>
                <h3>{fieldTitle[field]}</h3>
                {galaxyWorlds
                  .filter((world) => worldField(world.id) === field)
                  .map((world) => (
                    <button
                      key={world.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(world.id);
                        setListOpen(false);
                      }}
                    >
                      <i style={{ background: world.color }} />
                      <span className={isWordmark(world.name) ? "wordmark" : undefined}>{world.name}</span>
                      <em>{growthOf(world.id).stage} {growthOf(world.id).formed}%</em>
                    </button>
                  ))}
              </div>
            ))}
          </div>
        </section>
      )}
      {aboutOpen && (
        <section className="overlay overlay-about" role="dialog" aria-modal="true" aria-label="About fourtee2">
          <button type="button" className="overlay-close" onClick={() => setAboutOpen(false)}>CLOSE</button>
          <p className="eyebrow">ABOUT</p>
          <h2 className="wordmark">fourtee2</h2>
          <p className="about-lede">A universe of brands, projects and ideas. Each one has a place, and that place changes as the work does.</p>
          <div className="arrivals">
            <p className="arrivals-count">
              <strong>{arrivals.length}</strong>
              <span>NEW ARRIVALS<br />STILL TAKING SHAPE</span>
            </p>
            <div className="arrival-list">
              {arrivals.map((world) => (
                <button
                  key={world.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(world.id);
                    setAboutOpen(false);
                  }}
                >
                  <i style={{ background: world.color }} />
                  {worldLabel(world)}
                  <em>{growthOf(world.id).stage}</em>
                </button>
              ))}
            </div>
          </div>
          <div className="about-grid">
            <span>
              <b>ETHOS</b>
              Stay curious. Make the work. An idea does not have to wait for one job title.
            </span>
            <span>
              <b>MISSION</b>
              Give every project a place you can see, and let that place grow as the project grows.
            </span>
            <span>
              <b>WHAT fourtee2 IS</b>
              A house you can walk through. Client work is the cluster. Our brands are the constellation. New ideas are the void.
            </span>
          </div>
        </section>
      )}
    </section>
  );
}

function depthZ(reach: number) {
  return 140 - reach * 110;
}

function reachLabel(depth: number) {
  if (depth <= 0) return "NEAR FIELD";
  if (depth === 1) return "MID FIELD";
  if (depth === 2) return "DEEP FIELD";
  return "FAR FIELD";
}

function clampZoom(value: number) {
  return Math.min(1.75, Math.max(0.64, Number(value.toFixed(2))));
}
