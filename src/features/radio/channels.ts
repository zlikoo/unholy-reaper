/** Funkkanäle des Clubs. */
export const RADIO_CHANNELS = [
  { key: "primary", label: "Primary" },
  { key: "secondary", label: "Secondary" },
  { key: "auto", label: "Auto" },
] as const;

export type RadioKey = (typeof RADIO_CHANNELS)[number]["key"];
export type RadioChannels = Record<RadioKey, string | null>;
