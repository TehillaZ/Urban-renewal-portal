# UI.MD — תכנון ממשק ויזואלי

> מסמך תכנון UI/UX ייעודי למערכת פינוי-בינוי.
> **גישה:** UI First עם Mock Data → אישור ויזואלי → חיבור Supabase.
> **קשור ל:** [PLAN.MD](./PLAN.MD) (ארכיטקטורה, DB, Build Order טכני)

---

## תוכן עניינים

0. [מבוא](#0-מבוא)
1. [Design System — Dark Luxury](#1-design-system--dark-luxury)
2. [שכבת Mock Data](#2-שכבת-mock-data)
3. [שלבי UI](#3-שלבי-ui)
4. [מפרט מסך-מסך (Appendix)](#4-מפרט-מסך-מסך-appendix)
5. [אדמין — MVP UI](#5-אדמין--mvp-ui)
6. [Component Inventory](#6-component-inventory)
7. [Mock → Production Checklist](#7-mock--production-checklist)

---

## 0. מבוא

### מטרת המסמך

מסמך זה מתאר **איך האפליקציה תיראה ותרגיש** — מסך אחר מסך, עם נתוני דמה, לפני חיבור ל-Supabase.

| מסמך | תפקיד |
|------|-------|
| **PLAN.MD** | ארכיטקטורה, DB, אינטגרציות, Build Order טכני |
| **UI.MD** | עיצוב, מסכים, mock data, שלבי UI, wireframes |

### אסטרategia: Mock First

```mermaid
flowchart LR
    subgraph phaseUI [UI Phases 1-5]
        DS[DesignSystem]
        Mock[MockDataLayer]
        Resident[ResidentScreens]
        Developer[DeveloperScreens]
        Polish[PolishAndResponsive]
    end
    subgraph phaseDB [Phase 6 - Future]
        Supabase[Supabase Integration]
    end
    DS --> Mock
    Mock --> Resident
    Mock --> Developer
    Resident --> Polish
    Developer --> Polish
    Polish --> Supabase
```

**עקרון:** כל מסך נבנה ונבדק עם **נתוני דמה קבועים** (`lib/mock/data.ts`). רק אחרי אישור ויזואלי — מחליפים ב-Supabase queries.

### מפת Routes

| Route | מסך | תפקיד | שלב UI |
|-------|-----|-------|--------|
| `/login` | התחברות | כולם | UI-1 |
| `/dashboard` | דשבורד דייר | resident | UI-2 |
| `/apartment` | דירה עתידית | resident | UI-2 / UI-4 |
| `/documents` | מסמכים | resident | UI-2 |
| `/sign` | חתימה | resident | UI-2 |
| `/completed-projects` | פרויקטים קודמים | resident | UI-2 / UI-4 |
| `/developer` | דשבורד יזם | developer | UI-3 |
| `/developer/projects` | רשימת פרויקטים | developer | UI-3 |
| `/developer/projects/[id]` | פרויקט בודד | developer | UI-3 |
| `/developer/residents` | ניהול דיירים | developer | UI-3 |
| `/developer/documents` | העלאת מסמכים | developer | UI-3 |
| `/admin` | דשבורד אדמין | admin | UI-3 (בסיסי) |
| `/admin/analytics` | אנליטיקות | admin | UI-3 (בסיסי) |

### Resident Navigation Map

```mermaid
flowchart TB
    Login["/login"] --> Dashboard["/dashboard"]
    Dashboard --> Apartment["/apartment"]
    Dashboard --> Documents["/documents"]
    Dashboard --> Sign["/sign"]
    Dashboard --> Completed["/completed-projects"]
    subgraph bottomNav [Bottom Nav - Mobile]
        Dashboard
        Apartment
        Documents
        Sign
    end
```

### Screen State Machine — דייר

```mermaid
stateDiagram-v2
    [*] --> Unsigned: login
    Unsigned --> ViewingDocs: open documents
    ViewingDocs --> Signing: go to sign
    Signing --> Signed: submit signature
    Signed --> DashboardSigned: redirect dashboard
    DashboardSigned --> [*]
    Unsigned --> DashboardUnsigned: view dashboard
    DashboardUnsigned --> Unsigned
```

---

## 1. Design System — Dark Luxury

עיצוב כהה יוקרתי שמעביר **אמינות, יוקרה ועתיד**. מיושם מהשלב הראשון (UI-1), לא רק בסוף.

### 1.1 Color Tokens

| Token | Hex | Tailwind | שימוש |
|-------|-----|----------|-------|
| `bg-primary` | `#0A0A0F` | `bg-[#0A0A0F]` | רקע ראשי, body |
| `bg-secondary` | `#12121A` | `bg-[#12121A]` | כרטיסים, panels |
| `bg-elevated` | `#1A1A24` | `bg-[#1A1A24]` | modals, dropdowns |
| `accent-gold` | `#C9A962` | `text-[#C9A962]` | CTA, highlights, progress |
| `accent-blue` | `#1E3A5F` | `bg-[#1E3A5F]` | secondary buttons, links |
| `text-primary` | `#F5F5F0` | `text-[#F5F5F0]` | כותרות, body |
| `text-secondary` | `#A0A0A8` | `text-[#A0A0A8]` | captions, hints |
| `success` | `#4ADE80` | `text-green-400` | חתום, הצלחה |
| `warning` | `#FB923C` | `text-orange-400` | ממתין, pending |
| `error` | `#F87171` | `text-red-400` | שגיאות |
| `border` | `#2A2A35` | `border-[#2A2A35]` | גבולות כרטיסים |

**Gradient רקע (Login / Hero):**
```
bg-gradient-to-br from-[#0A0A0F] via-[#12121A] to-[#1E3A5F]/30
```

### 1.2 Spacing Scale

| Token | Value | Tailwind | שימוש |
|-------|-------|----------|-------|
| `xs` | 4px | `p-1`, `gap-1` | אייקונים צמודים |
| `sm` | 8px | `p-2`, `gap-2` | padding פנימי קטן |
| `md` | 16px | `p-4`, `gap-4` | padding כרטיסים |
| `lg` | 24px | `p-6`, `gap-6` | margin בין sections |
| `xl` | 32px | `p-8`, `gap-8` | page padding |
| `2xl` | 48px | `p-12` | hero sections |

### 1.3 Border Radius

| Token | Value | Tailwind | שימוש |
|-------|-------|----------|-------|
| `sm` | 8px | `rounded-lg` | buttons, inputs |
| `md` | 12px | `rounded-xl` | cards |
| `lg` | 16px | `rounded-2xl` | modals, hero |
| `full` | 9999px | `rounded-full` | badges, avatars |

### 1.4 Shadows

| Token | CSS | שימוש |
|-------|-----|-------|
| `shadow-card` | `0 4px 24px rgba(0,0,0,0.4)` | כרטיסים |
| `shadow-elevated` | `0 8px 32px rgba(0,0,0,0.5)` | modals |
| `shadow-glow-gold` | `0 0 20px rgba(201,169,98,0.15)` | CTA hover |

### 1.5 Typography

**Fonts:** Heebo (headings), Rubik (body) — Google Fonts, Hebrew subset.

| Style | Font | Size | Weight | Tailwind |
|-------|------|------|--------|----------|
| H1 | Heebo | 32px | 700 | `text-3xl font-bold font-heebo` |
| H2 | Heebo | 24px | 700 | `text-2xl font-bold font-heebo` |
| H3 | Heebo | 20px | 600 | `text-xl font-semibold font-heebo` |
| H4 | Heebo | 18px | 600 | `text-lg font-semibold font-heebo` |
| Body | Rubik | 16px | 400 | `text-base font-rubik` |
| Body Small | Rubik | 14px | 400 | `text-sm font-rubik` |
| Caption | Rubik | 12px | 400 | `text-xs text-secondary` |
| Data/Numbers | Rubik | 16-24px | 500 | `font-medium tabular-nums` |

### 1.6 Components — Spec

#### Button

| Variant | רקע | טקסט | Border |
|---------|-----|------|--------|
| Primary | `accent-gold` | `#0A0A0F` | — |
| Secondary | transparent | `accent-gold` | `accent-gold` |
| Ghost | transparent | `text-primary` | — |
| Danger | `#F87171/20` | `error` | — |

- Height: 44px (mobile touch target)
- Padding: `px-6 py-3`
- Radius: `rounded-lg`
- States: hover (brightness +5%), focus (ring gold), disabled (opacity 50%)

#### Card

```
bg-secondary/80 backdrop-blur-sm border border-border rounded-xl p-6 shadow-card
```

- Glassmorphism: `backdrop-blur-sm`, opacity 80%
- Hover (interactive): `border-accent-gold/30`, `shadow-glow-gold`

#### Badge / StatusBadge

| Status | רקע | טקסט | אייקון |
|--------|-----|------|--------|
| ממתין לחתימה | `warning/20` | `warning` | clock |
| חתמת | `success/20` | `success` | check |
| בתהליך | `accent-blue/20` | `accent-gold` | spinner |

#### ProgressBar

- Track: `bg-elevated`, height 8px, `rounded-full`
- Fill: gradient `from-accent-gold to-accent-gold/70`
- Label: "68% (34/50 דיירים)" — `text-secondary` מעל

#### Input / OTP

- Background: `bg-elevated`
- Border: `border-border`, focus: `border-accent-gold`
- Height: 48px
- OTP: 6 boxes, 48x56px each, gap 8px, monospace digits

#### Timeline

- Line: `bg-border`, 2px
- Dot active: `bg-accent-gold`, 12px, ring glow
- Dot completed: `bg-success`
- Dot pending: `bg-border`, hollow

### 1.7 RTL Rules

- `dir="rtl"` על `<html>` ו-`<body>`
- Logical properties: `ms-`, `me-`, `ps-`, `pe-` (לא `ml-`/`mr-`)
- Icons directional: chevron-left = "חזרה", chevron-right = "המשך"
- Bottom nav: סדר מימין לשמאל (דשבורד ראשון מימין)

### 1.8 Breakpoints

| Name | Width | Layout |
|------|-------|--------|
| `sm` | 640px | mobile landscape |
| `md` | 768px | tablet — sidebar מתחיל |
| `lg` | 1024px | desktop — full layout |
| `xl` | 1280px | wide — max-width container |

**Mobile-first:** Bottom nav עד `md`, Sidebar מ-`md` ומעלה.

---

## 2. שכבת Mock Data

### 2.1 קובץ עתידי

```
lib/mock/
├── data.ts          — כל ה-fixtures
├── auth.ts          — mock login (OTP 123456)
└── hooks.ts         — useMockResident(), useMockProject()
```

### 2.2 Mock Auth

| פרמטר | ערך |
|-------|-----|
| OTP תקף | `123456` (תמיד עובר) |
| Redirect resident | `/dashboard` |
| Redirect developer | `/developer` |
| Redirect admin | `/admin` |
| Dev toolbar | switch role + signed/unsigned variant |

### 2.3 Fixtures — פרויקט דמה

**פרויקט:** שכונת הדקל  
**יזם:** דקל בנייה בע"מ  
**סטטוס:** signing (שלב חתימות)  
**דיירים:** 50 | **חתומים:** 34 | **אחוז:** 68%

#### mockCompany

```typescript
{
  id: "mock-company-1",
  name: "דקל בנייה בע\"מ",
  logoUrl: "/mock/logo-dekel.png"
}
```

#### mockProject

```typescript
{
  id: "mock-project-1",
  name: "שכונת הדקל",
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
    { stage: "מסירה", completed: false }
  ]
}
```

#### mockResident (לא חתום)

```typescript
{
  id: "mock-resident-1",
  name: "יוסי כהן",
  phone: "050-1234567",
  building: "הרצל 15",
  apartmentNumber: "12",
  signed: false,
  signedAt: null,
  projectId: "mock-project-1"
}
```

#### mockResidentSigned (variant)

```typescript
{
  id: "mock-resident-2",
  name: "שרה לevi",
  phone: "052-9876543",
  building: "הרצל 15",
  apartmentNumber: "8",
  signed: true,
  signedAt: "2026-05-15T10:30:00Z",
  projectId: "mock-project-1"
}
```

#### mockApartmentFuture

```typescript
{
  residentId: "mock-resident-1",
  sizeBefore: 80,
  sizeAfter: 95,
  roomsBefore: 3,
  roomsAfter: 4,
  balcony: true,
  balconySize: 12,
  parking: true,
  mamad: true,
  model3dUrl: "/mock/apartment.glb",
  rooms: [
    { name: "סalon", size: 28 },
    { name: "מטבח", size: 14 },
    { name: "חדר שינה ראשי", size: 16 },
    { name: "חדר שינה", size: 12 },
    { name: "חדר רחצה", size: 6 },
    { name: "מרפסת", size: 12 }
  ]
}
```

#### mockBuildings

```typescript
[
  { id: "b1", address: "הרצל 15", floors: 5, residents: 20, signed: 14 },
  { id: "b2", address: "בialik 8", floors: 4, residents: 18, signed: 12 },
  { id: "b3", address: "ויצמן 3", floors: 3, residents: 12, signed: 8 }
]
```

#### mockDocuments

```typescript
[
  {
    id: "d1",
    title: "הסכם פינוי-בינוי",
    type: "agreement",
    description: "המסמך המשפטי המרכזי — קרא בעיון לפני חתימה",
    requiresSignature: true
  },
  {
    id: "d2",
    title: "תוכנית דירה עתידית",
    type: "plan",
    description: "שרטוט הדירה החדשה שלך — גודל, חדרים, מרפסת"
  },
  {
    id: "d3",
    title: "מידע כללי על הפרויקט",
    type: "info",
    description: "שאלות ותשובות נפוצות על תהליך הפינוי-בינוי"
  }
]
```

#### mockResidentsTable (10 שורות לטבלת יזם)

```typescript
[
  { name: "יוסי כהן", phone: "050-1234567", building: "הרצל 15", apt: "12", signed: false },
  { name: "שרה לevi", phone: "052-9876543", building: "הרצל 15", apt: "8", signed: true },
  { name: "דוד מזרחi", phone: "054-1112233", building: "הרצל 15", apt: "3", signed: true },
  { name: "רחל אbramov", phone: "050-4445566", building: "בialik 8", apt: "5", signed: false },
  { name: "משה גoldberg", phone: "052-7778899", building: "בialik 8", apt: "2", signed: true },
  { name: "מiriam כהן", phone: "054-3334455", building: "בialik 8", apt: "7", signed: false },
  { name: "אbraham שapira", phone: "050-6667788", building: "ויצמן 3", apt: "1", signed: true },
  { name: "Esther רosen", phone: "052-9990011", building: "ויצמן 3", apt: "4", signed: false },
  { name: "Yaakov בen-david", phone: "054-2223344", building: "ויצמן 3", apt: "6", signed: true },
  { name: "Leah פרץ", phone: "050-5556677", building: "הרצל 15", apt: "10", signed: false }
]
```

#### mockCompletedProjects

```typescript
[
  {
    id: "cp1",
    name: "שכונת הרimon",
    category: "מגורים",
    duration: "36 חודשים",
    units: 120,
    beforeImage: "/mock/before-rimon.jpg",
    afterImage: "/mock/after-rimon.jpg"
  },
  {
    id: "cp2",
    name: "מגדלי הים",
    category: "מגורים",
    duration: "42 חודשים",
    units: 200,
    beforeImage: "/mock/before-sea.jpg",
    afterImage: "/mock/after-sea.jpg"
  },
  {
    id: "cp3",
    name: "גני יהודה",
    category: "מסחרי",
    duration: "28 חודשים",
    units: 45,
    beforeImage: "/mock/before-gani.jpg",
    afterImage: "/mock/after-gani.jpg"
  }
]
```

#### mockDeveloperStats

```typescript
{
  totalResidents: 50,
  signedPercentage: 68,
  signedCount: 34,
  buildingsCount: 3,
  pendingSignatures: 16,
  documentsUploaded: 3
}
```

---

## 3. שלבי UI

### סקירה

| שלב | שם | מסכים | תלויות |
|-----|-----|-------|--------|
| UI-1 | Shell + Login Mock | login | — |
| UI-2 | פורטל דייר | dashboard, apartment, documents, sign, completed | UI-1 |
| UI-3 | פanel יזם + אדמין בסיסי | developer/*, admin/* | UI-1 |
| UI-4 | 3D + Before/After | apartment, completed-projects | UI-2 |
| UI-5 | Polish | כל המסכים | UI-2, UI-3, UI-4 |
| UI-6 | מעבר ל-Supabase | — | UI-5 + PLAN.MD |

---

### שלב UI-1: Shell + Design System + Login Mock

**מטרה:** שלד אפליקציה, theme כהה, login עובד עם mock.

**קבצים עתידיים:**
```
app/layout.tsx              — dir=rtl, fonts, dark bg
app/(auth)/login/page.tsx
app/globals.css             — CSS variables, tokens
components/ui/Button.tsx
components/ui/Input.tsx
components/ui/Card.tsx
lib/mock/auth.ts
tailwind.config.ts          — colors, fonts
```

#### מסך: Login (`/login`)

**Wireframe:**
```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                    [gradient background]                    │
│                                                             │
│              ┌─────────────────────────┐                    │
│              │       [ Renewal ]       │                    │
│              │                         │                    │
│              │   ברוכים הבאים          │                    │
│              │   לפortal פינוי-בינוי   │                    │
│              │                         │                    │
│              │   ┌─────────────────┐   │                    │
│              │   │ name@example.com│   │  ← email          │
│              │   └─────────────────┘   │                    │
│              │                         │                    │
│              │   [ שלח קוד ]           │  ← primary CTA    │
│              │                         │                    │
│              │   ┌─┬─┬─┬─┬─┬─┐       │                    │
│              │   │1│2│3│4│5│6│       │  ← code (step 2)  │
│              │   └─┴─┴─┴─┴─┴─┘       │                    │
│              │                         │                    │
│              │   [ היכנס ]             │                    │
│              │                         │                    │
│              └─────────────────────────┘                    │
│                                                             │
│              Powered by Renewal Platform                    │
└─────────────────────────────────────────────────────────────┘
```

**מפרט:**
- Card: max-width 400px, centered, `bg-secondary/90`, `backdrop-blur`
- Step 1: email input → "שלח קוד" (קוד בן 6 ספרות נשלח במייל, דרך Resend)
- Step 2: 6 תיבות לקוד → "היכנס" ← מעבר למסך התפקיד (דייר / יזם / אדמין)
- מיילים שמותר להם לבחור תפקיד (`MULTI_ROLE_EMAILS`) רואים בשלב 2 גם "היכנס בתור" (דייר / יזם / אדמין)
- מייל ההדגמה (`demo@renewal.demo`, עד `DEMO_LOGIN_UNTIL`): אין קוד — רק "היכנס בתור" ו"היכנס"
- כניסה בלי מסך הזה: קישור כניסה אישי (`/auth/invite`) — מסך "שלום X, ברוכים הבאים" עם כפתור "כניסה לפורטל"
- Error state: "קוד שגוי או שפג תוקפו" / "המייל לא רשום במערכת" (border red)
- Mock mode (בלי Supabase): קוד `123456`, בחירת תפקיד במסך

**Acceptance Criteria:**
- [ ] RTL, dark theme, responsive mobile
- [x] מייל + קוד (2 שלבים) עובד
- [x] Redirect ל-dashboard / developer / admin לפי התפקיד

---

### שלב UI-2: פורטל דייר (Mock)

**מטרה:** כל מסכי הדייר — ליבת החוויה.

#### Layout משותף — Resident Shell

```
┌─────────────────────────────────────────────────────────────┐
│  [Logo]                    שלום, יוסי          [יציאה]     │  ← Header
├─────────────────────────────────────────────────────────────┤
│                                                             │
│                    { page content }                         │
│                                                             │
├─────────────────────────────────────────────────────────────┤
│   [דשבורד]  [דירה]  [מסמכים]  [חתימה]                       │  ← Bottom Nav (mobile)
└─────────────────────────────────────────────────────────────┘
```

- **Mobile:** Bottom nav קבוע, 4 tabs, active = accent gold
- **Desktop (md+):** Side nav שמאלי (240px) או top tabs — אותם 4 + "פרויקטים קודמים"

---

#### מסך 2.1 — דשבורד (`/dashboard`)

**Wireframe (unsigned):**
```
┌─────────────────────────────────────────────────────────────┐
│  [Logo]                              שלום, יוסי  [יציאה]  │
├─────────────────────────────────────────────────────────────┤
│  פרויקט: שכונת הדקל                                         │
│                                                             │
│  ┌─────────────────────────┐  ┌──────────────────────────┐  │
│  │                         │  │  מה אתה מקבל             │  │
│  │   [ 3D Preview ]        │  │  ─────────────────       │  │
│  │   placeholder gradient  │  │  95 מ"ר  (+15)           │  │
│  │                         │  │  4 חדרים (+1)            │  │
│  │   [צפה בדירה המלאה →]   │  │  מרפסת 12 מ"ר            │  │
│  │                         │  │  ממ"ד  ·  חניה           │  │
│  └─────────────────────────┘  └──────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  התקדמות חתימות בפרויקט                              │   │
│  │  ████████████████░░░░░░░░░░  68%  (34/50 דיירים)    │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │ [ממתין]      │  │ 3 מסמכים    │  │  חתום על ההסכם → │   │
│  │ לחתימה       │  │  לצפייה      │  │  [PRIMARY CTA]   │   │
│  └──────────────┘  └──────────────┘  └──────────────────┘   │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  ציר זמן פרויקט                                      │   │
│  │  ●────●────●────○────○────○                          │   │
│  │  תכנון  היתר  חתימות  הריסה  בנייה  מסירה           │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  [ פרויקטים קודמים של דקל בנייה → ]                         │
└─────────────────────────────────────────────────────────────┘
```

**Wireframe (signed variant):**
- StatusBadge: "חתמת!" (ירוק) במקום "ממתין לחתימה"
- CTA card: "צפה באישור החתימה" (secondary) במקום "חתום על ההסכם"
- Progress bar: אותו ערך (68%) — לא משתנה per resident

**Mock data:** `mockResident`, `mockApartmentFuture`, `mockProject`

**States:**
| State | תיאור |
|-------|-------|
| Default (unsigned) | CTA חתימה בולט, badge כתום |
| Signed | badge ירוק, CTA משני |
| Loading | skeleton cards |

---

#### מסך 2.2 — דירה עתידית (`/apartment`)

**Wireframe:**
```
┌─────────────────────────────────────────────────────────────┐
│  ← חזרה          הדירה העתידית שלך                         │
├──────────────────────────────────┬──────────────────────────┤
│                                  │  פירוט חדרים             │
│                                  │  ─────────────           │
│                                  │  סalon        28 מ"ר     │
│      [ 3D Viewer Area ]          │  מטבח         14 מ"ר     │
│      placeholder / GLB           │  חדר שינה ראשי 16 מ"ר   │
│                                  │  חדר שינה      12 מ"ר    │
│      [rotate] [zoom] hints       │  חדר רחצה      6 מ"ר     │
│                                  │  מרפסת         12 מ"ר    │
│                                  │                          │
│                                  │  ─── השוואה ───          │
│                                  │  לפני: 80 מ"ר, 3 חדרים  │
│                                  │  אחרי: 95 מ"ר, 4 חדרים  │
└──────────────────────────────────┴──────────────────────────┘
```

**UI-2:** placeholder — gradient box + טקst "מודל 3D — בקרוב"  
**UI-4:** Three.js viewer + mock GLB

**Mock data:** `mockApartmentFuture`

---

#### מסך 2.3 — מסמכים (`/documents`)

**Wireframe:**
```
┌─────────────────────────────────────────────────────────────┐
│  ← חזרה                    מסמכים                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  [PDF icon]  הסכם פינוי-בינוי                        │   │
│  │  המסמך המשפטי המרכזי — קרא בעיון לפני חתימה          │   │
│  │  [דורש חתימה]                        [צפה →]        │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  [Plan icon]  תוכנית דירה עתידית                     │   │
│  │  שרטוט הדירה החדשה שלך                               │   │
│  │                                        [צפה →]        │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  [Info icon]  מידע כללי על הפרויקט                   │   │
│  │  שאלות ותשובות נפוצות                                │   │
│  │                                        [צפה →]        │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**PDF Viewer (modal/drawer):**
```
┌─────────────────────────────────────────────────────────────┐
│  [X סגור]              הסכם פינוי-בינוי                     │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐   │
│  │                                                      │   │
│  │              [ PDF iframe / placeholder ]            │   │
│  │                                                      │   │
│  └──────────────────────────────────────────────────────┘   │
│  [ חתום על מסמך זה → ]  (רק ל-agreement)                   │
└─────────────────────────────────────────────────────────────┘
```

**Empty state:** אייקון + "אין מסמכים להצגה" + "היזם יעלה מסמכים בקרוב"

**Mock data:** `mockDocuments`

---

#### מסך 2.4 — חתימה (`/sign`)

**Wireframe (unsigned):**
```
┌─────────────────────────────────────────────────────────────┐
│  ← חזרה                  חתימה על הסכם                       │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────────────────────────────────────────┐   │
│  │  הסכם פינוי-בינוי — פרויקט "שכונת הדקל"             │   │
│  │  ─────────────────────────────────────────────       │   │
│  │  [Mock agreement text — scrollable]                  │   │
│  │  הנך מסכים/ה לתהליך פינוי-בינוי...                  │   │
│  │  ...                                                  │   │
│  └──────────────────────────────────────────────────────┘   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  חתימה דigitally:                                    │   │
│  │  ┌────────────────────────────────────────────────┐  │   │
│  │  │         [Canvas — צייר כאן]                    │  │   │
│  │  └────────────────────────────────────────────────┘  │   │
│  │  [נקה]                                               │   │
│  └──────────────────────────────────────────────────────┘   │
│  ☐ קראתי את ההסכם ואני מאשר/ת את תנאיו                    │
│              [ אישור וחתימה סופית ]  ← disabled עד check   │
└─────────────────────────────────────────────────────────────┘
```

**Success state:**
```
┌─────────────────────────────────────────────────────────────┐
│                    [checkmark icon]                         │
│                  החתימה הושלמה בהצלחה!                      │
│           תודה, יוסי. אישור נשלח למייל שלך.               │
│              [ חזרה לדשבורד ]                               │
└─────────────────────────────────────────────────────────────┘
```

**Signed state (already signed):** הודעה "כבר חתמת על ההסכם" + תאריך + לינק לדשבורד — ללא canvas

**Mock:** local state update — `signed = true` ב-session (לא DB)

---

#### מסך 2.5 — פרויקטים קודמים (`/completed-projects`)

**Wireframe:**
```
┌─────────────────────────────────────────────────────────────┐
│  ← חזרה              פרויקטים שהסתיימו                      │
├─────────────────────────────────────────────────────────────┤
│  [ הכל ]  [ מגורים ]  [ מסחרי ]          ← filter chips    │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  שכונת הרimon                                         │   │
│  │  ┌──────────────┬──────────────┐                       │   │
│  │  │   BEFORE     │    AFTER     │  ← slider           │   │
│  │  │   [image]    │   [image]    │                       │   │
│  │  └──────────────┴──────────────┘                       │   │
│  │  120 יח"ד  ·  36 חודשים  ·  מגורים                    │   │
│  └──────────────────────────────────────────────────────┘   │
│  ... (2 cards נוספים)                                       │
└─────────────────────────────────────────────────────────────┘
```

**UI-2:** placeholder images (gradient boxes)  
**UI-4:** תמונות אמיתיות מ-`/public/mock/`

**Mock data:** `mockCompletedProjects`

---

### שלב UI-3: פanel יזם + אדמין בסיסי (Mock)

#### Developer Sidebar Structure

```mermaid
flowchart TB
    subgraph sidebar [Developer Sidebar]
        Dash[Dashboard]
        Projects[Projects]
        Residents[Residents]
        Docs[Documents]
        Settings[Settings]
    end
    Dash --> Projects
    Projects --> ProjectDetail[Project Detail]
    ProjectDetail --> Residents
    ProjectDetail --> Docs
```

**Layout:**
```
┌──────────┬──────────────────────────────────────────────────┐
│ [Logo]   │  { page title }                    [actions]     │
│          ├──────────────────────────────────────────────────┤
│  דשבורד  │                                                  │
│  פרויקטים│              { content area }                    │
│  דיירים  │                                                  │
│  מסמכים  │                                                  │
│  ──────  │                                                  │
│  הגדרות  │                                                  │
│  [יציאה] │                                                  │
└──────────┴──────────────────────────────────────────────────┘
```

- **Desktop:** sidebar 240px, fixed
- **Mobile:** hamburger → drawer overlay

---

#### מסך 3.1 — דשבורד יזם (`/developer`)

**Wireframe:**
```
┌──────────┬──────────────────────────────────────────────────┐
│ Sidebar  │  דשבורד — שכונת הדקל                            │
│          ├──────────────────────────────────────────────────┤
│          │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐  │
│          │  │   50    │ │   68%   │ │    3    │ │   16    │  │
│          │  │ דיירים  │ │ חתומים  │ │ בניינים │ │ ממתינים │  │
│          │  └─────────┘ └─────────┘ └─────────┘ └─────────┘  │
│          │                                                  │
│          │  ┌────────────────────────────────────────────┐  │
│          │  │ בניין       │ דיירים │ חתומים │ % │ פעולות│  │
│          │  ├─────────────┼────────┼────────┼───┼───────┤  │
│          │  │ הרצל 15     │   20   │   14   │70%│ [···] │  │
│          │  │ בialik 8    │   18   │   12   │67%│ [···] │  │
│          │  │ ויצמן 3     │   12   │    8   │67%│ [···] │  │
│          │  └────────────────────────────────────────────┘  │
│          │  [+ הוסף דייר]  [העלה מסמך]  [שלח עדכון]         │
└──────────┴──────────────────────────────────────────────────┘
```

**Mock data:** `mockDeveloperStats`, `mockBuildings`

---

#### מסך 3.2 — רשימת פרויקטים (`/developer/projects`)

**Wireframe:**
```
┌──────────┬──────────────────────────────────────────────────┐
│ Sidebar  │  פרויקטים                    [+ פרויקט חדש]     │
│          ├──────────────────────────────────────────────────┤
│          │  ┌────────────────────────────────────────────┐  │
│          │  │ שכונת הדקל  │ signing │ 68% │ 50 דיירים  │  │
│          │  │ [פתח →]                                    │  │
│          │  └────────────────────────────────────────────┘  │
│          │  (פרויקטים נוספים — mock: 1 פרויקט ב-MVP)       │
└──────────┴──────────────────────────────────────────────────┘
```

**Modal — פרויקט חדש (UI only):**
- שדות: שם, תיאור, שלב ראשוני
- כפתור "צור" → toast "נוצר בהצלחה" (mock)

---

#### מסך 3.3 — פרויקט בודד (`/developer/projects/[id]`)

**Tabs:** דיירים | מסמכים | הגדרות | ציר זמן

**Tab דיירים — Wireframe:**
```
┌─────────────────────────────────────────────────────────────┐
│  [דיירים] [מסמכים] [הגדרות] [ציר זמן]                       │
├─────────────────────────────────────────────────────────────┤
│  [חיפוש...]  [סינון: הכל | חתומים | ממתינים]  [+ הוסף]   │
│  ┌────────────────────────────────────────────────────────┐ │
│  │ שם        │ טלפון      │ בניין   │ דירה │ סטטוס │ ··· │ │
│  ├───────────┼────────────┼─────────┼──────┼───────┼─────┤ │
│  │ יוסי כהן  │ 050-xxx    │ הרצל 15 │  12  │ ממתין │ ··· │ │
│  │ ...       │            │         │      │       │     │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

**Mock data:** `mockResidentsTable`

---

#### מסך 3.4 — דיירים (`/developer/residents`)

זהה ל-tab דיירים — דף standalone עם אותה טבלה + modal הוספת דייר.

**Modal — הוסף דייר:**
- שדות: שם, טלפון, בניין (select), מספר דירה
- "שמור" → toast + שורה חדשה בטבלה (local state)

---

#### מסך 3.5 — מסמכים (`/developer/documents`)

**Wireframe:**
```
┌──────────┬──────────────────────────────────────────────────┐
│ Sidebar  │  מסמכים — שכונת הדקל                            │
│          ├──────────────────────────────────────────────────┤
│          │  ┌ - - - - - - - - - - - - - - - - - - - - - ┐  │
│          │  │  גרור קבצים לכאן או [בחר קובץ]            │  │
│          │  │  PDF, עד 10MB                              │  │
│          │  └ - - - - - - - - - - - - - - - - - - - - - ┘  │
│          │  רשימת מסמכים שהועלו (3) — mockDocuments        │
└──────────┴──────────────────────────────────────────────────┘
```

**Upload zone:** visual feedback בלבד — drag highlight, ללא upload אמיתי

---

### שלב UI-4: תלת-ממד + Before/After (Mock Assets)

**מטרה:** החלפת placeholders ב-assets (עדיין mock URLs).

| Asset | מיקום | Fallback |
|-------|-------|----------|
| GLB model | `/public/mock/apartment.glb` | תמונת render סטטית |
| Before/After | `/public/mock/before-*.jpg`, `after-*.jpg` | gradient placeholder |
| Logo | `/public/mock/logo-dekel.png` | טקst "דקל בנייה" |

**3D Viewer spec:**
- Library: `@react-three/fiber` + `@react-three/drei`
- Controls: OrbitControls
- Loading: skeleton 3D box + spinner
- Error: "לא ניתן לטעון מודל" + תמונה סטטית

**Before/After Slider:**
- Drag handle באמצע
- Labels: "לפני" / "אחרי"
- Touch support

---

### שלב UI-5: Polish — Responsive, Animations, States

**Framer Motion:**
| Element | Animation |
|---------|-----------|
| Page transition | fade + slide up, 200ms |
| Card hover | scale 1.02, shadow glow |
| Progress bar | width animate on mount |
| Success sign | scale bounce + checkmark |
| Modal | fade backdrop + scale content |

**Loading skeletons:** כל card, table row, 3D area

**Error states:**
- "שגיאה בטעינה" + כפתור "נסה שוב"
- Network error toast

**Dev toolbar (development only):**
```
┌─────────────────────────────────────────┐
│ Role: [resident ▼]  Variant: [unsigned ▼] │
└─────────────────────────────────────────┘
```
Fixed bottom-left, `NODE_ENV=development` only.

**Accessibility:**
- Focus rings: `ring-2 ring-accent-gold`
- aria-labels על כל buttons
- Touch targets min 44px
- Contrast ratio ≥ 4.5:1

**Visual Checklist:**
- [ ] Lighthouse Performance > 85
- [ ] Mobile 375px — כל מסכים
- [ ] Tablet 768px
- [ ] Desktop 1280px
- [ ] RTL ללא ש breakage

---

### שלב UI-6 (עתידי): מעבר מ-Mock ל-Supabase

| Mock source | Supabase | הערות |
|-------------|----------|-------|
| `mockResident` | `residents` + `users` | join by user_id |
| `mockProject` | `projects` | |
| `mockBuildings` | `buildings` | |
| `mockDocuments` | `documents` + Storage | signed URLs |
| `mockApartmentFuture` | `apartments_future` | model_3d_url from Storage |
| `mockCompletedProjects` | טבלה חדשה / CMS | |
| `mock/auth.ts` OTP | Supabase Auth | מייל + קוד (Resend), קישור כניסה אישי |
| Local sign state | `signatures` table | API route |
| Dev toolbar role | JWT claims | middleware |

---

## 4. מפרט מסך-מסך (Appendix)

### Login

| שדה | ערך |
|-----|-----|
| Route | `/login` |
| תפקיד | כולם |
| Mock data | קוד `123456`, dev role switch |
| Layout | Centered card, full viewport gradient |
| Components | Input (email), OTP (6 תיבות), Select (תפקיד), Button, Logo |
| States | step1-email, step2-code, step2-demo (בלי קוד), error, loading |
| Mobile | Full width card, padding 16px |
| Desktop | Card max 400px centered |
| Interactions | email → send → code (או בחירת תפקיד בהדגמה) → login → redirect |

---

### Dashboard (Resident)

| שדה | ערך |
|-----|-----|
| Route | `/dashboard` |
| תפקיד | resident |
| Mock data | mockResident, mockApartmentFuture, mockProject |
| Layout | Header + 2-col grid + full-width sections |
| Components | DashboardHero, BenefitsCard, SignatureProgress, StatusBadge, Timeline, QuickActions |
| States | unsigned, signed, loading |
| Mobile | Single column, bottom nav |
| Desktop | 2-col hero+benefits, grid actions |
| Interactions | CTA → /sign, links → apartment, documents, completed |

---

### Apartment (3D)

| שדה | ערך |
|-----|-----|
| Route | `/apartment` |
| תפקיד | resident |
| Mock data | mockApartmentFuture |
| Layout | Viewer 70% + side panel 30% (desktop); stacked (mobile) |
| Components | ApartmentViewer, RoomDetails, ComparisonCard |
| States | loading, loaded, error-fallback |
| Mobile | Viewer full width, panel below |
| Desktop | Side-by-side |
| Interactions | orbit/zoom 3D, scroll room list |

---

### Documents

| שדה | ערך |
|-----|-----|
| Route | `/documents` |
| תפקיד | resident |
| Mock data | mockDocuments |
| Layout | List of cards |
| Components | DocumentCard, PdfViewer modal |
| States | list, viewing-pdf, empty |
| Mobile | Full width cards |
| Desktop | Max-width 800px centered |
| Interactions | tap card → open PDF modal → CTA sign (agreement only) |

---

### Sign

| שדה | ערך |
|-----|-----|
| Route | `/sign` |
| תפקיד | resident |
| Mock data | mock agreement text, mockResident |
| Layout | Scroll agreement + canvas + checkbox + CTA |
| Components | AgreementViewer, SignatureCanvas, Checkbox, Button |
| States | unsigned, signing, success, already-signed |
| Mobile | Full width, sticky CTA bottom |
| Desktop | Max-width 700px |
| Interactions | draw → check → submit → success → dashboard |

---

### Completed Projects

| שדה | ערך |
|-----|-----|
| Route | `/completed-projects` |
| תפקיד | resident (also developer, admin read) |
| Mock data | mockCompletedProjects |
| Layout | Filter chips + grid of cards |
| Components | BeforeAfterSlider, ProjectCard, FilterChips |
| States | list, filtered |
| Mobile | 1 col |
| Desktop | 2-3 col grid |
| Interactions | filter chips, slider drag |

---

### Developer Dashboard

| שדה | ערך |
|-----|-----|
| Route | `/developer` |
| תפקיד | developer |
| Mock data | mockDeveloperStats, mockBuildings |
| Layout | Sidebar + KPI row + table |
| Components | Sidebar, KpiCard, BuildingTable, ActionBar |
| States | default, loading |
| Mobile | Drawer sidebar |
| Desktop | Fixed sidebar 240px |
| Interactions | row actions, quick action buttons |

---

### Developer Projects List

| שדה | ערך |
|-----|-----|
| Route | `/developer/projects` |
| תפקיד | developer |
| Mock data | mockProject (array of 1+) |
| Layout | Sidebar + project cards |
| Components | ProjectCard, CreateProjectModal |
| States | list, modal-open |
| Interactions | create project modal, navigate to detail |

---

### Developer Project Detail

| שדה | ערך |
|-----|-----|
| Route | `/developer/projects/[id]` |
| תפקיד | developer |
| Mock data | mockResidentsTable, mockDocuments |
| Layout | Sidebar + tabs + tab content |
| Components | Tabs, ResidentTable, DocumentList |
| States | tab-residents, tab-documents, tab-settings |
| Interactions | tab switch, search, filter, add resident |

---

### Developer Residents

| שדה | ערך |
|-----|-----|
| Route | `/developer/residents` |
| תפקיד | developer |
| Mock data | mockResidentsTable |
| Layout | Sidebar + table + modal |
| Components | ResidentTable, AddResidentModal |
| States | list, modal-open |
| Interactions | add, search, filter signed/unsigned |

---

### Developer Documents

| שדה | ערך |
|-----|-----|
| Route | `/developer/documents` |
| תפקיד | developer |
| Mock data | mockDocuments |
| Layout | Sidebar + upload zone + list |
| Components | UploadDropzone, DocumentList |
| States | idle, drag-over, uploaded (mock) |
| Interactions | drag-drop visual, file select |

---

## 5. אדמין — MVP UI

תכנון בסיסי — לא עומק מלא ב-MVP.

### `/admin` — Wireframe

```
┌──────────┬──────────────────────────────────────────────────┐
│ Sidebar  │  מערכת Renewal — אדמין                           │
│          ├──────────────────────────────────────────────────┤
│  דשבורד  │  ┌─────────┐ ┌─────────┐ ┌─────────┐            │
│  חברות   │  │    3    │ │   12    │ │  1,240  │            │
│  אנליטיק │  │ חברות   │ │פרויקטים │ │ דיירים  │            │
│          │  └─────────┘ └─────────┘ └─────────┘            │
│          │  ┌────────────────────────────────────────────┐  │
│          │  │ חברה          │ פרויקטים │ דיירים │ פעולות│  │
│          │  │ דקל בנייה     │    4     │  200   │ [···] │  │
│          │  │ ...           │          │        │       │  │
│          │  └────────────────────────────────────────────┘  │
└──────────┴──────────────────────────────────────────────────┘
```

### `/admin/analytics`

- Placeholder charts (bar, line)
- Mock: חתימות לפי חודש, פרויקטים לפי סטטוס
- Library עתידי: recharts / chart.js

---

## 6. Component Inventory

```
components/
├── ui/
│   ├── Button.tsx
│   ├── Card.tsx
│   ├── Input.tsx
│   ├── OtpInput.tsx
│   ├── Badge.tsx
│   ├── ProgressBar.tsx
│   ├── Skeleton.tsx
│   ├── Modal.tsx
│   ├── Tabs.tsx
│   └── Checkbox.tsx
├── resident/
│   ├── ResidentLayout.tsx      — header + bottom nav
│   ├── DashboardHero.tsx       — 3D preview + CTA
│   ├── BenefitsCard.tsx        — מה אתה מקבל
│   ├── SignatureProgress.tsx   — progress bar
│   ├── StatusBadge.tsx
│   ├── ProjectTimeline.tsx
│   ├── QuickActionCard.tsx
│   ├── DocumentCard.tsx
│   ├── AgreementViewer.tsx
│   ├── SignatureCanvas.tsx
│   └── BottomNav.tsx
├── developer/
│   ├── DeveloperLayout.tsx     — sidebar
│   ├── Sidebar.tsx
│   ├── KpiCard.tsx
│   ├── BuildingTable.tsx
│   ├── ResidentTable.tsx
│   ├── ProjectCard.tsx
│   ├── CreateProjectModal.tsx
│   ├── AddResidentModal.tsx
│   └── UploadDropzone.tsx
├── admin/
│   ├── AdminLayout.tsx
│   └── CompanyTable.tsx
├── shared/
│   ├── PdfViewer.tsx
│   ├── BeforeAfterSlider.tsx
│   ├── FilterChips.tsx
│   └── DevToolbar.tsx          — development only
└── three/
    ├── ApartmentViewer.tsx
    ├── ModelLoader.tsx
    └── ViewerControls.tsx
```

### Component → Screen Mapping

| Component | Screens |
|-----------|---------|
| DashboardHero | dashboard |
| BenefitsCard | dashboard |
| SignatureProgress | dashboard, developer dashboard |
| ApartmentViewer | dashboard (preview), apartment |
| BeforeAfterSlider | completed-projects |
| SignatureCanvas | sign |
| ResidentTable | developer/projects, developer/residents |
| UploadDropzone | developer/documents |

---

## 7. Mock → Production Checklist

### לפני מעבר DB

- [ ] כל מסכי UI-1 עד UI-5 מאושרים ויזואלית
- [ ] Mobile + desktop נבדקו
- [ ] Variant signed/unsigned נבדק
- [ ] Dev toolbar works

### מעבר ל-Supabase (UI-6)

- [ ] Supabase project + migrations (ראה PLAN.MD)
- [ ] החלפת `lib/mock/data.ts` ב-`lib/queries/*.ts`
- [x] Auth mock → Supabase, מייל + קוד
- [ ] Upload dropzone → Supabase Storage
- [ ] Signature canvas → POST `/api/signatures` → DB
- [ ] Progress bar → Supabase query + optional Realtime
- [ ] PDF viewer → signed URLs from Storage
- [ ] 3D model URL → from `apartments_future.model_3d_url`
- [ ] הסרת DevToolbar / mock hooks
- [ ] Environment variables (.env.local → Vercel)

### Definition of Done — UI Phase

- [ ] 12 מסכים עם mock data
- [ ] Design system עקבי
- [ ] RTL מלא
- [ ] Responsive 375px – 1280px
- [ ] Loading + empty + error states
- [ ] אישור מסך מסך מהמשתמש
- [ ] רק אז — מתחילים PLAN.MD Build Order שלב 1 (Supabase)

---

*מסמך UI.MD — תכנון ממשק ויזואלי. קשור ל-[PLAN.MD](./PLAN.MD).*
*עודכן: יוני 2026*
