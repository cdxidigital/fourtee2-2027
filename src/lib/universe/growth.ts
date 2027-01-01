export type GrowthStage = "SPARK" | "FORMING" | "BUILDING" | "LIVE" | "ESTABLISHED";

export type GrowthMark = {
  when: string;
  change: string;
};

export type WorldGrowth = {
  stage: GrowthStage;
  formed: number;
  since: string;
  now: string;
  marks: GrowthMark[];
};

const growth: Record<string, WorldGrowth> = {
  fourtee2: {
    stage: "ESTABLISHED",
    formed: 94,
    since: "2026-03",
    now: "The vecta universe is the house. New work leaves from here, and the body holds.",
    marks: [
      { when: "2026-06", change: "The brands gathered into one field." },
      { when: "2026-10", change: "Media and digital took their own addresses." },
      { when: "2026-12", change: "The universe took the name vecta." },
    ],
  },
  cdxi: {
    stage: "ESTABLISHED",
    formed: 88,
    since: "2026-04",
    now: "The practice is live. Client work still arrives, and the star stays off the constellation.",
    marks: [
      { when: "2026-05", change: "Client work separated from the house brands." },
      { when: "2026-09", change: "Origin Atlas joined the roster." },
      { when: "2026-12", change: "The cluster holds the outside work." },
    ],
  },
  corporate: {
    stage: "LIVE",
    formed: 80,
    since: "2026-06",
    now: "The roster is active. Each engagement still belongs to the client.",
    marks: [
      { when: "2026-07", change: "The client roster opened." },
      { when: "2026-11", change: "Delivery moved from brief to handover." },
    ],
  },
  outside: {
    stage: "LIVE",
    formed: 74,
    since: "2026-07",
    now: "Independent work has a place. It does not wear the vecta name.",
    marks: [
      { when: "2026-08", change: "Outside projects were recorded apart from the brands." },
      { when: "2026-12", change: "The boundary with the constellation was named." },
    ],
  },
  travel: {
    stage: "LIVE",
    formed: 86,
    since: "2026-06",
    now: "Routes are live. The field is still adding destinations.",
    marks: [
      { when: "2026-07", change: "Route intelligence opened." },
      { when: "2026-11", change: "The field moved to travel.fourtee2.co." },
      { when: "2026-12", change: "Still growing the places it can resolve." },
    ],
  },
  fourtee2media: {
    stage: "LIVE",
    formed: 84,
    since: "2026-08",
    now: "The signal is on. Podcasts, studio music and cinevo sit in one field.",
    marks: [
      { when: "2026-09", change: "Podcasts and 4[music]2 came under media." },
      { when: "2026-11", change: "Cinevo moved here from digital." },
      { when: "2026-12", change: "The field took media.fourtee2.co." },
    ],
  },
  music: {
    stage: "BUILDING",
    formed: 62,
    since: "2026-09",
    now: "Studio music plays from the media field. The catalogue is still short.",
    marks: [
      { when: "2026-09", change: "The studio room opened inside media." },
      { when: "2026-12", change: "A first run of tracks is playable." },
    ],
  },
  others: {
    stage: "BUILDING",
    formed: 58,
    since: "2026-09",
    now: "The Others in the Room has a room. Episodes are still arriving.",
    marks: [
      { when: "2026-09", change: "The podcast took its place under media." },
      { when: "2026-12", change: "The room can be played from the media field." },
    ],
  },
  you: {
    stage: "FORMING",
    formed: 41,
    since: "2026-08",
    now: "Ritual and care have a name. The daily practice is not finished.",
    marks: [
      { when: "2026-08", change: "4[you]2 was named as the personal field." },
      { when: "2026-12", change: "Protocols exist. The habit does not yet." },
    ],
  },
  fourtee2digital: {
    stage: "LIVE",
    formed: 82,
    since: "2026-07",
    now: "Systems are in use. Labs still reports here, and is younger than the field.",
    marks: [
      { when: "2026-08", change: "Product work gathered under digital." },
      { when: "2026-11", change: "Labs was placed beneath the field." },
      { when: "2026-12", change: "The field took digital.fourtee2.co." },
    ],
  },
  cinevo: {
    stage: "BUILDING",
    formed: 54,
    since: "2026-09",
    now: "The library has an address. The shelves are not full.",
    marks: [
      { when: "2026-09", change: "Cinevo began as a private library." },
      { when: "2026-11", change: "It left digital and joined media." },
      { when: "2026-12", change: "cinevo.fourtee2.digital is the door." },
    ],
  },
  fourtee2labs: {
    stage: "SPARK",
    formed: 28,
    since: "2026-10",
    now: "Questions, not products. The body is still mostly atmosphere.",
    marks: [
      { when: "2026-10", change: "Labs opened as a research field." },
      { when: "2026-12", change: "It sits under digital, and has not shipped." },
    ],
  },
  "origin-atlas": {
    stage: "SPARK",
    formed: 24,
    since: "2026-09",
    now: "A client map, barely formed. It belongs to the cluster, not the house.",
    marks: [
      { when: "2026-09", change: "Origin Atlas was commissioned." },
      { when: "2026-12", change: "It reports through corporate clients." },
    ],
  },
  fleshsesh: {
    stage: "LIVE",
    formed: 76,
    since: "2026-05",
    now: "A world, not a brand of the constellation. The void has a centre.",
    marks: [
      { when: "2026-06", change: "Fleshsesh took the void." },
      { when: "2026-10", change: "Academy, meat and sinorgy gathered around it." },
      { when: "2026-12", change: "Fleshvu joined the same world." },
    ],
  },
  academy: {
    stage: "BUILDING",
    formed: 66,
    since: "2026-07",
    now: "Study is underway. The curriculum is still being written in sessions.",
    marks: [
      { when: "2026-07", change: "The academy opened under fleshsesh." },
      { when: "2026-12", change: "Sessions run. Enrolment is still narrow." },
    ],
  },
  meat: {
    stage: "BUILDING",
    formed: 47,
    since: "2026-08",
    now: "The app has a loop. It is not a finished product.",
    marks: [
      { when: "2026-08", change: "Training became an app, not a notebook." },
      { when: "2026-12", change: "The core loop is sessions. The rest is unfinished." },
    ],
  },
  "sinorgy-models": {
    stage: "FORMING",
    formed: 36,
    since: "2026-09",
    now: "Talent and image have a name in the void. The roster is thin.",
    marks: [
      { when: "2026-09", change: "Sinorgy was placed with fleshsesh." },
      { when: "2026-12", change: "Still a presence, not a full practice." },
    ],
  },
  fleshvu: {
    stage: "FORMING",
    formed: 33,
    since: "2026-11",
    now: "A browser for the void. The window opens. Most of the web does not.",
    marks: [
      { when: "2026-11", change: "Fleshvu was added to the void." },
      { when: "2026-12", change: "It can hold a world. It is not a public browser." },
    ],
  },
};

const fallback: WorldGrowth = {
  stage: "FORMING",
  formed: 40,
  since: "2026",
  now: "This body is still taking shape.",
  marks: [],
};

export function growthOf(id: string) {
  return growth[id] ?? fallback;
}
