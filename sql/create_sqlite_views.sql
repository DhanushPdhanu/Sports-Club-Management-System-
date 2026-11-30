-- =============================================================================
-- Sports Club Management System
-- SQLite-compatible view definitions — Phase 1
-- =============================================================================
-- These views replace the PostgreSQL-dialect definitions in schema.sql,
-- which use syntax not supported by SQLite (STRING_AGG, ILIKE,
-- CREATE OR REPLACE VIEW, LEFT JOIN LATERAL).
--
-- These views are also registered in backend/db_manager.py inside
-- init_sqlite_db() so they are created automatically on startup.
--
-- Last updated: Phase 1 environment setup
-- Verified against: sports_club.db via PRAGMA table_info() and
--                   PRAGMA foreign_key_list() read-only inspection.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- v_club_rosters
-- -----------------------------------------------------------------------------
-- Shows each club's members with their sport, head coach, and role(s).
--
-- Design notes:
--   * club_member PK is (member_id, club_id, role) — a member may hold
--     multiple roles in the same club (e.g. Captain AND Striker).
--   * A direct JOIN on club_member would produce one row per role, inflating
--     member headcount. The inner subquery pre-aggregates by (member_id, club_id)
--     using GROUP_CONCAT so the outer query sees exactly one row per member.
--   * club.coach_id is nullable — LEFT JOIN to coach is required.
--   * Clubs with no members return one row with all member columns NULL.
-- -----------------------------------------------------------------------------
CREATE VIEW IF NOT EXISTS v_club_rosters AS
SELECT
    c.club_id,
    c.club_name,
    s.sport_name,
    COALESCE(co.name, 'Unassigned')   AS head_coach,
    co.phone                           AS coach_phone,
    m.member_id,
    m.name                             AS member_name,
    m.email                            AS member_email,
    cm_agg.tactical_role,              -- e.g. 'Captain, Striker' for dual-role members
    m.status                           AS membership_status
FROM club c
JOIN  sport     s      ON  s.sport_id   = c.sport_id
LEFT JOIN coach co     ON  co.coach_id  = c.coach_id
LEFT JOIN (
    SELECT
        member_id,
        club_id,
        GROUP_CONCAT(role, ', ')  AS tactical_role
    FROM   club_member
    GROUP  BY member_id, club_id
) cm_agg ON cm_agg.club_id = c.club_id
LEFT JOIN member m ON m.member_id = cm_agg.member_id;


-- -----------------------------------------------------------------------------
-- v_member_subscription_status
-- -----------------------------------------------------------------------------
-- Reports every member alongside their most recent payment and plan details.
--
-- Design notes:
--   * membership_status  = member.status  (account access flag — authoritative)
--   * latest_payment_status = payment.status of the most recent transaction
--     (payment outcome — independent of membership_status)
--   * These two columns ARE intentionally named differently. They can diverge:
--     e.g. a member can be Active (account) but have an Expired latest payment.
--   * The payment table has no start_date, end_date, or expiry_date column.
--     Subscription calendar validity CANNOT be derived from this schema alone.
--     Do NOT infer "subscription is active" from latest_payment_status = 'Paid'.
--   * 4 members have multiple payments (renewals). The correlated subquery
--     selects only the most recent payment, guaranteeing one row per member.
--   * All payment.plan_id values resolve to membership_plan (0 orphans confirmed).
-- -----------------------------------------------------------------------------
CREATE VIEW IF NOT EXISTS v_member_subscription_status AS
SELECT
    m.member_id,
    m.name,
    m.phone,
    m.email,
    m.gender,
    m.status                                    AS membership_status,
    COALESCE(mp.plan_name,       'No Plan')     AS current_plan,
    COALESCE(mp.duration_months, 0)             AS plan_duration_months,
    COALESCE(mp.fee_amount,      0.0)           AS plan_rate,
    p.payment_date                              AS latest_payment_date,
    p.payment_mode,
    COALESCE(p.status,           'No Payment')  AS latest_payment_status,
    p.amount                                    AS latest_payment_amount,
    p.transaction_ref
FROM member m
LEFT JOIN payment p
       ON p.payment_id = (
              SELECT payment_id
              FROM   payment
              WHERE  member_id = m.member_id
              ORDER  BY payment_date DESC, payment_id DESC
              LIMIT  1
          )
LEFT JOIN membership_plan mp ON mp.plan_id = p.plan_id;


-- =============================================================================
-- v_tournament_standings — DEFERRED (Phase 1)
-- =============================================================================
-- Cannot be created accurately in Phase 1.
--
-- Reason: The fixture table stores only scheduling information:
--   fixture_id | tournament_id | team1_id | team2_id | fixture_date | venue_id | status
--
-- The status column only holds 'Scheduled' or 'Completed'.
-- There are no score, winner_id, points, goals, or result columns.
-- There is no 'result' table in the database.
--
-- A standings view that cannot distinguish wins from losses or draws
-- would produce misleading data. It is therefore deferred.
--
-- To enable this view in a future phase, add the following table:
--
-- CREATE TABLE result (
--     result_id      INTEGER PRIMARY KEY AUTOINCREMENT,
--     fixture_id     INTEGER NOT NULL UNIQUE
--                    REFERENCES fixture(fixture_id) ON DELETE CASCADE,
--     winner_team_id INTEGER REFERENCES team(team_id) ON DELETE SET NULL,
--                    -- NULL = draw (applicable in football, cricket, etc.)
--     team1_score    INTEGER NOT NULL DEFAULT 0,
--     team2_score    INTEGER NOT NULL DEFAULT 0,
--     recorded_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
-- );
--
-- Once result rows exist, genuine W / D / L / Pts can be computed per team
-- per tournament and v_tournament_standings can be defined correctly.
-- =============================================================================
