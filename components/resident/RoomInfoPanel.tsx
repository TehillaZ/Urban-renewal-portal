import type { ReactNode } from "react";
import { roomTypeLabels, type RoomFacts } from "@/lib/apartment/plan";
import type { ApartmentRoom } from "@/lib/mock/data";

type RoomInfoPanelProps = {
  room: ApartmentRoom;
  facts: RoomFacts;
  /** Extra actions (e.g. "צפייה בתלת-ממד" on the plan page). */
  children?: ReactNode;
  className?: string;
};

// Only shows what the room data + openings actually say: type, area, dimensions, windows, connections.
export function RoomInfoPanel({ room, facts, children, className = "" }: RoomInfoPanelProps) {
  return (
    <div className={`room-info ${className}`} aria-live="polite">
      {roomTypeLabels[room.type] !== room.name ? <p className="room-info-type">{roomTypeLabels[room.type]}</p> : null}
      <div className="room-info-title">
        <h3>{room.name}</h3>
        <strong>
          {room.size} <span>מ״ר</span>
        </strong>
      </div>
      <dl className="room-info-facts">
        <div>
          <dt>מידות</dt>
          <dd>{facts.dimensions}</dd>
        </div>
        <div>
          <dt>{room.outdoor ? "סוג" : "חלונות"}</dt>
          <dd>{room.outdoor ? "שטח חוץ" : facts.windows ? `${facts.windows}` : "ללא"}</dd>
        </div>
      </dl>
      {facts.connections.length || facts.hasEntrance ? (
        <ul className="room-info-tags">
          {facts.hasEntrance ? <li>כניסה לדירה</li> : null}
          {facts.connections.map((connection) => (
            <li key={connection.roomId}>{connection.label}</li>
          ))}
        </ul>
      ) : null}
      {children}
    </div>
  );
}
