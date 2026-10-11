import { APARTMENT_LAYOUTS, type ApartmentLayout } from "@/lib/apartment/layouts";
import type { ApartmentStyle } from "@/lib/apartment/styles";

export type Resident = {
  id: string;
  name: string;
  phone: string;
  building: string;
  apartmentNumber: string;
  signed: boolean;
  signedAt: string | null;
  projectId: string;
};

export type TimelineStep = {
  stage: string;
  completed: boolean;
  current?: boolean;
};

export type DocumentSection = { title: string; body: string };

export type DocumentItem = {
  id: string;
  title: string;
  type: "agreement" | "plan" | "info" | "other";
  /** One-line plain-language explanation shown on the document card. */
  description: string;
  requiresSignature?: boolean;
  /** The document text, written by the developer in the app (no PDF files). */
  content: DocumentSection[];
};

export const mockCompany = {
  id: "mock-company-1",
  name: "דקל בנייה בע\"מ",
  logoUrl: "/mock/logo-dekel.svg",
};

export const mockProject = {
  id: "mock-project-1",
  name: "שכונת הדקל",
  description: "התחדשות עירונית של שלושה בניינים ברחובות הרצל, ביאליק וויצמן.",
  signatureTarget: 80,
  status: "signing",
  progressStage: "חתימות",
  signaturePercentage: 68,
  signedCount: 34,
  totalResidents: 50,
  companyId: "mock-company-1",
  timeline: [
    { stage: "תכנון", completed: true },
    { stage: "היתר", completed: true },
    { stage: "חתימות", completed: false, current: true },
    { stage: "הריסה", completed: false },
    { stage: "בנייה", completed: false },
    { stage: "מסירה", completed: false },
  ] satisfies TimelineStep[],
};

export const mockResident: Resident = {
  id: "mock-resident-1",
  name: "יוסי כהן",
  phone: "050-1234567",
  building: "הרצל 15",
  apartmentNumber: "12",
  signed: false,
  signedAt: null,
  projectId: "mock-project-1",
};

export const mockResidentSigned: Resident = {
  id: "mock-resident-2",
  name: "שרה לוי",
  phone: "052-9876543",
  building: "הרצל 15",
  apartmentNumber: "8",
  signed: true,
  signedAt: "2026-05-15T10:30:00Z",
  projectId: "mock-project-1",
};

const demoLayout = APARTMENT_LAYOUTS[1];

export const mockApartmentFuture = {
  residentId: "mock-resident-1",
  sizeBefore: 80,
  sizeAfter: 93,
  roomsBefore: 3,
  roomsAfter: 4,
  balcony: true,
  balconySize: 9,
  parking: true,
  mamad: true,
  // No GLB yet — the viewer builds the apartment from `rooms` + `openings`. Set a URL to load a real model.
  model3dUrl: null as string | null,
  renderFallbackUrl: "/mock/apartment-render.svg",
  // The plan comes from a standard apartment type (lib/apartment/layouts.ts): the 2D plan and the 3D model use it.
  typeId: demoLayout.id,
  style: demoLayout.defaultStyle,
  rooms: demoLayout.rooms,
  openings: demoLayout.openings,
};

export type RoomType = "living" | "kitchen" | "bedroom" | "bathroom" | "mamad" | "balcony" | "hall" | "garden";

export type ApartmentRoom = {
  id: string;
  type: RoomType;
  name: string;
  size: number;
  layout: { x: number; z: number; w: number; d: number };
  outdoor?: boolean;
  // Optional hand-tuned tour camera (plan meters, y = height). Without it the camera is derived from the layout.
  camera?: { position: [number, number, number]; target: [number, number, number] };
};

export type ApartmentOpening = {
  type: "door" | "entrance" | "opening" | "slider" | "window";
  orientation: "horizontal" | "vertical";
  line: number;
  center: number;
  width: number;
};

export const mockAgreementSections = [
  {
    title: "1. הצדדים להסכם",
    body: "הסכם זה נערך בין דקל בנייה בע״מ (״היזם״) לבין בעלי הזכויות בדירה (״הדייר״) בפרויקט שכונת הדקל.",
  },
  {
    title: "2. התמורה לדייר",
    body: "הדייר יקבל דירה חדשה בשטח 95 מ״ר הכוללת 4 חדרים, ממ״ד, מרפסת שמש בשטח 12 מ״ר וחניה צמודה, ללא תשלום נוסף.",
  },
  {
    title: "3. דיור חלופי",
    body: "במהלך תקופת הבנייה יממן היזם שכר דירה חלופית ברמה דומה, וכן את הוצאות ההובלה בשני הכיוונים.",
  },
  {
    title: "4. ערבויות",
    body: "היזם ימסור לדייר ערבות בנקאית בגובה שווי הדירה החדשה, וכן ערבות לתשלום שכר הדירה, לפני מועד הפינוי.",
  },
  {
    title: "5. לוחות זמנים",
    body: "הפינוי יחל לאחר קבלת היתר בנייה וחתימת הרוב הנדרש בחוק. משך הבנייה הצפוי הוא 36 חודשים ממועד ההריסה.",
  },
  {
    title: "6. ייצוג משפטי",
    body: "הדייר זכאי לעורך דין מטעמו, שיכר טרחתו ימומן על ידי היזם, לצורך בדיקת ההסכם והליווי לאורך הפרויקט.",
  },
];

export const mockFaq = [
  { q: "מה קורה אם לא כל הדיירים חותמים?", a: "הפרויקט מתקדם לאחר שמושג הרוב הנדרש בחוק. אחוז החתימות מוצג בשקיפות בדשבורד." },
  { q: "מי משלם על הדירה החלופית?", a: "היזם מממן שכר דירה לכל תקופת הבנייה, כולל הובלות." },
  { q: "האם אפשר לבחור את מיקום הדירה החדשה?", a: "שיבוץ הדירות נעשה לפי מנגנון הוגן שמפורט בהסכם, תוך שמירה על קומה וכיוון דומים." },
  { q: "מתי אקבל מפתח?", a: "המסירה צפויה כ-36 חודשים לאחר ההריסה. ציר הזמן בדשבורד מתעדכן בכל שלב." },
];

export const mockBuildings = [
  { id: "b1", address: "הרצל 15", floors: 5, status: "occupied" as const, residents: 20, signed: 14 },
  { id: "b2", address: "ביאליק 8", floors: 4, status: "occupied" as const, residents: 18, signed: 12 },
  { id: "b3", address: "ויצמן 3", floors: 3, status: "occupied" as const, residents: 12, signed: 8 },
];

export const mockDocuments: DocumentItem[] = [
  {
    id: "d1",
    title: "הסכם פינוי-בינוי",
    type: "agreement",
    description: "המסמך המשפטי המרכזי — קרא בעיון לפני חתימה",
    requiresSignature: true,
    content: mockAgreementSections,
  },
  {
    id: "d2",
    title: "תוכנית דירה עתידית",
    type: "plan",
    description: "שרטוט הדירה החדשה שלך — גודל, חדרים, מרפסת",
    content: [],
  },
  {
    id: "d3",
    title: "מידע כללי על הפרויקט",
    type: "info",
    description: "שאלות ותשובות נפוצות על תהליך הפינוי-בינוי",
    content: mockFaq.map((item) => ({ title: item.q, body: item.a })),
  },
];

export type ResidentRow = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  building: string;
  apt: string;
  signed: boolean;
  /** Archived residents (signed, then removed) are hidden from the lists and can't log in. */
  archived?: boolean;
  /** The developer has set up this resident's future apartment. */
  hasApartment?: boolean;
};

export const mockResidentsTable: ResidentRow[] = (
  [
    { name: "יוסי כהן", phone: "050-1234567", building: "הרצל 15", apt: "12", signed: false },
    { name: "שרה לוי", phone: "052-9876543", building: "הרצל 15", apt: "8", signed: true },
    { name: "דוד מזרחי", phone: "054-1112233", building: "הרצל 15", apt: "3", signed: true },
    { name: "רחל אברמוב", phone: "050-4445566", building: "ביאליק 8", apt: "5", signed: false },
    { name: "משה גולדברג", phone: "052-7778899", building: "ביאליק 8", apt: "2", signed: true },
    { name: "מרים כהן", phone: "054-3334455", building: "ביאליק 8", apt: "7", signed: false },
    { name: "אברהם שפירא", phone: "050-6667788", building: "ויצמן 3", apt: "1", signed: true },
    { name: "אסתר רוזן", phone: "052-9990011", building: "ויצמן 3", apt: "4", signed: false },
    { name: "יעקב בן דוד", phone: "054-2223344", building: "ויצמן 3", apt: "6", signed: true },
    { name: "לאה פרץ", phone: "050-5556677", building: "הרצל 15", apt: "10", signed: false },
  ] satisfies Omit<ResidentRow, "id">[]
).map((row) => ({ id: `mock-${row.phone}`, ...row }));

/** Anything the shared apartment explorer (plan + 3D tour) can display. */
export type ApartmentModel = {
  rooms: ApartmentRoom[];
  openings: ApartmentOpening[];
  /** Interior design style (lib/apartment/styles.ts); missing = the default. */
  style?: ApartmentStyle;
  model3dUrl: string | null;
  renderFallbackUrl: string;
};

export type CompletedProject = {
  id: string;
  name: string;
  category: "מגורים" | "מסחרי";
  duration: string;
  units: number;
  beforeImageUrl: string;
  afterImageUrl: string;
  /**
   * A typical apartment layout from the project, shown as an example — never a specific resident's home.
   * MOCK: placeholder layouts for UI development; replace with the developer's real typical plans.
   */
  representativeApartment?: ApartmentModel;
  /** The standard apartment type the representative apartment was copied from (developer's edit form). */
  representativeTypeId?: string | null;
};

// Photos: free stock photos from Unsplash (public/showcase/CREDITS.md) — generic, not the actual projects.
export const mockCompletedProjects: CompletedProject[] = [
  {
    id: "cp1",
    name: "שכונת הרימון",
    category: "מגורים",
    duration: "36 חודשים",
    units: 120,
    beforeImageUrl: "/showcase/rimon-before.jpg",
    afterImageUrl: "/showcase/rimon-after.jpg",
    representativeApartment: representative(APARTMENT_LAYOUTS[3]),
    representativeTypeId: APARTMENT_LAYOUTS[3].id,
  },
  {
    id: "cp2",
    name: "מגדלי הים",
    category: "מגורים",
    duration: "42 חודשים",
    units: 200,
    beforeImageUrl: "/showcase/hayam-before.jpg",
    afterImageUrl: "/showcase/hayam-after.jpg",
    representativeApartment: representative(APARTMENT_LAYOUTS[2]),
    representativeTypeId: APARTMENT_LAYOUTS[2].id,
  },
  {
    // Commercial project: no representative apartment.
    id: "cp3",
    name: "גני יהודה",
    category: "מסחרי",
    duration: "28 חודשים",
    units: 45,
    beforeImageUrl: "/showcase/yehuda-before.jpg",
    afterImageUrl: "/showcase/yehuda-after.jpg",
  },
];

/** A completed project's example apartment: a copy of a standard type in its default style. */
function representative(layout: ApartmentLayout): ApartmentModel {
  return { rooms: layout.rooms, openings: layout.openings, style: layout.defaultStyle, model3dUrl: null, renderFallbackUrl: "/mock/apartment-render.svg" };
}

export const mockDeveloperStats = {
  totalResidents: 50,
  signedPercentage: 68,
  signedCount: 34,
  buildingsCount: 3,
  pendingSignatures: 16,
  documentsUploaded: 3,
};

export const mockCompanies = [
  { name: "דקל בנייה", projects: 4, residents: 200, signatureRate: 72 },
  { name: "עתיד אורבני", projects: 5, residents: 610, signatureRate: 66 },
  { name: "מגדלי המרכז", projects: 3, residents: 430, signatureRate: 81 },
];

// The standard apartment types (apartment_types) — the layouts in lib/apartment/layouts.ts.
export const mockApartmentTypes = APARTMENT_LAYOUTS.map(({ id, name, rooms, openings, defaultStyle }) => ({ id, name, rooms, openings, defaultStyle }));
