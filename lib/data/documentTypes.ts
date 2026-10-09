import type { DocumentItem } from "@/lib/mock/data";

// Document types the developer can pick. "plan" also draws the resident's own floor plan under its text.
export const DOCUMENT_TYPES: { value: DocumentItem["type"]; label: string }[] = [
  { value: "agreement", label: "הסכם" },
  { value: "plan", label: "תוכנית" },
  { value: "info", label: "מידע" },
  { value: "other", label: "אחר" },
];

export function documentTypeLabel(type: DocumentItem["type"]) {
  return DOCUMENT_TYPES.find((item) => item.value === type)?.label ?? type;
}

export const DOCUMENT_LIMITS = { title: 120, description: 300, sections: 30, sectionTitle: 120, sectionBody: 5000 };
