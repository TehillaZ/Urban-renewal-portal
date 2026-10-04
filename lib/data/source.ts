// Demo safety switch: NEXT_PUBLIC_DATA_SOURCE=supabase reads/writes the real database; anything else uses lib/mock.
export type DataSource = "mock" | "supabase";

export const dataSource: DataSource = process.env.NEXT_PUBLIC_DATA_SOURCE === "supabase" ? "supabase" : "mock";
