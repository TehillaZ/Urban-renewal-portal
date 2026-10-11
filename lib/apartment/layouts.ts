import type { ApartmentStyle } from "@/lib/apartment/styles";
import type { ApartmentOpening, ApartmentRoom } from "@/lib/mock/data";

// The standard apartment types (apartment_types): four genuinely different plans, each with its own default style.
// Plan meters: x = width, z = depth (z = 0 is the front façade; outdoor space in front has negative z).
// `line` of an opening is the wall's z (horizontal) or x (vertical); `center`/`width` run along that wall.
// Fixed ids so the seed and the migration can link apartments and completed projects to them.

export type ApartmentLayout = {
  id: string;
  name: string;
  defaultStyle: ApartmentStyle;
  rooms: ApartmentRoom[];
  openings: ApartmentOpening[];
};

/** 3 rooms around a central corridor, with a side balcony off the living room. */
const compactCorridor: ApartmentLayout = {
  id: "00000000-0000-4000-8000-000000000401",
  name: "3 חדרים — מסדרון מרכזי ומרפסת צד",
  defaultStyle: "scandi",
  rooms: [
    { id: "living", type: "living", name: "סלון", size: 25, layout: { x: 0, z: 0, w: 5.5, d: 4.5 } },
    { id: "kitchen", type: "kitchen", name: "מטבח", size: 16, layout: { x: 5.5, z: 0, w: 3.5, d: 4.5 } },
    { id: "hall", type: "hall", name: "מסדרון", size: 11, layout: { x: 0, z: 4.5, w: 9, d: 1.2 } },
    { id: "master", type: "bedroom", name: "חדר שינה ראשי", size: 13, layout: { x: 0, z: 5.7, w: 3.8, d: 3.5 } },
    { id: "bath", type: "bathroom", name: "חדר רחצה", size: 6, layout: { x: 3.8, z: 5.7, w: 1.8, d: 3.5 } },
    { id: "mamad", type: "mamad", name: "ממ״ד", size: 12, layout: { x: 5.6, z: 5.7, w: 3.4, d: 3.5 } },
    { id: "balcony", type: "balcony", name: "מרפסת צד", size: 10, layout: { x: -2.2, z: 0, w: 2.2, d: 4.5 }, outdoor: true },
  ],
  openings: [
    { type: "entrance", orientation: "vertical", line: 9, center: 5.1, width: 1 },
    { type: "opening", orientation: "vertical", line: 5.5, center: 2.25, width: 2.6 },
    { type: "opening", orientation: "horizontal", line: 4.5, center: 2.75, width: 2.4 },
    { type: "opening", orientation: "horizontal", line: 4.5, center: 7.25, width: 1.4 },
    { type: "door", orientation: "horizontal", line: 5.7, center: 2, width: 0.9 },
    { type: "door", orientation: "horizontal", line: 5.7, center: 4.7, width: 0.8 },
    { type: "door", orientation: "horizontal", line: 5.7, center: 7.3, width: 0.9 },
    { type: "slider", orientation: "vertical", line: 0, center: 2.25, width: 2.4 },
    { type: "window", orientation: "horizontal", line: 0, center: 2.75, width: 2.2 },
    { type: "window", orientation: "horizontal", line: 0, center: 7.25, width: 1.4 },
    { type: "window", orientation: "vertical", line: 9, center: 2.25, width: 1.2 },
    { type: "window", orientation: "vertical", line: 0, center: 7.4, width: 1.2 },
    { type: "window", orientation: "horizontal", line: 9.2, center: 1.9, width: 1.6 },
    { type: "window", orientation: "horizontal", line: 9.2, center: 4.7, width: 0.6 },
    { type: "window", orientation: "horizontal", line: 9.2, center: 7.3, width: 1 },
  ],
};

/** 4 rooms in an L: living row in front, a bedroom wing behind it, and a balcony in the inner corner. */
const lShape: ApartmentLayout = {
  id: "00000000-0000-4000-8000-000000000402",
  name: "4 חדרים — צורת L עם מרפסת פינתית",
  defaultStyle: "warm",
  rooms: [
    { id: "living", type: "living", name: "סלון ופינת אוכל", size: 29, layout: { x: 0, z: 0, w: 6.5, d: 4.5 } },
    { id: "kitchen", type: "kitchen", name: "מטבח", size: 16, layout: { x: 6.5, z: 0, w: 3.5, d: 4.5 } },
    { id: "hall", type: "hall", name: "מסדרון", size: 7, layout: { x: 3.6, z: 4.5, w: 1.2, d: 6.2 } },
    { id: "master", type: "bedroom", name: "חדר שינה ראשי", size: 15, layout: { x: 0, z: 4.5, w: 3.6, d: 4.2 } },
    { id: "bath", type: "bathroom", name: "חדר רחצה", size: 7, layout: { x: 0, z: 8.7, w: 3.6, d: 2 } },
    { id: "bedroom", type: "bedroom", name: "חדר שינה", size: 11, layout: { x: 4.8, z: 4.5, w: 3.2, d: 3.5 } },
    { id: "mamad", type: "mamad", name: "ממ״ד", size: 8, layout: { x: 4.8, z: 8, w: 3, d: 2.7 } },
    { id: "balcony", type: "balcony", name: "מרפסת פינתית", size: 9, layout: { x: 8, z: 4.5, w: 3, d: 3 }, outdoor: true },
  ],
  openings: [
    { type: "entrance", orientation: "horizontal", line: 10.7, center: 4.2, width: 1 },
    { type: "opening", orientation: "horizontal", line: 4.5, center: 4.2, width: 1.1 },
    { type: "opening", orientation: "vertical", line: 6.5, center: 2.25, width: 2.4 },
    { type: "door", orientation: "vertical", line: 3.6, center: 6.6, width: 0.9 },
    { type: "door", orientation: "vertical", line: 3.6, center: 9.7, width: 0.8 },
    { type: "door", orientation: "vertical", line: 4.8, center: 6.2, width: 0.9 },
    { type: "door", orientation: "vertical", line: 4.8, center: 9.35, width: 0.9 },
    { type: "slider", orientation: "vertical", line: 8, center: 6, width: 1.8 },
    { type: "door", orientation: "horizontal", line: 4.5, center: 9, width: 0.9 },
    { type: "window", orientation: "horizontal", line: 0, center: 3.25, width: 3 },
    { type: "window", orientation: "horizontal", line: 0, center: 8.25, width: 1.6 },
    { type: "window", orientation: "vertical", line: 10, center: 2.25, width: 1.2 },
    { type: "window", orientation: "vertical", line: 0, center: 2.25, width: 1.4 },
    { type: "window", orientation: "vertical", line: 0, center: 6.6, width: 1.6 },
    { type: "window", orientation: "vertical", line: 0, center: 9.7, width: 0.6 },
    { type: "window", orientation: "horizontal", line: 10.7, center: 6.3, width: 0.9 },
  ],
};

/** 5-room penthouse: a long open front with a roof terrace along it, bedrooms off a corridor behind. */
const penthouse: ApartmentLayout = {
  id: "00000000-0000-4000-8000-000000000403",
  name: "5 חדרים — פנטהאוז עם מרפסת גג",
  defaultStyle: "modern",
  rooms: [
    { id: "living", type: "living", name: "סלון", size: 44, layout: { x: 0, z: 0, w: 8, d: 5.5 } },
    { id: "kitchen", type: "kitchen", name: "מטבח ופינת אוכל", size: 17, layout: { x: 8, z: 0, w: 3, d: 5.5 } },
    { id: "study", type: "bedroom", name: "חדר שינה / עבודה", size: 19, layout: { x: 11, z: 0, w: 3.5, d: 5.5 } },
    { id: "hall", type: "hall", name: "מסדרון", size: 17, layout: { x: 0, z: 5.5, w: 14.5, d: 1.2 } },
    { id: "master", type: "bedroom", name: "חדר שינה ראשי", size: 17, layout: { x: 0, z: 6.7, w: 4.2, d: 4 } },
    { id: "bath", type: "bathroom", name: "חדר רחצה", size: 7, layout: { x: 4.2, z: 6.7, w: 1.8, d: 4 } },
    { id: "bedroom", type: "bedroom", name: "חדר שינה", size: 13, layout: { x: 6, z: 6.7, w: 3.3, d: 4 } },
    { id: "mamad", type: "mamad", name: "ממ״ד", size: 13, layout: { x: 9.3, z: 6.7, w: 3.2, d: 4 } },
    { id: "bath2", type: "bathroom", name: "חדר רחצה נוסף", size: 8, layout: { x: 12.5, z: 6.7, w: 2, d: 4 } },
    { id: "terrace", type: "balcony", name: "מרפסת גג", size: 65, layout: { x: 0, z: -4.5, w: 14.5, d: 4.5 }, outdoor: true },
  ],
  openings: [
    { type: "entrance", orientation: "vertical", line: 14.5, center: 6.1, width: 1 },
    { type: "opening", orientation: "horizontal", line: 5.5, center: 4, width: 3 },
    { type: "opening", orientation: "horizontal", line: 5.5, center: 9.5, width: 1.2 },
    { type: "door", orientation: "horizontal", line: 5.5, center: 12.8, width: 0.9 },
    { type: "opening", orientation: "vertical", line: 8, center: 2.75, width: 2.6 },
    { type: "slider", orientation: "horizontal", line: 0, center: 4, width: 4 },
    { type: "slider", orientation: "horizontal", line: 0, center: 9.5, width: 1.8 },
    { type: "slider", orientation: "horizontal", line: 0, center: 12.75, width: 1.6 },
    { type: "door", orientation: "horizontal", line: 6.7, center: 2.1, width: 0.9 },
    { type: "door", orientation: "horizontal", line: 6.7, center: 5.1, width: 0.8 },
    { type: "door", orientation: "horizontal", line: 6.7, center: 7.6, width: 0.9 },
    { type: "door", orientation: "horizontal", line: 6.7, center: 10.9, width: 0.9 },
    { type: "door", orientation: "horizontal", line: 6.7, center: 13.5, width: 0.8 },
    { type: "window", orientation: "horizontal", line: 10.7, center: 2.1, width: 1.8 },
    { type: "window", orientation: "horizontal", line: 10.7, center: 5.1, width: 0.6 },
    { type: "window", orientation: "horizontal", line: 10.7, center: 7.6, width: 1.6 },
    { type: "window", orientation: "horizontal", line: 10.7, center: 10.9, width: 0.9 },
    { type: "window", orientation: "horizontal", line: 10.7, center: 13.5, width: 0.6 },
    { type: "window", orientation: "vertical", line: 0, center: 2.75, width: 1.6 },
    { type: "window", orientation: "vertical", line: 14.5, center: 2.75, width: 1.4 },
  ],
};

/** 4-room ground-floor garden apartment: the living room and kitchen open onto a large private garden. */
const garden: ApartmentLayout = {
  id: "00000000-0000-4000-8000-000000000404",
  name: "4 חדרים — דירת גן",
  defaultStyle: "classic",
  rooms: [
    { id: "living", type: "living", name: "סלון ופינת אוכל", size: 36, layout: { x: 0, z: 0, w: 7.5, d: 4.8 } },
    { id: "kitchen", type: "kitchen", name: "מטבח", size: 13, layout: { x: 7.5, z: 0, w: 3.5, d: 3.6 } },
    { id: "hall", type: "hall", name: "מבואת כניסה", size: 4, layout: { x: 7.5, z: 3.6, w: 3.5, d: 1.2 } },
    { id: "master", type: "bedroom", name: "חדר שינה ראשי", size: 16, layout: { x: 0, z: 4.8, w: 4, d: 4 } },
    { id: "bath", type: "bathroom", name: "חדר רחצה", size: 7, layout: { x: 4, z: 4.8, w: 1.8, d: 4 } },
    { id: "bedroom", type: "bedroom", name: "חדר שינה", size: 11, layout: { x: 5.8, z: 4.8, w: 2.8, d: 4 } },
    { id: "mamad", type: "mamad", name: "ממ״ד", size: 10, layout: { x: 8.6, z: 4.8, w: 2.4, d: 4 } },
    { id: "garden", type: "garden", name: "גינה", size: 66, layout: { x: 0, z: -6, w: 11, d: 6 }, outdoor: true },
  ],
  openings: [
    { type: "entrance", orientation: "vertical", line: 11, center: 4.2, width: 1 },
    { type: "opening", orientation: "vertical", line: 7.5, center: 1.8, width: 2.4 },
    { type: "opening", orientation: "vertical", line: 7.5, center: 4.2, width: 1 },
    { type: "opening", orientation: "horizontal", line: 3.6, center: 9.25, width: 1.4 },
    { type: "door", orientation: "horizontal", line: 4.8, center: 2, width: 0.9 },
    { type: "door", orientation: "horizontal", line: 4.8, center: 4.9, width: 0.8 },
    { type: "door", orientation: "horizontal", line: 4.8, center: 8.05, width: 0.9 },
    { type: "door", orientation: "horizontal", line: 4.8, center: 9.8, width: 0.9 },
    { type: "slider", orientation: "horizontal", line: 0, center: 3.75, width: 3.5 },
    { type: "door", orientation: "horizontal", line: 0, center: 9.25, width: 0.9 },
    { type: "window", orientation: "horizontal", line: 8.8, center: 2, width: 1.8 },
    { type: "window", orientation: "horizontal", line: 8.8, center: 4.9, width: 0.6 },
    { type: "window", orientation: "horizontal", line: 8.8, center: 7.2, width: 1.6 },
    { type: "window", orientation: "horizontal", line: 8.8, center: 9.8, width: 0.9 },
    { type: "window", orientation: "vertical", line: 0, center: 2.4, width: 1.6 },
    { type: "window", orientation: "vertical", line: 0, center: 6.8, width: 1.4 },
    { type: "window", orientation: "vertical", line: 11, center: 1.8, width: 1 },
  ],
};

export const APARTMENT_LAYOUTS: ApartmentLayout[] = [compactCorridor, lShape, penthouse, garden];

export function layoutById(id: string) {
  return APARTMENT_LAYOUTS.find((layout) => layout.id === id);
}
