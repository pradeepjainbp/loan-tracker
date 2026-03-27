-- ============================================================
-- LoanTracker 2.0 — RLS Policy Fix
-- Run this AFTER the initial schema to fix recursive policies
-- ============================================================

-- ============================================================
-- 1. HELPER FUNCTIONS (using SECURITY DEFINER to avoid recursion)
-- ============================================================

-- Function to check if user has access to a loan (bypasses RLS)
CREATE OR REPLACE FUNCTION user_has_loan_access(loan_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM loan_parties
    WHERE loan_id = loan_uuid
      AND user_id = auth.uid()
      AND status = 'active'
  );
$$;

-- Function to check if user is loan creator
CREATE OR REPLACE FUNCTION user_is_loan_creator(loan_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM loans
    WHERE id = loan_uuid
      AND created_by = auth.uid()
  );
$$;

-- Function to check if user has editor/admin permission on loan
CREATE OR REPLACE FUNCTION user_can_edit_loan(loan_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM loan_parties
    WHERE loan_id = loan_uuid
      AND user_id = auth.uid()
      AND permission IN ('editor', 'admin')
      AND status = 'active'
  );
$$;

-- Function to check if user has admin permission on loan
CREATE OR REPLACE FUNCTION user_is_loan_admin(loan_uuid uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM loan_parties
    WHERE loan_id = loan_uuid
      AND user_id = auth.uid()
      AND permission = 'admin'
      AND status = 'active'
  );
$$;

-- ============================================================
-- 2. DROP ALL EXISTING POLICIES
-- ============================================================

-- Profiles
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

-- Loans
DROP POLICY IF EXISTS "select_loans" ON loans;
DROP POLICY IF EXISTS "insert_loans" ON loans;
DROP POLICY IF EXISTS "update_loans" ON loans;
DROP POLICY IF EXISTS "delete_loans" ON loans;
DROP POLICY IF EXISTS "Users can view own loans" ON loans;
DROP POLICY IF EXISTS "Users can insert own loans" ON loans;
DROP POLICY IF EXISTS "Users can view accessible loans" ON loans;
DROP POLICY IF EXISTS "Users can view loans they created" ON loans;
DROP POLICY IF EXISTS "Users can insert loans" ON loans;
DROP POLICY IF EXISTS "Users can view their loans" ON loans;

-- Loan Parties
DROP POLICY IF EXISTS "select_loan_parties" ON loan_parties;
DROP POLICY IF EXISTS "insert_loan_parties" ON loan_parties;
DROP POLICY IF EXISTS "update_loan_parties" ON loan_parties;
DROP POLICY IF EXISTS "loan_parties_select" ON loan_parties;
DROP POLICY IF EXISTS "loan_parties_insert" ON loan_parties;
DROP POLICY IF EXISTS "loan_parties_update" ON loan_parties;
DROP POLICY IF EXISTS "loan_parties_select_proper" ON loan_parties;
DROP POLICY IF EXISTS "Users can view own parties" ON loan_parties;
DROP POLICY IF EXISTS "Users can insert parties" ON loan_parties;

-- Transactions
DROP POLICY IF EXISTS "select_transactions" ON transactions;
DROP POLICY IF EXISTS "insert_transactions" ON transactions;
DROP POLICY IF EXISTS "update_transactions" ON transactions;

-- Attachments
DROP POLICY IF EXISTS "select_attachments" ON attachments;
DROP POLICY IF EXISTS "insert_attachments" ON attachments;

-- Reminders
DROP POLICY IF EXISTS "select_reminders" ON reminders;
DROP POLICY IF EXISTS "insert_reminders" ON reminders;
DROP POLICY IF EXISTS "update_reminders" ON reminders;

-- ============================================================
-- 3. PROFILES POLICIES
-- ============================================================

CREATE POLICY "profiles_select"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles_insert"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

-- ============================================================
-- 4. LOANS POLICIES (using helper functions to avoid recursion)
-- ============================================================

-- Users can view loans they created OR are a party to
CREATE POLICY "loans_select"
  ON loans FOR SELECT
  USING (
    created_by = auth.uid() 
    OR user_has_loan_access(id)
  );

-- Users can insert loans (must set created_by to their own id)
CREATE POLICY "loans_insert"
  ON loans FOR INSERT
  WITH CHECK (created_by = auth.uid());

-- Users can update loans if they have editor/admin permission
CREATE POLICY "loans_update"
  ON loans FOR UPDATE
  USING (user_can_edit_loan(id));

-- Users can delete loans only if they're admin
CREATE POLICY "loans_delete"
  ON loans FOR DELETE
  USING (user_is_loan_admin(id));

-- ============================================================
-- 5. LOAN_PARTIES POLICIES (simple, non-recursive)
-- ============================================================

-- Users can see parties for loans they have access to
CREATE POLICY "loan_parties_select"
  ON loan_parties FOR SELECT
  USING (
    user_id = auth.uid()
    OR invited_by = auth.uid()
    OR user_is_loan_creator(loan_id)
    OR user_has_loan_access(loan_id)
  );

-- Users can insert parties if they're the inviter
CREATE POLICY "loan_parties_insert"
  ON loan_parties FOR INSERT
  WITH CHECK (invited_by = auth.uid());

-- Users can update their own party record OR if they're admin
CREATE POLICY "loan_parties_update"
  ON loan_parties FOR UPDATE
  USING (
    user_id = auth.uid()
    OR invited_by = auth.uid()
    OR user_is_loan_admin(loan_id)
  );

-- ============================================================
-- 6. TRANSACTIONS POLICIES
-- ============================================================

-- Users can view transactions for loans they have access to
CREATE POLICY "transactions_select"
  ON transactions FOR SELECT
  USING (
    user_is_loan_creator(loan_id)
    OR user_has_loan_access(loan_id)
  );

-- Users can insert transactions if they can edit the loan
CREATE POLICY "transactions_insert"
  ON transactions FOR INSERT
  WITH CHECK (
    created_by = auth.uid()
    AND (user_is_loan_creator(loan_id) OR user_can_edit_loan(loan_id))
  );

-- Users can update transactions if they created them AND within edit window
CREATE POLICY "transactions_update"
  ON transactions FOR UPDATE
  USING (
    created_by = auth.uid()
    AND locked_at IS NULL
  );

-- ============================================================
-- 7. ATTACHMENTS POLICIES
-- ============================================================

CREATE POLICY "attachments_select"
  ON attachments FOR SELECT
  USING (
    user_is_loan_creator(loan_id)
    OR user_has_loan_access(loan_id)
  );

CREATE POLICY "attachments_insert"
  ON attachments FOR INSERT
  WITH CHECK (
    uploaded_by = auth.uid()
    AND user_has_loan_access(loan_id)
  );

-- ============================================================
-- 8. REMINDERS POLICIES
-- ============================================================

CREATE POLICY "reminders_select"
  ON reminders FOR SELECT
  USING (
    created_by = auth.uid()
    OR user_has_loan_access(loan_id)
  );

CREATE POLICY "reminders_insert"
  ON reminders FOR INSERT
  WITH CHECK (
    created_by = auth.uid()
    AND user_has_loan_access(loan_id)
  );

CREATE POLICY "reminders_update"
  ON reminders FOR UPDATE
  USING (created_by = auth.uid());

-- ============================================================
-- 9. FIX AUDIT TRIGGER (use lowercase action)
-- ============================================================

CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
BEGIN
  -- Only log if we have a user context
  IF auth.uid() IS NOT NULL THEN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values, changed_by)
    VALUES (
      TG_TABLE_NAME,
      COALESCE(NEW.id, OLD.id),
      LOWER(TG_OP),  -- lowercase: insert, update, delete
      CASE WHEN TG_OP IN ('DELETE', 'UPDATE') THEN row_to_json(OLD) ELSE NULL END,
      CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN row_to_json(NEW) ELSE NULL END,
      auth.uid()
    );
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- 10. ENSURE RLS IS ENABLED ON ALL TABLES
-- ============================================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE loan_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;

-- audit_log doesn't need RLS (or can be admin-only)

-- ============================================================
-- Done! All RLS policies are now properly configured.
-- ============================================================
