export type Side = "A" | "B";
export interface Pos { id: number; label: string; short: string; x: number; y: number }
export interface Format { n: number; label: string; pos: Pos[] }

// Coordinates are for Team A (bottom half). Team B is mirrored. Add a format by adding one entry here.
export const FORMATS = {
  "3v3": { n: 3, label: "3 vs 3", pos: [
    { id: 1, label: "Left Front", short: "LF", x: 95, y: 297 },
    { id: 2, label: "Right Front", short: "RF", x: 265, y: 297 },
    { id: 3, label: "Back", short: "B", x: 180, y: 410 },
  ] },
  "4v4": { n: 4, label: "4 vs 4", pos: [
    { id: 1, label: "Left Front", short: "LF", x: 95, y: 297 },
    { id: 2, label: "Right Front", short: "RF", x: 265, y: 297 },
    { id: 3, label: "Left Back", short: "LB", x: 95, y: 410 },
    { id: 4, label: "Right Back", short: "RB", x: 265, y: 410 },
  ] },
  "6v6": { n: 6, label: "6 vs 6", pos: [
    { id: 4, label: "Left Front", short: "4", x: 70, y: 297 },
    { id: 3, label: "Middle Front", short: "3", x: 180, y: 297 },
    { id: 2, label: "Right Front", short: "2", x: 290, y: 297 },
    { id: 5, label: "Left Back", short: "5", x: 70, y: 410 },
    { id: 6, label: "Middle Back", short: "6", x: 180, y: 410 },
    { id: 1, label: "Right Back", short: "1", x: 290, y: 410 },
  ] },
} satisfies Record<string, Format>;

export type FormatId = keyof typeof FORMATS;
export const FORMAT_IDS = Object.keys(FORMATS) as FormatId[];
