import { buildWallPieces, planBounds, roomCenter, type WallPiece } from "@/lib/apartment/plan";
import type { ApartmentOpening, ApartmentRoom } from "@/lib/mock/data";

const SCALE = 36;
const PADDING = 12;

type FloorPlanProps = {
  rooms: ApartmentRoom[];
  /** When given, walls, doors and windows are drawn from the same pieces the 3D model uses. */
  openings?: ApartmentOpening[];
  selectedRoomId?: string | null;
  onSelectRoom?: (id: string) => void;
  /** "paper" for documents, "dark" for the 3D tour mini-map. */
  theme?: "paper" | "dark";
};

// 2D plan drawn from the same room layout the 3D viewer uses.
export function FloorPlan({ rooms, openings, selectedRoomId = null, onSelectRoom, theme = "paper" }: FloorPlanProps) {
  const bounds = planBounds(rooms);
  const width = (bounds.maxX - bounds.minX) * SCALE + PADDING * 2;
  const height = (bounds.maxZ - bounds.minZ) * SCALE + PADDING * 2;
  // Mirror the x axis so the plan reads right-to-left, like the rest of the UI.
  const sx = (x: number) => PADDING + (bounds.maxX - x) * SCALE;
  const sy = (z: number) => PADDING + (z - bounds.minZ) * SCALE;
  const pieces = openings ? buildWallPieces(rooms, openings) : [];
  const interactive = Boolean(onSelectRoom);

  return (
    <svg
      className={`floor-plan ${theme} ${openings ? "with-walls" : ""} ${interactive ? "interactive" : ""}`}
      viewBox={`0 0 ${width} ${height}`}
      role={interactive ? "group" : "img"}
      aria-label="תוכנית הדירה העתידית"
    >
      {rooms.map((room) => {
        const x = sx(room.layout.x + room.layout.w);
        const y = sy(room.layout.z);
        const w = room.layout.w * SCALE;
        const h = room.layout.d * SCALE;
        const isSelected = room.id === selectedRoomId;

        return (
          <g
            key={room.id}
            className={`plan-room ${isSelected ? "selected" : ""}`}
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-pressed={interactive ? isSelected : undefined}
            aria-label={interactive ? `${room.name}, ${room.size} מ״ר` : undefined}
            onClick={onSelectRoom ? () => onSelectRoom(room.id) : undefined}
            onKeyDown={
              onSelectRoom
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelectRoom(room.id);
                    }
                  }
                : undefined
            }
          >
            <rect className={room.outdoor ? "outdoor" : ""} x={x} y={y} width={w} height={h} />
            <text x={x + w / 2} y={y + h / 2 - 6} textAnchor="middle">
              {room.name}
            </text>
            <text className="size" x={x + w / 2} y={y + h / 2 + 12} textAnchor="middle">
              {room.size} מ״ר
            </text>
          </g>
        );
      })}

      {pieces.map((piece) => (
        <PlanWall key={piece.id} piece={piece} rooms={rooms} sx={sx} sy={sy} />
      ))}
    </svg>
  );
}

function PlanWall({ piece, rooms, sx, sy }: { piece: WallPiece; rooms: ApartmentRoom[]; sx: (x: number) => number; sy: (z: number) => number }) {
  const isHorizontal = piece.orientation === "horizontal";
  const point = (along: number): [number, number] => (isHorizontal ? [sx(along), sy(piece.line)] : [sx(piece.line), sy(along)]);
  const [x1, y1] = point(piece.from);
  const [x2, y2] = point(piece.to);

  if (piece.kind === "solid") {
    return <line className={`plan-wall ${piece.exterior ? "exterior" : ""}`} x1={x1} y1={y1} x2={x2} y2={y2} />;
  }
  if (piece.kind === "window" || piece.kind === "slider" || piece.kind === "railing") {
    return <line className={`plan-${piece.kind}`} x1={x1} y1={y1} x2={x2} y2={y2} />;
  }
  if (piece.kind === "door" || piece.kind === "entrance") {
    // Quarter-circle swing into the smaller (private) room, like an architectural plan.
    const swingRoom = piece.roomIds
      .map((id) => rooms.find((room) => room.id === id))
      .filter((room): room is ApartmentRoom => Boolean(room))
      .sort((a, b) => a.size - b.size)[0];
    const radius = Math.hypot(x2 - x1, y2 - y1);
    const [rcx, rcz] = swingRoom ? roomCenter(swingRoom) : [0, 0];
    const towardRoom = isHorizontal ? Math.sign(sy(rcz) - y1) : Math.sign(sx(rcx) - x1);
    const [lx, ly] = isHorizontal ? [x1, y1 + towardRoom * radius] : [x1 + towardRoom * radius, y1];
    const angle = (x: number, y: number) => Math.atan2(y - y1, x - x1);
    const sweep = (angle(x2, y2) - angle(lx, ly) + Math.PI * 2) % (Math.PI * 2) < Math.PI ? 1 : 0;
    return (
      <g className="plan-door">
        <line x1={x1} y1={y1} x2={lx} y2={ly} />
        <path d={`M ${lx} ${ly} A ${radius} ${radius} 0 0 ${sweep} ${x2} ${y2}`} />
      </g>
    );
  }
  // "opening": an open passage — nothing drawn.
  return null;
}
