// Where a building is in the Pinuy-Binuy process (buildings.status).
export const BUILDING_STATUSES = [
  { value: "occupied", label: "מאוכלס" },
  { value: "evacuated", label: "פונה" },
  { value: "demolished", label: "נהרס" },
  { value: "construction", label: "בבנייה" },
  { value: "delivered", label: "נמסר" },
] as const;

export type BuildingStatus = (typeof BUILDING_STATUSES)[number]["value"];

export function buildingStatusLabel(status: BuildingStatus) {
  return BUILDING_STATUSES.find((item) => item.value === status)?.label ?? status;
}

export const MAX_FLOORS = 60;
