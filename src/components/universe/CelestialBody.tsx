import type { CSSProperties } from "react";
import type { GalaxyWorld } from "@/lib/universe/catalog";

const rings = new Set(["music", "sinorgy-models"]);

export function CelestialBody({ world }: { world: GalaxyWorld }) {
  return (
    <span className={`planet-stage planet-stage--${world.type}${rings.has(world.id) ? " has-ring" : ""}`}>
      <span className="planet-glow" />
      {rings.has(world.id) ? <span className="planet-ring" /> : null}
      <span className="planet-body">
        <img
          className="planet-surface"
          src={`/universe/${world.id}.jpg?v=4k`}
          alt=""
          width={3840}
          height={3840}
          draggable={false}
          style={{ "--spin": `${26 + (world.id.length % 8) * 5}s` } as CSSProperties}
        />
        <span className="planet-shade" />
      </span>
      <span className="planet-air" />
    </span>
  );
}