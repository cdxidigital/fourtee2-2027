import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { findWorld, galaxyRelationships, isWordmark, worldByName, worldMaterials, worldSystems, type GalaxyWorld } from "@/lib/universe/catalog";
import { growthOf } from "@/lib/universe/growth";
import { PlanetGlobe } from "@/components/universe/UniverseField";
import { MediaWorld } from "@/components/universe/MediaWorld";
import { FleshvuBrowser } from "@/components/universe/Fleshvu";
import { getAtmosphereProfile, readWorldSignal, type WorldSignalSnapshot } from "@/lib/universe/atmosphere";

function RelatedWorld({ world }: { world: GalaxyWorld }) {
  const className = isWordmark(world.name) ? "wordmark" : undefined;
  if (world.url.startsWith("http")) {
    return <a href={world.url} className={className} target="_blank" rel="noreferrer">{world.name}</a>;
  }
  if (world.id === "music" || world.id === "others") {
    return (
      <Link to="/worlds/$slug" params={{ slug: "fourtee2media" }} hash={world.id === "music" ? "studio" : "podcasts"} className={className}>
        {world.name}
      </Link>
    );
  }
  if (world.url === "/music") return <Link to="/music" className={className}>{world.name}</Link>;
  if (world.url === "/you") return <Link to="/you" className={className}>{world.name}</Link>;
  return (
    <Link to="/worlds/$slug" params={{ slug: world.id }} className={className}>
      {world.name}
    </Link>
  );
}

export function WorldView({ slug }: { slug: string }) {
  const world = findWorld(slug);
  const material = world ? worldMaterials[world.id] : undefined;
  const systems = world ? worldSystems[world.id] ?? [] : [];
  const [active, setActive] = useState<string | null>(null);
  const [signal, setSignal] = useState<WorldSignalSnapshot | null>(null);

  useEffect(() => {
    setSignal(readWorldSignal());
    const refresh = () => setSignal(readWorldSignal());
    window.addEventListener("fourtee2:world-signal", refresh);
    return () => window.removeEventListener("fourtee2:world-signal", refresh);
  }, []);

  const atmosphere = useMemo(
    () => (signal ? getAtmosphereProfile(signal.vibe, signal.isDay) : getAtmosphereProfile("night", false)),
    [signal],
  );

  if (!world || !material) {
    return (
      <main className="missing">
        <p className="eyebrow">WORLD SIGNAL NOT FOUND</p>
        <Link to="/" search={{ galaxy: 1 }} className="enter">
          RETURN TO GALAXY
        </Link>
      </main>
    );
  }

  if (world.id === "fourtee2media") return <MediaWorld />;
  if (world.id === "fleshvu") return <FleshvuBrowser />;

  const links = galaxyRelationships.filter((link) => link.source === world.id || link.target === world.id);
  const style = {
    "--accent": world.color,
    "--signal-sky": atmosphere.sky,
    "--signal-glow": atmosphere.glow,
  } as CSSProperties;

  return (
    <main className="world" style={style}>
      <header className="site-header">
        <Link to="/" search={{ galaxy: 1 }} className="wordmark">
          fourtee2
        </Link>
        <p className="header-note">
          {world.type.toUpperCase()} / {world.name}
        </p>
        <Link to="/" search={{ galaxy: 1 }} className="text-link">
          GALAXY
        </Link>
      </header>
      <section className="world-hero">
        <div className="world-orb">
          <PlanetGlobe world={world} />
        </div>
        <div>
          <p className="eyebrow">
            {world.type.toUpperCase()} / {growthOf(world.id).stage} / {growthOf(world.id).formed}%
          </p>
          <h1 className={isWordmark(world.name) ? "wordmark" : undefined}>{world.name}</h1>
          <blockquote>{material.observation}</blockquote>
          <p>{material.fieldNote}</p>
          <p className="eyebrow">{signal ? `${signal.location} / ${signal.vibe.toUpperCase()}` : "ORIGIN / NIGHT ORBIT"}</p>
          {world.url.startsWith("http") ? (
            <a className="enter" href={world.url} target="_blank" rel="noreferrer">OPEN LIVE FIELD</a>
          ) : world.id === "music" || world.id === "others" ? (
            <Link to="/worlds/$slug" params={{ slug: "fourtee2media" }} hash={world.id === "music" ? "studio" : "podcasts"} className="enter">
              OPEN LIVE FIELD
            </Link>
          ) : world.url !== `/worlds/${world.id}` ? (
            <Link to={world.url === "/music" ? "/music" : "/you"} className="enter">
              OPEN LIVE FIELD
            </Link>
          ) : null}
        </div>
      </section>
      <section className="systems">
        <div className="section-head">
          <p className="eyebrow">CHANGE</p>
          <span>SINCE {growthOf(world.id).since}</span>
        </div>
        <p>{growthOf(world.id).now}</p>
        <div className="growth-bar" aria-hidden="true">
          <i style={{ width: `${growthOf(world.id).formed}%` }} />
        </div>
        <ul className="growth-log">
          {growthOf(world.id).marks.map((mark) => (
            <li key={mark.when}>
              <b>{mark.when}</b>
              <span>{mark.change}</span>
            </li>
          ))}
        </ul>
      </section>
      <section className="systems">
        <div className="section-head">
          <p className="eyebrow">SYSTEMS</p>
          <span>{systems.length} MODULES</span>
        </div>
        <div className="system-grid">
          {systems.map((system, index) => (
            <article key={system.id} className={active === system.id ? "is-active" : ""}>
              <span className="eyebrow">{String(index + 1).padStart(2, "0")}</span>
              <h2>{system.title}</h2>
              <p>{system.description}</p>
              <button type="button" onClick={() => setActive(active === system.id ? null : system.id)} aria-expanded={active === system.id}>
                {system.actionLabel}
              </button>
              {active === system.id && <p className="system-detail">{system.detail}</p>}
            </article>
          ))}
        </div>
        <div className="nodes">
          {world.children.map((child) => {
            const match = worldByName(child);
            if (!match) return <span key={child}>{child}</span>;
            return <RelatedWorld key={child} world={match} />;
          })}
        </div>
      </section>
      <section className="relations">
        <p className="eyebrow">RELATIONSHIPS</p>
        {links.length ? (
          links.map((link) => {
            const otherId = link.source === world.id ? link.target : link.source;
            const other = findWorld(otherId);
            return (
              <p key={`${link.source}-${link.target}`}>
                {other ? <RelatedWorld world={other} /> : <span>{otherId}</span>}
                <b>{link.relationshipType}</b>
              </p>
            );
          })
        ) : (
          <p>NO EXTERNAL PATHS LOCKED</p>
        )}
      </section>
      <footer className="site-footer">
        <p>END OF WORLD VIEW</p>
        <Link to="/" search={{ galaxy: 1 }} className="wordmark">
          fourtee2
        </Link>
      </footer>
    </main>
  );
}
