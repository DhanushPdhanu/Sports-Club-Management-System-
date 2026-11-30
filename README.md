# Sports Club Membership and Tournament Management System (DBMS)

Relational Database Management System (RDBMS) normalized to Third Normal Form (3NF) for managing sports clubs, memberships, training facilities, tournaments, match fixtures, and payments.

[![Python](https://img.shields.io/badge/Python-3.8%2B-blue.svg)](https://www.python.org/)
[![SQLite](https://img.shields.io/badge/SQLite-Current%20runtime-lightblue.svg)](https://www.sqlite.org/)
[![MySQL](https://img.shields.io/badge/MySQL-Planned%20migration-orange.svg)](https://www.mysql.com/)

---

## Project Overview

The Sports Club Management System is a database management project engineered to streamline athletic club administration. It eliminates data redundancy and guarantees relational integrity across complex sports club operations including multi-tier memberships, trainer allocations, facility reservations, multi-stage tournament scheduling, and payment accounting.

**Current runtime:** Python standard-library HTTP server + SQLite (`sql/sports_club.db`).  
**Planned:** Flask API + MySQL (not required to run the app today).

---

## Architecture and Key Features

- Strict Third Normal Form (3NF): Engineered schema with **12 relational tables**, foreign key cascades, and check constraints.
- Web Backend API: `backend/app.py` (Python `http.server`) serving the frontend and JSON endpoints for auth, member portal, admin cockpit, and Smart SQL.
- Interactive Web Management Dashboard: `frontend/index.html` with member portal, admin table explorer, and Smart SQL studio.
- Interactive CLI Viewer: `backend/cli.py` for inspecting tables and running SQL against the local SQLite file.
- Analytical Views: SQLite views for team overview, facility utilization, fixtures, and revenue. Additional PostgreSQL views/triggers live in `sql/schema.sql` for the documented DBMS design (not executed by the current SQLite server).

---

## Database Schema & Table Dictionary

Runtime SQLite tables (also defined in `backend/db_manager.py`):

```
membership_plan ──< payment >── member >──< club_member >── club
sport ──< club, training_session, team, tournament
coach ──< club, training_session, team
facility ──< training_session, fixture
club ──< team
tournament ──< fixture
```

1. `membership_plan` — Subscription tier catalog (name, duration, fee).
2. `sport` — Sports disciplines offered by the club.
3. `facility` — Venues, courts, and capacity/status.
4. `coach` — Certified coaches and contact details.
5. `club` — Sport franchises with an optional head coach.
6. `member` — Athlete profiles, login password hash, membership status.
7. `club_member` — M:N enrollment of members in clubs with tactical roles.
8. `payment` — Subscription payment ledger linked to a member and plan.
9. `training_session` — Practice sessions (sport, coach, venue, time slot).
10. `team` — Competitive squads belonging to a club (`sport_id` retained).
11. `tournament` — Competitive events by sport and format.
12. `fixture` — Matches between two teams at a venue.

---

## Repository Structure

```
Sports-Club/
├── backend/
│   ├── app.py                   # Web server, API routes, Smart SQL
│   ├── cli.py                   # SQLite command-line table viewer
│   └── db_manager.py            # SQLite schema create + seed helper
├── frontend/
│   ├── index.html               # Web management portal (login, member, admin)
│   ├── er_diagram.html          # Interactive visual Entity-Relationship diagram
│   ├── presentation.html        # Academic project presentation slides
│   └── presentation1.html       # Conceptual design slides
├── sql/
│   ├── sports_club.db           # Live SQLite database (current runtime)
│   ├── schema.sql               # PostgreSQL DDL (design reference / Workbench)
│   ├── populate_data.sql        # Sample data seed script
│   ├── queries.sql              # Analytical queries (joins, aggregates)
│   └── setup_database.ps1       # Optional PostgreSQL setup helper
├── presentation/                # Reserved for extra slide assets
├── reports/                     # Reserved for generated reports
├── requirements.txt             # Optional Python packages
├── .env.example                 # Environment variable template
├── start.bat                    # Windows CMD launcher
├── start.ps1                    # PowerShell launcher
└── README.md
```

---

## Setup & Execution

### Requirements

- Python 3.8 or newer on PATH (`python` or the Windows `py` launcher)
- No extra packages are required for the current SQLite app

Optional (recommended):

```bash
pip install -r requirements.txt
```

This installs `python-dotenv` so a local `.env` file (copied from `.env.example`) is loaded. Copy `.env.example` to `.env` only if you need optional API keys; the server runs without it.

### Option A: Quickstart with SQLite

1. Clone or open the repository and change into the project folder.
2. Launch:

```bash
# Windows CMD
start.bat

# Windows PowerShell
.\start.ps1

# Any platform
python backend/app.py
```

`python -m backend.app` also works from the project root.

3. Open http://localhost:5000 (the launcher opens a browser automatically).

If `sql/sports_club.db` is missing, the server creates it and seeds data from `sql/populate_data.sql`. Existing database files are **not** deleted on startup.

**Default logins (seeded data):**

- Admin: email `Admin` / password `Admin`
- Members: email as stored / password = email local-part with dots removed  
  Example: `aarav.sharma@gmail.com` / `aaravsharma`

### Option B: Interactive Command-Line Tool

```bash
python backend/cli.py
```

Lists tables, previews rows, and executes SQL against `sql/sports_club.db`.

---

## License

This project is licensed under the MIT License.
