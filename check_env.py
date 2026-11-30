"""
Phase 1 Environment & Database Verification Script
Sports Club Management System
"""
import sqlite3
import os
import sys

PROJECT_ROOT = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(PROJECT_ROOT, "sql", "sports_club.db")
ENV_FILE = os.path.join(PROJECT_ROOT, ".env")
ENV_EXAMPLE = os.path.join(PROJECT_ROOT, ".env.example")

PASS = "[PASS]"
FAIL = "[FAIL]"
WARN = "[WARN]"
INFO = "[INFO]"

issues = []
warnings = []

print("=" * 65)
print("  SPORTS CLUB DBMS — PHASE 1 ENVIRONMENT VERIFICATION")
print("=" * 65)

# ── Python Version ──────────────────────────────────────────────
print("\n[ Python Runtime ]")
ver = sys.version_info
print(f"  {PASS} Python {ver.major}.{ver.minor}.{ver.micro} detected")
if (ver.major, ver.minor) < (3, 8):
    issues.append("Python 3.8+ required. Current: {}.{}".format(ver.major, ver.minor))

# ── Standard Library Modules ────────────────────────────────────
print("\n[ Standard Library Modules ]")
stdlib_ok = True
for mod in ["sqlite3", "http.server", "json", "hashlib", "urllib.parse",
            "uuid", "socket", "webbrowser", "threading", "os", "sys", "time"]:
    try:
        __import__(mod)
        print(f"  {PASS} {mod}")
    except ImportError as e:
        print(f"  {FAIL} {mod}: {e}")
        issues.append(f"Missing stdlib module: {mod}")
        stdlib_ok = False

# ── Third-party Dependencies ─────────────────────────────────────
print("\n[ Third-party Dependencies ]")
try:
    from dotenv import load_dotenv
    import importlib.metadata
    ver_dt = importlib.metadata.version("python-dotenv")
    print(f"  {PASS} python-dotenv {ver_dt}")
except ImportError:
    print(f"  {FAIL} python-dotenv NOT installed")
    issues.append("python-dotenv not installed — run: py -m pip install python-dotenv>=1.0.0")

# ── .env File ───────────────────────────────────────────────────
print("\n[ Environment File ]")
if os.path.exists(ENV_FILE):
    print(f"  {PASS} .env file exists: {ENV_FILE}")
else:
    print(f"  {WARN} .env file missing (optional for current SQLite phase)")
    print(f"        Copy .env.example to .env if you need API keys later.")
    warnings.append(".env not present — Smart SQL will use the built-in pattern resolver (no AI)")

# ── Database File ───────────────────────────────────────────────
print("\n[ SQLite Database File ]")
if not os.path.exists(DB_FILE):
    print(f"  {FAIL} Database not found: {DB_FILE}")
    issues.append(f"Database missing: {DB_FILE}")
else:
    size_kb = os.path.getsize(DB_FILE) // 1024
    print(f"  {PASS} Database found: {DB_FILE} ({size_kb} KB)")

    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    c = conn.cursor()

    # Tables
    print("\n[ Database Tables ]")
    expected_tables = [
        "membership_plan", "sport", "facility", "coach", "club",
        "member", "club_member", "payment", "training_session",
        "team", "tournament", "fixture"
    ]
    c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
    actual_tables = {r[0] for r in c.fetchall()}
    for t in expected_tables:
        if t in actual_tables:
            c.execute(f"SELECT count(*) FROM {t}")
            cnt = c.fetchone()[0]
            print(f"  {PASS} {t:25s} ({cnt} rows)")
        else:
            print(f"  {FAIL} {t} — TABLE MISSING")
            issues.append(f"Missing table: {t}")

    # Views
    print("\n[ Database Views ]")
    expected_views = [
        "v_team_overview",
        "v_facility_utilization",
        "v_upcoming_fixtures",
        "v_financial_revenue_summary",
        "v_club_rosters",
        "v_tournament_standings",
        "v_member_subscription_status",
    ]
    c.execute("SELECT name FROM sqlite_master WHERE type='view'")
    actual_views = {r[0] for r in c.fetchall()}
    for v in expected_views:
        if v in actual_views:
            try:
                c.execute(f"SELECT count(*) FROM {v}")
                cnt = c.fetchone()[0]
                print(f"  {PASS} {v:35s} ({cnt} rows)")
            except Exception as e:
                print(f"  {WARN} {v:35s} exists but query failed: {e}")
                warnings.append(f"View {v} exists but produced an error: {e}")
        else:
            print(f"  {FAIL} {v} — VIEW MISSING")
            issues.append(f"Missing view: {v}")

    # Triggers
    print("\n[ Database Triggers ]")
    c.execute("SELECT name FROM sqlite_master WHERE type='trigger'")
    triggers = [r[0] for r in c.fetchall()]
    if triggers:
        for t in triggers:
            print(f"  {PASS} trigger: {t}")
    else:
        print(f"  {INFO} No triggers defined (expected for Phase 1 — will be added later)")

    conn.close()

# ── Startup Scripts ──────────────────────────────────────────────
print("\n[ Startup Scripts ]")
for f in ["start.bat", "start.ps1"]:
    path = os.path.join(PROJECT_ROOT, f)
    if os.path.exists(path):
        print(f"  {PASS} {f}")
    else:
        print(f"  {FAIL} {f} missing")
        issues.append(f"Missing startup script: {f}")

# ── Backend Files ────────────────────────────────────────────────
print("\n[ Backend Files ]")
backend_files = {
    "backend/app.py":        "Main HTTP server and API handler",
    "backend/db_manager.py": "SQLite schema creation and seed utility",
    "backend/__init__.py":   "Package marker",
    "requirements.txt":      "Python dependency manifest",
}
for rel, desc in backend_files.items():
    path = os.path.join(PROJECT_ROOT, rel)
    if os.path.exists(path):
        size = os.path.getsize(path)
        print(f"  {PASS} {rel:30s}  ({size:,} bytes)  — {desc}")
    else:
        print(f"  {FAIL} {rel} missing — {desc}")
        issues.append(f"Missing backend file: {rel}")

# ── Frontend Files ────────────────────────────────────────────────
print("\n[ Frontend Files ]")
for f in ["frontend/index.html"]:
    path = os.path.join(PROJECT_ROOT, f)
    if os.path.exists(path):
        size = os.path.getsize(path)
        print(f"  {PASS} {f:35s}  ({size:,} bytes)")
    else:
        print(f"  {FAIL} {f} missing")
        issues.append(f"Missing frontend file: {f}")

# ── SQL Scripts ───────────────────────────────────────────────────
print("\n[ SQL Scripts ]")
for f in ["sql/schema.sql", "sql/populate_data.sql", "sql/queries.sql"]:
    path = os.path.join(PROJECT_ROOT, f)
    if os.path.exists(path):
        size = os.path.getsize(path)
        print(f"  {PASS} {f:35s}  ({size:,} bytes)")
    else:
        print(f"  {FAIL} {f} missing")
        issues.append(f"Missing SQL file: {f}")

# ── Summary ───────────────────────────────────────────────────────
print("\n" + "=" * 65)
print("  VERIFICATION SUMMARY")
print("=" * 65)
if issues:
    print(f"\n  Issues Found ({len(issues)}) — MUST FIX:")
    for i, issue in enumerate(issues, 1):
        print(f"    {i}. {issue}")
else:
    print(f"\n  {PASS} No critical issues found.")

if warnings:
    print(f"\n  Warnings ({len(warnings)}) — Optional / Informational:")
    for w in warnings:
        print(f"    • {w}")

print()
sys.exit(1 if issues else 0)
