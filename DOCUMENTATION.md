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
10. [Concluzii](#10-concluzii)

---

## 1. Introducere

### 1.1. Despre FitBuddy

**FitBuddy** este o aplicație web complexă pentru urmărirea nutriției și a activității fizice, inspirată din aplicații precum MyFitnessPal. Aplicația permite utilizatorilor:

- să-și înregistreze mesele zilnice și să monitorizeze caloriile consumate
- să-și loghze antrenamentele și caloriile arse
- să-și seteze obiective personalizate (calorii, macronutrienți, greutate)
- să-și urmărească progresul în timp prin grafice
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
│  │  - Pagini: Dashboard, Diary, Exercise, Progress, etc.  │ │
│  │  - Componente shadcn/ui                                │ │
│  │  - Clerk React (UI autentificare)                      │ │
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
│  │        /api/weight, /api/friends                       │ │
│  └────────────────────────────────────────────────────────┘ │
└──────────────────────────┬──────────────────────────────────┘
                           │
                           │ SQL (Drizzle ORM)
                           │
┌──────────────────────────▼──────────────────────────────────┐
│                    PostgreSQL Database                       │
│  Tabele: users, foods, diary_entries, exercises,             │
│          weight_entries, goals, friendships                  │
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
│   │   │       ├── index.ts     # Agregare rute
│   │   │       ├── auth.ts      # Provisioning user + username
│   │   │       ├── dashboard.ts # Sumar zilnic
│   │   │       ├── diary.ts     # Jurnal alimentar
│   │   │       ├── exercises.ts # Antrenamente
│   │   │       ├── foods.ts     # Bază de date alimente
│   │   │       ├── goals.ts     # Obiective nutriționale
│   │   │       ├── weight.ts    # Înregistrări greutate
│   │   │       └── friends.ts   # Sistem de prieteni
│   │   ├── build.mjs            # Script esbuild
│   │   └── package.json
│   │
│   └── fitbuddy/                # Aplicația React
│       ├── src/
│       │   ├── App.tsx          # Rutarea + ClerkProvider
│       │   ├── main.tsx         # Entry point
│       │   ├── index.css        # Stiluri globale Tailwind
│       │   ├── pages/
│       │   │   ├── dashboard.tsx
│       │   │   ├── diary.tsx
│       │   │   ├── add-food.tsx
│       │   │   ├── exercise.tsx
│       │   │   ├── progress.tsx
│       │   │   ├── goals.tsx
│       │   │   ├── log.tsx
│       │   │   ├── friends.tsx
│       │   │   └── landing.tsx
│       │   ├── components/
│       │   │   ├── layout.tsx          # Sidebar + mobile nav
│       │   │   ├── username-prompt.tsx # Dialog alegere username
│       │   │   ├── barcode-scanner.tsx
│       │   │   └── ui/                 # Componente shadcn/ui
│       │   ├── contexts/
│       │   │   └── app-context.tsx     # Limbă, temă, traduceri
│       │   ├── hooks/
│       │   │   └── use-current-user.ts # Hook utilizator curent
│       │   └── lib/
│       │       └── translations.ts     # Traduceri RO / EN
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
│   │   │       ├── auth.ts      # users, sessions
│   │   │       ├── foods.ts
│   │   │       ├── diary.ts
│   │   │       ├── exercises.ts
│   │   │       ├── weight.ts
│   │   │       ├── goals.ts
│   │   │       └── friendships.ts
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
| `created_at` | timestamp | Data înregistrării |
| `updated_at` | timestamp | Ultima actualizare |

### 5.2. `foods`

Baza de date cu alimente, fiecare având informații nutriționale.

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `id` | integer (PK) | ID alimentar |
| `name` | varchar | Numele alimentului |
| `calories_per_serving` | numeric | Calorii per porție |
| `protein_per_serving` | numeric | Proteine (g) |
| `carbs_per_serving` | numeric | Carbohidrați (g) |
| `fat_per_serving` | numeric | Grăsimi (g) |
| `serving_size` | varchar | Mărimea porției (ex. "100g") |

### 5.3. `diary_entries`

Înregistrările zilnice ale meselor.

| Coloană | Tip | Descriere |
|---------|-----|-----------|
| `id` | serial (PK) | ID intrare |
| `user_id` | varchar (FK) | Utilizatorul |
| `food_id` | integer (FK) | Alimentul consumat |
| `meal` | enum | breakfast / lunch / dinner / snack |
| `servings` | numeric | Numărul de porții |
| `date` | date | Data consumului |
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
4. Frontend-ul cheamă GET /api/auth/user
5. Serverul verifică sesiunea cu clerkMiddleware (getAuth(req).userId)
6. Dacă userul nu există în DB → este creat (JIT provisioning)
7. Dacă userul nu are username → se afișează dialogul de alegere
8. Userul setează un username unic → POST /api/auth/username
9. Username-ul apare în bara laterală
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

#### Dashboard

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/dashboard/summary` | Sumarul zilei (calorii, macro, antrenamente) |

#### Jurnal alimentar

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/diary?date=YYYY-MM-DD` | Intrările pentru o zi |
| POST | `/api/diary/entries` | Adaugă aliment la o masă |
| DELETE | `/api/diary/entries/:id` | Șterge o intrare |

#### Baza de alimente

| Metodă | URL | Descriere |
|--------|-----|-----------|
| GET | `/api/foods/search?q=...` | Caută alimente după nume |
| POST | `/api/foods` | Adaugă un aliment nou (custom) |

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
6. **Acces la dashboard** — odată setat username-ul, utilizatorul este redirecționat la tabloul de bord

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

### 9.4. Adăugarea de alimente

Pagina de adăugare oferă **trei moduri** de căutare:

1. **Căutare text** — scrii numele alimentului în câmpul de căutare
2. **Scanare cod de bare** — folosești camera dispozitivului pentru a scana barcode-ul produsului
3. **Scanare AI a fotografiei** — fotografiezi mâncarea și AI-ul estimează valorile nutriționale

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

### 9.10. Setări rapide din bara laterală

În partea de jos a sidebar-ului:

- **Username-ul tău** — afișat în partea de jos
- **Comutator de limbă** — EN / RO
- **Mod întunecat / luminos** — comutator de temă
- **Deconectare** — închiderea sesiunii

---

## 10. Concluzii

### 10.1. Rezultate obținute

FitBuddy reprezintă o implementare completă și funcțională a unei aplicații moderne de urmărire nutrițională, cu următoarele realizări tehnice:

- **Stack tehnologic actual** — TypeScript end-to-end, React 19, Node 24, PostgreSQL
- **Contract-first** — un singur fișier OpenAPI ca sursă de adevăr pentru toate tipurile
- **Validare riguroasă** — Zod la nivel runtime, atât pe client cât și pe server
- **Autentificare profesională** — Clerk pentru sesiuni securizate, cu fallback elegant pentru funcționalități nesuportate (username stocat în DB proprie cu constrângere de unicitate)
- **UI accesibil și responsive** — shadcn/ui și Tailwind 4 pentru o experiență consistentă pe desktop și mobil
- **Internaționalizare** — română și engleză, cu posibilitate ușoară de adăugare a altor limbi

### 10.2. Posibile extensii viitoare

- **Aplicație mobilă nativă** (iOS / Android) folosind același API
- **Notificări push** pentru reminder-e de logare
- **Integrare cu wearable-uri** (Apple Watch, Fitbit, Garmin)
- **Rețete personalizate** cu calcul automat al valorilor nutriționale
- **AI coach** care oferă recomandări pe baza istoricului
- **Export PDF** al rapoartelor săptămânale/lunare
- **Multi-factor authentication (MFA)** pentru securitate sporită

### 10.3. Lecții învățate

Construirea FitBuddy a evidențiat importanța:

- Definirii unui contract API clar **înainte** de a scrie codul (contract-first)
- Tipării stricte end-to-end pentru a evita erorile la rulare
- Gestionării corecte a stărilor asincrone (cu TanStack Query)
- Folosirii unor soluții robuste pentru autentificare (Clerk), în loc de implementări custom
- Adoptării unei abordări „mobile-first" în design-ul UI

---

**Sfârșitul documentației**

*Document generat pentru FitBuddy — aplicație web de tracking nutrițional și fitness.*
