import { useEffect, useRef, useState } from "react";
import { journeys, type JourneyId } from "@/lib/universe/catalog";
import { readWorldSignal } from "@/lib/universe/atmosphere";
import { readTraveller, saveTraveller } from "@/lib/universe/traveller";

const lanes = [
  { id: "cluster" as const, index: "01" },
  { id: "family" as const, index: "02" },
  { id: "void" as const, index: "03" },
];

const titles: { id: string; journey: JourneyId; name: string; line: string }[] = [
  { id: "fourtee2", journey: "family", name: "fourtee2", line: "The constellation" },
  { id: "cdxi", journey: "cluster", name: "cdxi", line: "Client practice" },
  { id: "fourtee2media", journey: "family", name: "media", line: "Picture, music, podcasts" },
  { id: "travel", journey: "family", name: "travel", line: "Travel intelligence" },
  { id: "cinevo", journey: "family", name: "cinevo", line: "Private library" },
  { id: "music", journey: "family", name: "4[music]2", line: "Studio music" },
  { id: "others", journey: "family", name: "Podcasts", line: "The Others in the Room" },
  { id: "fleshsesh", journey: "void", name: "fleshsesh", line: "Culture and new worlds" },
  { id: "fleshvu", journey: "void", name: "fleshvu", line: "Browser" },
  { id: "fourtee2digital", journey: "family", name: "digital", line: "Product and systems" },
];

export function LiveHero({ onEnter }: { onEnter: (journey?: JourneyId) => void }) {
  const stage = useRef<HTMLElement>(null);
  const [ticket, setTicket] = useState<JourneyId | "map" | null>(null);
  const [launch, setLaunch] = useState<JourneyId | "map" | null>(null);
  const [name, setName] = useState("");
  const [from, setFrom] = useState("");
  const chosen = journeys.find((item) => item.id === (launch ?? ticket));

  useEffect(() => {
    const saved = readTraveller();
    const signal = readWorldSignal();
    if (saved) {
      setName(saved.name);
      setFrom(saved.from || signal?.location || "");
    } else if (signal?.location) {
      setFrom(signal.location);
    }
  }, []);

  useEffect(() => {
    const node = stage.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let frame = 0;
    const onMove = (event: PointerEvent) => {
      const rect = node.getBoundingClientRect();
      tx = (event.clientX - rect.left) / rect.width - 0.5;
      ty = (event.clientY - rect.top) / rect.height - 0.5;
    };
    const tick = () => {
      x += (tx - x) * 0.055;
      y += (ty - y) * 0.055;
      node.style.setProperty("--mx", x.toFixed(4));
      node.style.setProperty("--my", y.toFixed(4));
      frame = requestAnimationFrame(tick);
    };
    node.addEventListener("pointermove", onMove);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      node.removeEventListener("pointermove", onMove);
    };
  }, []);

  function begin(id?: JourneyId) {
    if (launch || ticket) return;
    setTicket(id ?? "map");
  }

  function board() {
    const traveller = name.trim();
    if (!traveller || launch || !ticket) return;
    saveTraveller({ name: traveller, from: from.trim() });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const next = ticket === "map" ? undefined : ticket;
    setLaunch(ticket);
    window.setTimeout(() => onEnter(next), calm ? 0 : 1200);
  }

  return (
    <>
      <section ref={stage} className={`gate${launch ? " is-leaving" : ""}`} aria-labelledby="hero-title">
        <div className="gate-depth" aria-hidden="true">
          <div className="gate-sky" />
          <svg className="gate-vectors" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
            <g fill="none" stroke="currentColor" strokeWidth="1.1">
              <path d="M90 640 L250 150 L410 640" />
              <path d="M250 150 L560 390" />
              <path d="M410 640 L760 210" />
              <path d="M760 210 L1040 120 L1160 390 L900 560 Z" />
              <path d="M560 390 L900 560" />
              <path d="M560 390 L760 210" />
            </g>
            <g fill="currentColor">
              <circle cx="250" cy="150" r="3.2" />
              <circle cx="410" cy="640" r="2.4" />
              <circle cx="560" cy="390" r="2.6" />
              <circle cx="760" cy="210" r="3" />
              <circle cx="1040" cy="120" r="2.2" />
              <circle cx="900" cy="560" r="2.4" />
            </g>
          </svg>
        </div>
        <div className="gate-copy">
          <p className="eyebrow">A UNIVERSE</p>
          <h1 id="hero-title" className="wordmark">fourtee2</h1>
          <p className="gate-lead">The cluster holds the work of others. The constellation holds the brands of fourtee2. The void is where new worlds are still being made.</p>
        </div>
        <div className="gate-lanes" role="group" aria-label="Destinations">
          {lanes.map((lane) => {
            const journey = journeys.find((item) => item.id === lane.id);
            if (!journey) return null;
            return (
              <button key={lane.id} type="button" onClick={() => begin(lane.id)} disabled={Boolean(launch || ticket)}>
                <span>{lane.index}</span>
                <b>{journey.title}</b>
                <em>{journey.line}</em>
              </button>
            );
          })}
        </div>
        <button type="button" className="gate-ship" onClick={() => begin()} disabled={Boolean(launch || ticket)}>
          <img src="/universe/start.png?v=rear" alt="" />
          <span>ENTER THE UNIVERSE</span>
        </button>
        {ticket && !launch ? (
          <form
            className="boarding"
            onSubmit={(event) => {
              event.preventDefault();
              board();
            }}
          >
            <p className="eyebrow">BOARDING</p>
            <h2>The shuttle</h2>
            <p className="boarding-dest">{chosen ? chosen.title : "THE UNIVERSE"}</p>
            <label>
              Traveller
              <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Your name" autoComplete="name" required />
            </label>
            <label>
              From
              <input value={from} onChange={(event) => setFrom(event.target.value)} placeholder="Where you leave from" autoComplete="address-level2" />
            </label>
            <p className="boarding-to">
              <span>To</span>
              <b>{chosen ? chosen.line : "The whole field, from the shuttle."}</b>
            </p>
            <div className="boarding-actions">
              <button type="button" onClick={() => setTicket(null)}>Stay</button>
              <button type="submit" disabled={!name.trim()}>Board</button>
            </div>
          </form>
        ) : null}
        {launch ? (
          <div className="lift" role="status">
            <div className="lift-warp" aria-hidden="true">
              {Array.from({ length: 18 }, (_, index) => (
                <i key={index} style={{ left: `${3 + index * 5.4}%`, animationDelay: `${(index % 5) * 0.08}s` }} />
              ))}
            </div>
            <div className="lift-copy">
              <p className="eyebrow">DEPARTING</p>
              <h2>{name.trim()}</h2>
              <p>
                {(from.trim() || "Origin")} → {chosen ? chosen.title : "THE UNIVERSE"}
              </p>
            </div>
          </div>
        ) : null}
      </section>
      <section className="shelf" aria-label="The brands">
        <p className="eyebrow">THE BRANDS</p>
        <p className="shelf-lead">Each name opens in the field. The further it sits, the deeper the flight.</p>
        <div className="shelf-row">
          {titles.map((title) => (
            <button key={title.id} type="button" className="shelf-card" onClick={() => begin(title.journey)} disabled={Boolean(launch || ticket)}>
              <img src={`/universe/${title.id}.jpg`} alt="" width={640} height={360} />
              <span>
                <b className={title.name === "fourtee2" ? "wordmark" : undefined}>{title.name}</b>
                <small>{title.line}</small>
              </span>
            </button>
          ))}
        </div>
      </section>
    </>
  );
}
