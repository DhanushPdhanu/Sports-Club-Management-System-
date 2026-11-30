"""
Phase 1 — Apply and verify the two new SQLite views.
Reads the SQL from create_sqlite_views.sql and applies only the
CREATE VIEW IF NOT EXISTS statements against the live database.
No INSERT / UPDATE / DELETE / DROP performed.
"""
import sqlite3, os, sys, re

ROOT = os.path.dirname(os.path.abspath(__file__))
DB   = os.path.join(ROOT, "sql", "sports_club.db")
SQL  = os.path.join(ROOT, "sql", "create_sqlite_views.sql")

conn = sqlite3.connect(DB)
conn.row_factory = sqlite3.Row
c    = conn.cursor()

SEP = "\n" + "=" * 65

# ── 1. Apply new views ────────────────────────────────────────────
print(SEP)
print("STEP 1 — APPLYING NEW VIEWS")
print(SEP)

with open(SQL, encoding="utf-8") as f:
    sql_text = f.read()

# Extract only CREATE VIEW IF NOT EXISTS blocks (stop at next -- or end)
pattern = re.compile(
    r"(CREATE\s+VIEW\s+IF\s+NOT\s+EXISTS\s+\w+.*?;)",
    re.DOTALL | re.IGNORECASE
)
stmts = pattern.findall(sql_text)

for stmt in stmts:
    view_name = re.search(r"CREATE\s+VIEW\s+IF\s+NOT\s+EXISTS\s+(\w+)", stmt, re.I).group(1)
    try:
        c.execute(stmt)
        print(f"  OK  {view_name}")
    except Exception as e:
        print(f"  ERR {view_name}: {e}")

conn.commit()

# ── 2. Verify all 7 documented views exist ────────────────────────
print(SEP)
print("STEP 2 — VIEW EXISTENCE CHECK")
print(SEP)
all_views = [
    "v_team_overview",
    "v_facility_utilization",
    "v_upcoming_fixtures",
    "v_financial_revenue_summary",
    "v_club_rosters",
    "v_member_subscription_status",
]
for v in all_views:
    c.execute("SELECT name FROM sqlite_master WHERE type='view' AND name=?", (v,))
    exists = c.fetchone() is not None
    print(f"  {'OK  ' if exists else 'MISS'} {v}")

# ── 3. Row counts ─────────────────────────────────────────────────
print(SEP)
print("STEP 3 — ROW COUNTS")
print(SEP)
for v in all_views:
    try:
        c.execute(f"SELECT COUNT(*) FROM {v}")
        n = c.fetchone()[0]
        print(f"  {v}: {n} rows")
    except Exception as e:
        print(f"  {v}: ERROR — {e}")

# ── 4. Duplicate check — v_club_rosters ──────────────────────────
print(SEP)
print("STEP 4 — DUPLICATE CHECK: v_club_rosters (expect 0 rows)")
print(SEP)
c.execute("""
    SELECT club_id, member_id, COUNT(*) AS c
    FROM   v_club_rosters
    GROUP  BY club_id, member_id
    HAVING COUNT(*) > 1
""")
dups = c.fetchall()
if dups:
    print(f"  FAIL — {len(dups)} duplicate pairs found:")
    for r in dups:
        print(f"    club_id={r['club_id']} member_id={r['member_id']} count={r['c']}")
else:
    print("  PASS — no duplicate (club_id, member_id) pairs")

# ── 5. Duplicate check — v_member_subscription_status ────────────
print(SEP)
print("STEP 5 — DUPLICATE CHECK: v_member_subscription_status (expect 0 rows)")
print(SEP)
c.execute("""
    SELECT member_id, COUNT(*) AS c
    FROM   v_member_subscription_status
    GROUP  BY member_id
    HAVING COUNT(*) > 1
""")
dups = c.fetchall()
if dups:
    print(f"  FAIL — {len(dups)} duplicate member_ids found:")
    for r in dups:
        print(f"    member_id={r['member_id']} count={r['c']}")
else:
    print("  PASS — no duplicate member_id rows")

# ── 6. Sample rows — v_club_rosters ──────────────────────────────
print(SEP)
print("STEP 6 — SAMPLE ROWS: v_club_rosters (dual-role members)")
print(SEP)
c.execute("""
    SELECT club_id, club_name, member_id, member_name, tactical_role, membership_status
    FROM   v_club_rosters
    WHERE  member_id IN (1002, 1005, 1001)   -- known dual-role members
    ORDER  BY club_id, member_id
""")
for r in c.fetchall():
    print(f"  club={r['club_id']} member={r['member_id']} "
          f"name={r['member_name']} role=[{r['tactical_role']}] status={r['membership_status']}")

# ── 7. Sample rows — v_member_subscription_status ────────────────
print(SEP)
print("STEP 7 — DIVERGENCE CHECK: member 1026 (expect Active / Expired)")
print(SEP)
c.execute("""
    SELECT member_id, name, membership_status, latest_payment_status,
           latest_payment_date, current_plan
    FROM   v_member_subscription_status
    WHERE  membership_status != latest_payment_status
""")
rows = c.fetchall()
if rows:
    for r in rows:
        print(f"  member={r['member_id']} name={r['name']} "
              f"account={r['membership_status']} payment={r['latest_payment_status']} "
              f"date={r['latest_payment_date']} plan={r['current_plan']}")
else:
    print("  No mismatches found (unexpected — check data).")

# ── 8. Confirm v_tournament_standings still absent ────────────────
print(SEP)
print("STEP 8 — CONFIRM v_tournament_standings IS ABSENT (deferred)")
print(SEP)
c.execute("SELECT name FROM sqlite_master WHERE type='view' AND name='v_tournament_standings'")
row = c.fetchone()
print(f"  v_tournament_standings exists: {'YES (unexpected!)' if row else 'NO — correct, deferred'}")

# ── 9. Existing views still work ─────────────────────────────────
print(SEP)
print("STEP 9 — EXISTING VIEWS UNCHANGED")
print(SEP)
for v in ["v_team_overview","v_facility_utilization","v_upcoming_fixtures","v_financial_revenue_summary"]:
    c.execute(f"SELECT COUNT(*) FROM {v}")
    n = c.fetchone()[0]
    print(f"  {v}: {n} rows — OK")

conn.close()
print(SEP)
print("VERIFICATION COMPLETE")
print(SEP)
