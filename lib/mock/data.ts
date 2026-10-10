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

export const mockApartmentFuture = {
  residentId: "mock-resident-1",
  sizeBefore: 80,
  sizeAfter: 95,
  roomsBefore: 3,
  roomsAfter: 4,
  balcony: true,
  balconySize: 12,
  parking: true,
  mamad: true,
  // No GLB yet — the viewer builds the apartment from `rooms` + `openings`. Set a URL to load a real model.
  model3dUrl: null as string | null,
  renderFallbackUrl: "/mock/apartment-render.svg",
  // Single source of truth for the 2D plan and the 3D model.
  // layout: floor-plan rectangle in meters (x = width, z = depth); size = w × d.
  rooms: [
    { id: "living", type: "living", name: "סלון", size: 28, layout: { x: 0, z: 0, w: 7, d: 4 } },
    { id: "kitchen", type: "kitchen", name: "מטבח", size: 14, layout: { x: 7, z: 0, w: 3.5, d: 4 } },
    { id: "master", type: "bedroom", name: "חדר שינה ראשי", size: 16, layout: { x: 0, z: 4, w: 4, d: 4 } },
    { id: "bath", type: "bathroom", name: "חדר רחצה", size: 6, layout: { x: 4, z: 4, w: 1.5, d: 4 } },
    { id: "bedroom", type: "bedroom", name: "חדר שינה", size: 12, layout: { x: 5.5, z: 4, w: 3, d: 4 } },
    { id: "mamad", type: "mamad", name: "ממ״ד", size: 8, layout: { x: 8.5, z: 4, w: 2, d: 4 } },
    { id: "balcony", type: "balcony", name: "מרפסת", size: 12, layout: { x: 0, z: -3, w: 4, d: 3 }, outdoor: true },
  ] satisfies ApartmentRoom[],
  // Doors and windows sit on room edges: `line` is the wall's z (horizontal wall) or x (vertical wall),
  // `center`/`width` are measured along that wall, in meters.
  openings: [
    { type: "entrance", orientation: "vertical", line: 0, center: 3.1, width: 1 },
    { type: "slider", orientation: "horizontal", line: 0, center: 2, width: 2.2 },
    { type: "opening", orientation: "vertical", line: 7, center: 2, width: 2.6 },
    { type: "door", orientation: "horizontal", line: 4, center: 3.3, width: 0.9 },
    { type: "door", orientation: "horizontal", line: 4, center: 4.75, width: 0.8 },
    { type: "door", orientation: "horizontal", line: 4, center: 6.25, width: 0.9 },
    { type: "door", orientation: "horizontal", line: 4, center: 9.5, width: 0.8 },
    { type: "window", orientation: "horizontal", line: 0, center: 5.5, width: 1.8 },
    { type: "window", orientation: "horizontal", line: 0, center: 8.75, width: 1.4 },
    { type: "window", orientation: "vertical", line: 0, center: 1.2, width: 1.2 },
    { type: "window", orientation: "vertical", line: 10.5, center: 2, width: 1.2 },
    { type: "window", orientation: "vertical", line: 0, center: 6, width: 1.2 },
    { type: "window", orientation: "horizontal", line: 8, center: 2, width: 1.8 },
    { type: "window", orientation: "horizontal", line: 8, center: 4.75, width: 0.6 },
    { type: "window", orientation: "horizontal", line: 8, center: 7, width: 1.4 },
    { type: "window", orientation: "horizontal", line: 8, center: 9.5, width: 0.9 },
  ] satisfies ApartmentOpening[],
};

export type RoomType = "living" | "kitchen" | "bedroom" | "bathroom" | "mamad" | "balcony";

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

export const mockCompletedProjects: CompletedProject[] = [
  {
    id: "cp1",
    name: "שכונת הרימון",
    category: "מגורים",
    duration: "36 חודשים",
    units: 120,
    beforeImageUrl: "/mock/before-dekel.svg",
    afterImageUrl: "/mock/after-dekel.svg",
    representativeApartment: {
      model3dUrl: null,
      renderFallbackUrl: "/mock/apartment-render.svg",
      rooms: [
        { id: "living", type: "living", name: "סלון ופינת אוכל", size: 35, layout: { x: 0, z: 0, w: 7, d: 5 } },
        { id: "kitchen", type: "kitchen", name: "מטבח", size: 20, layout: { x: 7, z: 0, w: 4, d: 5 } },
        { id: "master", type: "bedroom", name: "חדר שינה ראשי", size: 16, layout: { x: 0, z: 5, w: 4, d: 4 } },
        { id: "bath", type: "bathroom", name: "חדר רחצה", size: 8, layout: { x: 4, z: 5, w: 2, d: 4 } },
        { id: "bedroom", type: "bedroom", name: "חדר שינה", size: 12, layout: { x: 6, z: 5, w: 3, d: 4 } },
        { id: "mamad", type: "mamad", name: "ממ״ד", size: 8, layout: { x: 9, z: 5, w: 2, d: 4 } },
        { id: "balcony", type: "balcony", name: "מרפסת", size: 15, layout: { x: 0, z: -3, w: 5, d: 3 }, outdoor: true },
      ],
      openings: [
        { type: "entrance", orientation: "vertical", line: 0, center: 3.8, width: 1 },
        { type: "slider", orientation: "horizontal", line: 0, center: 2.5, width: 2.4 },
        { type: "opening", orientation: "vertical", line: 7, center: 2.4, width: 3 },
        { type: "door", orientation: "horizontal", line: 5, center: 3.3, width: 0.9 },
        { type: "door", orientation: "horizontal", line: 5, center: 5, width: 0.8 },
        { type: "door", orientation: "horizontal", line: 5, center: 6.5, width: 0.9 },
        { type: "door", orientation: "horizontal", line: 5, center: 10, width: 0.8 },
        { type: "window", orientation: "vertical", line: 0, center: 1.5, width: 1.2 },
        { type: "window", orientation: "horizontal", line: 0, center: 6, width: 1.4 },
        { type: "window", orientation: "horizontal", line: 0, center: 9, width: 1.6 },
        { type: "window", orientation: "vertical", line: 11, center: 2.5, width: 1.2 },
        { type: "window", orientation: "vertical", line: 0, center: 7, width: 1.2 },
        { type: "window", orientation: "horizontal", line: 9, center: 2, width: 1.6 },
        { type: "window", orientation: "horizontal", line: 9, center: 5, width: 0.6 },
        { type: "window", orientation: "horizontal", line: 9, center: 7.5, width: 1.4 },
        { type: "window", orientation: "horizontal", line: 9, center: 10, width: 0.9 },
      ],
    },
  },
  {
    id: "cp2",
    name: "מגדלי הים",
    category: "מגורים",
    duration: "42 חודשים",
    units: 200,
    beforeImageUrl: "/mock/before-dekel.svg",
    afterImageUrl: "/mock/after-dekel.svg",
    representativeApartment: {
      model3dUrl: null,
      renderFallbackUrl: "/mock/apartment-render.svg",
      rooms: [
        { id: "living", type: "living", name: "סלון", size: 26, layout: { x: 0, z: 0, w: 6.5, d: 4 } },
        { id: "kitchen", type: "kitchen", name: "מטבח", size: 12, layout: { x: 6.5, z: 0, w: 3, d: 4 } },
        { id: "master", type: "bedroom", name: "חדר שינה ראשי", size: 16, layout: { x: 0, z: 4, w: 4, d: 4 } },
        { id: "bath", type: "bathroom", name: "חדר רחצה", size: 6, layout: { x: 4, z: 4, w: 1.5, d: 4 } },
        { id: "mamad", type: "mamad", name: "ממ״ד", size: 10, layout: { x: 5.5, z: 4, w: 2.5, d: 4 } },
        { id: "bath2", type: "bathroom", name: "חדר רחצה נוסף", size: 6, layout: { x: 8, z: 4, w: 1.5, d: 4 } },
        { id: "balcony", type: "balcony", name: "מרפסת", size: 13, layout: { x: 0, z: -2, w: 6.5, d: 2 }, outdoor: true },
      ],
      openings: [
        { type: "entrance", orientation: "vertical", line: 0, center: 2.6, width: 1 },
        { type: "slider", orientation: "horizontal", line: 0, center: 3.25, width: 2.6 },
        { type: "opening", orientation: "vertical", line: 6.5, center: 2, width: 2.4 },
        { type: "door", orientation: "horizontal", line: 4, center: 3, width: 0.9 },
        { type: "door", orientation: "horizontal", line: 4, center: 4.75, width: 0.8 },
        { type: "door", orientation: "horizontal", line: 4, center: 6, width: 0.8 },
        { type: "door", orientation: "horizontal", line: 4, center: 8.75, width: 0.7 },
        { type: "window", orientation: "vertical", line: 0, center: 1, width: 0.9 },
        { type: "window", orientation: "horizontal", line: 0, center: 8, width: 1.4 },
        { type: "window", orientation: "vertical", line: 9.5, center: 2, width: 1.2 },
        { type: "window", orientation: "vertical", line: 0, center: 6, width: 1.2 },
        { type: "window", orientation: "horizontal", line: 8, center: 2, width: 1.6 },
        { type: "window", orientation: "horizontal", line: 8, center: 4.75, width: 0.6 },
        { type: "window", orientation: "horizontal", line: 8, center: 6.75, width: 0.9 },
        { type: "window", orientation: "horizontal", line: 8, center: 8.75, width: 0.5 },
      ],
    },
  },
  {
    // Commercial project: no representative apartment.
    id: "cp3",
    name: "גני יהודה",
    category: "מסחרי",
    duration: "28 חודשים",
    units: 45,
    beforeImageUrl: "/mock/before-dekel.svg",
    afterImageUrl: "/mock/after-dekel.svg",
  },
];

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

// The standard apartment types (apartment_types), made from the layouts above. Fixed ids so the seed can link the demo apartment.
export const mockApartmentTypes = [
  { id: "00000000-0000-4000-8000-000000000401", name: "4 חדרים — טיפוס A", ...pickLayout(mockApartmentFuture) },
  { id: "00000000-0000-4000-8000-000000000402", name: "4 חדרים מרווחת — טיפוס B", ...pickLayout(mockCompletedProjects[0].representativeApartment!) },
  { id: "00000000-0000-4000-8000-000000000403", name: "3 חדרים — טיפוס C", ...pickLayout(mockCompletedProjects[1].representativeApartment!) },
];

function pickLayout({ rooms, openings }: { rooms: ApartmentRoom[]; openings: ApartmentOpening[] }) {
  return { rooms, openings };
}
