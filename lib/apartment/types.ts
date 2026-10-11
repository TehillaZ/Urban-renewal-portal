import { DEFAULT_STYLE, isApartmentStyle, type ApartmentStyle } from "@/lib/apartment/styles";
import type { ApartmentOpening, ApartmentRoom } from "@/lib/mock/data";

// A standard apartment layout the developer picks for a resident (apartment_types table).
export type ApartmentType = { id: string; name: string; rooms: ApartmentRoom[]; openings: ApartmentOpening[]; defaultStyle: ApartmentStyle };

/** Rooms as counted in Israel: living room, bedrooms and the mamad (not kitchen, bathrooms or balconies). */
export function countRooms(rooms: ApartmentRoom[]) {
  return rooms.filter((room) => room.type === "living" || room.type === "bedroom" || room.type === "mamad").length;
}

/** Facts read from a layout, used to prefill the apartment form. */
export function layoutFacts(rooms: ApartmentRoom[]) {
  const outdoor = rooms.filter((room) => room.outdoor);
  return {
    rooms: countRooms(rooms),
    size: Math.round(rooms.filter((room) => !room.outdoor).reduce((sum, room) => sum + room.size, 0)),
    balconySize: Math.round(outdoor.reduce((sum, room) => sum + room.size, 0)),
    mamad: rooms.some((room) => room.type === "mamad"),
  };
}

/** The columns to select for an apartment type, and the row → ApartmentType mapping. */
export const APARTMENT_TYPE_COLUMNS = "id, name, rooms, openings, default_style";

export function toApartmentType(row: { id: string; name: string; rooms: unknown; openings: unknown; default_style: string }): ApartmentType {
  return {
    id: row.id,
    name: row.name,
    rooms: row.rooms as ApartmentRoom[],
    openings: row.openings as ApartmentOpening[],
    defaultStyle: isApartmentStyle(row.default_style) ? row.default_style : DEFAULT_STYLE,
  };
}
