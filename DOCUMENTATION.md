# Documentația FitBuddy

**Aplicație web pentru urmărirea nutriției și a activității fizice**

---

## Cuprins

1. [Introducere](#1-introducere)
2. [Tehnologii folosite](#2-tehnologii-folosite)
3. [Arhitectura aplicației](#3-arhitectura-aplicației)
4. [Structura proiectului](#4-structura-proiectului)
5. [Modelul bazei de date](#5-modelul-bazei-de-date)
6. [Autentificarea utilizatorilor](#6-autentificarea-utilizatorilor)
7. [API-ul aplicației](#7-api-ul-aplicației)
8. [Internaționalizare (RO / EN)](#8-internaționalizare-ro--en)
9. [Ghid de utilizare](#9-ghid-de-utilizare)
10. [Funcționalități avansate](#10-funcționalități-avansate)
11. [Concluzii](#11-concluzii)

---

## 1. Introducere

### 1.1. Despre FitBuddy

**FitBuddy** este o aplicație web complexă pentru urmărirea nutriției și a activității fizice, inspirată din aplicații precum MyFitnessPal. Aplicația permite utilizatorilor:

- să-și înregistreze mesele zilnice și să monitorizeze caloriile consumate
- să-și logheze antrenamentele și caloriile arse
- să-și seteze obiective personalizate (calorii, macronutrienți, greutate), cu sugestii automate calculate pe baza profilului
- să-și urmărească progresul în timp prin grafice
- să-și planifice mesele pe o săptămână întreagă (Meal Plan)
- să copieze rapid mesele dintr-o zi în alta
- să marcheze alimentele preferate pentru acces rapid
- să deblocheze realizări (achievements) pe măsură ce ating obiective
- să primească reminder-e (notificări browser) pentru mese și cântăriri
- să scaneze coduri de bare sau să identifice mâncarea din fotografii folosind AI
- să adauge prieteni și să compare progresul

### 1.2. Obiectivele proiectului

- Construirea unei aplicații full-stack moderne, cu o interfață prietenoasă
- Folosirea unui stack tehnologic actual, cu TypeScript end-to-end
- Implementarea unui contract API riguros (OpenAPI-first)
- Suport pentru două limbi: română (implicit) și engleză
- Autentificare sigură, gestionată prin Clerk

### 1.3. Publicul țintă

Aplicația se adresează oricui dorește să-și monitorizeze nutriția și activitatea fizică zilnică, fără a fi necesare cunoștințe tehnice prealabile.

---

## 2. Tehnologii folosite

### 2.1. Frontend

| Tehnologie | Versiune | Rol |
|------------|----------|-----|
| React | 19 | Bibliotecă pentru interfața utilizator |
| TypeScript | 5.9 | Limbaj tipizat peste JavaScript |
| Vite | 7 | Build tool și server de dezvoltare |
| Tailwind CSS | 4 | Framework CSS utility-first |
| shadcn/ui | — | Bibliotecă de componente UI accesibile |
| Recharts | — | Grafice și vizualizări |
| Framer Motion | — | Animații |
| Wouter | — | Routing minimalist |
| TanStack Query | 5 | Gestionarea stării asincrone (cache, refetch) |

### 2.2. Backend

| Tehnologie | Versiune | Rol |
|------------|----------|-----|
| Node.js | 24 | Runtime JavaScript |
| Express | 5 | Framework web pentru API REST |
| Drizzle ORM | — | ORM TypeScript-first pentru PostgreSQL |
| PostgreSQL | 16+ | Bază de date relațională |
| Zod | v4 | Validare schemă pentru date |
| Pino | — | Logging structurat de producție |
| esbuild | — | Bundler pentru producție |

### 2.3. Autentificare

- **Clerk** — soluție completă de autentificare (înregistrare, login, sesiuni)
- **@clerk/express** — middleware Express pentru validarea sesiunilor
- **@clerk/react** — componente și hook-uri React pentru UI-ul de autentificare

### 2.4. Unelte de dezvoltare

- **pnpm workspaces** — monorepo cu pachete partajate
- **Orval** — generator de cod (hook-uri React Query + scheme Zod) pornind de la specificația OpenAPI
- **drizzle-kit** — migrarea schemei bazei de date

---

## 3. Arhitectura aplicației

### 3.1. Vedere de ansamblu

FitBuddy este organizat ca un **monorepo** cu mai multe pachete independente, gestionate prin pnpm workspaces. Aplicația urmează o arhitectură **client-server clasică**:

```
┌─────────────────────────────────────────────────────────────┐
│                       Browser (Client)                       │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  React + Vite (port 23201)                             │ │
│  │  - Pagini: Dashboard, Diary, Add Food, Exercise,       │ │
│  │    Progress, Goals, Meal Plan, Achievements,           │ │
│  │    Friends, Activity Log, Settings                     │ │
│  │  - Componente shadcn/ui                                │ │
│  │  - Clerk React (UI autentificare)                      │ │
│  │  - Helper `authedFetch` pentru token Bearer Clerk      │ │
│  └────────────────────────────────────────────────────────┘ │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           │ HTTPS / JSON
                           │ Bearer token (Clerk session)
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                  Express API Server (port 8080)              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  Middleware: pino-http, cors, clerkMiddleware          │ │
│  │  Rute: /api/auth, /api/diary, /api/exercises,          │ │
│  │        /api/foods, /api/goals, /api/dashboard,         │ │
│  │        /api/weight, /api/friends, /api/activity,       │ │
│  │        /api/achievements, /api/ai                      │ │
│  └────────────────────────────────────────────────────────┘ │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           │ SQL (Drizzle ORM)
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                    PostgreSQL Database                       │
│  Tabele: users, foods, diary_entries, exercises,             │
│          weight_entries, goals, friendships,                 │
│          food_favorites, achievements_unlocked, activity     │
└─────────────────────────────────────────────────────────────┘
```

### 3.2. Principii arhitecturale

#### Contract-first (OpenAPI)

Întreg contractul API este definit într-un singur fișier OpenAPI (`lib/api-spec/openapi.yaml`). Pornind de la acest fișier, **Orval** generează automat:

- Hook-uri React Query tipizate pentru fiecare endpoint
- Scheme Zod pentru validare runtime

Atât clientul cât și serverul folosesc aceleași scheme Zod, eliminând discrepanțele între tipuri.

#### Monorepo cu pachete partajate

Codul este împărțit în:

- **`lib/`** — biblioteci partajate (schema bazei de date, specificația API, definiții de date)
- **`artifacts/`** — aplicații deployabile (serverul API, frontend-ul FitBuddy)

Acest design permite reutilizarea codului și asigură consistența între client și server.

#### Server unic, frontend separat

- API-ul Express servește **doar JSON**, pe endpoint-uri sub `/api/*`
- Vite servește SPA-ul React separat (cu hot-reload în dezvoltare)
- În producție, un proxy invers rutează cererile corespunzător

---

## 4. Structura proiectului

```
fitbuddy/
├── artifacts/
│   ├── api-server/              # Serverul Express
│   │   ├── src/
│   │   │   ├── app.ts           # Configurarea Express + middleware Clerk
│   │   │   ├── server.ts        # Pornirea serverului
│   │   │   ├── lib/logger.ts    # Logger pino
│   │   │   ├── middlewares/
│   │   │   │   ├── authMiddleware.ts        # requireAuth
│   │   │   │   └── clerkProxyMiddleware.ts  # Proxy Clerk pentru producție
│   │   │   └── routes/
│   │   │       ├── index.ts          # Agregare rute
│   │   │       ├── auth.ts           # User, username, profil, reminder-e
│   │   │       ├── dashboard.ts      # Sumar zilnic + raport săptămânal
│   │   │       ├── diary.ts          # Jurnal + copy-day/meal + range
│   │   │       ├── exercises.ts      # Antrenamente
│   │   │       ├── foods.ts          # Bază de date alimente
│   │   │       ├── favorites.ts      # Alimente favorite
│   │   │       ├── goals.ts          # Obiective nutriționale
│   │   │       ├── weight.ts         # Înregistrări greutate
│   │   │       ├── friends.ts        # Sistem de prieteni
│   │   │       ├── activity.ts       # Feed de activitate
│   │   │       ├── achievements.ts   # Realizări deblocate
│   │   │       └── ai.ts             # Scan AI fotografii (OpenAI)
│   │   ├── build.mjs                 # Script esbuild
│   │   └── package.json
│   │
│   └── fitbuddy/                # Aplicația React
│       ├── src/
│       │   ├── App.tsx          # Rutarea + ClerkProvider + token bridge
│       │   ├── main.tsx         # Entry point
│       │   ├── index.css        # Stiluri globale Tailwind
│       │   ├── pages/
│       │   │   ├── dashboard.tsx
│       │   │   ├── diary.tsx
│       │   │   ├── add-food.tsx
│       │   │   ├── exercise.tsx
│       │   │   ├── progress.tsx
│       │   │   ├── goals.tsx           # cu sugestie macro inteligentă
│       │   │   ├── meal-plan.tsx       # planificator săptămânal
│       │   │   ├── achievements.tsx    # ecran realizări
│       │   │   ├── settings.tsx        # profil + reminder-e
│       │   │   ├── log.tsx             # jurnal de activitate
│       │   │   ├── friends.tsx
│       │   │   ├── landing.tsx
│       │   │   └── not-found.tsx
│       │   ├── components/
│       │   │   ├── layout.tsx          # Sidebar + mobile nav
│       │   │   ├── profile-setup.tsx   # Wizard profil corporal
│       │   │   ├── username-prompt.tsx # Dialog alegere username
│       │   │   ├── barcode-scanner.tsx
│       │   │   └── ui/                 # Componente shadcn/ui
│       │   ├── contexts/
│       │   │   └── app-context.tsx     # Limbă, temă, traduceri
│       │   ├── hooks/
│       │   │   ├── use-current-user.ts
│       │   │   ├── use-favorites.ts    # favorite + toggle optimist
│       │   │   └── use-achievements.ts
│       │   └── lib/
│       │       ├── translations.ts     # Traduceri RO / EN
│       │       ├── authed-fetch.ts     # Helper fetch cu token Bearer
│       │       └── diary-api.ts        # Copy-day, copy-meal, range
│       ├── public/
│       │   └── logo.svg
│       ├── vite.config.ts
│       └── package.json
│
├── lib/
│   ├── api-spec/                # Specificația OpenAPI
│   │   ├── openapi.yaml         # Sursa de adevăr pentru contractul API
│   │   └── src/generated/       # Cod generat (Orval)
│   ├── db/                      # Schema bazei de date
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   └── schema/
│   │   │       ├── auth.ts           # users (+ profil, reminder-e), sessions
│   │   │       ├── foods.ts          # cu nameRo, brand, fiber, sugar, sodium
│   │   │       ├── diary.ts          # cu coloana is_plan
│   │   │       ├── exercises.ts
│   │   │       ├── weight.ts
│   │   │       ├── goals.ts
│   │   │       ├── friendships.ts
│   │   │       ├── favorites.ts      # food_favorites
│   │   │       └── achievements.ts   # achievements_unlocked
│   │   └── drizzle.config.ts
│   └── ui/                      # Componente UI partajate
│
├── pnpm-workspace.yaml          # Configurare workspace
├── replit.md                    # Documentație tehnică pentru agent
└── package.json
```

---

## 5. Modelul bazei de date

Baza de date PostgreSQL conține următoarele tabele principale:

### 5.1. `users`

Stochează informațiile utilizatorilor. ID-ul corespunde identificatorului din Clerk.

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `id` | varchar (PK) | ID-ul utilizatorului din Clerk |
| `email` | varchar (unic) | Adresa de email |
| `username` | varchar (unic) | Numele de utilizator afișat |
| `first_name` | varchar | Prenume (opțional) |
| `last_name` | varchar | Nume (opțional) |
| `profile_image_url` | varchar | URL imagine profil |
| `birth_date` | date | Data nașterii (pentru calcul BMR) |
| `sex` | varchar(16) | `male` / `female` / `other` |
| `height_cm` | numeric(5,1) | Înălțimea în centimetri |
| `activity_level` | varchar(24) | `sedentary` / `light` / `moderate` / `very_active` / `extra_active` |
| `goal_type` | varchar(16) | `lose` / `maintain` / `gain` |
| `profile_completed` | boolean | Marcat după completarea wizard-ului de profil |
| `reminders_enabled` | boolean | Pornire/oprire generală reminder-e |
| `reminder_breakfast` | varchar(5) | Oră reminder mic dejun (HH:MM) |
| `reminder_lunch` | varchar(5) | Oră reminder prânz |
| `reminder_dinner` | varchar(5) | Oră reminder cină |
| `reminder_daily_log` | boolean | Reminder zilnic de logare |
| `reminder_weekly_weigh_in` | boolean | Reminder săptămânal de cântărire |
| `weigh_in_day` | integer | Ziua săptămânii pentru cântărire (0 = duminică) |
| `weigh_in_time` | varchar(5) | Ora cântăririi |
| `created_at` | timestamp | Data înregistrării |
| `updated_at` | timestamp | Ultima actualizare |

### 5.2. `foods`

Baza de date cu alimente, fiecare având informații nutriționale.

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `id` | serial (PK) | ID alimentar |
| `name` | text | Numele alimentului (EN) |
| `name_ro` | text | Numele alimentului (RO, opțional) |
| `brand` | text | Brand-ul (opțional) |
| `calories` | real | Calorii per porție |
| `protein` | real | Proteine (g) |
| `carbs` | real | Carbohidrați (g) |
| `fat` | real | Grăsimi (g) |
| `fiber` | real | Fibre (g, opțional) |
| `sugar` | real | Zahăr (g, opțional) |
| `sodium` | real | Sodiu (mg, opțional) |
| `serving_size` | real | Mărimea porției (numeric) |
| `serving_unit` | text | Unitatea (ex. „g", „ml", „buc") |
| `created_at` | timestamp | Data adăugării |

### 5.3. `diary_entries`

Înregistrările zilnice ale meselor.

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `id` | serial (PK) | ID intrare |
| `user_id` | text | Utilizatorul |
| `food_id` | integer (FK) | Alimentul consumat |
| `meal_type` | text | `breakfast` / `lunch` / `dinner` / `snack` |
| `servings` | real | Numărul de porții |
| `date` | text | Data consumului (YYYY-MM-DD) |
| `is_plan` | boolean | `true` = intrare planificată (Meal Plan), `false` = consumată |
| `created_at` | timestamp | Momentul logării |

### 5.4. `exercises`

Antrenamentele înregistrate.

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `id` | serial (PK) | ID antrenament |
| `user_id` | varchar (FK) | Utilizatorul |
| `name` | varchar | Denumirea exercițiului |
| `category` | varchar | Categoria (cardio, forță etc.) |
| `duration_minutes` | integer | Durata în minute |
| `calories_burned` | integer | Calorii arse |
| `date` | date | Data antrenamentului |

### 5.5. `goals`

Obiectivele nutriționale și de greutate. Există exact **un singur rând per utilizator**.

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `user_id` | varchar (PK, FK) | Utilizatorul |
| `calorie_goal` | integer | Țintă zilnică de calorii |
| `protein_percent` | integer | Procent proteine din total |
| `carbs_percent` | integer | Procent carbohidrați |
| `fat_percent` | integer | Procent grăsimi |
| `weight_goal` | numeric | Greutatea-țintă (kg) |

### 5.6. `weight_entries`

Istoricul greutății utilizatorului.

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `id` | serial (PK) | ID înregistrare |
| `user_id` | varchar (FK) | Utilizatorul |
| `weight_kg` | numeric | Greutatea (kg) |
| `date` | date | Data măsurătorii |

### 5.7. `friendships`

Relațiile dintre utilizatori (cereri de prietenie, prieteni acceptați).

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `id` | serial (PK) | ID relație |
| `requester_id` | varchar (FK) | Cine a trimis cererea |
| `addressee_id` | varchar (FK) | Cine a primit cererea |
| `status` | enum | pending / accepted / declined |
| `created_at` | timestamp | Data cererii |

### 5.8. `food_favorites`

Alimentele marcate ca preferate de fiecare utilizator. Constrângere `UNIQUE(user_id, food_id)` ca să nu poată exista duplicate.

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `id` | serial (PK) | ID |
| `user_id` | text | Utilizatorul |
| `food_id` | integer (FK → foods) | Alimentul preferat |
| `created_at` | timestamp | Când a fost marcat |

### 5.9. `achievements_unlocked`

Realizările deblocate de utilizator. Cheia (`achievement_key`) identifică tipul realizării (ex. `first_food`, `seven_day_streak`, `weight_goal_hit`). Constrângere `UNIQUE(user_id, achievement_key)`.

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `id` | serial (PK) | ID |
| `user_id` | text | Utilizatorul |
| `achievement_key` | text | Cheia realizării |
| `unlocked_at` | timestamp | Când a fost deblocată |

---

## 6. Autentificarea utilizatorilor

### 6.1. Soluția folosită — Clerk

FitBuddy folosește **Clerk** pentru autentificare. Clerk oferă:

- Înregistrare prin **email și parolă**
- Autentificare prin **Google** (SSO)
- Verificare email automată
- Gestionarea sesiunilor (cookies + bearer tokens)
- UI pre-construit (în română și engleză)

Instanța Clerk este **gestionată automat de Replit**, deci nu necesită configurare manuală în dashboard-ul Clerk.

### 6.2. Fluxul de autentificare

```
1. Utilizatorul accesează /sign-in sau /sign-up
2. Clerk afișează formularul (UI customizat în RO/EN)
3. La înregistrare cu succes → Clerk creează contul și o sesiune
4. Frontend-ul cheamă GET /api/auth/user (cu token Bearer Clerk)
5. Serverul verifică sesiunea cu clerkMiddleware (getAuth(req).userId)
6. Dacă userul nu există în DB → este creat (JIT provisioning)
7. Dacă userul nu are username → se afișează dialogul de alegere
8. Userul setează un username unic → POST /api/auth/username
9. Dacă profilul corporal nu este completat → wizard ProfileSetup
   (data nașterii, sex, înălțime, nivel de activitate, obiectiv)
10. Username-ul și profilul sunt salvate; userul intră în aplicație
```

### 6.3. Alegerea username-ului

Deoarece atributul `username` nu este activat în mod nativ pe instanța Clerk gestionată de Replit, username-ul este stocat **în propria noastră bază de date**, cu următoarele garanții:

- **Unicitate** — constrângere `UNIQUE` la nivel de bază de date
- **Validare** — format `^[a-zA-Z0-9_-]{3,30}$` (3-30 caractere alfanumerice, dash, underscore)
- **Obligativitate** — dialogul nu poate fi închis până când un username valid nu este setat

### 6.4. Protecția rutelor

În backend, fiecare rută protejată folosește middleware-ul `requireAuth`, care:

1. Citește sesiunea Clerk din header-ul `Authorization` sau din cookies
2. Extrage `userId` cu `getAuth(req)`
3. Dacă nu există → returnează `401 Unauthorized`
4. Altfel → continuă către handler

În frontend, componenta `ProtectedRoute` din `App.tsx`:

- Verifică starea de autentificare cu `<Show when="signed-in">`
- Redirecționează utilizatorii neautentificați către pagina de landing

### 6.5. Helper-ul `authedFetch`

Pentru ca toate apelurile către API să trimită automat token-ul Bearer Clerk, frontend-ul folosește un helper unic:

```ts
// artifacts/fitbuddy/src/lib/authed-fetch.ts
export async function authedFetch(
  getToken: GetToken,
  path: string,
  init: RequestInit = {},
): Promise<Response> {
  const token = await getToken();
  return fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      ...(init.headers ?? {}),
      Authorization: token ? `Bearer ${token}` : "",
      "Content-Type": "application/json",
    },
  });
}
```

Toți consumatorii (hook-uri, pagini, dialog-uri) primesc `getToken` din `useAuth()` (Clerk) și îl pasează către `authedFetch`. În acest fel nu există nicio rută care să rateze atașarea token-ului, iar rutele API răspund consistent cu 401 când token-ul lipsește.

---

## 7. API-ul aplicației

### 7.1. Filozofia API-ului

API-ul este **REST** și folosește JSON pentru schimbul de date. Toate endpoint-urile sunt sub prefixul `/api`.

Contractul este definit în `lib/api-spec/openapi.yaml`, iar Orval generează automat:

- Hook-uri React Query tipizate (pentru frontend)
- Scheme Zod pentru validare runtime (folosite și de server, și de client)

### 7.2. Endpoint-uri principale

#### Autentificare

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/auth/user` | Returnează utilizatorul curent (cu provisioning JIT) |
| POST | `/api/auth/username` | Setează username-ul (validare + unicitate) |
| POST | `/api/auth/profile` | Salvează profilul corporal (data nașterii, sex, înălțime, nivel activitate, obiectiv) |
| PATCH | `/api/auth/reminders` | Actualizează preferințele de reminder-e |

#### Dashboard

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/dashboard/summary` | Sumarul zilei (calorii, macro, antrenamente) |

#### Jurnal alimentar

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/diary?date=YYYY-MM-DD` | Intrările pentru o zi (acceptă și date viitoare pentru plan) |
| GET | `/api/diary/range?from=&to=` | Toate intrările dintr-un interval (folosit de Meal Plan) |
| POST | `/api/diary/entries` | Adaugă aliment la o masă |
| POST | `/api/diary/copy-day` | Copiază toate mesele dintr-o zi în alta |
| POST | `/api/diary/copy-meal` | Copiază o singură masă într-o altă zi/masă |
| DELETE | `/api/diary/entries/:id` | Șterge o intrare |

#### Baza de alimente

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/foods/search?q=...` | Caută alimente după nume (cu flag `isFavorite`) |
| GET | `/api/foods/favorites` | Lista alimentelor preferate ale utilizatorului |
| POST | `/api/foods` | Adaugă un aliment nou (custom) |
| POST | `/api/foods/:id/favorite` | Marchează un aliment ca preferat |
| DELETE | `/api/foods/:id/favorite` | Scoate un aliment dintre preferate |

#### AI / Scanare

| Metodă | URL | Descriere |
|--------|-----|-----------|
| POST | `/api/ai/scan-food` | Trimite o fotografie; AI-ul (OpenAI Vision) returnează numele și valorile nutriționale estimate |

#### Antrenamente

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/exercises?date=YYYY-MM-DD` | Antrenamentele unei zile |
| POST | `/api/exercises` | Loghează un antrenament |
| DELETE | `/api/exercises/:id` | Șterge un antrenament |

#### Greutate

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/weight` | Istoricul greutății |
| POST | `/api/weight` | Adaugă o măsurătoare |

#### Obiective

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/goals` | Obiectivele curente |
| PUT | `/api/goals` | Actualizează obiectivele |

#### Prieteni

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/friends` | Lista de prieteni |
| POST | `/api/friends` | Trimite o cerere de prietenie |
| PATCH | `/api/friends/:id` | Acceptă / refuză o cerere |

#### Activitate

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/activity` | Feed cronologic cu acțiunile recente (alimente, antrenamente, greutate) |

#### Realizări (Achievements)

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/achievements` | Lista completă a realizărilor cu starea (deblocată / blocată) și data deblocării |

### 7.3. Tratarea erorilor

Toate endpoint-urile returnează coduri HTTP standard:

- `200 OK` — succes
- `201 Created` — resursă creată
- `204 No Content` — succes fără răspuns (delete)
- `400 Bad Request` — date invalide
- `401 Unauthorized` — neautentificat
- `404 Not Found` — resursa nu există
- `409 Conflict` — conflict (ex. username deja folosit)
- `500 Internal Server Error` — eroare server

Corpul răspunsului de eroare are formatul:

```json
{
  "error": "cod_eroare",
  "message": "Descriere umană a erorii"
}
```

---

## 8. Internaționalizare (RO / EN)

FitBuddy oferă suport complet pentru **două limbi**:

- **Română** (implicit)
- **Engleză**

### 8.1. Implementare

- Toate textele sunt definite în `artifacts/fitbuddy/src/lib/translations.ts`, organizate ierarhic (`nav.*`, `dashboard.*`, `diary.*` etc.)
- Limba activă este stocată în context-ul React (`app-context.tsx`)
- Schimbarea limbii este instantă — nu necesită reîncărcare
- Localizarea UI-ului Clerk este sincronizată automat cu limba aplicației

### 8.2. Comutator

Utilizatorul poate schimba limba din:

- **Bara laterală (desktop)** — butoanele EN / RO de jos
- **Bara superioară (mobil)** — butoanele EN / RO

Limba aleasă este reținută în `localStorage`.

---

## 9. Ghid de utilizare

### 9.1. Înregistrare și autentificare

1. **Accesarea aplicației** — utilizatorul deschide pagina principală
2. **Click pe „Autentificare"** sau pe „Începe gratuit" → este redirecționat către pagina de înregistrare
3. **Înregistrare** — introduce adresa de email și o parolă (sau folosește Google)
4. **Verificare email** — confirmă codul primit pe email
5. **Alegerea username-ului** — la prima conectare apare un dialog modal care cere alegerea unui username unic (3-30 caractere, doar litere, cifre, dash și underscore)
6. **Profil corporal** — un al doilea wizard cere data nașterii, sex, înălțime, nivel de activitate și obiectivul (slăbire / menținere / acumulare). Aceste date sunt folosite pentru sugestia automată de calorii și macronutrienți.
7. **Acces la dashboard** — odată setat username-ul și completat profilul, utilizatorul este redirecționat la tabloul de bord

### 9.2. Tabloul de bord (Dashboard)

Pagina principală după autentificare. Afișează:

- **Inelul de calorii** — câte calorii ai consumat azi din totalul zilnic
- **Macronutrienți** — bare de progres pentru proteine, carbohidrați, grăsimi
- **Calorii arse** — totalul antrenamentelor de azi
- **Număr antrenamente** — câte sesiuni ai logat azi
- **Recordul de zile consecutive** — streak-ul tău de logare

### 9.3. Jurnal alimentar

Permite înregistrarea meselor zilnice, organizate pe categorii:

- **Mic dejun** (Breakfast)
- **Prânz** (Lunch)
- **Cină** (Dinner)
- **Gustări** (Snacks)

**Cum adaugi un aliment:**

1. Click pe „+ Adaugă aliment" în categoria dorită
2. Cauți alimentul în baza de date (sau scanezi codul de bare)
3. Setezi numărul de porții
4. Apeși „Adaugă"

**Ștergerea unei intrări:**

- Click pe iconița de ștergere de lângă alimentul respectiv

**Acțiuni rapide în jurnal:**

- **Stea** lângă fiecare aliment → adaugă/scoate din favorite (toggle optimist)
- **„Copiază ieri"** — copiază toate mesele zilei anterioare în ziua curentă
- **„Copiază din..."** — alegi orice altă zi din calendar și aduci mesele de acolo
- **Copiere per-masă** — butonul de pe fiecare secțiune (Mic dejun / Prânz / Cină / Gustări) copiază doar acea masă

### 9.4. Adăugarea de alimente

Pagina de adăugare oferă **patru moduri** de căutare:

1. **Căutare text** — scrii numele alimentului în câmpul de căutare
2. **Filtru „Favorite"** — afișează doar alimentele marcate cu stea
3. **Scanare cod de bare** — folosești camera dispozitivului pentru a scana barcode-ul produsului (rezultatele provin din Open Food Facts și se importă automat în baza locală)
4. **Scanare AI a fotografiei** — fotografiezi mâncarea, OpenAI Vision identifică alimentul și completează valorile nutriționale; le poți edita înainte de salvare

Fiecare rezultat are un buton de stea pentru a-l marca ca preferat — următoarea dată va apărea în filtrul „Favorite".

### 9.5. Exerciții

Logarea antrenamentelor și a caloriilor arse.

**Cum loghezi un antrenament:**

1. Accesează pagina „Exerciții"
2. Click pe „+ Adaugă antrenament"
3. Selectează categoria (Cardio, Forță, Yoga etc.)
4. Introduce numele exercițiului
5. Setează durata (în minute) și caloriile arse
6. Salvează

### 9.6. Progres

Vizualizarea evoluției în timp prin grafice:

- **Tendința greutății** — un grafic cu linia greutății peste ultimele săptămâni/luni
- **Aderența calorică săptămânală** — bare colorate pentru fiecare zi a săptămânii (verde = sub țintă, roșu = peste)

**Adăugarea unei greutăți noi:**

1. Click pe „+ Adaugă greutate"
2. Introduce valoarea (kg)
3. Confirmă data
4. Salvează

### 9.7. Obiective

Setarea țintelor personalizate:

- **Țintă calorică zilnică** — câte calorii vrei să consumi pe zi
- **Distribuție macro** — procentele pentru proteine / carbohidrați / grăsimi (suma = 100%)
- **Greutate-țintă** — kg-ul pe care vrei să-l atingi

Aplicația folosește aceste valori pentru:

- Inelul de calorii din dashboard
- Barele de progres pentru macronutrienți
- Codificarea cu culori a aderenței săptămânale

### 9.8. Jurnal de activitate

O listă cronologică a tuturor acțiunilor recente (alimente adăugate, antrenamente logate, modificări ale greutății). Util pentru a revedea rapid ce ai înregistrat.

### 9.9. Prieteni

Sistem social ce permite:

- **Trimiterea cererilor de prietenie** — caută utilizatori după username
- **Acceptarea / refuzarea cererilor primite**
- **Vizualizarea progresului prietenilor** — sumarul lor zilnic (calorii, antrenamente)

### 9.10. Plan de mese (Meal Plan)

Pagina **Plan de mese** afișează un grid săptămânal cu 7 zile × 4 mese. Permite:

- **Planificarea în avans** — adaugi alimente la date viitoare (intrări marcate `is_plan = true`)
- **Vizualizarea săptămânii** — totaluri calorice pe zi
- **Copiere rapidă** între zile (același mecanism ca în jurnal)
- **Promovarea** unei intrări planificate în intrare reală (consumată) odată ce ziua sosește

### 9.11. Realizări (Achievements)

Pagina **Realizări** afișează toate badge-urile disponibile cu pictogramă, descriere și starea (deblocat / blocat + dată). Exemple:

- Prima logare de aliment
- Streak de 7 zile consecutive
- Atingerea greutății-țintă
- Prima săptămână cu obiectivul caloric îndeplinit zilnic

Când dashboard-ul detectează o realizare nouă la încărcare, apare un toast de notificare.

### 9.12. Sugestie macro inteligentă (Goals)

În pagina **Obiective**, butonul **„Sugerează pe baza profilului"** calculează automat:

- **BMR** prin formula Mifflin–St Jeor (folosind vârsta, sexul, înălțimea, greutatea curentă)
- **TDEE** = BMR × multiplicator de activitate (sedentary → extra_active)
- **Țintă calorică** ajustată după obiectiv (`lose`: -500 kcal, `maintain`: 0, `gain`: +300)
- **Split macro** adaptat obiectivului (de ex. proteine mai mari pentru slăbire, carbohidrați mai mari pentru acumulare)

Valorile sunt doar pre-completate; utilizatorul trebuie să apese **Salvează** pentru a le aplica.

### 9.13. Setări

Pagina **Setări** centralizează preferințele:

- **Profil corporal** — editezi data nașterii, sexul, înălțimea, nivelul de activitate, obiectivul
- **Reminder-e** (notificări browser)
  - Pornire generală + ore separate pentru mic dejun / prânz / cină
  - Reminder zilnic de logare
  - Reminder săptămânal de cântărire (zi + oră)
- **Temă** — comutator întunecat / luminos
- **Limbă** — RO / EN

Notificările folosesc API-ul nativ `Notification` al browser-ului și un scheduler client-side.

### 9.14. Setări rapide din bara laterală

În partea de jos a sidebar-ului:

- **Username-ul tău** — afișat în partea de jos
- **Comutator de limbă** — EN / RO
- **Mod întunecat / luminos** — comutator de temă
- **Deconectare** — închiderea sesiunii

---

## 10. Funcționalități avansate

Această secțiune descrie pe scurt mecanismele tehnice din spatele funcționalităților adăugate recent.

### 10.1. Plan de mese și intrările `is_plan`

Tabelul `diary_entries` are coloana `is_plan` (boolean, default `false`). Intrările planificate:

- nu contribuie la totalul caloric „consumat" din ziua respectivă
- sunt afișate în pagina **Meal Plan** ca pre-completare
- pot fi convertite în intrări reale (set `is_plan = false`) când sosește ziua

Endpoint-ul `GET /api/diary/range?from=&to=` returnează toate intrările dintr-un interval și este folosit pentru a desena grila săptămânală.

### 10.2. Copierea zilelor și a meselor

- `POST /api/diary/copy-day` — încarcă toate intrările (food_id, meal_type, servings) din `fromDate` și le inserează în `toDate`
- `POST /api/diary/copy-meal` — copiază doar intrările unei mese (`fromMeal`) într-o țintă (`toDate`, `toMeal`)

Ambele endpoint-uri sunt idempotente la nivel de UI (apar butoane de undo în toast).

### 10.3. Favorite

Tabelul `food_favorites` (cu `UNIQUE(user_id, food_id)`) reține preferatele fiecărui utilizator. Hook-ul `use-favorites.ts` face toggle optimist:

1. La click pe stea, query-ul `foods/search` este modificat optimist (flag `isFavorite`)
2. Cererea către `POST/DELETE /api/foods/:id/favorite` rulează în fundal
3. La eroare → rollback automat și toast

### 10.4. Realizări (Achievements)

Endpoint-ul `GET /api/achievements` calculează la cerere starea fiecărei realizări pe baza datelor existente (diary, exercises, weight). Când o realizare este îndeplinită pentru prima oară, este persistată în `achievements_unlocked` cu timestamp. Lista deblocate este afișată în pagina dedicată și verificată la fiecare montare a dashboard-ului (pentru toast-uri).

### 10.5. Sugestie macro inteligentă

Formula Mifflin–St Jeor pentru BMR:

```
Bărbați:  BMR = 10·greutate(kg) + 6.25·înălțime(cm) − 5·vârstă + 5
Femei:    BMR = 10·greutate(kg) + 6.25·înălțime(cm) − 5·vârstă − 161
```

Multiplicatori de activitate aplicați peste BMR:

| Nivel | Multiplicator |
|-------|---------------|
| sedentary | 1.2 |
| light | 1.375 |
| moderate | 1.55 |
| very_active | 1.725 |
| extra_active | 1.9 |

Apoi caloriile sunt ajustate după `goalType`, iar split-ul macro este derivat dintr-o tabelă fixă în funcție de obiectiv.

### 10.6. Scan AI pentru alimente

Endpoint-ul `POST /api/ai/scan-food` primește o fotografie codată base64, o trimite către OpenAI Vision (model `gpt-4o-mini`) cu un prompt structurat și parsează răspunsul JSON conform schemei Zod. Rezultatul este afișat în UI cu posibilitate de editare înainte de salvare.

### 10.7. Reminder-e (notificări browser)

Reminder-ele sunt programate **client-side** dintr-un scheduler care:

1. Citește preferințele user-ului din `GET /api/auth/user`
2. Calculează următorul timestamp pentru fiecare reminder activ
3. Folosește `setTimeout` + API-ul nativ `Notification`
4. Cere permisiunea utilizatorului prima oară

Avantaj: nu necesită un serviciu push extern. Limitare: notificările apar doar când tab-ul este deschis sau aplicația este instalată ca PWA.

### 10.8. Securitate prin `authedFetch`

Toate apelurile către `/api` din frontend trec prin helper-ul unic `authedFetch`, care atașează automat token-ul Bearer Clerk. Astfel:

- nu există rute „uitate" fără autentificare
- token-ul este preluat la fiecare cerere (deci sesiunile expirate sunt detectate corect)
- erorile 401 sunt tratate central

---

## 11. Concluzii

### 11.1. Rezultate obținute

FitBuddy reprezintă o implementare completă și funcțională a unei aplicații moderne de urmărire nutrițională, cu următoarele realizări tehnice:

- **Stack tehnologic actual** — TypeScript end-to-end, React 19, Node 24, PostgreSQL
- **Contract-first** — un singur fișier OpenAPI ca sursă de adevăr pentru toate tipurile
- **Validare riguroasă** — Zod la nivel runtime, atât pe client cât și pe server
- **Autentificare profesională** — Clerk pentru sesiuni securizate, cu fallback elegant pentru funcționalități nesuportate (username stocat în DB proprie cu constrângere de unicitate)
- **UI accesibil și responsive** — shadcn/ui și Tailwind 4 pentru o experiență consistentă pe desktop și mobil
- **Internaționalizare** — română și engleză, cu posibilitate ușoară de adăugare a altor limbi

### 11.2. Posibile extensii viitoare

- **Aplicație mobilă nativă** (iOS / Android) folosind același API
- **Notificări push reale** (Web Push API + service worker), nu doar reminder-e client-side
- **Integrare cu wearable-uri** (Apple Watch, Fitbit, Garmin)
- **Rețete personalizate** cu calcul automat al valorilor nutriționale
- **AI coach** care oferă recomandări pe baza istoricului
- **Export PDF** al rapoartelor săptămânale/lunare
- **Multi-factor authentication (MFA)** pentru securitate sporită
- **Sincronizarea offline** completă pentru jurnal (în prezent doar consultare cache)

### 11.3. Lecții învățate

Construirea FitBuddy a evidențiat importanța:

- Definirii unui contract API clar **înainte** de a scrie codul (contract-first)
- Tipării stricte end-to-end pentru a evita erorile la rulare
- Gestionării corecte a stărilor asincrone (cu TanStack Query)
- Folosirii unor soluții robuste pentru autentificare (Clerk), în loc de implementări custom
- Adoptării unei abordări „mobile-first" în design-ul UI

---

**Sfârșitul documentației**

*Document generat pentru FitBuddy — aplicație web de tracking nutrițional și fitness.*
