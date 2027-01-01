import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { formatPlaybackTime, selectedPlaylist, type PlaylistTrack } from "@/lib/universe/catalog";

function Signal({ color = "currentColor" }: { color?: string }) {
  return (
    <svg className="media-signal" viewBox="0 0 72 72" aria-hidden="true">
      <g fill="none" stroke={color} strokeWidth="8" strokeLinecap="round">
        <path d="M16 50c8-10 8-18 0-28" />
        <path d="M30 58c14-16 14-30 0-46" />
        <path d="M44 66c20-22 20-40 0-62" />
      </g>
    </svg>
  );
}

function Lockup({ tone = "ink" }: { tone?: "ink" | "paper" }) {
  return (
    <p className={`media-lockup media-lockup--${tone}`}>
      <span>fourtee2</span>
      <span className="media-name">media</span>
      <Signal />
    </p>
  );
}

type Desk = "podcasts" | "studio";

const episodes = [
  {
    id: "others-01",
    title: "Who else is here",
    detail: "EPISODE 01",
    blurb: "A closed room, and the question of who stays after everyone says they have gone.",
    src: "/media/others-01.mp3",
  },
  {
    id: "others-02",
    title: "After the noise",
    detail: "EPISODE 02",
    blurb: "Quiet is not empty. It is the room with the guests removed, and the voices that remain.",
    src: "/media/others-02.mp3",
  },
] as const;

function deskFromHash(): Desk {
  if (typeof window === "undefined") return "podcasts";
  return window.location.hash === "#studio" ? "studio" : "podcasts";
}

export function MediaWorld() {
  const [mode, setMode] = useState<Desk>("podcasts");
  const [episodeId, setEpisodeId] = useState<(typeof episodes)[number]["id"]>(episodes[0].id);
  const [track, setTrack] = useState<PlaylistTrack>(selectedPlaylist.tracks[0]);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [failed, setFailed] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const handoff = useRef(false);

  const episode = episodes.find((item) => item.id === episodeId) ?? episodes[0];
  const source = mode === "podcasts" ? episode.src : `https://cdn1.suno.ai/${track.id}.mp3`;
  const title = mode === "podcasts" ? episode.title : track.title;
  const detail = mode === "podcasts" ? `THE OTHERS IN THE ROOM / ${episode.detail}` : `4[music]2 / ${track.detail}`;

  useEffect(() => {
    setMode(deskFromHash());
    if (window.location.hash === "#studio" || window.location.hash === "#podcasts") {
      document.getElementById("media-desk")?.scrollIntoView({ block: "start" });
    }
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!playing) {
      audio.pause();
      return;
    }
    void audio.play().then(() => {
      handoff.current = false;
      setFailed(false);
    }).catch(() => {
      handoff.current = false;
      setPlaying(false);
      setFailed(true);
    });
  }, [playing, source]);

  function choose(next: Desk) {
    handoff.current = false;
    setPlaying(false);
    setTime(0);
    setFailed(false);
    setMode(next);
    const hash = next === "studio" ? "#studio" : "#podcasts";
    window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${hash}`);
    document.getElementById("media-desk")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function playEpisode(id: (typeof episodes)[number]["id"]) {
    handoff.current = true;
    setMode("podcasts");
    setEpisodeId(id);
    setTime(0);
    setFailed(false);
    setPlaying(true);
  }

  function playTrack(item: PlaylistTrack) {
    handoff.current = true;
    setMode("studio");
    setTrack(item);
    setTime(0);
    setFailed(false);
    setPlaying(true);
  }

  return (
    <main className="media-world">
      <header className="site-header">
        <Link to="/" search={{ galaxy: 1 }} className="wordmark">
          fourtee2
        </Link>
        <p className="header-note">PLANET / fourtee2media</p>
        <Link to="/" search={{ galaxy: 1 }} className="text-link">
          GALAXY
        </Link>
      </header>
      <section className="media-hero">
        <p className="media-kicker">THE MEDIA FIELD</p>
        <Lockup />
        <p className="media-lede">Podcasts and studio music. Both belong to fourtee2media. Pick a room, then press play.</p>
        <a className="enter" href="https://media.fourtee2.co" target="_blank" rel="noreferrer">media.fourtee2.co</a>
      </section>
      <section className="media-projects">
        <button type="button" className={`media-project${mode === "podcasts" ? " is-on" : ""}`} onClick={() => choose("podcasts")}>
          <small>PODCASTS</small>
          <b>The Others in the Room</b>
          <span>The house podcast. Two voices, one closed door, and whoever stays after the noise.</span>
        </button>
        <button type="button" className={`media-project${mode === "studio" ? " is-on" : ""}`} onClick={() => choose("studio")}>
          <small>STUDIO</small>
          <b>4[music]2</b>
          <span>Studio-produced music from the media field. A selected playlist, ready when the podcast is not.</span>
        </button>
      </section>
      <section className="media-desk" id="media-desk">
        <div className="media-switch" role="tablist" aria-label="What to play">
          <button type="button" role="tab" aria-selected={mode === "podcasts"} className={mode === "podcasts" ? "is-on" : ""} onClick={() => choose("podcasts")}>
            PODCASTS
          </button>
          <button type="button" role="tab" aria-selected={mode === "studio"} className={mode === "studio" ? "is-on" : ""} onClick={() => choose("studio")}>
            STUDIO MUSIC
          </button>
        </div>
        <div className="media-now">
          <p className="media-kicker">{mode === "podcasts" ? "NOW IN THE ROOM" : "NOW IN THE STUDIO"}</p>
          <h2>{title}</h2>
          <p>{detail}</p>
          <p className="media-blurb">{mode === "podcasts" ? episode.blurb : `${selectedPlaylist.title}. Studio recordings, held as a sequence you can move through.`}</p>
          <audio
            ref={audioRef}
            key={source}
            preload="none"
            src={source}
            onPlay={() => setPlaying(true)}
            onPause={() => {
              if (handoff.current) return;
              setPlaying(false);
            }}
            onLoadedMetadata={(event) => setDuration(event.currentTarget.duration)}
            onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
            onEnded={() => {
              if (mode === "studio") {
                const index = selectedPlaylist.tracks.findIndex((item) => item.id === track.id);
                const next = selectedPlaylist.tracks[index + 1];
                if (next) {
                  handoff.current = true;
                  setTrack(next);
                  setTime(0);
                  setFailed(false);
                  return;
                }
              }
              if (mode === "podcasts") {
                const index = episodes.findIndex((item) => item.id === episode.id);
                const next = episodes[index + 1];
                if (next) {
                  handoff.current = true;
                  setEpisodeId(next.id);
                  setTime(0);
                  setFailed(false);
                  return;
                }
              }
              setPlaying(false);
            }}
            onError={() => setFailed(true)}
          />
          <div className="media-transport">
            <button type="button" className="media-play" onClick={() => setPlaying((value) => !value)}>
              {playing ? "PAUSE" : "PLAY"}
            </button>
            <label className="media-scrub">
              <span>{formatPlaybackTime(time)}</span>
              <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={Math.min(time, duration || 1)}
                aria-label={`Seek ${title}`}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  if (audioRef.current) audioRef.current.currentTime = next;
                  setTime(next);
                }}
              />
              <span>{formatPlaybackTime(duration)}</span>
            </label>
          </div>
          {failed ? <p className="media-kicker">THIS SIGNAL IS NOT AVAILABLE RIGHT NOW.</p> : null}
        </div>
        <div className="media-queue" role="listbox" aria-label={mode === "podcasts" ? "Podcast episodes" : "Studio playlist"}>
          {mode === "podcasts"
            ? episodes.map((item) => (
                <button key={item.id} type="button" role="option" aria-selected={item.id === episode.id} className={item.id === episode.id ? "is-on" : ""} onClick={() => playEpisode(item.id)}>
                  <small>{item.detail}</small>
                  <b>{item.title}</b>
                  <span>{item.blurb}</span>
                </button>
              ))
            : selectedPlaylist.tracks.map((item, index) => (
                <button key={item.id} type="button" role="option" aria-selected={item.id === track.id} className={item.id === track.id ? "is-on" : ""} onClick={() => playTrack(item)}>
                  <small>{String(index + 1).padStart(2, "0")}</small>
                  <b>{item.title}</b>
                  <span>{item.detail}</span>
                </button>
              ))}
        </div>
      </section>
      <footer className="site-footer">
        <p>END OF MEDIA FIELD</p>
        <Link to="/worlds/$slug" params={{ slug: "fourtee2" }}>
          BACK TO THE CONSTELLATION
        </Link>
      </footer>
    </main>
  );
}
