-- ========================================================
-- Resort360: Fix Foreign Key Constraints (Safe User/Record Deletion)
-- Fixes: update or delete on table "users" violates foreign key constraint
--        "bookings_created_by_fkey" on table "bookings" (and related tables)
-- ========================================================

DO $$
DECLARE
  r RECORD;
BEGIN
  -- Helper logic: drop any existing FK on the target (table, column) and recreate with desired ON DELETE behavior

  -- 1. bookings.created_by -> users(id) ON DELETE SET NULL
  FOR r IN (
    SELECT tc.constraint_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND tc.table_name = 'bookings'
      AND kcu.column_name = 'created_by'
  ) LOOP
    EXECUTE format('ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS %I', r.constraint_name);
  END LOOP;
  ALTER TABLE public.bookings
    ADD CONSTRAINT bookings_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;

  -- 2. transactions.created_by -> users(id) ON DELETE SET NULL
  FOR r IN (
    SELECT tc.constraint_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND tc.table_name = 'transactions'
      AND kcu.column_name = 'created_by'
  ) LOOP
    EXECUTE format('ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS %I', r.constraint_name);
  END LOOP;
  ALTER TABLE public.transactions
    ADD CONSTRAINT transactions_created_by_fkey
    FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;

  -- 3. transactions.booking_id -> bookings(id) ON DELETE SET NULL
  FOR r IN (
    SELECT tc.constraint_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND tc.table_name = 'transactions'
      AND kcu.column_name = 'booking_id'
  ) LOOP
    EXECUTE format('ALTER TABLE public.transactions DROP CONSTRAINT IF EXISTS %I', r.constraint_name);
  END LOOP;
  ALTER TABLE public.transactions
    ADD CONSTRAINT transactions_booking_id_fkey
    FOREIGN KEY (booking_id) REFERENCES public.bookings(id) ON DELETE SET NULL;

  -- 4. audit_logs.user_id -> users(id) ON DELETE SET NULL
  FOR r IN (
    SELECT tc.constraint_name
    FROM information_schema.table_constraints tc
    JOIN information_schema.key_column_usage kcu
      ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
    WHERE tc.constraint_type = 'FOREIGN KEY'
      AND tc.table_schema = 'public'
      AND tc.table_name = 'audit_logs'
      AND kcu.column_name = 'user_id'
  ) LOOP
    EXECUTE format('ALTER TABLE public.audit_logs DROP CONSTRAINT IF EXISTS %I', r.constraint_name);
  END LOOP;
  ALTER TABLE public.audit_logs
    ADD CONSTRAINT audit_logs_user_id_fkey
    FOREIGN KEY (user_id) REFERENCES public.users(id) ON DELETE SET NULL;

  -- 5. receipt_scans.created_by -> users(id) ON DELETE SET NULL
  IF to_regclass('public.receipt_scans') IS NOT NULL THEN
    FOR r IN (
      SELECT tc.constraint_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND tc.table_name = 'receipt_scans'
        AND kcu.column_name = 'created_by'
    ) LOOP
      EXECUTE format('ALTER TABLE public.receipt_scans DROP CONSTRAINT IF EXISTS %I', r.constraint_name);
    END LOOP;
    ALTER TABLE public.receipt_scans
      ADD CONSTRAINT receipt_scans_created_by_fkey
      FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL;

    -- 6. receipt_scans.account_id -> accounts(id) ON DELETE SET NULL
    FOR r IN (
      SELECT tc.constraint_name
      FROM information_schema.table_constraints tc
      JOIN information_schema.key_column_usage kcu
        ON tc.constraint_name = kcu.constraint_name AND tc.table_schema = kcu.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_schema = 'public'
        AND tc.table_name = 'receipt_scans'
        AND kcu.column_name = 'account_id'
    ) LOOP
      EXECUTE format('ALTER TABLE public.receipt_scans DROP CONSTRAINT IF EXISTS %I', r.constraint_name);
    END LOOP;
    ALTER TABLE public.receipt_scans
      ADD CONSTRAINT receipt_scans_account_id_fkey
      FOREIGN KEY (account_id) REFERENCES public.accounts(id) ON DELETE SET NULL;
  END IF;
END $$;
