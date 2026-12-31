-- Citizen password login for FastAPI + Supabase PostgreSQL.
-- Run once in Supabase SQL Editor after the project schema. Safe to rerun.
-- Only the trusted backend DB role (postgres by default) may use these functions.
-- Use bound parameters over TLS. Never put real passwords in the SQL editor.
-- No Supabase Auth requests, JWTs or staff grants are created by these functions.
BEGIN;

CREATE SCHEMA IF NOT EXISTS extensions;
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE SCHEMA IF NOT EXISTS citizen_private;
REVOKE ALL ON SCHEMA citizen_private FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS citizen_private.accounts (
    user_id uuid PRIMARY KEY REFERENCES hackfusion.users(id) ON DELETE CASCADE,
    email text UNIQUE NOT NULL CHECK (email = lower(btrim(email))),
    password_hash text NOT NULL,
    email_verified_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS citizen_private.sessions (
    token_hash bytea PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES citizen_private.accounts(user_id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS citizen_session_owner ON citizen_private.sessions(user_id);

-- Reuse existing complaint owners. Only confirmed, active, password-based
-- citizens qualify. Skip staff, anonymous, banned and deleted identities.
-- Supabase bcrypt 2b uses the same password format as pgcrypto's 2a.
WITH eligible AS (
    SELECT a.id, lower(btrim(a.email)) AS email, a.encrypted_password,
           a.email_confirmed_at, a.created_at
    FROM auth.users a
    WHERE a.email_confirmed_at IS NOT NULL AND a.email IS NOT NULL
      AND a.deleted_at IS NULL AND NOT a.is_anonymous AND NOT a.is_sso_user
      AND (a.banned_until IS NULL OR a.banned_until <= now())
      AND a.encrypted_password ~ '^\$2[ab]\$[0-9]{2}\$[./A-Za-z0-9]{53}$'
      AND NOT EXISTS (
          SELECT 1 FROM hackfusion.users u
          WHERE u.subject = 'supabase:' || a.id
            AND (NOT u.active OR EXISTS (
                SELECT 1 FROM hackfusion.role_grants g WHERE g.user_id = u.id
            ))
      )
), added AS (
    INSERT INTO hackfusion.users(subject)
    SELECT 'supabase:' || id FROM eligible
    ON CONFLICT (subject) DO NOTHING
    RETURNING id, subject
), owners AS (
    SELECT id, subject FROM added
    UNION ALL
    SELECT id, subject FROM hackfusion.users WHERE subject LIKE 'supabase:%'
)
INSERT INTO citizen_private.accounts(user_id, email, password_hash, email_verified_at, created_at)
SELECT u.id, e.email, '$2a$' || substr(e.encrypted_password, 5),
       e.email_confirmed_at, e.created_at
FROM eligible e JOIN owners u ON u.subject = 'supabase:' || e.id
ON CONFLICT DO NOTHING;

-- Returns the app user ID, or NULL if the email is already reserved.
-- An email address alone is never proof of ownership. Newly registered
-- accounts may log in but have no verified contact until the backend verifies it.
CREATE OR REPLACE FUNCTION citizen_private.register(p_email text, p_password text)
RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
    address text := lower(btrim(p_email));
    new_id uuid := gen_random_uuid();
    hashed text;
BEGIN
    IF address IS NULL OR length(address) > 254
       OR address !~ '^[^@[:space:][:cntrl:]]+@[^@[:space:][:cntrl:]]+\.[^@[:space:][:cntrl:]]+$'
       OR p_password IS NULL OR length(p_password) < 8 OR octet_length(p_password) > 72 THEN
        RAISE EXCEPTION 'Invalid email or password length (8 characters minimum, 72 bytes maximum)'
            USING ERRCODE = '22023';
    END IF;
    hashed := extensions.crypt(p_password, extensions.gen_salt('bf', 12));
    IF EXISTS (SELECT 1 FROM auth.users WHERE lower(email) = address AND deleted_at IS NULL)
       OR EXISTS (SELECT 1 FROM citizen_private.accounts WHERE email = address) THEN
        RETURN NULL;
    END IF;

    INSERT INTO hackfusion.users(id, subject) VALUES (new_id, 'citizen:' || new_id);
    INSERT INTO citizen_private.accounts(user_id, email, password_hash)
    VALUES (new_id, address, hashed);
    RETURN new_id;
EXCEPTION WHEN unique_violation THEN
    -- Roll back both inserts if another signup won the race.
    RETURN NULL;
END;
$$;

-- Returns one opaque bearer token on success, zero rows for invalid credentials.
-- FastAPI should throttle attempts by IP and account before calling this function.
CREATE OR REPLACE FUNCTION citizen_private.login(p_email text, p_password text)
RETURNS TABLE(user_id uuid, access_token text, expires_at timestamptz)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
    account citizen_private.accounts%ROWTYPE;
BEGIN
    IF p_password IS NULL OR octet_length(p_password) NOT BETWEEN 1 AND 72 THEN
        RETURN;
    END IF;
    SELECT a.* INTO account FROM citizen_private.accounts a
    JOIN hackfusion.users u ON u.id = a.user_id
    WHERE a.email = lower(btrim(p_email)) AND u.active
      AND NOT EXISTS (SELECT 1 FROM hackfusion.role_grants g WHERE g.user_id = u.id);

    IF account.user_id IS NULL THEN
        PERFORM extensions.crypt(p_password, extensions.gen_salt('bf', 12));
        RETURN;
    END IF;
    IF extensions.crypt(p_password, account.password_hash) IS DISTINCT FROM account.password_hash THEN
        RETURN;
    END IF;

    user_id := account.user_id;
    access_token := 'citizen_' || encode(extensions.gen_random_bytes(32), 'hex');
    expires_at := now() + interval '12 hours';
    DELETE FROM citizen_private.sessions s WHERE s.user_id = account.user_id AND s.expires_at <= now();
    INSERT INTO citizen_private.sessions(token_hash, user_id, expires_at)
    VALUES (extensions.digest(access_token, 'sha256'), account.user_id, expires_at);
    RETURN NEXT;
END;
$$;

-- Always use the returned subject, including for migrated complaint owners.
-- Treat this identity as citizen-only. Never issue staff grants from this session.
CREATE OR REPLACE FUNCTION citizen_private.resolve_session(p_token text)
RETURNS TABLE(user_id uuid, subject text, verified_email text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    SELECT u.id, u.subject, CASE WHEN a.email_verified_at IS NOT NULL THEN a.email END
    FROM citizen_private.sessions s
    JOIN citizen_private.accounts a ON a.user_id = s.user_id
    JOIN hackfusion.users u ON u.id = s.user_id
    WHERE s.token_hash = extensions.digest(p_token, 'sha256') AND s.expires_at > now()
      AND u.active AND NOT EXISTS (SELECT 1 FROM hackfusion.role_grants g WHERE g.user_id = u.id);
$$;

CREATE OR REPLACE FUNCTION citizen_private.logout(p_token text)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    DELETE FROM citizen_private.sessions WHERE token_hash = extensions.digest(p_token, 'sha256');
$$;

REVOKE ALL ON ALL TABLES IN SCHEMA citizen_private FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA citizen_private FROM PUBLIC, anon, authenticated, service_role;
COMMIT;

-- Inspect counts without displaying credentials.
SELECT count(*) AS citizen_accounts, count(email_verified_at) AS confirmed_accounts
FROM citizen_private.accounts;
