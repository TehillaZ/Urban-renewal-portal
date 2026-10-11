import { apartmentStyle, type ApartmentStyle, type FurniturePalette } from "@/lib/apartment/styles";
import type { ApartmentOpening, ApartmentRoom } from "@/lib/mock/data";

// Stylized furniture generated from a room's type and rectangle. Positions are in plan meters
// (x, z = centre of the item's footprint; y = bottom), sizes are w (along x) × d (along z) × h.
// Placement rules avoid walls that carry a door or an opening, so the same rules work for any layout.

export type FurnitureItem = {
  shape: "box" | "cylinder";
  x: number;
  z: number;
  y: number;
  w: number;
  d: number;
  h: number;
  color: string;
  glass?: boolean;
};

type Side = "front" | "back" | "left" | "right";

// The generators below are written with the default style's colours; furnitureForRoom swaps each one for the
// matching colour of the apartment's style.
const palette: FurniturePalette = apartmentStyle("warm").furniture;
const paletteKeyByColor = new Map(Object.entries(palette).map(([key, color]) => [color, key as keyof FurniturePalette]));

function box(x: number, z: number, y: number, w: number, d: number, h: number, color: string, glass = false): FurnitureItem {
  return { shape: "box", x, z, y, w, d, h, color, glass };
}

function cylinder(x: number, z: number, y: number, diameter: number, h: number, color: string): FurnitureItem {
  return { shape: "cylinder", x, z, y, w: diameter, d: diameter, h, color };
}

/** Sides of the room that have a door / opening / slider / entrance (windows don't block furniture). */
function blockedSides(room: ApartmentRoom, openings: ApartmentOpening[]): Set<Side> {
  const { x, z, w, d } = room.layout;
  const blocked = new Set<Side>();

  for (const opening of openings) {
    if (opening.type === "window") {
      continue;
    }
    if (opening.orientation === "horizontal" && opening.center > x && opening.center < x + w) {
      if (Math.abs(opening.line - z) < 1e-6) blocked.add("front");
      if (Math.abs(opening.line - (z + d)) < 1e-6) blocked.add("back");
    }
    if (opening.orientation === "vertical" && opening.center > z && opening.center < z + d) {
      if (Math.abs(opening.line - x) < 1e-6) blocked.add("left");
      if (Math.abs(opening.line - (x + w)) < 1e-6) blocked.add("right");
    }
  }

  return blocked;
}

function plant(x: number, z: number): FurnitureItem[] {
  return [cylinder(x, z, 0, 0.36, 0.4, palette.pot), cylinder(x, z, 0.4, 0.5, 0.6, palette.plant)];
}

function bedroom(room: ApartmentRoom, blocked: Set<Side>): FurnitureItem[] {
  const { x, z, w, d } = room.layout;
  const isDouble = room.size >= 14;
  const bedW = isDouble ? 1.6 : 1.2;
  const bedL = 2;
  const headAtBack = !blocked.has("back");
  // Headboard against the back wall when it is free, otherwise the front.
  const headZ = headAtBack ? z + d - 0.08 : z + 0.08;
  const dir = headAtBack ? -1 : 1;
  const bedX = x + w / 2;
  const bedZ = headZ + (dir * bedL) / 2;
  const items = [
    box(bedX, bedZ, 0, bedW, bedL, 0.32, palette.darkWood),
    box(bedX, bedZ, 0.32, bedW - 0.06, bedL - 0.06, 0.18, palette.linen),
    box(bedX, bedZ + dir * 0.35, 0.5, bedW - 0.04, bedL * 0.62, 0.06, palette.fabric),
    box(bedX, headZ + dir * 0.04, 0, bedW + 0.1, 0.08, 1, palette.darkWood),
    box(bedX - bedW / 4, headZ + dir * 0.3, 0.5, bedW / 2 - 0.12, 0.32, 0.12, palette.porcelain),
    box(bedX + bedW / 4, headZ + dir * 0.3, 0.5, bedW / 2 - 0.12, 0.32, 0.12, palette.porcelain),
  ];

  // Nightstands on whichever sides fit.
  for (const side of [-1, 1]) {
    const nx = bedX + side * (bedW / 2 + 0.3);
    if (nx - 0.22 > x + 0.05 && nx + 0.22 < x + w - 0.05) {
      items.push(box(nx, headZ + dir * 0.26, 0, 0.44, 0.42, 0.5, palette.wood));
    }
  }

  // Wardrobe along a free side wall, clear of the bed.
  const wardrobeSide = (["right", "left"] as const).find((side) => !blocked.has(side));
  const length = Math.min(2, d - bedL - 0.4);
  if (wardrobeSide && length > 0.8) {
    const wx = wardrobeSide === "right" ? x + w - 0.31 : x + 0.31;
    const wz = headAtBack ? z + 0.7 + length / 2 : z + d - 0.7 - length / 2;
    items.push(box(wx, wz, 0, 0.58, length, 2.1, palette.fabricLight));
  }

  return items;
}

function living(room: ApartmentRoom, blocked: Set<Side>): FurnitureItem[] {
  const { x, z, w, d } = room.layout;
  const items: FurnitureItem[] = [];
  // Dining sits on the side that opens to the kitchen; seating takes the rest of the room.
  const diningOnRight = blocked.has("right");
  const diningX = diningOnRight ? x + w - 1.35 : x + 1.35;
  const seatingFrom = diningOnRight ? x : x + 2.7;
  const seatingTo = diningOnRight ? x + w - 2.7 : x + w;
  const seatingX = (seatingFrom + seatingTo) / 2;

  // Dining table + 4 chairs.
  const tableZ = z + d / 2;
  items.push(box(diningX, tableZ, 0.72, 0.9, 1.6, 0.05, palette.wood), box(diningX, tableZ, 0, 0.12, 0.6, 0.72, palette.darkWood));
  for (const cx of [-0.62, 0.62]) {
    for (const cz of [-0.42, 0.42]) {
      items.push(box(diningX + cx, tableZ + cz, 0, 0.42, 0.42, 0.46, palette.fabricLight));
      items.push(box(diningX + cx + Math.sign(cx) * 0.19, tableZ + cz, 0.46, 0.05, 0.42, 0.42, palette.fabricLight));
    }
  }

  // Sofa with its back to the rear wall, facing the windows / balcony.
  const sofaZ = z + d - 1.25;
  const sofaW = Math.min(2.4, seatingTo - seatingFrom - 1);
  items.push(
    box(seatingX, sofaZ, 0, sofaW, 0.9, 0.42, palette.fabric),
    box(seatingX, sofaZ + 0.35, 0.42, sofaW, 0.2, 0.42, palette.fabric),
    box(seatingX - sofaW / 2 + 0.1, sofaZ, 0.42, 0.2, 0.9, 0.2, palette.fabric),
    box(seatingX + sofaW / 2 - 0.1, sofaZ, 0.42, 0.2, 0.9, 0.2, palette.fabric),
  );

  // Rug, coffee table and an armchair.
  items.push(box(seatingX, sofaZ - 1.2, 0, Math.min(3, sofaW + 0.8), 2.2, 0.015, palette.rug));
  items.push(box(seatingX, sofaZ - 1.25, 0, 1.1, 0.6, 0.38, palette.wood));
  const armchairX = seatingX + (diningOnRight ? -1 : 1) * (sofaW / 2 + 0.2);
  if (armchairX - 0.4 > x && armchairX + 0.4 < x + w) {
    items.push(box(armchairX, sofaZ - 1.3, 0, 0.8, 0.8, 0.4, palette.fabricLight));
  }

  items.push(...plant(diningOnRight ? x + 0.4 : x + w - 0.4, z + 0.4));
  return items;
}

function kitchen(room: ApartmentRoom, blocked: Set<Side>): FurnitureItem[] {
  const { x, z, w, d } = room.layout;
  const depth = 0.62;
  const items: FurnitureItem[] = [];
  const counter = (cx: number, cz: number, cw: number, cd: number) => {
    items.push(box(cx, cz, 0, cw, cd, 0.86, palette.cabinet), box(cx, cz, 0.86, cw + 0.02, cd + 0.02, 0.04, palette.stone));
  };

  // Counters along up to two free walls (an L, or a galley when they are opposite).
  const free = (["right", "front", "left", "back"] as const).filter((side) => !blocked.has(side)).slice(0, 2);
  let insetFront = 0;
  let insetBack = 0;
  for (const side of free) {
    if (side === "right" || side === "left") {
      const cx = side === "right" ? x + w - depth / 2 : x + depth / 2;
      counter(cx, z + d / 2, depth, d - 0.02);
      // Fridge closes the run at the end away from the room's front.
      items.push(box(cx, z + d - 0.4, 0, depth + 0.04, 0.72, 2, palette.metal));
      if (side === "right") insetBack = depth;
      else insetFront = depth;
    }
  }
  for (const side of free) {
    if (side === "front" || side === "back") {
      const from = x + insetFront;
      const to = x + w - insetBack;
      const cz = side === "front" ? z + depth / 2 : z + d - depth / 2;
      counter((from + to) / 2, cz, to - from, depth);
      items.push(box((from + to) / 2, cz, 0.9, 0.6, 0.4, 0.02, palette.metal)); // sink
    }
  }

  // Island with two stools if the room is deep enough.
  if (Math.min(w, d) >= 3.2) {
    const ix = x + insetFront + (w - insetFront - insetBack) / 2;
    const iz = z + d / 2 + 0.2;
    counter(ix, iz, 0.9, 1.5);
    const stoolX = ix + (blocked.has("left") ? -0.75 : 0.75);
    items.push(cylinder(stoolX, iz - 0.35, 0, 0.36, 0.7, palette.darkWood), cylinder(stoolX, iz + 0.35, 0, 0.36, 0.7, palette.darkWood));
  }

  return items;
}

function bathroom(room: ApartmentRoom, blocked: Set<Side>): FurnitureItem[] {
  const { x, z, w, d } = room.layout;
  const farBack = !blocked.has("back");
  const tubZ = farBack ? z + d - 0.4 : z + 0.4;
  const dir = farBack ? -1 : 1;
  return [
    box(x + w / 2, tubZ, 0, w - 0.12, 0.75, 0.55, palette.porcelain),
    box(x + w / 2, tubZ, 0.55, w - 0.4, 0.5, 0.01, "#9cc3d5"),
    // Toilet against the side wall, mid-room.
    box(x + 0.3, tubZ + dir * 1.4, 0, 0.4, 0.55, 0.42, palette.porcelain),
    box(x + 0.12, tubZ + dir * 1.4, 0.42, 0.16, 0.45, 0.4, palette.porcelain),
    // Vanity + mirror on the opposite wall.
    box(x + w - 0.26, tubZ + dir * 2.3, 0, 0.5, 0.9, 0.82, palette.wood),
    box(x + w - 0.26, tubZ + dir * 2.3, 0.82, 0.48, 0.5, 0.08, palette.porcelain),
    box(x + w - 0.03, tubZ + dir * 2.3, 1.2, 0.03, 0.8, 0.7, "#c5d6df", true),
  ];
}

function mamad(room: ApartmentRoom, blocked: Set<Side>): FurnitureItem[] {
  const { x, z, w, d } = room.layout;
  const deskAtBack = !blocked.has("back");
  const deskZ = deskAtBack ? z + d - 0.35 : z + 0.35;
  const dir = deskAtBack ? -1 : 1;
  return [
    // Study corner: desk under the window, chair, bookshelf.
    box(x + w / 2, deskZ, 0.72, 1.3, 0.6, 0.04, palette.wood),
    box(x + w / 2 - 0.6, deskZ, 0, 0.05, 0.56, 0.72, palette.darkWood),
    box(x + w / 2 + 0.6, deskZ, 0, 0.05, 0.56, 0.72, palette.darkWood),
    box(x + w / 2, deskZ + dir * 0.6, 0, 0.48, 0.48, 0.46, palette.fabric),
    box(x + w / 2, deskZ + dir * 0.82, 0.46, 0.48, 0.05, 0.5, palette.fabric),
    box(x + 0.2, z + d / 2, 0, 0.36, 1.4, 1.8, palette.fabricLight),
    // Sofa bed along the other wall, mid-room so it clears the door swing and the desk chair.
    box(x + w - 0.45, z + d / 2 + dir * 0.5, 0, 0.85, 1.4, 0.42, palette.fabric),
  ];
}

function balcony(room: ApartmentRoom, blocked: Set<Side>): FurnitureItem[] {
  const { x, z, w, d } = room.layout;
  // Lounge set away from the door, planters along the railing.
  const farZ = blocked.has("back") ? z + 0.9 : z + d - 0.9;
  const railZ = blocked.has("back") ? z + 0.3 : z + d - 0.3;
  return [
    cylinder(x + w / 2, farZ + 0.4, 0, 0.6, 0.48, palette.wood),
    box(x + w / 2 - 0.85, farZ + 0.4, 0, 0.7, 0.75, 0.4, palette.fabricLight),
    box(x + w / 2 + 0.85, farZ + 0.4, 0, 0.7, 0.75, 0.4, palette.fabricLight),
    ...plant(x + 0.35, railZ),
    ...plant(x + w - 0.35, railZ),
    box(x + w / 2, railZ, 0, w - 1.6, 0.35, 0.3, palette.pot),
    box(x + w / 2, railZ, 0.3, w - 1.7, 0.3, 0.25, palette.plant),
  ];
}

function hall(room: ApartmentRoom, blocked: Set<Side>): FurnitureItem[] {
  const { x, z, w, d } = room.layout;
  if (Math.min(w, d) < 1.1) return [];
  // A slim shoe cabinet and a plant along a long wall without doors.
  const alongX = w >= d;
  const side: Side = alongX ? (blocked.has("back") ? "front" : "back") : blocked.has("left") ? "right" : "left";
  if (blocked.has(side)) return [];
  if (alongX) {
    const cz = side === "back" ? z + d - 0.18 : z + 0.18;
    return [box(x + 0.9, cz, 0, 1.2, 0.3, 0.9, palette.wood), ...plant(x + w - 0.4, cz)];
  }
  const cx = side === "left" ? x + 0.18 : x + w - 0.18;
  return [box(cx, z + 0.9, 0, 0.3, 1.2, 0.9, palette.wood), ...plant(cx, z + d - 0.4)];
}

function garden(room: ApartmentRoom, blocked: Set<Side>): FurnitureItem[] {
  const { x, z, w, d } = room.layout;
  const houseAtBack = blocked.has("back") || !blocked.has("front");
  const farZ = houseAtBack ? z + 0.6 : z + d - 0.6;
  const tableZ = houseAtBack ? z + d - 1.8 : z + 1.8;
  const items: FurnitureItem[] = [
    // Dining set near the house, a tree in the far corner, planters along the fence.
    cylinder(x + w / 2, tableZ, 0, 1.2, 0.74, palette.wood),
    box(x + w / 2 - 0.95, tableZ, 0, 0.45, 0.45, 0.45, palette.fabricLight),
    box(x + w / 2 + 0.95, tableZ, 0, 0.45, 0.45, 0.45, palette.fabricLight),
    box(x + w / 2, tableZ - 0.95, 0, 0.45, 0.45, 0.45, palette.fabricLight),
    box(x + w / 2, tableZ + 0.95, 0, 0.45, 0.45, 0.45, palette.fabricLight),
    cylinder(x + 1.2, farZ + (houseAtBack ? 0.6 : -0.6), 0, 0.25, 1.8, palette.darkWood),
    cylinder(x + 1.2, farZ + (houseAtBack ? 0.6 : -0.6), 1.6, 2.2, 1.4, palette.plant),
    box(x + w / 2 + 1, farZ, 0, w - 4, 0.6, 0.35, palette.pot),
    box(x + w / 2 + 1, farZ, 0.35, w - 4.1, 0.5, 0.35, palette.plant),
  ];
  for (let px = x + w - 0.5; px > x + w / 2 + 1.5; px -= 1.6) items.push(...plant(px, tableZ - 1.6));
  return items;
}

const generators = { bedroom, living, kitchen, bathroom, mamad, balcony, hall, garden };

export function furnitureForRoom(room: ApartmentRoom, openings: ApartmentOpening[], style?: ApartmentStyle): FurnitureItem[] {
  const items = generators[room.type](room, blockedSides(room, openings));
  const colors = apartmentStyle(style).furniture;
  return items.map((item) => {
    const key = paletteKeyByColor.get(item.color);
    return key ? { ...item, color: colors[key] } : item;
  });
}
