import { useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { fieldTitle, findWorld, searchWorlds, worldField, worldMaterials } from "@/lib/universe/catalog";

const homeTabs = ["fleshsesh", "academy", "meat", "sinorgy-models"];

export function FleshvuBrowser() {
  const [tabs, setTabs] = useState(homeTabs);
  const [active, setActive] = useState("fleshsesh");
  const [query, setQuery] = useState("fleshsesh");
  const [miss, setMiss] = useState(false);
  const world = findWorld(active);
  const material = world ? worldMaterials[world.id] : undefined;
  const suggestions = useMemo(() => (query.trim() ? searchWorlds(query).slice(0, 5) : []), [query]);

  function open(id: string) {
    const next = findWorld(id);
    if (!next) return;
    setTabs((current) => (current.includes(id) ? current : [...current, id].slice(-6)));
    setActive(id);
    setQuery(next.label ?? next.name);
    setMiss(false);
  }

  function go(event: FormEvent) {
    event.preventDefault();
    const hit = searchWorlds(query)[0];
    if (!hit) {
      setMiss(true);
      return;
    }
    open(hit.id);
  }

  return (
    <main className="fleshvu">
      <header className="site-header">
        <Link to="/" search={{ galaxy: 1 }} className="wordmark">
          fourtee2
        </Link>
        <p className="header-note">WORLD / fleshvu browser</p>
        <Link to="/" search={{ galaxy: 1 }} className="text-link">
          GALAXY
        </Link>
      </header>
      <section className="fleshvu-hero">
        <p className="eyebrow">IN THE VOID / FLESHSESH</p>
        <h1>fleshvu</h1>
        <p>A browser for the worlds that sit out here. Open a tab, or type a name the house already knows.</p>
      </section>
      <section className="fleshvu-frame" aria-label="Fleshvu browser">
        <div className="fleshvu-tabs" role="tablist">
          {tabs.map((id) => {
            const tab = findWorld(id);
            if (!tab) return null;
            return (
              <button key={id} type="button" role="tab" aria-selected={id === active} className={id === active ? "is-on" : ""} onClick={() => open(id)}>
                {tab.label ?? tab.name}
              </button>
            );
          })}
        </div>
        <form className="fleshvu-bar" onSubmit={go}>
          <label>
            <span>ADDRESS</span>
            <input value={query} onChange={(event) => { setQuery(event.target.value); setMiss(false); }} placeholder="Name a world" autoComplete="off" />
          </label>
          <button type="submit">GO</button>
        </form>
        {query.trim() && suggestions.length > 0 && suggestions[0]?.id !== active ? (
          <div className="fleshvu-suggest">
            {suggestions.map((item) => (
              <button key={item.id} type="button" onClick={() => open(item.id)}>
                {item.name}
              </button>
            ))}
          </div>
        ) : null}
        <article className="fleshvu-page">
          {world && material ? (
            <>
              <p className="eyebrow">{fieldTitle[worldField(world.id)]} / {world.status}</p>
              <h2>{world.name}</h2>
              <p>{world.description}</p>
              <blockquote>{material.observation}</blockquote>
              {world.url.startsWith("http") ? (
                <a className="enter" href={world.url} target="_blank" rel="noreferrer">OPEN LIVE FIELD</a>
              ) : world.id === "music" || world.id === "others" ? (
                <Link className="enter" to="/worlds/$slug" params={{ slug: "fourtee2media" }} hash={world.id === "music" ? "studio" : "podcasts"}>OPEN LIVE FIELD</Link>
              ) : world.url === "/you" ? (
                <Link className="enter" to="/you">OPEN LIVE FIELD</Link>
              ) : (
                <Link className="enter" to="/worlds/$slug" params={{ slug: world.id }}>OPEN LIVE FIELD</Link>
              )}
            </>
          ) : (
            <p>THIS TAB HAS GONE DARK.</p>
          )}
          {miss ? <p className="eyebrow">NO WORLD AT THAT ADDRESS.</p> : null}
        </article>
      </section>
      <footer className="site-footer">
        <p>END OF BROWSER</p>
        <Link to="/worlds/$slug" params={{ slug: "fleshsesh" }}>BACK TO FLESHSESH</Link>
      </footer>
    </main>
  );
}
