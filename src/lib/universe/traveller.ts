export type Traveller = {
  name: string;
  from: string;
};

const KEY = "fourtee2-traveller";

export function readTraveller(): Traveller | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Traveller>;
    if (!parsed.name?.trim()) return null;
    return { name: parsed.name.trim(), from: parsed.from?.trim() ?? "" };
  } catch {
    return null;
  }
}

export function saveTraveller(traveller: Traveller) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(traveller));
  } catch {
    /* private browsing */
  }
}
