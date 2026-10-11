# PLAN.MD — מערכת ניהול פינוי-בינוי

> מסמך תכנון מרכזי לפני כתיבת קוד. מבוסס על אפיון המערכת.
> **Stack:** Next.js · React · Tailwind · Supabase · Vercel · Resend · Three.js

---

## תוכן עניינים

1. [סקירה כללית](#1-סקירה-כללית)
2. [סוגי משתמשים והרשאות](#2-סוגי-משתמשים-והרשאות)
3. [עיצוב ומראה (UI/UX)](#3-עיצוב-ומראה-uiux)
4. [מודולים ותלויות](#4-מודולים-ותלויות)
5. [מבנה Database (Supabase)](#5-מבנה-database-supabase)
6. [Build Order — שלבי פיתוח](#6-build-order--שלבי-פיתוח)
7. [זרימות משתמש (User Flows)](#7-זרימות-משתמש-user-flows)
8. [אינטגרציות](#8-אינטגרציות)
9. [מיילים (Resend)](#9-מיילים-resend)
10. [שיקולים טכניים](#10-שיקולים-טכניים)
11. [הוראות שימוש במערכת](#11-הוראות-שימוש-במערכת)
12. [משתני סביבה](#12-משתני-סביבה)
13. [Deployment (Vercel)](#13-deployment-vercel)
14. [Roadmap עתידי (Post-MVP)](#14-roadmap-עתידי-post-mvp)
15. [תוכנית השלמה מול האפיון (אוקטובר 2026)](#15-תוכנית-השלמה-מול-האפיון-אוקטובר-2026) ← **תוכנית העבודה הפעילה**

---

## 1. סקירה כללית

### חזון

מערכת ניהול פינוי-בינוי עם **פורטל דיירים חכם** שמטרתו המרכזית היא להוביל דיירים לחתימה על הסכם פינוי-בינוי באמצעות:

- **חוויית אמון** — שקיפות מלאה, מסמכים ברורים, התקדמות גלויה
- **המחשה ויזואלית** — דירה עתידית בתלת-מימד
- **הנעה לפעולה** — מסלול ברור עד לחתימה דיגיטלית

המערכת משלבת בין **מערכת ניהול ליזם** לבין **פורטל אישי לדיירים**, כאשר הדגש המרכזי הוא יצירת חוויה רגשית-חזותית שמורידה התנגדויות ומגבירה חתימות.

### מטרת המערכת

להפוך תהליך פינוי-בינוי מורכב, משפטי ומלא חוסר ודאות — לחוויה **ברורה, ויזואלית ומבוססת אמון**, שבה הדייר:

- רואה את העתיד שלו בצורה מוחשית
- מבין בדיוק מה הוא מקבל (מ"ר, מרפסת, ממ"ד וכו')
- עוקב אחר התקדמות הפרויקט
- חותם דיגיטלית עד לרגע האישור הסופי

### Stack טכנולוגי

| שכבה | טכנולוגיה |
|------|-----------|
| Frontend | Next.js 14+ (App Router), React, Tailwind CSS |
| Backend & Database | Supabase (PostgreSQL, Auth, Storage, Edge Functions) |
| Deployment | Vercel |
| Email | Resend (+ React Email לתבניות) |
| 3D Viewer | Three.js + `@react-three/fiber` + `@react-three/drei` |
| התחברות | Supabase Auth — מייל + קוד חד-פעמי (נשלח ב-Resend), קישור כניסה אישי, כניסת הדגמה |
| אנימציות | Framer Motion |

### ארכיטקטורה כללית

```mermaid
flowchart TB
    subgraph frontend [Next.js Frontend]
        ResidentPortal[ResidentPortal]
        DeveloperAdmin[DeveloperAdmin]
        SystemAdmin[SystemAdmin]
    end
    subgraph supabase [Supabase]
        Auth[Email code Auth]
        DB[(PostgreSQL + RLS)]
        Storage[File Storage]
        EdgeFn[Edge Functions]
    end
    subgraph external [External Services]
        Resend[Resend Email]
        ThreeJS[Three.js 3D Models]
    end
    ResidentPortal --> Auth
    Auth --> Resend
    DeveloperAdmin --> DB
    SystemAdmin --> DB
    frontend --> Storage
    EdgeFn --> Resend
    ResidentPortal --> ThreeJS
```

### מבנה תיקיות (יעד)

```
renewal/
├── app/
│   ├── (auth)/
│   │   └── login/page.tsx
│   ├── (resident)/
│   │   ├── dashboard/page.tsx
│   │   ├── apartment/page.tsx
│   │   ├── documents/page.tsx
│   │   ├── sign/page.tsx
│   │   └── completed-projects/page.tsx
│   ├── (developer)/
│   │   ├── projects/page.tsx
│   │   ├── projects/[id]/page.tsx
│   │   ├── residents/page.tsx
│   │   └── documents/page.tsx
│   ├── (admin)/
│   │   ├── companies/page.tsx
│   │   ├── analytics/page.tsx
│   │   └── permissions/page.tsx
│   ├── api/
│   │   ├── auth/
│   │   ├── webhooks/
│   │   └── signatures/
│   └── layout.tsx
├── components/
│   ├── ui/
│   ├── resident/
│   ├── developer/
│   ├── admin/
│   └── three/
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   ├── email/
│   └── utils/
├── emails/
│   ├── invite-resident.tsx
│   ├── project-update.tsx
│   ├── signature-request.tsx
│   └── signature-confirmed.tsx
├── supabase/
│   └── migrations/
├── public/
├── PLAN.MD
└── .env.local
```

---

## 2. סוגי משתמשים והרשאות

### טבלת תפקידים

| תפקיד | קוד ב-DB | גישה | יכולות עיקריות |
|-------|----------|------|----------------|
| **דייר** | `resident` | פורטל אישי בלבד | צפייה בדירה עתידית, התקדמות, מסמכים, חתימה דיגיטלית, פרויקטים שהסתיימו |
| **יזם / מנהל פרויקט** | `developer` | פanel ניהול פרויקט | יצירת פרויקטים, ניהול בניינים ודיירים, העלאת מסמכים והדמיות, עדכון שלבים, שליחת הודעות |
| **אדמין מערכת** | `admin` | פanel מערכת מלא | ניהול חברות (tenants), הרשאות, אנליטיקות מערכת |

> שלושת התפקידים במערכת ובקוד: **דייר (`resident`)**, **יזם (`developer`)**, **אדמין (`admin`)**.

### כניסה למערכת (כפי שבנויה)

| דרך כניסה | למי | איך זה עובד |
|-----------|-----|--------------|
| **מייל + קוד חד-פעמי** | כל מי שרשום (דייר לפי המייל שהיזם הזין; יזם/אדמין ברשימת "צוות והרשאות") | מזינים מייל ← מקבלים מייל עם קוד בן 6 ספרות (וגם קישור) ← מזינים את הקוד ← נכנסים למסך של התפקיד |
| **קישור כניסה אישי** | דייר (היזם יוצר) או איש צוות (האדמין יוצר) | הקישור נשלח בוואטסאפ / מ-Gmail / SMS; לחיצה ואז "כניסה לפורטל" — בלי קוד. עובד פעם אחת, תקף 7 ימים |
| **כניסת הדגמה** | מייל ההדגמה (`DEMO_LOGIN_EMAILS`), עד תאריך התפוגה (`DEMO_LOGIN_UNTIL`) | מזינים את מייל ההדגמה ← בוחרים תפקיד (דייר / יזם / אדמין) ← נכנסים בלי קוד. נכבה מעצמו בתאריך התפוגה |

אין כניסה בטלפון + SMS (החלטה 2) — הטלפון של הדייר משמש לפרטי קשר ולשליחת קישור הכניסה בוואטסאפ.


### מטריצת הרשאות

| פעולה | דייר | יזם | אדמין |
|-------|:----:|:---:|:-----:|
| צפייה בדשבורד אישי | ✅ | — | — |
| צפייה בדירה 3D שלו | ✅ | — | — |
| חתימה דיגיטלית | ✅ | — | — |
| צפייה בפרויקטים שהסתיימו | ✅ | ✅ | ✅ |
| יצירת/עריכת פרויקט | — | ✅ | ✅ |
| ניהול דיירים | — | ✅ | ✅ |
| העלאת מסמכים ומודלים | — | ✅ | ✅ |
| שליחת עדכונים לדיירים | — | ✅ | ✅ |
| ניהול חברות (SaaS) | — | — | ✅ |
| צפייה באנליטיקות מערכת | — | — | ✅ |

### RLS (Row Level Security)

כל טבלה ב-Supabase תוגן ב-RLS policies:

- **דייר** — גישה רק לשורות עם `project_id` / `resident_id` שלו
- **יזם** — גישה לפרויקטים של `company_id` שלו
- **אדמין** — גישה לכל הנתונים (או לפי tenant)

```mermaid
flowchart LR
    Request[Request] --> AuthCheck{Authenticated?}
    AuthCheck -->|No| Deny[403 Deny]
    AuthCheck -->|Yes| RoleCheck{Role?}
    RoleCheck -->|resident| ResidentRLS[Filter by resident_id]
    RoleCheck -->|developer| DevRLS[Filter by company_id]
    RoleCheck -->|admin| AdminRLS[Full access]
    ResidentRLS --> Data[(Data)]
    DevRLS --> Data
    AdminRLS --> Data
```

---

## 3. עיצוב ומראה (UI/UX)

### עקרונות עיצוב — "Dark Luxury"

עיצוב כהה יוקרתי שמעביר תחושת **אמינות, יוקרה ועתיד**. ייושם בשלב 10 (ליטוש UX), אך יוגדר כ-convention מההתחלה.

#### פלטת צבעים

| שימוש | צבע | Hex |
|-------|-----|-----|
| רקע ראשי | שחור-כחול עמוק | `#0A0A0F` |
| רקע משני / כרטיסים | אפור-כחול כהה | `#12121A` |
| Accent ראשי | זהב / נחושת | `#C9A962` |
| Accent משני | כחול עמוק | `#1E3A5F` |
| טקסט ראשי | לבן-חם | `#F5F5F0` |
| טקסט משני | אפור בהיר | `#A0A0A8` |
| הצלחה (חתום) | ירוק עדין | `#4ADE80` |
| אזהרה (ממתין) | כתום עדין | `#FB923C` |

#### טיפוגרפיה

- **כותרות:** Heebo Bold — תמיכה מלאה בעברית RTL
- **גוף טקסט:** Rubik Regular
- **מספרים / נתונים:** Rubik Medium

#### אלמנטים UI

- כרטיסים עם **glassmorphism** עדין (`backdrop-blur`, שקיפות 5-10%)
- צללים רכים (`box-shadow` עם opacity נמוכה)
- **Border radius** גדול (12-16px) לכרטיסים
- אנימציות מעבר חלקות עם **Framer Motion**
- Progress bars עם gradient זהב
- כפתורי CTA בולטים בצבע accent

#### RTL

- כל הממשק בעברית, כיוון **RTL** (`dir="rtl"`)
- Tailwind RTL plugin או logical properties (`ms-`, `me-`, `ps-`, `pe-`)

### תיאור מסכים עיקריים

| מסך | תיאור ויזואלי |
|-----|---------------|
| **התחברות** | מסך מינימלי ומרכז — לוגו החברה, שדה טלפון, שדה OTP, כפתור כניסה. רקע כהה עם gradient עדין |
| **דשבורד דייר** | Hero עם preview תלת-ממדי קטן, כרטיס "מה אתה מקבל", progress bar אחוז חתימות, סטטוס אישי, CTA "חתום עכשיו" |
| **דירה עתידית** | Viewer תלת-ממדי full-screen, panel צד (ימין ב-RTL) עם פירוט חדרים ושדרוגים, כפתורי סיבוב/זום |
| **מסמכים** | רשימת cards עם אייקון, כותרת, הסבר פשוט. לחיצה פותחת PDF viewer inline |
| **חתימה** | חוזה scrollable, אזור canvas לחתימה, checkbox "קראתי ואני מאשר", כפתור אישור סופי |
| **פרויקטים קודמים** | גaleria Before/After עם slider, כרטיסי פרויקט לפי קטגוריה, מידע על זמן ביצוע |
| **פanel יזם** | Sidebar navigation, טבלאות דיירים/בניינים, forms, upload zones, dashboard עם סטטיסטיקות |

### Wireframe — דשבורד דייר

```
┌─────────────────────────────────────────────────────────────┐
│  [Logo]                              שלום, יוסי  [יציאה]  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────┐  ┌──────────────────────────┐  │
│  │                         │  │  מה אתה מקבל             │  │
│  │   [ 3D Preview ]        │  │  ─────────────────       │  │
│  │   דירה עתידית           │  │  📐 95 מ"ר (+15)         │  │
│  │                         │  │  🛏️  4 חדרים (+1)        │  │
│  │   [צפה בדירה המלאה →]   │  │  🌿 מרפסת 12 מ"ר         │  │
│  │                         │  │  🛡️  ממ"ד                │  │
│  └─────────────────────────┘  │  🚗 חניה                 │  │
│                                 └──────────────────────────┘  │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  התקדמות חתימות בפרויקט                              │   │
│  │  ████████████████░░░░░░░░░░  68%  (34/50 דיירים)    │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │ ⏳ ממתין     │  │ 📄 מסמכים   │  │ ✍️ חתום על       │   │
│  │  לחתימה      │  │  3 מסמכים   │  │  ההסכם →         │   │
│  └──────────────┘  └──────────────┘  └──────────────────┘   │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  📅 ציר זמן פרויקט                                   │   │
│  │  ●────●────●────○────○────○                          │   │
│  │  תכנון  היתר  חתימות  הריסה  בנייה  מסירה           │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  [🏗️ פרויקטים קודמים של החברה]                              │
└─────────────────────────────────────────────────────────────┘
```

### Wireframe — מסך חתימה

```
┌─────────────────────────────────────────────────────────────┐
│  ← חזרה לדשבורד          חתימה על הסכם                     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  הסכם פינוי-בינוי — פרויקט "שכונת הדקל"             │   │
│  │  ─────────────────────────────────────────────       │   │
│  │  [PDF / טקסט החוזה — scrollable]                     │   │
│  │  ...                                                  │   │
│  │  ...                                                  │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  חתימה דיגיטלית:                                     │   │
│  │  ┌────────────────────────────────────────────────┐  │   │
│  │  │                                                │  │   │
│  │  │         [Canvas — צייר כאן]                    │  │   │
│  │  │                                                │  │   │
│  │  └────────────────────────────────────────────────┘  │   │
│  │  [נקה]                                               │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                             │
│  ☑ קראתי את ההסכם ואני מאשר/ת את תנאיו                    │
│                                                             │
│              [ ✍️ אישור וחתימה סופית ]                      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### Wireframe — פanel יזם

```
┌──────────┬──────────────────────────────────────────────────┐
│          │  פרויקט: שכונת הדקל          [+ פרויקט חדש]   │
│  📊      ├──────────────────────────────────────────────────┤
│  דשבורד  │                                                  │
│          │  ┌─────────┐ ┌─────────┐ ┌─────────┐            │
│  🏗️      │  │ 50      │ │ 68%     │ │ 3       │            │
│  פרויקטים│  │ דיירים  │ │ חתומים  │ │ בניינים │            │
│          │  └─────────┘ └─────────┘ └─────────┘            │
│  👥      │                                                  │
│  דיירים  │  ┌────────────────────────────────────────────┐  │
│          │  │ בניין          │ דיירים │ חתומים │ פעולות │  │
│  📄      │  ├────────────────┼────────┼────────┼────────┤  │
│  מסמכים  │  │ הרצל 15        │ 20     │ 14     │ [···]  │  │
│          │  │ בialik 8       │ 18     │ 12     │ [···]  │  │
│  📤      │  │ ויצמן 3        │ 12     │ 8      │ [···]  │  │
│  העלאות  │  └────────────────────────────────────────────┘  │
│          │                                                  │
│  ⚙️      │  [+ הוסף דייר]  [📤 העלה מסמך]  [📧 שלח עדכון]  │
│  הגדרות  │                                                  │
└──────────┴──────────────────────────────────────────────────┘
```

---

## 4. מודולים ותלויות

### מפת מודולים

```mermaid
flowchart LR
    Users[UsersAndAuth] --> Projects[Projects]
    Projects --> Residents[ResidentsPortal]
    Projects --> Documents[Documents]
    Documents --> Signatures[Signatures]
    Residents --> ThreeD[3DModels]
    Projects --> Notifications[Notifications]
```

### פירוט מודולים

| # | מודול | תיאור | מורכבות | תלויות |
|---|-------|-------|---------|--------|
| 1 | **משתמשים והרשאות** | ניהול כניסות (מייל + קוד, קישור כניסה), תפקידים, RLS | בינונית | — (בסיס) |
| 2 | **פרויקטים** | יצירת פרויקטים, בניינים, שלבי התקדמות | גבוהה | משתמשים |
| 3 | **פורטל דיירים** | דשבורד אישי, חוויית משתמש, timeline | גבוהה | פרויקטים + דיירים |
| 4 | **חתימות** | חתימה דיגיטלית, ניהול הסכמים, audit trail | גבוהה | מסמכים + משתמשים |
| 5 | **מודל תלת-ממד** | הצגת דירות עתידיות, viewer אינטראקטיבי | גבוהה מאוד | דיירים + מודלים |
| 6 | **תקשורת והתראות** | מיילים (Resend), עדכונים לדיירים | בינונית | פרויקטים |

### פיצ'רים מרכזיים לפי מודול

#### מודול 1 — משתמשים והרשאות
- התחברות במייל + קוד חד-פעמי, או בקישור כניסה אישי (וואטסאפ / מייל)
- ניהול תפקידים (resident / developer / admin)
- Middleware להגנה על routes
- RLS policies

#### מודול 2 — פרויקטים
- יצירת פרויקט חדש
- ניהול בניינים (address, floors, status)
- ניהול דיירים (apartment_number, signed status)
- עדכון שלבי פרויקט (progress_stage)
- חישוב אחוז חתימות אוטומטי

#### מודול 3 — פורטל דיירים
- דשבורד אישי לכל דייר
- הצגת יתרונות השדרוג (מ"ר, מרפסת, ממ"ד)
- אחוז חתימות בפרויקט
- ציר זמן פרויקט (Timeline)
- סטטוס חתימה אישי
- פורטל פרויקטים שהסתיימו (Before/After)

#### מודול 4 — חתימות
- חתימה על הסכם פינוי-בינוי
- Canvas חתימה דיגיטלית
- שמירת זמן חתימה + signature data
- סטטוס חתום / לא חתום
- תיעוד מלא לצורכי בקרה (events log)

#### מודול 5 — מודל תלת-ממד
- Viewer תלת-ממדי של הדירה העתידית
- סיבוב / זום / pan
- פירוט חדרים ושדרוגים
- Lazy loading + Draco compression

#### מודול 6 — תקשורת והתראות
- 4 תבניות מייל (Resend)
- טריגרים אוטומטיים (יצירת דייר, שינוי שלב, בקשת חתימה, אישור חתימה)
- התראות in-app (אופציונלי)

---

## 5. מבנה Database (Supabase)

### ERD — יחסים בין טבלאות

```mermaid
erDiagram
    companies ||--o{ projects : has
    companies ||--o{ users : employs
    projects ||--o{ buildings : contains
    projects ||--o{ documents : has
    projects ||--o{ events : logs
    buildings ||--o{ residents : houses
    users ||--o| residents : is
    residents ||--o| apartments_future : will_get
    residents ||--o{ signatures : signs
    documents ||--o{ signatures : requires

    companies {
        uuid id PK
        string name
        string logo_url
        timestamp created_at
    }
    users {
        uuid id PK
        string phone
        enum role
        uuid company_id FK
        uuid project_id FK
        timestamp created_at
    }
    projects {
        uuid id PK
        string name
        enum status
        string progress_stage
        float signature_percentage
        uuid company_id FK
        uuid created_by FK
        timestamp created_at
    }
    buildings {
        uuid id PK
        uuid project_id FK
        string address
        int floors
        enum status
    }
    residents {
        uuid id PK
        uuid user_id FK
        uuid building_id FK
        string apartment_number
        boolean signed
        timestamp signed_at
    }
    apartments_future {
        uuid id PK
        uuid resident_id FK
        string model_3d_url
        float size_after
        int rooms_after
        boolean balcony
        boolean parking
        boolean mamad
    }
    documents {
        uuid id PK
        uuid project_id FK
        string title
        string file_url
        enum type
        string description
    }
    signatures {
        uuid id PK
        uuid resident_id FK
        uuid document_id FK
        timestamp signed_at
        jsonb signature_data
        string ip_address
    }
    events {
        uuid id PK
        uuid project_id FK
        enum type
        string description
        jsonb metadata
        timestamp created_at
    }
```

### טבלאות — פירוט שדות

#### `companies` (SaaS tenant)

| שדה | טיפוס | תיאור |
|-----|-------|-------|
| id | uuid PK | מזהה ייחודי |
| name | text | שם החברה / היזם |
| logo_url | text | לוגו לפורטל |
| created_at | timestamptz | תאריך יצירה |

#### `users`

| שדה | טיפוס | תיאור |
|-----|-------|-------|
| id | uuid PK | מזהה (מקושר ל-auth.users) |
| phone | text UNIQUE | מספר טלפון |
| role | enum | `resident` / `developer` / `admin` |
| company_id | uuid FK | שיוך לחברה |
| project_id | uuid FK | שיוך לפרויקט (לדיירים) |
| created_at | timestamptz | תאריך יצירה |

#### `projects`

| שדה | טипוס | תיאור |
|-----|-------|-------|
| id | uuid PK | מזהה ייחודי |
| name | text | שם הפרויקט |
| status | enum | `draft` / `active` / `signing` / `construction` / `completed` |
| progress_stage | text | שלב נוכחי (תכנון, היתר, חתימות...) |
| signature_percentage | float | אחוז חתימות (מחושב) |
| company_id | uuid FK | שיוך לחברה |
| created_by | uuid FK | יזם שיצר |
| created_at | timestamptz | תאריך יצירה |

#### `buildings`

| שדה | טיפוס | תיאור |
|-----|-------|-------|
| id | uuid PK | מזהה ייחודי |
| project_id | uuid FK | שיוך לפרויקט |
| address | text | כתובת הבניין |
| floors | int | מספר קומות |
| status | enum | `active` / `completed` |

#### `residents`

| שדה | טיפוס | תיאור |
|-----|-------|-------|
| id | uuid PK | מזהה ייחודי |
| user_id | uuid FK | קישור למשתמש |
| building_id | uuid FK | שיוך לבניין |
| apartment_number | text | מספר דירה |
| signed | boolean | האם חתם |
| signed_at | timestamptz | מתי חתם |

#### `apartments_future`

| שדה | טיפוס | תיאור |
|-----|-------|-------|
| id | uuid PK | מזהה ייחודי |
| resident_id | uuid FK | שיוך לדייר |
| model_3d_url | text | URL למודל תלת-ממדי |
| size_after | float | גודל דירה עתידית (מ"ר) |
| size_before | float | גודל דירה נוכחית (מ"ר) |
| rooms_after | int | חדרים עתידיים |
| rooms_before | int | חדרים נוכחיים |
| balcony | boolean | מרפסת |
| balcony_size | float | גודל מרפסת (מ"ר) |
| parking | boolean | חניה |
| mamad | boolean | ממ"ד |

#### `documents`

| שדה | טיפוס | תיאור |
|-----|-------|-------|
| id | uuid PK | מזהה ייחודי |
| project_id | uuid FK | שיוך לפרויקט |
| title | text | כותרת המסמך |
| file_url | text | URL ב-Storage |
| type | enum | `agreement` / `plan` / `info` / `other` |
| description | text | הסבר פשוט לדייר |

#### `signatures`

| שדה | טיפוס | תיאור |
|-----|-------|-------|
| id | uuid PK | מזהה ייחודי |
| resident_id | uuid FK | דייר שחתם |
| document_id | uuid FK | מסמך שנחתם |
| signed_at | timestamptz | זמן חתימה |
| signature_data | jsonb | נתוני חתימה (image base64, hash) |
| ip_address | text | IP לצורכי audit |

#### `events` (Audit Log)

| שדה | טיפוס | תיאור |
|-----|-------|-------|
| id | uuid PK | מזהה ייחודי |
| project_id | uuid FK | שיוך לפרויקט |
| type | enum | `signature` / `stage_change` / `document_upload` / `invite` / `login` |
| description | text | תיאור האירוע |
| metadata | jsonb | נתונים נוספים |
| created_at | timestamptz | זמן האירוע |

### RLS Policies — Outline

```sql
-- דייר: רואה רק את הנתונים שלו
CREATE POLICY resident_own_data ON residents
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY resident_own_apartment ON apartments_future
  FOR SELECT USING (resident_id IN (
    SELECT id FROM residents WHERE user_id = auth.uid()
  ));

-- יזם: רואה פרויקטים של החברה שלו
CREATE POLICY developer_company_projects ON projects
  FOR ALL USING (company_id IN (
    SELECT company_id FROM users WHERE id = auth.uid()
  ));

-- אדמין: גישה מלאה
CREATE POLICY admin_full_access ON projects
  FOR ALL USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
  );
```

### Supabase Storage Buckets

| Bucket | תוכן | גישה |
|--------|------|------|
| `documents` | PDF, מסמכים משפטיים | Signed URLs, expiry 1h |
| `models-3d` | GLB/GLTF מודלים | Public read (CDN) |
| `before-after` | תמונות Before/After | Public read |
| `signatures` | תמונות חתימה | Private, RLS |

### Database Triggers

- **`update_signature_percentage`** — Trigger על `residents.signed` שמחשב מחדש `projects.signature_percentage`
- **`log_event_on_signature`** — Trigger על INSERT ל-`signatures` שיוצר רשומה ב-`events`
- **`log_event_on_stage_change`** — Trigger על UPDATE ל-`projects.progress_stage`

---

## 6. Build Order — שלבי פיתוח

### סקירה

| שלב | שם | מורכבות | תלויות |
|-----|-----|---------|--------|
| 1 | תשתית + התחברות (מייל + קוד) | בינונית | — |
| 2 | פרויקטים ודיירים | גבוהה | שלב 1 |
| 3 | דשבורד דייר בסיסי | גבוהה | שלב 2 |
| 4 | מסמכים | בינונית | שלב 2 |
| 5 | חתימה דיגיטלית | גבוהה | שלב 4 |
| 6 | אחוזי חתימות | נמוכה | שלב 5 |
| 7 | תלת-ממד | גבוהה מאוד | שלב 3 |
| 8 | פרויקטים קודמים | בינונית | שלב 2 |
| 9 | מיילים והתראות | בינונית | שלב 2 |
| 10 | UX polish | בינונית | כל השלבים |

---

### שלב 1 — תשתית + התחברות (מייל + קוד)

**מטרה:** הקמת פרויקט Next.js, חיבור Supabase, מערכת התחברות במייל + קוד חד-פעמי.

**קבצים צפויים:**
```
app/(auth)/login/page.tsx
app/layout.tsx
lib/supabase/client.ts
lib/supabase/server.ts
lib/supabase/middleware.ts
middleware.ts
supabase/migrations/001_initial_schema.sql
supabase/migrations/002_rls_policies.sql
.env.local
tailwind.config.ts
```

**משימות:**
1. `npx create-next-app@latest` — TypeScript, Tailwind, App Router
2. התקנת `@supabase/supabase-js`, `@supabase/ssr`
3. יצירת Supabase project + migrations ראשוניות (users, companies)
4. הגדרת התחברות במייל ב-Supabase Auth; שליחת הקוד דרך Resend
5. מסך login — שדה מייל + קוד בן 6 ספרות
6. Middleware — redirect לפי role (resident → dashboard, developer → projects)
7. Layout בסיסי עם RTL support

**Acceptance Criteria:**
- [ ] דייר יכול להיכנס עם מייל + קוד
- [ ] Redirect אוטומטי לפי role
- [ ] RLS policies בסיסיות פעילות
- [ ] `.env.local` מוגדר עם Supabase keys

**תלויות:** אין

---

### שלב 2 — פרויקטים ודיירים

**מטרה:** CRUD מלא ליזם — יצירת פרויקטים, בניינים, הוספת דיירים.

**קבצים צפויים:**
```
app/(developer)/projects/page.tsx
app/(developer)/projects/[id]/page.tsx
app/(developer)/projects/new/page.tsx
app/(developer)/residents/page.tsx
components/developer/ProjectForm.tsx
components/developer/BuildingTable.tsx
components/developer/ResidentForm.tsx
supabase/migrations/003_projects_buildings_residents.sql
lib/actions/projects.ts
lib/actions/residents.ts
```

**משימות:**
1. Migrations: projects, buildings, residents, apartments_future
2. RLS policies ליזם (company_id filter)
3. מסך רשימת פרויקטים + יצירת פרויקט חדש
4. מסך פרויקט בודד — בניינים, דיירים, סטטיסטיקות
5. הוספת דייר (טלפון, דירה, בניין) → יצירת user + resident
6. הגדרת apartments_future לכל דייר (מ"ר, חדרים, מרפסת...)
7. Sidebar navigation לפanel יזם

**Acceptance Criteria:**
- [ ] יזם יכול ליצור פרויקט עם בניינים
- [ ] יזם יכול להוסיף דיירים עם פרטי דירה
- [ ] דייר חדש נוצר עם role=resident ו-project_id
- [ ] RLS מונע גישה לפרויקטים של חברות אחרות

**תלויות:** שלב 1

---

### שלב 3 — דשבורד דייר בסיסי

**מטרה:** דשבורד אישי לדייר עם סטטוס, יתרונות, timeline, progress bar.

**קבצים צפויים:**
```
app/(resident)/dashboard/page.tsx
app/(resident)/layout.tsx
components/resident/DashboardHero.tsx
components/resident/BenefitsCard.tsx
components/resident/SignatureProgress.tsx
components/resident/ProjectTimeline.tsx
components/resident/StatusBadge.tsx
lib/queries/resident-dashboard.ts
```

**משימות:**
1. Layout דייר — navigation תחתון (דשבורד, דירה, מסמכים, חתימה)
2. DashboardHero — placeholder ל-3D (יוחלף בשלב 7)
3. BenefitsCard — "מה אתה מקבל" (מ"ר, חדרים, מרפסת, ממ"ד, חניה)
4. SignatureProgress — progress bar אחוז חתימות בפרויקט
5. StatusBadge — סטטוס אישי (חתום / ממתין)
6. ProjectTimeline — ציר זמן שלבי פרויקט
7. CTA "חתום עכשיו" → navigate to sign page
8. SSR לטעינה מהירה

**Acceptance Criteria:**
- [ ] דייר רואה דשבורד מותאם אישית עם שמו
- [ ] מוצגים יתרונות השדרוג מה-DB
- [ ] Progress bar מציג אחוז חתימות נכון
- [ ] Timeline מציג שלב נוכחי
- [ ] CTA מוביל למסך חתימה

**תלויות:** שלב 2

---

### שלב 4 — מסמכים

**מטרה:** העלאת מסמכים (יזם), צפייה ב-PDF (דייר), הסברים פשוטים.

**קבצים צפויים:**
```
app/(resident)/documents/page.tsx
app/(developer)/documents/page.tsx
components/shared/DocumentList.tsx
components/shared/PdfViewer.tsx
components/developer/DocumentUpload.tsx
supabase/migrations/004_documents.sql
lib/actions/documents.ts
lib/storage/upload.ts
```

**משימות:**
1. Migration: documents table
2. Supabase Storage bucket `documents`
3. Upload component ליזם (PDF, drag & drop)
4. DocumentList — cards עם title, type, description
5. PdfViewer — inline viewer (react-pdf או iframe)
6. הסבר פשוט לכל מסמך (description field)
7. Signed URLs עם expiry ל-PDF

**Acceptance Criteria:**
- [ ] יזם יכול להעלות PDF לפרויקט
- [ ] דייר רואה רשימת מסמכים עם הסברים
- [ ] דייר יכול לצפות ב-PDF inline
- [ ] קבצים מאובטחים (signed URLs)

**תלויות:** שלב 2

---

### שלב 5 — חתימה דיגיטלית

**מטרה:** מערכת חתימה — canvas, אישור תנאים, שמירה, audit trail.

**קבצים צפויים:**
```
app/(resident)/sign/page.tsx
components/resident/SignatureCanvas.tsx
components/resident/AgreementViewer.tsx
components/resident/SignConfirmation.tsx
supabase/migrations/005_signatures.sql
lib/actions/signatures.ts
lib/utils/signature-hash.ts
app/api/signatures/route.ts
```

**משימות:**
1. Migration: signatures table
2. AgreementViewer — הצגת חוזה (PDF scrollable)
3. SignatureCanvas — canvas לציור חתימה (signature_pad)
4. Checkbox "קראתי ואני מאשר"
5. שמירה: signature_data (base64), signed_at, ip_address
6. עדכון residents.signed = true
7. Event log — INSERT to events
8. Redirect + הודעת הצלחה

**Acceptance Criteria:**
- [ ] דייר רואה את ההסכם ויכול לגלול
- [ ] דייר יכול לחתום על canvas
- [ ] חתימה נשמרת עם timestamp ו-IP
- [ ] סטטוס דייר מתעדכן ל"חתום"
- [ ] Event נרשם ב-audit log

**תלויות:** שלב 4

---

### שלב 6 — אחוזי חתימות

**מטרה:** חישוב אוטומטי של אחוז חתימות, progress bar, triggers.

**קבצים צפויים:**
```
supabase/migrations/006_signature_percentage_trigger.sql
lib/utils/signature-stats.ts
components/shared/SignatureProgressBar.tsx
```

**משימות:**
1. Database trigger: `update_signature_percentage` על residents.signed
2. Function: `calculate_signature_percentage(project_id)` → float
3. עדכון progress bar בדשבורד דייר (realtime)
4. עדכון progress bar בפanel יזם
5. (אופציונלי) Supabase Realtime subscription לעדכון live

**Acceptance Criteria:**
- [ ] אחוז חתימות מתעדכן אוטומטית אחרי כל חתימה
- [ ] Progress bar בדשבורד דייר מציג ערך נכון
- [ ] Progress bar בפanel יזם מציג ערך נכון
- [ ] Trigger עובד גם על INSERT וגם על UPDATE

**תלויות:** שלב 5

---

### שלב 7 — תלת-ממד

**מטרה:** Viewer תלת-ממדי של דירה עתידית — סיבוב, זום, פירוט חדרים.

**קבצים צפויים:**
```
app/(resident)/apartment/page.tsx
components/three/ApartmentViewer.tsx
components/three/ModelLoader.tsx
components/three/RoomDetails.tsx
components/three/Controls.tsx
lib/three/model-cache.ts
```

**משימות:**
1. התקנת `@react-three/fiber`, `@react-three/drei`, `three`
2. ApartmentViewer — Canvas full-screen עם מודל GLB/GLTF
3. Controls — OrbitControls (סיבוב, zoom, pan)
4. ModelLoader — lazy loading + Suspense + loading skeleton
5. Draco compression support
6. RoomDetails panel — פירוט חדרים מה-DB
7. DashboardHero — החלפת placeholder ב-preview קטן
8. Upload מודל 3D בפanel יזם (Storage bucket `models-3d`)

**Acceptance Criteria:**
- [ ] דייר רואה מודל 3D של דירתו העתידית
- [ ] ניתן לסובב, לזoom ולעשות pan
- [ ] Panel צד מציג פירוט חדרים ושדרוגים
- [ ] מודל נטען עם lazy loading (< 3s)
- [ ] יזם יכול להעלות מודל GLB לדייר

**תלויות:** שלב 3

---

### שלב 8 — פרויקטים קודמים

**מטרה:** גaleria Before/After של פרויקטים שהסתיימו — הוכחת ביצוע.

**קבצים צפויים:**
```
app/(resident)/completed-projects/page.tsx
components/resident/BeforeAfterGallery.tsx
components/resident/CompletedProjectCard.tsx
components/resident/BeforeAfterSlider.tsx
supabase/migrations/007_completed_projects.sql
```

**משימות:**
1. Migration: completed_projects table (project info, before/after images, duration, category)
2. BeforeAfterSlider — slider אינטראקטивי Before/After
3. CompletedProjectCard — כרטיס פרויקט (שם, קטגוריה, זמן ביצוע)
4. BeforeAfterGallery — grid של פרויקטים
5. פילטר לפי קטגוריה
6. Upload before/after images בפanel יזם (Storage bucket `before-after`)
7. קישור מדשבורד דייר

**Acceptance Criteria:**
- [ ] דייר רואה גaleria של פרויקטים שהסתיימו
- [ ] Before/After slider עובד
- [ ] מוצג מידע על זמן ביצוע ותוצאה
- [ ] ניתן לסנן לפי קטגוריה

**תלויות:** שלב 2

---

### שלב 9 — מיילים והתראות

**מטרה:** 4 תבניות מייל (Resend), triggers אוטומטיים.

**קבצים צפויים:**
```
emails/invite-resident.tsx
emails/project-update.tsx
emails/signature-request.tsx
emails/signature-confirmed.tsx
lib/email/send.ts
lib/email/triggers.ts
app/api/webhooks/resend/route.ts
supabase/functions/send-email/index.ts
```

**משימות:**
1. התקנת `resend`, `@react-email/components`
2. 4 תבניות React Email (עברית, RTL, dark theme)
3. Trigger: יצירת דייר → invite email
4. Trigger: שינוי progress_stage → update email לכל דיירי הפרויקט
5. Trigger: מסמך חדש type=agreement → signature request email
6. Trigger: חתימה → confirmation email לדייר + יזם
7. Edge Function / API route לשליחה

**Acceptance Criteria:**
- [ ] דייר חדש מקבל מייל הזמנה
- [ ] שינוי שלב שולח מייל לכל דיירי הפרויקט
- [ ] מסמך הסכם חדש שולח בקשת חתימה
- [ ] חתימה שולחת אישור לדייר וליזם
- [ ] מיילים בעברית RTL עם עיצוב מותאם

**תלויות:** שלב 2, שלב 5

---

### שלב 10 — UX Polish

**מטרה:** עיצוב כהה יוקרתי, RTL מלא, אופטימיזציית ביצועים, responsive.

**קבצים צפויים:**
```
app/globals.css
tailwind.config.ts (theme extension)
components/ui/ (shared components)
lib/animations.ts
```

**משימות:**
1. Theme כהה — CSS variables, Tailwind config
2. Typography — Heebo + Rubik fonts
3. Glassmorphism cards
4. Framer Motion — page transitions, card animations
5. RTL polish — כל הממשק
6. Responsive — mobile-first (דיירים משתמשים בטלפון)
7. Loading skeletons
8. Error boundaries
9. Performance — Lighthouse audit, image optimization
10. Accessibility — aria labels, keyboard navigation

**Acceptance Criteria:**
- [ ] עיצוב כהה יוקרתי עקבי בכל המסכים
- [ ] RTL מלא ללא בעיות layout
- [ ] Mobile responsive — כל המסכים
- [ ] Lighthouse Performance > 85
- [ ] אנימציות חלקות ללא jank

**תלויות:** כל השלבים הקודמים

---

## 7. זרימות משתמש (User Flows)

### זרימת כניסת דייר

```mermaid
flowchart TD
    Start([היזם מוסיף את הדייר עם מייל]) --> Choice{איך נכנסים?}
    Choice -->|קישור אישי| Link[היזם שולח קישור בוואטסאפ / מ-Gmail]
    Link --> Welcome[מסך ברוכים הבאים]
    Welcome --> EnterBtn[לחיצה על כניסה לפורטל]
    EnterBtn --> Dashboard[דשבורד אישי]
    Choice -->|מייל + קוד| LoginPage[מסך התחברות]
    LoginPage --> EnterEmail[מזין מייל]
    EnterEmail --> SendCode[קוד בן 6 ספרות נשלח במייל]
    SendCode --> EnterCode[מזין את הקוד]
    EnterCode --> ValidateCode{קוד תקין?}
    ValidateCode -->|לא| EnterCode
    ValidateCode -->|כן| Dashboard
```

### מסלול דייר — מצפייה לחתימה

```mermaid
flowchart TD
    Dashboard[דשבורד] --> View3D[צפייה בדירה 3D]
    Dashboard --> ViewBenefits[מה אתה מקבל]
    Dashboard --> ViewProgress[אחוז חתימות]
    Dashboard --> ViewDocs[מסמכים]
    Dashboard --> ViewTimeline[ציר זמן]
    View3D --> Back1[חזרה לדשבורד]
    ViewDocs --> ReadPDF[קריאת PDF]
    ReadPDF --> Back2[חזרה לדשבורד]
    Dashboard --> SignCTA[לחיצה: חתום עכשיו]
    SignCTA --> SignPage[מסך חתימה]
    SignPage --> ReadAgreement[קריאת הסכם]
    ReadAgreement --> DrawSign[ציור חתימה]
    DrawSign --> Confirm[אישור תנאים + חתימה]
    Confirm --> Success[חתימה הושלמה]
    Success --> UpdatedDashboard[דשבורד — סטטוס: חתום]
```

### זרימת חתימה — Sequence Diagram

```mermaid
sequenceDiagram
    participant R as Resident
    participant FE as Frontend
    participant API as API Route
    participant DB as Supabase DB
    participant Email as Resend

    R->>FE: לוחץ "חתום עכשיו"
    FE->>DB: Fetch agreement document
    DB-->>FE: Document + resident data
    FE-->>R: מציג הסכם + canvas
    R->>FE: קורא, חותם, מאשר
    FE->>API: POST /api/signatures
    API->>DB: INSERT signatures
    API->>DB: UPDATE residents SET signed=true
    DB->>DB: Trigger: update signature_percentage
    DB->>DB: Trigger: log event
    API->>Email: Send confirmation email
    Email-->>R: מייל אישור
    Email-->>API: Notify developer
    API-->>FE: Success response
    FE-->>R: "החתימה הושלמה בהצלחה"
```

### זרימת יזם

```mermaid
flowchart TD
    DevLogin[התחברות יזם] --> DevDashboard[דשבורד יזם]
    DevDashboard --> CreateProject[יצירת פרויקט חדש]
    CreateProject --> AddBuildings[הוספת בניינים]
    AddBuildings --> AddResidents[הוספת דיירים]
    AddResidents --> AutoInvite[שליחת הזמנה אוטומטית]
    DevDashboard --> UploadDocs[העלאת מסמכים]
    DevDashboard --> Upload3D[העלאת מודלים 3D]
    DevDashboard --> UpdateStage[עדכון שלב פרויקט]
    UpdateStage --> NotifyResidents[שליחת עדכון לדיירים]
    DevDashboard --> TrackSigs[מעקב חתימות]
    TrackSigs --> ViewStats[סטטיסטיקות פרויקט]
```

### זרימת אדמין

```mermaid
flowchart TD
    AdminLogin[התחברות אדמין] --> AdminPanel[פanel מערכת]
    AdminPanel --> ManageCompanies[ניהול חברות]
    AdminPanel --> ManagePermissions[ניהול הרשאות]
    AdminPanel --> ViewAnalytics[אנליטיקות מערכת]
    ViewAnalytics --> ProjectStats[סטטיסטיקות פרויקטים]
    ViewAnalytics --> SignatureStats[סטטיסטיקות חתימות]
    ViewAnalytics --> UserStats[סטטיסטיקות משתמשים]
```

---

## 8. אינטגרציות

### התחברות — מייל + קוד

| פרמטר | ערך |
|-------|-----|
| **Provider** | Supabase Auth (יצירת הקוד) + Resend (שליחת המייל) |
| **Flow** | email → קוד בן 6 ספרות במייל → verify → session |
| **Rate limit** | קוד אחד לדקה למייל, 5 לשעה למייל, 80 מיילי כניסה ביום לכל המערכת |
| **Session** | JWT via Supabase, refresh token (נשארים מחוברים במכשיר) |
| **בלי מייל** | קישור כניסה אישי (חד-פעמי, 7 ימים) שהיזם/האדמין שולחים בעצמם |

### חתימה דיגיטלית

| אפשרות | יתרונות | חסרונות |
|--------|---------|---------|
| **פנימי (Canvas + Hash)** | שליטה מלאה, ללא עלות, audit trail | פחות "משפטי" |
| **DocuSign / HelloSign** | תוקף משפטי גבוה | עלות, תלות חיצונית |

**החלטה:** MVP — פתרון פנימי (canvas + SHA-256 hash + IP + timestamp). Phase 2 — אינטegration עם DocuSign.

### Supabase Storage

| Bucket | פורמט | Max Size | CDN |
|--------|-------|----------|-----|
| `documents` | PDF | 10MB | Signed URLs |
| `models-3d` | GLB, GLTF | 50MB | Public CDN |
| `before-after` | JPG, PNG, WebP | 5MB | Public CDN |
| `signatures` | PNG (base64) | 1MB | Private |

### Three.js — תלת-ממד

| ספרייה | שימוש |
|--------|-------|
| `three` | Core 3D engine |
| `@react-three/fiber` | React renderer |
| `@react-three/drei` | OrbitControls, Environment, Html |
| `draco3d` | Geometry compression |

**אופטימיזציה:**
- Lazy load עם `dynamic()` + Suspense
- Draco compression למודלים
- LOD (Level of Detail) למודלים גדולים
- Preload ב-background אחרי dashboard load

### Resend — Email

| פרמטר | ערך |
|-------|-----|
| **SDK** | `resend` npm package |
| **Templates** | React Email components |
| **From** | `noreply@yourdomain.com` |
| **Domain** | Verified domain in Resend dashboard |

---

## 9. מיילים (Resend)

### תבניות מייל

| # | שם | טריגר | נמען | סוג | תוכן |
|---|-----|-------|------|-----|------|
| 1 | **הזמנת דייר** | יצירת user + resident | דייר | transactional | ברוכים הבאים + קישור כניסה + הסבר קצר |
| 2 | **עדכון פרויקט** | שינוי progress_stage | כל דיירי הפרויקט | notification | שלב חדש + תיאור + קישור לדשבורד |
| 3 | **בקשת חתימה** | upload document type=agreement | דייר ספצificי | transactional | "יש לך מסמך לחתימה" + קישור ישיר למסך חתימה |
| 4 | **אישור חתימה** | INSERT to signatures | דייר + יזם | transactional | "החתימה הושלמה" + פרטים + timestamp |

### מבנה תבנית (React Email)

```
emails/
├── components/
│   ├── EmailLayout.tsx      (wrapper — logo, footer, RTL)
│   ├── EmailButton.tsx      (CTA button)
│   └── EmailHeader.tsx      (header with project name)
├── invite-resident.tsx
├── project-update.tsx
├── signature-request.tsx
└── signature-confirmed.tsx
```

### דוגמת trigger

```typescript
// lib/email/triggers.ts
export async function onResidentCreated(resident: Resident) {
  await sendEmail({
    to: resident.phone, // or email if available
    template: 'invite-resident',
    data: {
      residentName: resident.name,
      projectName: resident.project.name,
      loginUrl: `${APP_URL}/login`,
    },
  });
  await logEvent(resident.project_id, 'invite', `Invited ${resident.phone}`);
}
```

---

## 10. שיקולים טכניים

### אבטחה

| נושא | פתרון |
|------|-------|
| **RLS** | Row Level Security על כל טבלה — הפרדה לפי project_id + company_id |
| **Multi-tenant** | `company_id` בכל טבלה, RLS filter |
| **מסמכים** | Signed URLs עם expiry (1 שעה), bucket private |
| **חתימות** | SHA-256 hash, IP, timestamp, immutable record |
| **Auth** | Supabase JWT, httpOnly cookies, CSRF protection |
| **Rate limiting** | OTP: 3/5min, API routes: 100/min |

### ביצועים

| נושא | פתרון |
|------|-------|
| **Dashboard load** | SSR + prefetch, < 2s TTFB |
| **3D models** | Lazy load, Draco, CDN, < 3s load |
| **PDF viewer** | Streaming, progressive load |
| **Images** | Next.js Image optimization, WebP |
| **Caching** | Vercel Edge Cache, stale-while-revalidate |
| **Concurrent users** | Supabase connection pooling, Vercel serverless scale |

### Audit & Logging

- **`events` table** — כל פעולה משמעותית נרשמת
- **Event types:** `signature`, `stage_change`, `document_upload`, `invite`, `login`, `view_document`
- **Metadata:** JSONB עם context (IP, user agent, document_id...)
- **Retention:** לפחות 7 שנים (דרישה משפטית)

### Scalability

- **Supabase:** Pro plan — 500 concurrent connections
- **Vercel:** Serverless auto-scale
- **Storage:** CDN for 3D models and images
- **Email:** Resend — 100 emails/day free, scale as needed

---

## 11. הוראות שימוש במערכת

> מעודכן לאוקטובר 2026, אחרי שלבי 15.3. הכניסה לכל התפקידים היא **מייל + קוד חד-פעמי** (בלי SMS — החלטה 2).

### לדייר (Resident)

#### כניסה
1. היזם מוסיף את הדייר עם כתובת מייל (המייל הוא שם המשתמש שלו).
2. **הדרך הקלה — קישור כניסה אישי:** היזם פותח ··· ליד הדייר ← "קישור כניסה" ← שולח בוואטסאפ או מ-Gmail. הדייר לוחץ על הקישור ← "כניסה לפורטל" ← נכנס לדשבורד, בלי קוד.
3. **או מייל + קוד:** במסך הכניסה מזינים את המייל ← מגיע מייל עם **קוד בן 6 ספרות** ← מזינים ← נכנסים ל**דשבורד** האישי.
4. **בהצגה:** מייל ההדגמה (`demo@renewal.demo`) נכנס בלי קוד — בוחרים תפקיד (דייר / יזם / אדמין) ולוחצים "היכנס".

#### מה יש בפורטל
1. **דשבורד** — הדירה העתידית (תמונת הדמיה), מה מקבלים, אחוז החתימות בפרויקט (מתעדכן בזמן אמת), **עדכונים מהפרויקט** (הודעות מהיזם ושינויי שלב), סטטוס אישי וציר זמן.
2. **דירה** — מודל תלת-ממד של הדירה העתידית, פירוט חדרים, השוואה למצב היום, וסיור בדירה. עד שהמודל נטען מוצגת תמונת ההדמיה עם אחוז הטעינה.
3. **מסמכים** — מסמכים שהיזם כתב, כטקסט קריא עם הסבר פשוט (בלי PDF — החלטה 7).
4. **חתימה** — קריאת ההסכם, חתימה באצבע או בעכבר, אישור ← מייל אישור חתימה.
5. **פרויקטים קודמים** — פרויקטים שהחברה השלימה: תמונות לפני/אחרי ודירה לדוגמה.

#### טיפים לדייר
- הפורטל מותאם לטלפון.
- אם המודל התלת-ממדי לא נטען (למשל סינון רשת), מוצגת תמונת הדמיה, והסיור שנבנה מתוכנית הדירה עובד תמיד.

---

### ליזם (Developer)

#### הקמת פרויקט
1. **כניסה** עם המייל שהאדמין רשם (מסך "צוות והרשאות").
2. **הגדרות** — שם החברה, לוגו (מוצג לדיירים), מייל ליצירת קשר, ואילו מיילים לשלוח.
3. **פרויקטים ← פרויקט חדש** — שם, תיאור, שלב התחלתי. כשיש כמה פרויקטים בוחרים "פרויקט פעיל" בתפריט.
4. **בניינים** (בתוך הפרויקט) — כתובת, קומות, סטטוס.
5. **דיירים ← הוסף דייר** — שם, טלפון, מייל, בניין, דירה. דייר עם מייל מקבל הזמנה (אם ההגדרה פעילה).
6. **דירה עתידית** (תפריט ··· של הדייר) — סוג דירה סטנדרטי, מ"ר וחדרים, מרפסת, חניה, ממ"ד, תמונת הדמיה ומודל תלת-ממד (GLB, רצוי דחוס).
7. **מסמכים** — כותבים את ההסכם ומסמכי המידע; מסמך "דורש חתימה" שולח בקשת חתימה לדיירים שלא חתמו.

#### ניהול שוטף
1. **דשבורד** — מספרים, גרף התקדמות החתימות מול היעד, התקדמות לפי בניין ופעילות אחרונה (מתעדכנים בזמן אמת).
2. **שלח עדכון לדיירים** — לכולם / לממתינים לחתימה / לבניין אחד: מוצג בדשבורד הדיירים ונשלח במייל.
3. **קידום שלב** (פרויקט ← ציר זמן) — הדיירים מקבלים מייל עדכון.
4. **דיירים** — עריכה, העברת בניין, "שלח תזכורת לחתימה", "שלח הזמנה שוב", סימון ידני כחתום, מחיקה (רק מי שלא חתם) או ארכוב (מי שחתם).
5. **פרויקטים שהסתיימו** — פרויקטים קודמים עם תמונות לפני/אחרי ודירה מייצגת.

#### טיפים ליזם
- הגדירו דירה עתידית **לפני** שמזמינים את הדייר — כך הוא רואה את הדירה כבר בכניסה הראשונה.
- מודל תלת-ממד מעל 10MB נטען לאט בטלפון — דחסו אותו (`npx @gltf-transform/cli optimize in.glb out.glb --compress draco`).
- כל מייל שנשלח (או לא נשלח, ולמה) מופיע ב"פעילות אחרונה".

---

### לאדמין מערכת (Admin)

1. **דשבורד** — כל החברות עם מספרים אמיתיים: פרויקטים, דיירים, שיעור חתימות, אנשי צוות.
2. **חברה חדשה / עריכה / השבתה** — השבתה מנתקת מיד את היזמים של החברה (הדיירים ממשיכים להיכנס).
3. **כניסה לחברה** — עובדים במסכי היזם של החברה (פס "צופה כאדמין" + "חזרה לאדמין").
4. **צוות והרשאות** — הוספת יזם (עם חברה) או אדמין, שינוי תפקיד/חברה, הסרה; השינוי חל מיד. אי אפשר להסיר את עצמך או את האדמין האחרון.
5. **אנליטיקות** — חתימות לפי חודש, פרויקטים לפי סטטוס, דיירים פעילים (30 יום), שיעור חתימות לפי חברה.

### מיילים — מגבלה נוכחית
כל עוד אין דומיין מאומת ב-Resend (החלטה 1), מיילים מגיעים רק לכתובת שב-`EMAIL_ONLY_TO`; לשאר נרשם "לא נשלח (אין דומיין מאומת)" בפעילות האחרונה. אחרי אימות דומיין: מגדירים `EMAIL_FROM` ומוחקים את `EMAIL_ONLY_TO`.

---

## 12. משתני סביבה

### `.env.local` (Development)

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIs...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIs...

# Resend (login codes and project emails)
RESEND_API_KEY=re_xxxxxxxxxx
EMAIL_FROM="Renewal <login@yourdomain.com>"   # after a domain is verified in Resend
EMAIL_ONLY_TO=you@gmail.com                    # until then: only this address gets emails

# Roles at login
MULTI_ROLE_EMAILS=you@gmail.com                # these emails pick resident / developer / admin when logging in
DEMO_LOGIN_EMAILS=demo@renewal.demo            # no-code demo login...
DEMO_LOGIN_UNTIL=2026-10-12T23:59:00+03:00     # ...only until this date
```

### Vercel Environment Variables (Production)

| Variable | Environment | Description |
|----------|-------------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | All | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | All | Public anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Production, Preview | Service role (server only) |
| `RESEND_API_KEY` | Production, Preview | Resend API key |
| `EMAIL_FROM` | Production | Sender on a verified domain (when there is one) |
| `EMAIL_ONLY_TO` | Production | Until a domain is verified: the only address that gets emails |
| `MULTI_ROLE_EMAILS` | Production | Emails that pick their role at login |
| `DEMO_LOGIN_EMAILS` / `DEMO_LOGIN_UNTIL` | Production | No-code demo login and its expiry |

---

## 13. Deployment (Vercel)

### Setup

1. **Repository** — GitHub repo connected to Vercel
2. **Framework** — Next.js (auto-detected)
3. **Build command** — `next build` (default)
4. **Output** — `.next` (default)

### Environments

| Environment | Branch | URL | Purpose |
|-------------|--------|-----|---------|
| **Production** | `main` | `yourdomain.com` | Live system |
| **Preview** | PR branches | `pr-xxx.vercel.app` | Review |
| **Development** | local | `localhost:3000` | Dev |

### Supabase

- **Production project** — linked to Vercel production
- **Staging project** (optional) — linked to preview deployments
- **Migrations** — run via Supabase CLI or dashboard

### Checklist לפני Production

- [ ] Domain verified in Resend
- [ ] Supabase RLS policies tested
- [ ] Environment variables set in Vercel
- [ ] Domain verified in Resend, `EMAIL_FROM` set, `EMAIL_ONLY_TO` removed
- [ ] SSL/HTTPS active (automatic via Vercel)
- [ ] Error monitoring (Sentry — optional)

---

## 14. Roadmap עתידי (Post-MVP)

### Phase 2 — SaaS & Scale

| פיצ'ר | תיאור | עדיפות |
|-------|-------|--------|
| **Billing** | Stripe integration, plans per company | גבוהה |
| **Multi-language** | English + Arabic support | בינונית |
| **Push notifications** | Web push + mobile | בינונית |
| **DocuSign integration** | חתימה משפטית מלאה | גבוהה |

### Phase 3 — Intelligence & Engagement

| פיצ'ר | תיאור | עדיפות |
|-------|-------|--------|
| **AI Chatbot** | שאלות ותשובות לדיירים על הפרויקט | בינונית |
| **CRM Integration** | Salesforce / HubSpot sync | נמוכה |
| **Analytics dashboard** | BI מתקדם, charts, exports | בינונית |
| **Gamification** | "X neighbors signed today" — social proof | נמוכה |

### Phase 4 — Platform

| פיצ'ר | תיאור | עדיפות |
|-------|-------|--------|
| **Mobile app** | React Native / PWA | בינונית |
| **White-label** | Custom branding per company | גבוהה |
| **API public** | Webhook + REST API for integrations | נמוכה |
| **VR support** | Virtual reality apartment tours | נמוכה |

---

## 15. תוכנית השלמה מול האפיון (אוקטובר 2026)

> הסעיפים 1–14 הם התכנון המקורי. הסעיף הזה הוא **תוכנית העבודה הפעילה**: מה חסר כדי שהמערכת תתאים
> ל"אפיון למערכת פינוי-בינוי", עם דגש על צד היזם וצד האדמין. נכתב אחרי בדיקה של הקוד מול האפיון.

### 15.1 כללי עבודה

1. **שלב אחד בכל פעם.** לפני כל שלב: הצגת התוכנית המפורטת של השלב ← **אישור של תהילה** ← רק אז שינוי קוד.
2. כל שלב נגמר ב: `npm run typecheck` + `npm run lint` נקיים ← **בדיקה בדפדפן** (הזרימה עצמה, מקומית מול Supabase) ← commit ← push (באישור) ← בדיקה ב-**Vercel** (לא רק מקומית).
3. שינויי DB = קובץ migration חדש ב-`supabase/migrations/` ← `npm run db:push`. משתני סביבה חדשים נוספים גם ב-Vercel.
4. כל פעולת כתיבה עוברת דרך server action ב-`lib/data/actions.ts` עם `supabaseUser()` (כדי ש-RLS יחליט), ו-`supabaseAdmin()` רק כשאין ברירה.
5. אחרי כל שלב: סימון ✅ בטבלה ב-15.3 ועדכון ה-README אם השתנה משהו בהפעלה.

### 15.2 מצב נוכחי — סיכום הפערים

| תחום | מצב | הערה |
|------|-----|------|
| פורטל דייר (דשבורד, דירה עתידית 3D, חתימה, פרויקטים שהסתיימו) | ✅ עובד מול Supabase | |
| חתימה דיגיטלית + אחוזי חתימות + לוג אירועים בסיסי | ✅ | triggers ב-DB |
| כניסה | ⚠️ מייל + קוד (Resend) במקום SMS | בחירת תפקיד ל-`MULTI_ROLE_EMAILS` |
| יזם — יצירת פרויקט | ❌ טופס שמוסיף כרטיס בדפדפן בלבד | |
| יזם — כמה פרויקטים | ❌ כל המסכים טוענים את הפרויקט הראשון (`getProject()`) | |
| יזם — ניהול בניינים | ❌ אין מסך | חסר גם `buildings.status` מהאפיון |
| יזם — דיירים | ⚠️ הוספה וסימון חתום עובדים; אין עריכה/מחיקה; "תזכורת" לא שולחת | |
| יזם — העלאת קבצים (תמונות, מודלים 3D) | ❌ אין Storage buckets; ההעלאה מקומית בלבד | |
| יזם — הגדרת דירות עתידיות | ❌ רק מה-seed | |
| יזם — שליחת עדכון לדיירים | ❌ הכפתור מציג "נשלח" ולא שולח | |
| יזם — הגדרות פרויקט / חברה | ❌ "נשמר" בלי לשמור | |
| אדמין — ניהול חברות | ❌ נתונים קבועים (`mockCompanies`) | |
| אדמין — ניהול הרשאות | ❌ רק סקריפט `npm run user:add` | |
| אדמין — אנליטיקות | ❌ מספרים קבועים בקוד | |
| דייר — מסמכים | ❌ טקסט קבוע מתוך mock | בלי PDF (החלטה 7) |
| מיילים: הזמנה / עדכון שלב / בקשת חתימה / אישור חתימה | ❌ רק מייל קוד הכניסה קיים | דורש דומיין מאומת ב-Resend |
| התראות התקדמות לדיירים + עדכון בזמן אמת | ❌ | |
| לוג אירועים מלא (כניסה, צפייה במסמך, העלאה) | ⚠️ סוגי האירועים קיימים ב-DB, לא נרשמים | |
| ניהול "פרויקטים שהסתיימו" ע"י היזם | ❌ רק מה-seed | |

### 15.3 סדר העבודה — שלב אחר שלב

| # | שלב | צד | תלוי ב- | מצב |
|---|-----|----|---------|-----|
| 1 | בחירת פרויקט פעיל + רשימת פרויקטים אמיתית | יזם | — | ✅ |
| 2 | יצירת פרויקט + הגדרות פרויקט | יזם | 1 | ✅ |
| 3 | ניהול בניינים | יזם | 1 | ✅ |
| 4 | ניהול דיירים מלא (עריכה, מחיקה, העברת בניין) | יזם | 3 | ✅ |
| 5 | Storage buckets + הרשאות קבצים | תשתית | — | ✅ |
| 6 | מסמכים כטקסט: היזם כותב, הדייר קורא וחותם | יזם + דייר | — | ✅ |
| 7 | הגדרת דירה עתידית (נתונים, הדמיה, מודל 3D) | יזם | 4, 5 | ✅ |
| 8 | הגדרות חברה (שם, לוגו, מייל) + לוגו בפורטל הדייר | יזם | 5 | ✅ |
| 9 | ניהול הרשאות (צוות: יזמים ואדמינים) | אדמין | — | ✅ |
| 10 | ניהול חברות + כניסה לחברה כאדמין | אדמין | 9 | ✅ |
| 11 | לוג אירועים מלא + אנליטיקות אמיתיות | אדמין | 6 | ✅ |
| 12 | מיילים: תשתית + 4 המיילים מהאפיון | יזם + דייר | 2, 4, 6 | ✅ |
| 13 | עדכונים לדיירים + עדכון בזמן אמת | יזם + דייר | 12 | ✅ |
| 14 | ניהול "פרויקטים שהסתיימו" (Before/After) | יזם | 5 | ✅ |
| 15 | ליטוש: טעינת מודלים 3D, מצבי טעינה/שגיאה, מובייל | הכל | הכל | ✅ |

---

#### שלב 1 — בחירת פרויקט פעיל + רשימת פרויקטים אמיתית

**למה:** היום `getProject()` בלי id מחזיר תמיד את הפרויקט הראשון, ולכן אי אפשר לנהל יותר מפרויקט אחד.

- query חדש `getProjects()` — כל הפרויקטים שה-RLS מרשה (יזם: של החברה שלו; אדמין: כולם).
- `/developer/projects` מציג את הרשימה מה-DB (במקום ה-state ב-`DeveloperProjectsView`).
- `/developer/projects/[id]` משתמש באמת ב-`id` מה-URL (היום הוא מתעלם ממנו).
- "פרויקט פעיל" נשמר ב-cookie (`current_project`); בורר פרויקט בראש `DeveloperLayout`. הדשבורד, הדיירים והמסמכים טוענים לפיו.
- ברירת מחדל כשאין cookie: הפרויקט הראשון (כמו היום).

**DB:** אין שינוי.  **סיום:** עם 2 פרויקטים ב-DB אפשר לעבור ביניהם וכל מסכי היזם מתעדכנים.

#### שלב 2 — יצירת פרויקט + הגדרות פרויקט

- migration: `projects.description text`, `projects.signature_target int default 80` (יעד החתימות בלשונית ההגדרות).
- server action `createProject({ name, description, stage })`: `company_id` מה-profile; `timeline` נבנה מרשימת שלבים קבועה (תכנון → חתימות → היתר → הריסה → בנייה → מסירה) והשלב שנבחר מסומן `current`.
- server action `updateProject(id, { name, description, signatureTarget })` ללשונית "הגדרות".
- אדמין שיוצר פרויקט בוחר חברה (select).
- אירוע חדש ב-events: `project_created` (הרחבת ה-check של `events.type`).

**סיום:** פרויקט חדש נשמר, מופיע ברשימה אחרי רענון, וההגדרות נשמרות.

#### שלב 3 — ניהול בניינים

- migration: `buildings.status text default 'active'` (לפי האפיון).
- לשונית חדשה "בניינים" ב-`ProjectDetailView`: רשימה עם כתובת, קומות, מספר דיירים, % חתימות (`getBuildingStats` כבר קיים).
- actions: `addBuilding`, `updateBuilding`, `deleteBuilding` (מחיקה רק כשאין דיירים — אחרת הודעה).

**סיום:** אפשר להוסיף בניין לפרויקט ולהוסיף אליו דיירים.

#### שלב 4 — ניהול דיירים מלא

- action `updateResident` (שם, טלפון, מייל, דירה, בניין) ו-`deleteResident`. לפי החלטה 3: דייר שלא חתם — מחיקה עם אישור; דייר שחתם — **ארכוב** בלבד (migration: `residents.archived_at`; מוסתר מהרשימות, לא יכול להיכנס, החתימה נשמרת).
- `setResidentSigned` היום מזהה דייר לפי טלפון — לעבור לזיהוי לפי `id`.
- סימון ידני "חתם" יוצר גם שורה ב-`signatures` עם `signature_data = { method: 'manual' }`, כדי שיהיה תיעוד מלא כמו שהאפיון דורש.
- כפתור "תזכורת" — מחובר בשלב 12.

#### שלב 5 — Storage buckets + הרשאות קבצים

- migration שיוצר buckets: `models-3d` (ציבורי), `images` (ציבורי — הדמיות, Before/After, לוגו). נוצר גם `documents` (פרטי) — לא בשימוש כרגע (החלטה 7).
- policies על `storage.objects`: יזם כותב רק תחת `/<company_id>/<project_id>/...` של החברה שלו; אדמין הכל.
- העלאה ישירות מהדפדפן ל-Storage עם קישור העלאה חד-פעמי מהשרת (`requestUpload`), כדי לעקוף את מגבלת ~4.5MB של Vercel.
- מגבלות: תמונות עד 5MB, GLB עד 30MB.

#### שלב 6 — מסמכים כטקסט (בלי PDF)

- היזם **כותב** את המסמך באפליקציה (במקום להעלות קובץ): כותרת, סוג (הסכם / תוכנית / מידע / אחר), **הסבר פשוט לדייר**, תוכן מלא (סעיפים: כותרת + טקסט), "דורש חתימה". עריכה ומחיקה.
- migration: עמודת תוכן למסמך + trigger שרושם אירוע `document_upload` ("מסמך נוסף").
- דייר: `DocumentsView` מציג את המסמכים שהיזם כתב, כטקסט קריא, מה-DB (במקום הטקסט הקבוע). מסמך מסוג "תוכנית" ממשיך לצייר את תוכנית הדירה מנתוני הדירה.
- מסך החתימה מציג את טקסט מסמך ההסכם של הפרויקט, והחתימה מקושרת ל-`document_id` שלו.
- אירוע `view_document` כשדייר פותח מסמך.

#### שלב 7 — הגדרת דירה עתידית

- מסך עריכה לכל דייר (מתוך טבלת הדיירים): מ"ר לפני/אחרי, חדרים לפני/אחרי, מרפסת + גודל, חניה, ממ"ד.
- העלאת הדמיה (תמונה) ומודל 3D (GLB) ל-Storage ← `render_fallback_url`, `model_3d_url`.
- תוכנית החדרים (`rooms`/`openings`) — לפי החלטה 4: **סוגי דירות**. טבלה `apartment_types` = ספרייה סטנדרטית משותפת לכל הפרויקטים (בלי עורך שרטוט אין דרך ליצור סוג לפרויקט); 3 סוגים ראשונים מהתוכניות הקיימות. התוכנית מועתקת לדירה בשמירה.
- הערה: NetFree חוסם הורדת קובצי GLB מ-Supabase (כמו PDF) — הדייר רואה אז את ההדמיה הסטטית. הסיור שנבנה מהתוכנית לא תלוי בקובץ ועובד.

#### שלב 8 — הגדרות חברה

- migration: `companies.contact_email`, `companies.notification_settings jsonb`.
- `/developer/settings` שומר שם, מייל, לוגו (Storage) והעדפות התראות.
- הפורטל של הדייר ותפריט היזם מציגים את שם החברה והלוגו מה-DB. מסך הכניסה מציג את שם האפליקציה (Renewal), כי לפני הכניסה עוד לא ידוע מי המשתמש.
- לוגו נשמר ב-`images/<company_id>/company/...`. 3 התראות (הזמנה, שינוי שלב, חתימה חדשה) — "סיכום שבועי" הוסר כי אין שלב שבונה אותו.

#### שלב 9 — ניהול הרשאות (אדמין)

- מסך חדש `/admin/staff`: רשימת `staff` (מייל, תפקיד, חברה), הוספה, שינוי תפקיד/חברה, הסרה.
- הסרה מעדכנת גם את `profiles` של המשתמש, כדי שהגישה תיחסם מיד ולא רק בכניסה הבאה.
- מחליף את `npm run user:add` (הסקריפט נשאר לגיבוי).
- הגנות: אי אפשר להסיר או להוריד הרשאה לעצמך, וחייב להישאר לפחות אדמין אחד. מייל של דייר לא יכול להיות איש צוות. מייל דמו (`MULTI_ROLE_EMAILS`) מסומן "דמו" — הבחירה בכניסה מחליפה את ההגדרה שלו.

#### שלב 10 — ניהול חברות (אדמין)

- `/admin` מציג חברות מה-DB עם ספירות אמיתיות (פרויקטים, דיירים, % חתימות) — דרך view או פונקציית SQL `admin_company_stats()`.
- יצירה ועריכה של חברה; השבתה (`companies.active`) במקום מחיקה.
- "כניסה לחברה": אדמין בוחר חברה ונכנס למסכי היזם שלה (משתמש בבורר הפרויקט משלב 1).
- השבתה (החלטה 10.10.2026): היזמים של החברה מנותקים מיד (`app_role()` מחזירה null, וגם `proxy.ts` קורא ממנה) ולא מקבלים קוד כניסה; הדיירים ממשיכים להיכנס והחתימות נשמרות. רק אדמין יכול לשנות `active` (trigger).

#### שלב 11 — לוג אירועים מלא + אנליטיקות

- רישום `login` בכל כניסה (`verifyLoginCode`, `/auth/confirm`), `view_document`, `document_upload`.
- `/admin/analytics` מחושב מה-DB: חתימות לפי חודש (`signatures.signed_at`), פרויקטים לפי סטטוס, דיירים פעילים (כניסות ב-30 יום), % חתימות לפי חברה.
- ליזם: גרף חתימות לאורך זמן בדשבורד הפרויקט.
- בפועל: חתימות נספרות מ-`residents.signed_at` (כולל ידניות ו-seed; טבלת `signatures` מכילה רק חתימות מהאפליקציה). כניסות של דיירים נרשמות ב-`linkAccount`; כניסות צוות מוצגות מ-Supabase Auth במסך הצוות. כל התאריכים מוצגים בשעון ישראל (`lib/dates.ts`) כדי שהשרת והדפדפן יציגו אותו טקסט.

#### שלב 12 — מיילים (Resend)

**לפי החלטה 1 (בלי דומיין):** Resend שולח רק למייל של בעלת החשבון. בונים את כל 4 המיילים; הם מגיעים כשהנמען הוא המייל שלך (בכל תפקיד). שליחה לכתובת אחרת נכשלת בשקט, נרשמת ב-events כ"לא נשלח", והפעולה עצמה מצליחה.

- תבניות חדשות ב-`lib/email/templates.ts` (באותו סגנון HTML כמו מייל הכניסה):
  1. **הזמנת דייר** — ב-`addResident` כשיש מייל. + כפתור "שלח הזמנה שוב".
  2. **עדכון פרויקט** — ב-`advanceProjectStage`, לכל דיירי הפרויקט שיש להם מייל.
  3. **בקשת חתימה** — כשמעלים מסמך "דורש חתימה", לכל הדיירים שעוד לא חתמו. + כפתור "תזכורת" לדייר בודד.
  4. **אישור חתימה** — ב-`signAgreement`, לדייר וליזמים של החברה.
- שליחה מה-server actions (לא מ-triggers ב-DB); כמה נמענים = Resend batch.
- כל שליחה נרשמת ב-events (`metadata.email`), שגיאת שליחה לא מפילה את הפעולה עצמה.
- מכבד את העדפות ההתראות משלב 8; שומר על מכסת Resend (100 ביום בתוכנית החינמית).
- בפועל: `EMAIL_ONLY_TO` (ב-.env.local וב-Vercel) = המייל של בעלת החשבון ב-Resend; שאר הנמענים נרשמים "לא נשלח (אין דומיין מאומת)". מכסה משותפת עם קודי הכניסה: 90 ביום. אישור חתימה לדייר נשלח תמיד (קבלה), ההתראה ליזמים לפי ההגדרה. "שלח הזמנה שוב" ו"תזכורת" נשלחים מיד וההודעה אומרת מה קרה בפועל.

#### שלב 13 — עדכונים לדיירים + זמן אמת

- "שלח עדכון לדיירים" בדשבורד היזם שומר הודעה (אירוע `announcement`) + שולח מייל.
- בדשבורד הדייר: כרטיס "עדכונים מהפרויקט" (שינויי שלב + הודעות).
- זמן אמת: Supabase Realtime על שורת הפרויקט ← אחוז החתימות מתעדכן אצל הדייר והיזם בלי רענון. (חלופה פשוטה: רענון כל 30 שניות.)
- בפועל: עדכון נשמר כאירוע `announcement` עם קהל (כולם / ממתינים לחתימה / בניין) ונשלח במייל. דיירים קוראים רק `stage_change` ו-`announcement` של הפרויקט שלהם (RLS); סינון לפי קהל במסך. `LiveRefresh` מאזין ל-projects ול-events בפרויקט (Realtime עם הטוקן של המשתמש, אחרת RLS לא מעביר כלום) ומרענן; בלי חיבור — רענון כל דקה.

#### שלב 14 — ניהול "פרויקטים שהסתיימו"

- מסך יזם להוספה ועריכה: שם, קטגוריה, משך ביצוע, יחידות, תמונות Before/After (Storage).
- הדייר רואה רק את הפרויקטים שהסתיימו **של החברה שלו** (היום RLS מראה את כולם).
- בפועל: מסך `/developer/showcase`; תמונות ב-`images/<company>/company/` (החלפה/מחיקה מוחקות את הקובץ הישן); דירה מייצגת נבחרת מסוגי הדירות ומועתקת (`representative_type_id` שומר את הבחירה). RLS: `showcase_read` רק לחברה של המשתמש, `developer_showcase` לניהול.

#### שלב 15 — ליטוש

- מודלים 3D: דחיסה (Draco/Meshopt), טעינה עצלה, תמונת הדמיה עד שהמודל נטען.
- מצבי טעינה, ריק ושגיאה בכל מסכי היזם והאדמין החדשים; בדיקת מובייל.
- עדכון README + סעיף 11 (הוראות שימוש) לפי מה שנבנה.

### 15.4 החלטות (תהילה, 9.10.2026)

1. **דומיין ל-Resend** — לא קונים. מיילים מגיעים רק למייל של בעלת החשבון (ראו שלב 12).
2. **SMS** — נשארים עם כניסה במייל + קוד.
3. **מחיקת דייר שחתם** — הנוהג המקובל: דייר שלא חתם נמחק (עם אישור); דייר שחתם רק מאורכב והחתימה נשמרת (שלב 4).
4. **תוכנית דירה** — סוגי דירות מוכנים, בלי עורך שרטוט (שלב 7).
5. **תלת-ממד בדשבורד** — נשאר כמו היום: תמונת הדמיה בדשבורד, המודל המלא במסך הדירה.
6. **סדר השלבים** — מאושר כמו ב-15.3.
7. **בלי PDF באתר** (בגלל NetFree, שחוסם PDF מ-Supabase) — מסמכים נכתבים ומוצגים כטקסט (שלב 6). ה-bucket `documents` נשאר ריק ולא בשימוש.

---

## נספח: Checklist לפני התחלת פיתוח

- [ ] Supabase project created
- [ ] Vercel account connected
- [ ] Resend account + domain verified
- [x] Login by email + code (no SMS provider needed — decision 2)
- [ ] GitHub repository created
- [ ] `.env.local` configured locally
- [ ] Design assets ready (logo, sample 3D model, sample PDF)
- [ ] Domain purchased (optional for MVP)

---

*מסמך זה נוצר כחלק מתכנון פרויקט renewal — מערכת פינוי-בינוי.*
*עודכן לאחרונה: אוקטובר 2026 (נוסף סעיף 15)*
