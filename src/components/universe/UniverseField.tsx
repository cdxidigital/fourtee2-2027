import { useEffect, useMemo, useRef, type CSSProperties, type RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  ACESFilmicToneMapping,
  CanvasTexture,
  SRGBColorSpace,
  TextureLoader,
  Vector3,
  type Group,
  type Mesh,
} from "three";
import { galaxyWorlds, worldDepth, type GalaxyWorld } from "@/lib/universe/catalog";
import { growthOf } from "@/lib/universe/growth";

type Frame = "all" | "cluster" | "family" | "void";

const lanes: Record<Exclude<Frame, "all">, Set<string>> = {
  cluster: new Set(["cdxi", "corporate", "outside", "origin-atlas"]),
  family: new Set(["fourtee2", "music", "travel", "others", "fourtee2media", "you", "fourtee2digital", "cinevo", "fourtee2labs"]),
  void: new Set(["fleshsesh", "academy", "meat", "sinorgy-models", "fleshvu"]),
};

const positions = new Map<string, Vector3>();
const radii = new Map<string, number>();

for (const world of galaxyWorlds) {
  const depth = worldDepth(world.id);
  const radius = (world.type === "star" ? 0.38 : world.type === "world" ? 0.55 : 0.48) * world.scale;
  radii.set(world.id, radius);
  positions.set(world.id, new Vector3((world.x - 50) * 0.42, (48 - world.y) * 0.12, -depth * 4.2));
}

function fitDistance(frame: Frame) {
  if (frame === "all") return 18;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const id of lanes[frame]) {
    const position = positions.get(id);
    if (!position) continue;
    minX = Math.min(minX, position.x);
    maxX = Math.max(maxX, position.x);
    minY = Math.min(minY, position.y);
    maxY = Math.max(maxY, position.y);
  }
  const distX = (maxX - minX) / 2 + 1.8;
  const distY = (maxY - minY) / 2 + 1.3;
  const distance = Math.max(distX / Math.tan((58 * Math.PI) / 360), distY / Math.tan((40 * Math.PI) / 360));
  return Math.min(24, Math.max(10, distance));
}

function inLane(frame: Frame, id: string) {
  if (frame === "all") return true;
  return lanes[frame].has(id);
}

function centroid(frame: Frame, selectedId: string | null) {
  if (selectedId && positions.has(selectedId)) return positions.get(selectedId)!.clone();
  const ids = frame === "all" ? galaxyWorlds.map((world) => world.id) : [...lanes[frame]];
  const acc = new Vector3();
  for (const id of ids) acc.add(positions.get(id) ?? new Vector3());
  return acc.multiplyScalar(1 / Math.max(1, ids.length));
}

function Dust() {
  const positions = useMemo(() => {
    const values = new Float32Array(480 * 3);
    for (let index = 0; index < 480; index += 1) {
      values[index * 3] = (Math.random() - 0.5) * 90;
      values[index * 3 + 1] = (Math.random() - 0.5) * 46;
      values[index * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    return values;
  }, []);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#efe7d2" size={0.045} sizeAttenuation depthWrite={false} />
    </points>
  );
}

function WorldBody({
  world,
  dim,
  selected,
  reduced,
  centered,
  onHover,
  onSelect,
  onOpen,
}: {
  world: GalaxyWorld;
  dim: boolean;
  selected: boolean;
  reduced: boolean;
  centered?: boolean;
  onHover: (id: string | null) => void;
  onSelect: (world: GalaxyWorld) => void;
  onOpen: (world: GalaxyWorld) => void;
}) {
  const mesh = useRef<Mesh>(null);
  const body = useRef<Group>(null);
  const map = useRef<CanvasTexture | null>(null);
  const material = useRef<import("three").MeshStandardMaterial>(null);
  const formed = growthOf(world.id).formed;

  useEffect(() => {
    let alive = true;
    const loader = new TextureLoader();
    loader.load(`/universe/${world.id}.jpg?v=4k`, (texture) => {
      const image = texture.image as CanvasImageSource;
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 1024;
      canvas.getContext("2d")?.drawImage(image, 0, 0, 1024, 1024);
      texture.dispose();
      const next = new CanvasTexture(canvas);
      next.colorSpace = SRGBColorSpace;
      next.anisotropy = 8;
      next.needsUpdate = true;
      if (!alive) {
        next.dispose();
        return;
      }
      map.current?.dispose();
      map.current = next;
      if (material.current) {
        material.current.map = next;
        material.current.needsUpdate = true;
      }
    });
    return () => {
      alive = false;
      map.current?.dispose();
      map.current = null;
    };
  }, [world.id]);

  useFrame((_, delta) => {
    if (!body.current || reduced) return;
    const spin = 0.04 + (1 - formed / 100) * 0.22;
    body.current.rotation.y += Math.min(delta, 0.05) * (selected ? spin * 1.6 : spin);
    const pulse = formed < 80 ? 1 + Math.sin(performance.now() * 0.0016) * 0.02 * (1 - formed / 100) : 1;
    body.current.scale.setScalar(pulse);
  });

  const position = positions.get(world.id) ?? new Vector3();
  const radius = radii.get(world.id) ?? 0.6;
  const grown = (centered ? 1 : radius) * (0.78 + (formed / 100) * 0.34);
  const haze = dim ? 0 : 0.035 + (1 - formed / 100) * 0.26;

  return (
    <group ref={body} position={centered ? [0, 0, 0] : position}>
      <mesh
        ref={mesh}
        onClick={(event) => {
          event.stopPropagation();
          if (!dim) onSelect(world);
        }}
        onDoubleClick={(event) => {
          event.stopPropagation();
          if (!dim) onOpen(world);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(world.id);
        }}
        onPointerOut={() => onHover(null)}
      >
        <sphereGeometry args={[grown, 64, 48]} />
        <meshStandardMaterial
          ref={material}
          color={dim ? "#6e6a64" : "#ffffff"}
          roughness={0.42 + (1 - formed / 100) * 0.4}
          metalness={0.12}
          emissive={world.color}
          emissiveIntensity={selected ? 0.22 : 0.04 + (1 - formed / 100) * 0.14}
          transparent
          opacity={dim ? 0.16 : 1}
          depthWrite={!dim}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[grown * 1.08, 32, 24]} />
        <meshBasicMaterial color={world.color} transparent opacity={haze} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Rig({
  frame,
  selectedId,
  zoom,
  panX,
  panY,
}: {
  frame: Frame;
  selectedId: string | null;
  zoom: number;
  panX: number;
  panY: number;
}) {
  const { camera } = useThree();
  const look = useRef(new Vector3());
  const goal = useRef(new Vector3(0, 2.2, 18));
  const shift = useRef(new Vector3());
  const focus = useMemo(() => centroid(frame, selectedId), [frame, selectedId]);
  const lane = frame !== "all";

  useFrame((_, delta) => {
    const step = 1 - Math.exp(-4.4 * Math.min(delta, 0.05));
    const inset = selectedId ? 4.2 : 0;
    const depthPull = Math.min(4, Math.max(0, -focus.z) * 0.18);
    const base = fitDistance(frame);
    const distance = (base - inset - depthPull) / Math.min(2.1, Math.max(0.72, zoom));
    const follow = lane ? 0.92 : 0.22;
    shift.current.set(panX * 0.02, -panY * 0.016, 0);
    goal.current.set(
      focus.x * follow + shift.current.x,
      focus.y * (lane ? 0.75 : 0.35) + (lane ? 0.6 : 1.8) + shift.current.y,
      distance,
    );
    camera.position.lerp(goal.current, step);
    look.current.lerp(focus.clone().add(shift.current), step);
    camera.lookAt(look.current);
    camera.updateMatrixWorld();
  });

  return null;
}

function LabelProjector({
  labels,
  frame,
  selectedId,
}: {
  labels: RefObject<Record<string, HTMLButtonElement | null>>;
  frame: Frame;
  selectedId: string | null;
}) {
  const { camera, size } = useThree();
  const point = useRef(new Vector3());

  useFrame(() => {
    const nodes = labels.current;
    if (!nodes) return;
    camera.updateMatrixWorld();
    for (const world of galaxyWorlds) {
      const node = nodes[world.id];
      const position = positions.get(world.id);
      if (!node || !position) continue;
      point.current.copy(position);
      point.current.y += (radii.get(world.id) ?? 0.5) + 0.22;
      point.current.project(camera);
      const x = (point.current.x * 0.5 + 0.5) * size.width;
      const y = (-point.current.y * 0.5 + 0.5) * size.height;
      const named = frame === "all" || inLane(frame, world.id) || world.id === selectedId;
      const visible = named && point.current.z < 1 && Math.abs(point.current.x) < 0.96 && Math.abs(point.current.y) < 0.92;
      if (node.hidden === visible) node.hidden = !visible;
      const at = `${Math.round(x)}:${Math.round(y)}`;
      if (node.dataset.at !== at) {
        node.dataset.at = at;
        node.style.transform = `translate(-50%, -100%) translate(${x}px, ${y}px)`;
      }
    }
  });

  return null;
}

export function UniverseField({
  frame,
  selectedId,
  hoveredId,
  zoom = 1,
  panX = 0,
  panY = 0,
  onHover,
  onSelect,
  onOpen,
}: {
  frame: Frame;
  selectedId: string | null;
  hoveredId: string | null;
  zoom?: number;
  panX?: number;
  panY?: number;
  onHover: (id: string | null) => void;
  onSelect: (world: GalaxyWorld) => void;
  onOpen: (world: GalaxyWorld) => void;
}) {
  const labels = useRef<Record<string, HTMLButtonElement | null>>({});
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div className="universe-stage">
      <Canvas
        camera={{ position: [0, 2.2, 18], fov: 40, near: 0.1, far: 180 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, powerPreference: "high-performance", toneMapping: ACESFilmicToneMapping }}
        onCreated={({ gl }) => {
          gl.setClearColor("#05060a");
          gl.toneMappingExposure = 1.08;
        }}
      >
        <ambientLight intensity={0.42} />
        <directionalLight position={[7, 5, 9]} intensity={2.4} color="#fff4e4" />
        <directionalLight position={[-8, -3, -4]} intensity={0.45} color="#9eb6ff" />
        <Dust />
        <Rig frame={frame} selectedId={selectedId} zoom={zoom} panX={panX} panY={panY} />
        <LabelProjector labels={labels} frame={frame} selectedId={selectedId} />
        {galaxyWorlds.map((world) => (
          <WorldBody
            key={world.id}
            world={world}
            dim={!inLane(frame, world.id)}
            selected={selectedId === world.id}
            reduced={reduced}
            onHover={onHover}
            onSelect={onSelect}
            onOpen={onOpen}
          />
        ))}
      </Canvas>
      <div className="stage-labels">
        {galaxyWorlds.map((world) => (
          <button
            key={world.id}
            type="button"
            ref={(node) => {
              labels.current[world.id] = node;
            }}
            className={selectedId === world.id || hoveredId === world.id ? "is-on" : ""}
            style={{ "--accent": world.color } as CSSProperties}
            onClick={() => onSelect(world)}
            onDoubleClick={() => onOpen(world)}
          >
            {world.label ?? world.name}
            <small>{growthOf(world.id).stage}</small>
            <span className="growth-bar" aria-hidden="true">
              <i style={{ width: `${growthOf(world.id).formed}%` }} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function PlanetGlobe({ world }: { world: GalaxyWorld }) {
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return (
    <Canvas camera={{ position: [0, 0.15, 2.6], fov: 35 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true, toneMapping: ACESFilmicToneMapping }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[2, 1.4, 3]} intensity={2.2} color="#fff4e4" />
      <WorldBody world={world} dim={false} selected centered reduced={reduced} onHover={() => {}} onSelect={() => {}} onOpen={() => {}} />
    </Canvas>
  );
}
