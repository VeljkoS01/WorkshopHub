# WorkshopHub

WorkshopHub is a full-stack web application for discovering, organizing and managing workshops. It was developed as a project for the RWA (Web Application Development) course at the Faculty of Electronic Engineering, University of Niš.

## Features

| Role | Available functionality |
| --- | --- |
| Guest | Browse workshops and sessions, search, filter, sort, paginate, register and log in. |
| Student | Browse workshops, enroll when places are available, cancel enrollments and view personal enrollments. |
| Organizer | Create, edit and delete own workshops, manage sessions and view enrolled participants. |
| Admin | Manage all workshops and sessions, categories, user roles and account activation status. |

All registered users can access their account page. Public registration creates a student account; elevated roles are assigned by an administrator.

## Technology stack

- **Frontend:** Angular 22, TypeScript, RxJS, NgRx Store, Effects and Entity, Reactive Forms, Flatpickr.
- **Backend:** NestJS 12, TypeScript, TypeORM, Passport JWT, bcrypt, class-validator and class-transformer.
- **Database:** PostgreSQL 17, managed locally with Docker Compose.
- **Development:** Node.js, npm and Git.

## Prerequisites

- Node.js 24 (development environment: 24.21.0) and npm (11.19.0).
- Docker Desktop or Docker Engine with Docker Compose v2, running before database startup.
- Git, if cloning the repository.
- Free local ports: `4200` (frontend), `3000` (API), `5432` (PostgreSQL).

The commands below use Windows PowerShell. Run them from the specified project directory.

## Installation and startup

### 1. Obtain the source code

Clone the repository (GitHub access is required), or extract the supplied source archive and open its root directory.

```powershell
git clone https://github.com/VeljkoS01/WorkshopHub.git
cd WorkshopHub
git switch develop
```

If using an archive, skip the Git commands.

### 2. Configure the environment

From the repository root, create `.env` from `.env.example` if it does not already exist:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Open the root `.env` file and set the following variables. Replace the password placeholder with a strong local password and the JWT placeholder with the 64-character hexadecimal value generated above.

```dotenv
POSTGRES_USER=workshophub
POSTGRES_PASSWORD=replace-with-local-password
POSTGRES_DB=workshophub
JWT_SECRET=replace-with-generated-64-character-hex-secret
```

Do not commit `.env`, passwords or JWT secrets. Keep existing database credentials when reusing a PostgreSQL volume: changing `.env` does not automatically change credentials in an initialized database.

### 3. Start PostgreSQL

From the repository root:

```powershell
docker compose up -d db
docker compose ps
```

Proceed when the database is healthy. PostgreSQL uses a persistent Docker volume and is exposed only on `127.0.0.1:5432`.

### 4. Install backend dependencies and run migrations

From the repository root:

```powershell
cd backend
npm ci
npx typeorm-ts-node-esm migration:run -d src/database/data-source.ts
npx typeorm-ts-node-esm migration:show -d src/database/data-source.ts
npm run start:dev
```

All nine migrations should be marked as executed. The backend uses migrations instead of automatic schema synchronization. Keep this terminal open.

The API is available at `http://localhost:3000`. To check connectivity, open `http://localhost:3000/workshops` or `http://localhost:3000/categories` in a browser.

### 5. Install frontend dependencies and start Angular

Open another PowerShell terminal, navigate to the repository root, then run:

```powershell
cd frontend
npm ci
npm start
```

Open **http://localhost:4200**. Keep the frontend and backend terminals open while using the application.

## First administrator (fresh database only)

A newly migrated database has no administrator account. Public registration intentionally assigns the `student` role and hashes passwords on the backend. The initial administrator must therefore be provisioned by the local database operator.

1. Open http://localhost:4200/register and register a new user with name `WorkshopHub Admin`, email `admin@example.com` and a strong password of your choice (at least eight characters and at most 72 UTF-8 bytes). Log out if registration leaves you signed in.
2. Open another PowerShell terminal at the repository root and enter PostgreSQL:

   ```powershell
   docker compose exec db psql -U workshophub -d workshophub
   ```

   If you changed the database name or username in `.env`, use those values instead.
3. Run the following SQL inside `psql`:

   ```sql
   UPDATE users
   SET role = 'admin'
   WHERE email = 'admin@example.com'
     AND role = 'student'
     AND "isActive" = true
     AND NOT EXISTS (
         SELECT 1 FROM users
         WHERE role = 'admin' AND "isActive" = true
     )
   RETURNING id, email, role;
   ```

   The expected result is one row with role `admin` and `UPDATE 1`. If it returns `UPDATE 0`, check that the account was registered correctly or that an active administrator does not already exist:

   ```sql
   SELECT id, email, role, "isActive"
   FROM users
   ORDER BY id;
   ```

   Do not repeat the bootstrap procedure if an active administrator already exists. Use that administrator account instead.
4. Exit PostgreSQL with `\q`, then log in to WorkshopHub using the registered email and password. The Admin page should now be available at http://localhost:4200/admin.

No default administrator password is stored in the repository. This one-time local provisioning step does not add a public privilege-escalation endpoint or bypass password hashing.

## Prepare demonstration data

On a clean installation, workshops, sessions and enrollments are initially empty. Migrations create the initial `frontend` and `backend` categories.

1. Register two additional users through the application, for example `organizer@example.com` and `student@example.com`, each with a password of your choice.
2. Log in as the administrator. In Admin, change the organizer account's role to `organizer`. Add more categories if desired.
3. Log in as the organizer. Open My workshops, create a workshop with a category and capacity, and add one or more non-overlapping sessions.
4. Log in as the student, open the workshop details, enroll and verify the enrollment in My enrollments. Cancel it to verify the reverse operation.
5. Log in as the administrator to inspect all workshops and manage user roles and account status.

Local demo data and passwords from another installation are not included in the source repository.

## Project architecture

```text
WorkshopHub/
├── backend/
│   └── src/
│       ├── auth/
│       ├── categories/
│       ├── common/
│       ├── database/
│       │   └── migrations/
│       ├── enrollments/
│       ├── sessions/
│       ├── users/
│       └── workshops/
├── frontend/
│   └── src/app/
│       ├── core/
│       ├── features/
│       │   ├── admin/
│       │   ├── auth/
│       │   ├── organizer/
│       │   └── workshops/
│       └── shared/
├── .env.example
├── docker-compose.yml
└── README.md
```

The Angular frontend communicates with the NestJS REST API over HTTP. The backend uses modules, controllers, services, DTO validation and TypeORM repositories to access PostgreSQL. The frontend uses feature-based organization, shared components, route guards and lazy-loaded pages.

### Database model

| Entity | Purpose and relationships |
| --- | --- |
| User | Account and role; can own multiple workshops and have multiple enrollments. |
| Category | Groups multiple workshops. |
| Workshop | Belongs to one organizer and one category; contains capacity and enrollment count. |
| Session | Belongs to one workshop; stores title, start and end timestamps. |
| Enrollment | Connects a student with a workshop; unique per student/workshop pair. |

Database constraints protect foreign keys, unique emails, unique category names, duplicate enrollments, valid capacity and valid session intervals. Transactional operations and row locks protect capacity changes, enrollment operations and session overlap checks. Deleting a workshop cascades to its sessions and enrollments; referenced categories and users are protected by restrictive foreign keys.

### Reactive state management

RxJS is used for HTTP requests, debounced search, combining data streams, error handling and subscription cleanup. NgRx manages the workshop list through actions, effects, reducers and selectors. Effects load data from the API, reducers update state and selectors expose the view model to the Angular component.

### Authentication and authorization

Passwords are hashed using bcrypt. Passport JWT validates signed access tokens; protected API requests use the `Authorization: Bearer <token>` header. The backend checks the current user's role and active status and enforces workshop ownership independently of frontend route guards. Users who own workshops may switch between organizer and admin, but cannot be changed to student or deactivated until they no longer own any workshops. Existing protections against self-demotion and removal of the last active administrator still apply. Workshop creation and these administrative changes lock the owner row to prevent concurrent requests from bypassing this rule.

Access tokens expire after 45 minutes. Remember me stores the token in `localStorage` rather than `sessionStorage`, but does not extend token validity. Refresh tokens are not implemented. Logout removes the locally stored token; it does not revoke an already issued token on the server.

## REST API overview

Base URL: `http://localhost:3000`.

| Method | Endpoint | Access |
| --- | --- | --- |
| POST | `/auth/register`, `/auth/login` | Public |
| GET | `/auth/me` | Authenticated |
| GET | `/workshops`, `/workshops/:id` | Public |
| POST | `/workshops` | Organizer, admin |
| PATCH, DELETE | `/workshops/:id` | Owner, admin |
| GET | `/categories`, `/categories/:id` | Public |
| POST | `/categories` | Admin |
| PATCH, DELETE | `/categories/:id` | Admin |
| GET | `/workshops/:workshopId/sessions` and `.../sessions/:id` | Public |
| POST | `/workshops/:workshopId/sessions` | Owner, admin |
| PATCH, DELETE | `/workshops/:workshopId/sessions/:id` | Owner, admin |
| POST | `/workshops/:workshopId/enrollments` | Student |
| DELETE | `/workshops/:workshopId/enrollments/me` | Authenticated, own enrollment |
| GET | `/workshops/:workshopId/enrollments` | Owner, admin |
| GET | `/users/me/enrollments` | Authenticated |
| GET | `/users`, `/users/:id` | Admin |
| PATCH | `/users/:id/role`, `/users/:id/status` | Admin |

Example of a paginated, filtered and sorted request:

```text
GET /workshops?search=angular&availableOnly=true&page=1&limit=9&sortBy=title&sortOrder=ASC
```

Supported workshop query parameters: `search`, `categoryId`, `organizerId`, `availableOnly`, `page`, `limit`, `sortBy` and `sortOrder`.

## Build and verification

Run the following commands independently from `backend/` and `frontend/`:

```powershell
npm run build
npm audit
npm audit --omit=dev
```

Manual verification focuses on registration, login, role restrictions, workshop and session CRUD, category management, enrollment and cancellation, duplicate enrollment prevention, capacity limits, overlapping sessions and concurrent requests for the last available place.

The repository contains framework-generated test files; a complete automated test suite is not provided, and passing all automated tests is not claimed.

## Stop the application

Stop the Angular and NestJS development servers with `Ctrl+C` in their respective terminals. From the repository root:

```powershell
docker compose stop db
```

The database volume is preserved. Do not run `docker compose down -v` unless you intentionally want to delete the local database and all its data.

## Scope

WorkshopHub is an educational application intended for local development and demonstration. It is not configured as a hardened production deployment. Production use would require additional deployment security, rate limiting, HTTPS and session management.
