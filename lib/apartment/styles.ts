import type { RoomType } from "@/lib/mock/data";

// Interior design styles for the 3D apartment: floors per room type, wall colour and the furniture palette.
// The same layout looks like a different home in each style. Stored per apartment (apartments_future.style);
// each standard apartment type has a default (apartment_types.default_style).

export type ApartmentStyle = "warm" | "modern" | "scandi" | "classic";

/** The furniture colours (lib/apartment/furniture.ts) — each style supplies its own set. */
export type FurniturePalette = {
  wood: string;
  darkWood: string;
  fabric: string;
  fabricLight: string;
  linen: string;
  stone: string;
  cabinet: string;
  metal: string;
  porcelain: string;
  plant: string;
  pot: string;
  rug: string;
  steel: string;
};

type StyleDefinition = {
  value: ApartmentStyle;
  label: string;
  /** One line for the developer's style picker. */
  description: string;
  floors: Record<RoomType, string>;
  wall: string;
  furniture: FurniturePalette;
};

const GARDEN_GRASS = "#5f8a4c";

export const APARTMENT_STYLES: StyleDefinition[] = [
  {
    value: "warm",
    label: "חם",
    description: "פרקט עץ אלון, קירות שמנת, בדים כחולים",
    floors: { living: "#a98a69", kitchen: "#d3cdc2", bedroom: "#a98a69", bathroom: "#d9d6cf", mamad: "#a98a69", balcony: "#7d6a57", hall: "#a98a69", garden: GARDEN_GRASS },
    wall: "#ece7dc",
    furniture: {
      wood: "#9c7a57",
      darkWood: "#5c4634",
      fabric: "#465570",
      fabricLight: "#d9d2c3",
      linen: "#eee9df",
      stone: "#e7e3da",
      cabinet: "#2e3341",
      metal: "#9aa1ab",
      porcelain: "#f4f3ef",
      plant: "#4e7a58",
      pot: "#b58d63",
      rug: "#7a6a58",
      steel: "#555b66",
    },
  },
  {
    value: "modern",
    label: "מודרני",
    description: "בטון אפור, מטבח כהה, רהיטים שחורים",
    floors: { living: "#8e9196", kitchen: "#45474e", bedroom: "#7d8086", bathroom: "#b9bcc2", mamad: "#8e9196", balcony: "#6b6e73", hall: "#8e9196", garden: GARDEN_GRASS },
    wall: "#f3f3f1",
    furniture: {
      wood: "#3a3d44",
      darkWood: "#1f2126",
      fabric: "#7c838f",
      fabricLight: "#c9ccd1",
      linen: "#e6e7e9",
      stone: "#e9e9e6",
      cabinet: "#1b1d22",
      metal: "#c3c7cd",
      porcelain: "#f5f5f4",
      plant: "#3f6b4a",
      pot: "#2b2d33",
      rug: "#4a4e57",
      steel: "#2f3238",
    },
  },
  {
    value: "scandi",
    label: "סקנדינבי",
    description: "עץ ליבנה בהיר, הכל לבן, נגיעות תכלת",
    floors: { living: "#d8c3a0", kitchen: "#efece6", bedroom: "#d8c3a0", bathroom: "#f1f1ee", mamad: "#d8c3a0", balcony: "#b59f84", hall: "#d8c3a0", garden: GARDEN_GRASS },
    wall: "#fbfaf7",
    furniture: {
      wood: "#d2b48c",
      darkWood: "#b08d68",
      fabric: "#9fb5c0",
      fabricLight: "#f2efe8",
      linen: "#fbf9f4",
      stone: "#f4f2ed",
      cabinet: "#f4f2ed",
      metal: "#b9bec4",
      porcelain: "#ffffff",
      plant: "#6f9a6b",
      pot: "#e8dfd2",
      rug: "#e0d6c5",
      steel: "#8a9098",
    },
  },
  {
    value: "classic",
    label: "קלאסי",
    description: "שיש שמנת, פרקט כהה בחדרים, בורדו ופליז",
    floors: { living: "#e8e2d6", kitchen: "#e8e2d6", bedroom: "#6b4a33", bathroom: "#f3efe7", mamad: "#6b4a33", balcony: "#c9bba5", hall: "#e8e2d6", garden: GARDEN_GRASS },
    wall: "#efe6d4",
    furniture: {
      wood: "#6b4a33",
      darkWood: "#3f2a1e",
      fabric: "#7a2e3a",
      fabricLight: "#e6d8bf",
      linen: "#f4ecdc",
      stone: "#f1ece2",
      cabinet: "#f1ece2",
      metal: "#b8a06a",
      porcelain: "#fbf8f1",
      plant: "#4e7a58",
      pot: "#9a6b45",
      rug: "#8a3b3b",
      steel: "#8c7a58",
    },
  },
];

export const DEFAULT_STYLE: ApartmentStyle = "warm";

export function apartmentStyle(value: string | null | undefined): StyleDefinition {
  return APARTMENT_STYLES.find((style) => style.value === value) ?? APARTMENT_STYLES[0];
}

export function isApartmentStyle(value: unknown): value is ApartmentStyle {
  return APARTMENT_STYLES.some((style) => style.value === value);
}
