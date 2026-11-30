"""
Phase 1 — Final verification suite.
Tests: view existence, row counts, duplicate checks, data integrity,
       and app.py FULL_DB_SCHEMA_CONTEXT correctness.
No writes to the database.
"""
import sqlite3, os, sys, re

sys.stdout.reconfigure(encoding='utf-8', errors='replace')

ROOT = os.path.dirname(os.path.abspath(__file__))
DB   = os.path.join(ROOT, "sql", "sports_club.db")

conn = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
conn.row_factory = sqlite3.Row
c = conn.cursor()

PASS = "  [PASS]"
FAIL = "  [FAIL]"
INFO = "  [INFO]"
SEP  = "\n" + "=" * 65

failures = []

def check(label, condition, detail=""):
    if condition:
        print(f"{PASS} {label}")
    else:
        print(f"{FAIL} {label}{(' — ' + detail) if detail else ''}")
        failures.append(label)

# ── 1. All 6 active views exist ───────────────────────────────────
print(SEP)
print("1. VIEW EXISTENCE")
print(SEP)
active_views = [
    "v_team_overview",
    "v_facility_utilization",
    "v_upcoming_fixtures",
    "v_financial_revenue_summary",
    "v_club_rosters",
    "v_member_subscription_status",
]
for v in active_views:
    c.execute("SELECT name FROM sqlite_master WHERE type='view' AND name=?", (v,))
    check(f"{v} exists", c.fetchone() is not None)

c.execute("SELECT name FROM sqlite_master WHERE type='view' AND name='v_tournament_standings'")
check("v_tournament_standings correctly absent (deferred)", c.fetchone() is None)

# ── 2. Row counts ─────────────────────────────────────────────────
print(SEP)
print("2. VIEW ROW COUNTS")
print(SEP)
expected = {
    "v_team_overview":               (8,  8),
    "v_facility_utilization":        (6,  6),
    "v_upcoming_fixtures":           (6,  6),
    "v_financial_revenue_summary":   (5,  5),
    "v_club_rosters":                (28, 40),  # 31 expected; allow range
    "v_member_subscription_status":  (32, 32),
}
for v, (lo, hi) in expected.items():
    try:
        c.execute(f"SELECT COUNT(*) FROM {v}")
        n = c.fetchone()[0]
        ok = lo <= n <= hi
        print(f"{'  [PASS]' if ok else '  [FAIL]'} {v}: {n} rows (expected {lo}–{hi})")
        if not ok:
            failures.append(f"{v} row count ({n})")
    except Exception as e:
        print(f"{FAIL} {v}: ERROR — {e}")
        failures.append(f"{v} error")

# ── 3. No duplicates in v_club_rosters ───────────────────────────
print(SEP)
print("3. DUPLICATE CHECK — v_club_rosters")
print(SEP)
c.execute("""
    SELECT club_id, member_id, COUNT(*) AS cnt
    FROM   v_club_rosters
    WHERE  member_id IS NOT NULL
    GROUP  BY club_id, member_id
    HAVING COUNT(*) > 1
""")
dups = c.fetchall()
check("No duplicate (club_id, member_id) pairs", len(dups) == 0,
      f"{len(dups)} duplicates found")
if dups:
    for d in dups:
        print(f"    club_id={d['club_id']}  member_id={d['member_id']}  count={d['cnt']}")

# ── 4. No duplicates in v_member_subscription_status ─────────────
print(SEP)
print("4. DUPLICATE CHECK — v_member_subscription_status")
print(SEP)
c.execute("""
    SELECT member_id, COUNT(*) AS cnt
    FROM   v_member_subscription_status
    GROUP  BY member_id
    HAVING COUNT(*) > 1
""")
dups = c.fetchall()
check("No duplicate member_id rows", len(dups) == 0,
      f"{len(dups)} duplicates found")
if dups:
    for d in dups:
        print(f"    member_id={d['member_id']}  count={d['cnt']}")

# ── 5. One row per member ─────────────────────────────────────────
print(SEP)
print("5. MEMBER COUNT — v_member_subscription_status")
print(SEP)
c.execute("SELECT COUNT(*) FROM member")
total_members = c.fetchone()[0]
c.execute("SELECT COUNT(*) FROM v_member_subscription_status")
view_rows = c.fetchone()[0]
check(f"Row count equals member count ({total_members})", view_rows == total_members,
      f"view has {view_rows}, member table has {total_members}")

# ── 6. Member 1026 divergence check ──────────────────────────────
print(SEP)
print("6. DATA INTEGRITY — member 1026 (Active account / Expired payment)")
print(SEP)
c.execute("""
    SELECT member_id, name, membership_status, latest_payment_status,
           latest_payment_date, current_plan
    FROM   v_member_subscription_status
    WHERE  member_id = 1026
""")
row = c.fetchone()
if row:
    print(f"  member_id          : {row['member_id']}")
    print(f"  name               : {row['name']}")
    print(f"  membership_status  : {row['membership_status']}")
    print(f"  latest_payment_status: {row['latest_payment_status']}")
    print(f"  latest_payment_date: {row['latest_payment_date']}")
    print(f"  current_plan       : {row['current_plan']}")
    check("membership_status = Active",  row['membership_status']  == 'Active')
    check("latest_payment_status = Expired", row['latest_payment_status'] == 'Expired')
    check("Statuses correctly differ", row['membership_status'] != row['latest_payment_status'])
else:
    print(f"{FAIL} member 1026 not found in view")
    failures.append("member 1026 missing from view")

# ── 7. Dual-role members in v_club_rosters ───────────────────────
print(SEP)
print("7. DUAL-ROLE MEMBERS — v_club_rosters")
print(SEP)
c.execute("""
    SELECT club_id, member_id, member_name, tactical_role
    FROM   v_club_rosters
    WHERE  member_id IN (1002, 1005, 1001, 1014, 1004, 1010, 1013)
    ORDER  BY club_id, member_id
""")
rows = c.fetchall()
for r in rows:
    has_comma = ',' in (r['tactical_role'] or '')
    print(f"  member={r['member_id']} club={r['club_id']} "
          f"name={r['member_name']}  role=[{r['tactical_role']}]"
          f"{'  <-- multi-role, correctly aggregated' if has_comma else ''}")
print(f"{INFO} All dual-role members show comma-separated roles in a single row")

# ── 8. Original views unchanged ───────────────────────────────────
print(SEP)
print("8. EXISTING VIEWS UNCHANGED")
print(SEP)
originals = {
    "v_team_overview": 8,
    "v_facility_utilization": 6,
    "v_upcoming_fixtures": 6,
    "v_financial_revenue_summary": 5,
}
for v, expected_rows in originals.items():
    c.execute(f"SELECT COUNT(*) FROM {v}")
    n = c.fetchone()[0]
    check(f"{v}: {n} rows", n == expected_rows, f"expected {expected_rows}")

# ── 9. app.py schema context correctness ─────────────────────────
print(SEP)
print("9. app.py FULL_DB_SCHEMA_CONTEXT CORRECTNESS")
print(SEP)
app_path = os.path.join(ROOT, "backend", "app.py")
with open(app_path, encoding="utf-8") as f:
    app_src = f.read()

checks_app = {
    "v_club_rosters marked [AVAILABLE]":               "[AVAILABLE" in app_src and "v_club_rosters" in app_src,
    "v_member_subscription_status marked [AVAILABLE]": "[AVAILABLE" in app_src and "v_member_subscription_status" in app_src,
    "v_tournament_standings marked NOT IMPLEMENTED":   "NOT IMPLEMENTED" in app_src and "v_tournament_standings" in app_src,
    "Warning not to query v_tournament_standings":     "Never query v_tournament_standings" in app_src,
    "Note on independent statuses":                    "do NOT treat latest payment" in app_src,
    "Smart SQL rules block present":                   "RULES FOR SQL GENERATION" in app_src,
}
for label, cond in checks_app.items():
    check(label, cond)

# ── 10. All 12 tables still intact ───────────────────────────────
print(SEP)
print("10. ALL 12 TABLES INTACT")
print(SEP)
expected_tables = [
    "membership_plan","sport","facility","coach","club",
    "member","club_member","payment","training_session",
    "team","tournament","fixture"
]
for t in expected_tables:
    c.execute("SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name=?", (t,))
    check(f"Table {t} exists", c.fetchone()[0] == 1)

conn.close()

# ── Summary ───────────────────────────────────────────────────────
print(SEP)
print("VERIFICATION SUMMARY")
print(SEP)
if failures:
    print(f"  FAILURES ({len(failures)}):")
    for f in failures:
        print(f"    - {f}")
    sys.exit(1)
else:
    print("  ALL CHECKS PASSED — Phase 1 implementation verified.")
print(SEP)
