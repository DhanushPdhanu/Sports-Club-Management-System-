"""
READ-ONLY database inspection script.
No INSERT / UPDATE / DELETE / CREATE / DROP statements.
"""
import sqlite3, os, sys
sys.stdout.reconfigure(encoding='utf-8', errors='replace')

DB = os.path.join(os.path.dirname(__file__), "sql", "sports_club.db")
conn = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)   # open read-only
conn.row_factory = sqlite3.Row
c = conn.cursor()

SEP = "\n" + "=" * 70

# ── 1. All tables ──────────────────────────────────────────────────────────
print(SEP)
print("1. ALL TABLES & VIEWS IN DATABASE")
print(SEP)
c.execute("SELECT type, name FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name")
for r in c.fetchall():
    print(f"  {r['type']:8s}  {r['name']}")

# ── 2. PRAGMA table_info for every table ──────────────────────────────────
TABLES = [
    "membership_plan","sport","facility","coach","club",
    "member","club_member","payment","training_session",
    "team","tournament","fixture"
]

print(SEP)
print("2. PRAGMA table_info() — EXACT COLUMN DEFINITIONS")
print(SEP)
for t in TABLES:
    c.execute(f"PRAGMA table_info({t})")
    rows = c.fetchall()
    print(f"\n  TABLE: {t}")
    print(f"  {'cid':<4} {'name':<22} {'type':<15} {'notnull':<8} {'dflt_value':<18} {'pk'}")
    print(f"  {'-'*4} {'-'*22} {'-'*15} {'-'*8} {'-'*18} {'-'*4}")
    for r in rows:
        print(f"  {r[0]:<4} {r[1]:<22} {r[2]:<15} {r[3]:<8} {str(r[4]):<18} {r[5]}")

# ── 3. PRAGMA foreign_key_list for every table ────────────────────────────
print(SEP)
print("3. PRAGMA foreign_key_list() — ALL FOREIGN-KEY RELATIONSHIPS")
print(SEP)
for t in TABLES:
    c.execute(f"PRAGMA foreign_key_list({t})")
    rows = c.fetchall()
    if rows:
        print(f"\n  TABLE: {t}")
        for r in rows:
            print(f"    {t}.{r['from']}  ->  {r['table']}.{r['to']}  (on_delete={r['on_delete']})")
    else:
        print(f"\n  TABLE: {t}  (no foreign keys)")

# ── 4. PRAGMA index_list / index_info ────────────────────────────────────
print(SEP)
print("4. INDEXES")
print(SEP)
for t in TABLES:
    c.execute(f"PRAGMA index_list({t})")
    idxs = c.fetchall()
    for idx in idxs:
        c.execute(f"PRAGMA index_info({idx['name']})")
        cols = [r['name'] for r in c.fetchall()]
        print(f"  {t}.{idx['name']}  unique={idx['unique']}  cols={cols}")

# ── 5. Sample records ─────────────────────────────────────────────────────
print(SEP)
print("5. SAMPLE RECORDS (read-only)")
print(SEP)

SAMPLES = {
    "club":            "SELECT * FROM club ORDER BY club_id",
    "sport":           "SELECT * FROM sport ORDER BY sport_id",
    "coach":           "SELECT * FROM coach ORDER BY coach_id",
    "club_member":     "SELECT * FROM club_member ORDER BY club_id, member_id LIMIT 20",
    "member":          "SELECT member_id, name, gender, email, join_date, status FROM member ORDER BY member_id LIMIT 10",
    "payment":         "SELECT * FROM payment ORDER BY payment_id LIMIT 15",
    "membership_plan": "SELECT * FROM membership_plan ORDER BY plan_id",
    "tournament":      "SELECT * FROM tournament ORDER BY tournament_id",
    "team":            "SELECT * FROM team ORDER BY team_id",
    "fixture":         "SELECT * FROM fixture ORDER BY fixture_id",
}

for label, sql in SAMPLES.items():
    c.execute(sql)
    rows = c.fetchall()
    print(f"\n  -- {label} --")
    if rows:
        print("  " + " | ".join(rows[0].keys()))
        print("  " + "-" * 80)
        for r in rows:
            print("  " + " | ".join(str(v) for v in r))
    else:
        print("  (no rows)")

# ── 6. Distinct values for key status/enum columns ────────────────────────
print(SEP)
print("6. DISTINCT ENUM / STATUS VALUES")
print(SEP)
enums = [
    ("member",          "status"),
    ("payment",         "status"),
    ("payment",         "payment_mode"),
    ("club",            "status"),
    ("club_member",     "role"),
    ("fixture",         "status"),
    ("training_session","status"),
    ("tournament",      "type"),
    ("team",            "status"),
    ("facility",        "status"),
]
for table, col in enums:
    c.execute(f"SELECT DISTINCT {col} FROM {table} ORDER BY {col}")
    vals = [r[0] for r in c.fetchall()]
    print(f"  {table}.{col}: {vals}")

# ── 7. Multi-role members (duplicate risk for v_club_rosters) ─────────────
print(SEP)
print("7. MULTI-ROLE MEMBERS IN club_member (duplicate fan-out risk)")
print(SEP)
c.execute("""
    SELECT member_id, club_id, COUNT(*) AS role_count
    FROM   club_member
    GROUP  BY member_id, club_id
    HAVING COUNT(*) > 1
    ORDER  BY club_id, member_id
""")
rows = c.fetchall()
print(f"  member-club pairs with >1 role: {len(rows)}")
for r in rows:
    c.execute("SELECT role FROM club_member WHERE member_id=? AND club_id=? ORDER BY role",
              (r['member_id'], r['club_id']))
    roles = [x[0] for x in c.fetchall()]
    print(f"    member_id={r['member_id']}  club_id={r['club_id']}  roles={roles}")

# ── 8. Payment vs member status discrepancy ───────────────────────────────
print(SEP)
print("8. PAYMENT STATUS vs MEMBER STATUS — DISCREPANCY CHECK")
print(SEP)
c.execute("""
    SELECT m.member_id, m.name, m.status AS member_status,
           p.payment_id, p.status AS payment_status, p.payment_date, p.plan_id
    FROM   member m
    JOIN   payment p ON p.member_id = m.member_id
    ORDER  BY m.member_id, p.payment_date DESC
""")
rows = c.fetchall()
print("  All member-payment combinations:")
for r in rows:
    flag = " <<< MISMATCH" if (r['member_status']=='Active' and r['payment_status'] not in ('Paid','Pending')) \
        or (r['member_status']!='Active' and r['payment_status']=='Paid') else ""
    print(f"    member={r['member_id']} member_status={r['member_status']} "
          f"pay_id={r['payment_id']} pay_status={r['payment_status']} "
          f"pay_date={r['payment_date']}{flag}")

# ── 9. Members with multiple payments ─────────────────────────────────────
print(SEP)
print("9. MEMBERS WITH MULTIPLE PAYMENTS")
print(SEP)
c.execute("""
    SELECT member_id, COUNT(*) AS cnt FROM payment
    GROUP  BY member_id HAVING COUNT(*) > 1 ORDER BY cnt DESC
""")
multi = c.fetchall()
print(f"  Members with >1 payment: {[dict(r) for r in multi]}")
for r in multi:
    c.execute("SELECT payment_id, plan_id, amount, payment_date, status FROM payment WHERE member_id=? ORDER BY payment_date",
              (r['member_id'],))
    print(f"  member_id={r['member_id']}:")
    for p in c.fetchall():
        print(f"    {dict(p)}")

# ── 10. Fixture — confirm no score/result columns ─────────────────────────
print(SEP)
print("10. FIXTURE — CONFIRM NO SCORE / WINNER COLUMNS")
print(SEP)
c.execute("PRAGMA table_info(fixture)")
fixture_cols = [r[1] for r in c.fetchall()]
print(f"  Fixture columns: {fixture_cols}")
score_cols = [col for col in fixture_cols if any(k in col.lower()
              for k in ['score','winner','result','goal','point','win','loss','draw'])]
print(f"  Score/result columns found: {score_cols if score_cols else 'NONE'}")


# ── 11. Result table check ────────────────────────────────────────────────
print(SEP)
print("11. CHECK FOR result TABLE")
print(SEP)
c.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='result'")
row = c.fetchone()
print(f"  result table exists: {'YES' if row else 'NO'}")

# ── 12. membership_plan — does payment.plan_id always resolve? ────────────
print(SEP)
print("12. PAYMENT → MEMBERSHIP_PLAN REFERENTIAL INTEGRITY CHECK")
print(SEP)
c.execute("""
    SELECT p.payment_id, p.plan_id, mp.plan_name, mp.duration_months, mp.fee_amount
    FROM   payment p
    LEFT   JOIN membership_plan mp ON p.plan_id = mp.plan_id
    WHERE  mp.plan_id IS NULL
""")
orphans = c.fetchall()
print(f"  Payments with no matching membership_plan: {len(orphans)}")
c.execute("""
    SELECT p.payment_id, p.plan_id, mp.plan_name, mp.duration_months, mp.fee_amount,
           p.payment_date, p.status
    FROM   payment p
    JOIN   membership_plan mp ON p.plan_id = mp.plan_id
    ORDER  BY p.payment_id LIMIT 5
""")
print("  First 5 payment→plan joins:")
for r in c.fetchall():
    print(f"    {dict(r)}")

# ── 13. Existing views — confirm they still work ──────────────────────────
print(SEP)
print("13. EXISTING VIEWS — SMOKE TEST")
print(SEP)
existing_views = ["v_team_overview","v_facility_utilization","v_upcoming_fixtures","v_financial_revenue_summary"]
for v in existing_views:
    try:
        c.execute(f"SELECT COUNT(*) FROM {v}")
        cnt = c.fetchone()[0]
        print(f"  {v}: OK ({cnt} rows)")
    except Exception as e:
        print(f"  {v}: ERROR — {e}")

# ── 14. Missing views ─────────────────────────────────────────────────────
print(SEP)
print("14. VIEWS DOCUMENTED IN app.py BUT MISSING FROM DATABASE")
print(SEP)
documented = ["v_club_rosters","v_tournament_standings","v_member_subscription_status"]
for v in documented:
    c.execute("SELECT name FROM sqlite_master WHERE type='view' AND name=?", (v,))
    exists = c.fetchone() is not None
    print(f"  {v}: {'EXISTS' if exists else 'MISSING'}")

conn.close()
print(SEP)
print("INSPECTION COMPLETE — no modifications made.")
print(SEP)
