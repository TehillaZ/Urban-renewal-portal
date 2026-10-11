import type { ApartmentOpening, ApartmentRoom, RoomType } from "@/lib/mock/data";

// Pure geometry shared by the 2D floor plan (SVG) and the 3D model (R3F).
// Plan coordinates are meters: x = width, z = depth. World (3D) coordinates mirror x so that
// the default 3D camera sees the apartment the same way the RTL plan draws it.

const EPSILON = 1e-6;

export type PlanBounds = { minX: number; maxX: number; minZ: number; maxZ: number; centerX: number; centerZ: number };

export function planBounds(rooms: ApartmentRoom[]): PlanBounds {
  const minX = Math.min(...rooms.map((room) => room.layout.x));
  const maxX = Math.max(...rooms.map((room) => room.layout.x + room.layout.w));
  const minZ = Math.min(...rooms.map((room) => room.layout.z));
  const maxZ = Math.max(...rooms.map((room) => room.layout.z + room.layout.d));
  return { minX, maxX, minZ, maxZ, centerX: (minX + maxX) / 2, centerZ: (minZ + maxZ) / 2 };
}

/** Plan (x, z) → world (X, Z). */
export function toWorld(bounds: PlanBounds, x: number, z: number): [number, number] {
  return [-(x - bounds.centerX), z - bounds.centerZ];
}

export function roomCenter(room: ApartmentRoom): [number, number] {
  return [room.layout.x + room.layout.w / 2, room.layout.z + room.layout.d / 2];
}

// ---------- Walls ----------

export type WallKind = "solid" | "railing" | ApartmentOpening["type"];

export type WallPiece = {
  id: string;
  orientation: ApartmentOpening["orientation"];
  /** z of a horizontal wall, x of a vertical wall. */
  line: number;
  from: number;
  to: number;
  kind: WallKind;
  /** Faces the outside (single room, or borders the balcony). */
  exterior: boolean;
  roomIds: string[];
};

type Span = { from: number; to: number; roomId: string };

/**
 * Turns room rectangles + openings into non-overlapping wall pieces: one wall per shared edge
 * (no doubled walls between neighbours), split around doors and windows.
 */
export function buildWallPieces(rooms: ApartmentRoom[], openings: ApartmentOpening[]): WallPiece[] {
  const lines = new Map<string, { orientation: ApartmentOpening["orientation"]; line: number; spans: Span[] }>();
  const roomById = new Map(rooms.map((room) => [room.id, room]));

  function addEdge(orientation: ApartmentOpening["orientation"], line: number, from: number, to: number, roomId: string) {
    const key = `${orientation}:${line}`;
    const entry = lines.get(key) ?? { orientation, line, spans: [] };
    entry.spans.push({ from, to, roomId });
    lines.set(key, entry);
  }

  for (const room of rooms) {
    const { x, z, w, d } = room.layout;
    addEdge("horizontal", z, x, x + w, room.id);
    addEdge("horizontal", z + d, x, x + w, room.id);
    addEdge("vertical", x, z, z + d, room.id);
    addEdge("vertical", x + w, z, z + d, room.id);
  }

  const pieces: WallPiece[] = [];

  for (const { orientation, line, spans } of lines.values()) {
    const breakpoints = [...new Set(spans.flatMap((span) => [span.from, span.to]))].sort((a, b) => a - b);
    const lineOpenings = openings
      .filter((opening) => opening.orientation === orientation && Math.abs(opening.line - line) < EPSILON)
      .sort((a, b) => a.center - b.center);

    for (let index = 0; index < breakpoints.length - 1; index++) {
      const from = breakpoints[index];
      const to = breakpoints[index + 1];
      const mid = (from + to) / 2;
      const roomIds = spans.filter((span) => span.from < mid && mid < span.to).map((span) => span.roomId);

      if (!roomIds.length) {
        continue;
      }

      const indoorCount = roomIds.filter((id) => !roomById.get(id)?.outdoor).length;
      const exterior = roomIds.length === 1 || indoorCount < roomIds.length;
      const base = { orientation, line, exterior, roomIds };

      if (indoorCount === 0) {
        pieces.push({ ...base, id: `${orientation}-${line}-${from}`, from, to, kind: "railing" });
        continue;
      }

      // Cut the openings that fall on this stretch of wall.
      let cursor = from;
      for (const opening of lineOpenings.filter((item) => item.center > from && item.center < to)) {
        const start = Math.max(from, opening.center - opening.width / 2);
        const end = Math.min(to, opening.center + opening.width / 2);
        if (start > cursor + EPSILON) {
          pieces.push({ ...base, id: `${orientation}-${line}-${cursor}`, from: cursor, to: start, kind: "solid" });
        }
        pieces.push({ ...base, id: `${orientation}-${line}-${start}`, from: start, to: end, kind: opening.type });
        cursor = end;
      }
      if (to > cursor + EPSILON) {
        pieces.push({ ...base, id: `${orientation}-${line}-${cursor}`, from: cursor, to, kind: "solid" });
      }
    }
  }

  return mergeSolidPieces(pieces);
}

// Adjacent solid pieces on the same line with the same neighbours become one wall (fewer meshes, no seams).
function mergeSolidPieces(pieces: WallPiece[]): WallPiece[] {
  const merged: WallPiece[] = [];
  const sorted = [...pieces].sort((a, b) => a.orientation.localeCompare(b.orientation) || a.line - b.line || a.from - b.from);

  for (const piece of sorted) {
    const previous = merged[merged.length - 1];
    const sameWall =
      previous &&
      previous.kind === "solid" &&
      piece.kind === "solid" &&
      previous.orientation === piece.orientation &&
      previous.line === piece.line &&
      Math.abs(previous.to - piece.from) < EPSILON &&
      previous.roomIds.join() === piece.roomIds.join();

    if (sameWall) {
      previous.to = piece.to;
    } else {
      merged.push({ ...piece });
    }
  }

  return merged;
}

// ---------- Room facts (info panel) ----------

export const roomTypeLabels: Record<RoomType, string> = {
  living: "חלל מגורים",
  kitchen: "מטבח",
  bedroom: "חדר שינה",
  bathroom: "חדר רחצה",
  mamad: "מרחב מוגן דירתי",
  balcony: "מרפסת שמש",
  hall: "מסדרון / מבואה",
  garden: "גינה פרטית",
};

const connectionLabels: Partial<Record<WallKind, string>> = {
  opening: "פתוח ל",
  slider: "יציאה ל",
  door: "דלת ל",
};

export type RoomFacts = {
  dimensions: string;
  windows: number;
  hasEntrance: boolean;
  connections: { roomId: string; label: string }[];
};

function formatMeters(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Everything here is derived from the room layout + openings — nothing is invented per room. */
export function roomFacts(room: ApartmentRoom, rooms: ApartmentRoom[], pieces: WallPiece[]): RoomFacts {
  const own = pieces.filter((piece) => piece.roomIds.includes(room.id));
  const connections = new Map<string, string>();

  for (const piece of own) {
    const prefix = connectionLabels[piece.kind];
    const otherId = piece.roomIds.find((id) => id !== room.id);
    const other = rooms.find((item) => item.id === otherId);
    if (prefix && other && !connections.has(other.id)) {
      connections.set(other.id, `${prefix}${other.name}`);
    }
  }

  return {
    dimensions: `${formatMeters(room.layout.w)} × ${formatMeters(room.layout.d)} מ׳`,
    windows: own.filter((piece) => piece.kind === "window").length,
    hasEntrance: own.some((piece) => piece.kind === "entrance"),
    connections: [...connections].map(([roomId, label]) => ({ roomId, label })),
  };
}

/**
 * Headline numbers derived from the rooms (Israeli convention: living room + bedrooms + ממ״ד count as rooms).
 * `area` sums indoor room areas only — it is net floor area, not the developer's gross figure.
 */
export function apartmentTotals(rooms: ApartmentRoom[]) {
  return {
    roomCount: rooms.filter((room) => room.type === "living" || room.type === "bedroom" || room.type === "mamad").length,
    area: rooms.filter((room) => !room.outdoor).reduce((sum, room) => sum + room.size, 0),
    balconyArea: rooms.filter((room) => room.type === "balcony").reduce((sum, room) => sum + room.size, 0),
  };
}

// ---------- Cameras (world coordinates) ----------

export type CameraView = { position: [number, number, number]; target: [number, number, number] };

export function overviewCamera(bounds: PlanBounds): CameraView {
  const span = Math.max(bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ);
  return { position: [span * 0.28, span * 1.22, span * 1.08], target: [0, 0, 0.3] };
}

/**
 * Looks into the room from outside the apartment, on the side facing away from the apartment centre,
 * so the walls in between can be faded and the room is seen "dollhouse" style.
 */
export function roomCamera(room: ApartmentRoom, bounds: PlanBounds): CameraView {
  if (room.camera) {
    const [px, py, pz] = room.camera.position;
    const [tx, ty, tz] = room.camera.target;
    const [wpx, wpz] = toWorld(bounds, px, pz);
    const [wtx, wtz] = toWorld(bounds, tx, tz);
    return { position: [wpx, py, wpz], target: [wtx, ty, wtz] };
  }

  const [cx, cz] = roomCenter(room);
  const [tx, tz] = toWorld(bounds, cx, cz);
  const length = Math.hypot(tx, tz);
  let [dx, dz] = length > 0.8 ? [tx / length, tz / length] : [0, 1];
  // A slight yaw gives a three-quarter view instead of staring straight at a wall.
  const yaw = 0.45;
  [dx, dz] = [dx * Math.cos(yaw) - dz * Math.sin(yaw), dx * Math.sin(yaw) + dz * Math.cos(yaw)];

  const size = Math.max(room.layout.w, room.layout.d);
  // High three-quarter angle: the whole room is visible over the faded walls.
  const distance = size + 3.6;
  const height = 4.6 + size * 0.45;

  return { position: [tx + dx * distance, height, tz + dz * distance], target: [tx, 0.5, tz] };
}
