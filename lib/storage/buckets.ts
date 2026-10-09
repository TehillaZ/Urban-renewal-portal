// Storage buckets and their limits — must match supabase/migrations/20261009150000_storage.sql.
// Shared by the server (checks before handing out an upload URL) and the browser (file pickers).
export const BUCKETS = {
  documents: { public: false, maxBytes: 10 * 1024 * 1024, types: ["application/pdf"], accept: "application/pdf" },
  "models-3d": {
    public: true,
    maxBytes: 30 * 1024 * 1024,
    // Browsers often report .glb files as application/octet-stream.
    types: ["model/gltf-binary", "model/gltf+json", "application/octet-stream"],
    accept: ".glb,.gltf",
  },
  images: { public: true, maxBytes: 5 * 1024 * 1024, types: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"], accept: "image/*" },
} as const;

export type Bucket = keyof typeof BUCKETS;

export function formatBytes(bytes: number) {
  return bytes >= 1024 * 1024 ? `${Math.round(bytes / 1024 / 1024)}MB` : `${Math.max(1, Math.round(bytes / 1024))}KB`;
}
