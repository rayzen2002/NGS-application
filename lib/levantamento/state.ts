export const US_STATES = [
  "AL", "AK", "AZ", "AR", "CA", "CO", "CT", "DE", "FL", "GA",
  "HI", "ID", "IL", "IN", "IA", "KS", "KY", "LA", "ME", "MD",
  "MA", "MI", "MN", "MS", "MO", "MT", "NE", "NV", "NH", "NJ",
  "NM", "NY", "NC", "ND", "OH", "OK", "OR", "PA", "RI", "SC",
  "SD", "TN", "TX", "UT", "VT", "VA", "WA", "WV", "WI", "WY", "DC",
] as const;

export type USState = (typeof US_STATES)[number];

const VALID_STATES = new Set<string>(US_STATES);

/** Extracts only an isolated two-letter state token at the end of the title. */
export function extractStateFromTrelloTitle(title: string): USState | null {
  const normalized = title.trim().toUpperCase();
  if (!normalized) return null;

  // The preceding character cannot be a letter, so endings such as "SOMA"
  // are never interpreted as MA. The match is anchored to the title's end.
  const finalTokenMatch = normalized.match(/(?:^|[^A-Z])([A-Z]{2})$/);
  if (!finalTokenMatch || !VALID_STATES.has(finalTokenMatch[1])) return null;

  // Avoid the known false positive from labels such as "USER ID".
  if (finalTokenMatch[1] === "ID" && /(?:USER|MEMBER)\s+ID\s*$/.test(normalized)) return null;
  return finalTokenMatch[1] as USState;
}

export function getStateCandidate(title: string): string | null {
  const normalized = title.trim().toUpperCase();
  const ending = normalized.match(/(?:^|[^A-Z])([A-Z]{2})$/);
  return ending?.[1] ?? null;
}

export function isValidUSState(value: string): value is USState {
  return VALID_STATES.has(value.toUpperCase());
}
