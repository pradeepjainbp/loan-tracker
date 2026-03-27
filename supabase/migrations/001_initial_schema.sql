-- ============================================================
-- LoanTracker 2.0 — Complete Database Schema
-- Run this entire file in Supabase SQL Editor
-- ============================================================

-- ============================================================
-- 1. PROFILES TABLE
-- ============================================================

CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL,
  email text UNIQUE NOT NULL,
  avatar_url text,
  default_currency text NOT NULL DEFAULT 'INR',
  date_format text NOT NULL DEFAULT 'DD/MM/YYYY',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ============================================================
-- 2. LOANS TABLE
-- ============================================================

CREATE TABLE loans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  
  currency text NOT NULL,
  principal_initial numeric(14,2) NOT NULL CHECK (principal_initial >= 0),
  start_date date NOT NULL,
  due_date date NULL CHECK (due_date IS NULL OR due_date >= start_date),
  
  interest_type text NOT NULL CHECK (interest_type IN ('none', 'simple', 'compound')),
  interest_rate numeric(6,3) NULL CHECK (interest_rate >= 0),
  interest_rate_period text NULL CHECK (interest_rate_period IN ('day', 'month', 'year')),
  compounding_frequency text NULL CHECK (
    compounding_frequency IN ('daily', 'monthly', 'quarterly', 'yearly')
  ),
  
  tags text[] DEFAULT '{}',
  notes text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'settled', 'closed')),
  timezone text NOT NULL DEFAULT 'UTC',
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  CONSTRAINT interest_fields_required CHECK (
    (interest_type = 'none' AND interest_rate IS NULL AND interest_rate_period IS NULL) OR
    (interest_type IN ('simple', 'compound') AND interest_rate IS NOT NULL AND interest_rate_period IS NOT NULL)
  ),
  CONSTRAINT compound_frequency_required CHECK (
    (interest_type = 'compound' AND compounding_frequency IS NOT NULL) OR
    (interest_type != 'compound')
  )
);

ALTER TABLE loans ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 3. LOAN PARTIES TABLE
-- ============================================================

CREATE TABLE loan_parties (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  
  user_id uuid NULL REFERENCES profiles(id) ON DELETE CASCADE,
  invite_email text NULL,
  
  permission text NOT NULL CHECK (permission IN ('viewer', 'editor', 'admin')),
  relationship text NOT NULL CHECK (relationship IN ('lender', 'borrower', 'observer')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'revoked')),
  
  invited_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  CONSTRAINT user_or_email CHECK (
    (user_id IS NOT NULL AND invite_email IS NULL) OR
    (user_id IS NULL AND invite_email IS NOT NULL)
  )
);

CREATE UNIQUE INDEX loan_parties_user_unique ON loan_parties(loan_id, user_id) WHERE user_id IS NOT NULL;
CREATE UNIQUE INDEX loan_parties_email_unique ON loan_parties(loan_id, invite_email) WHERE invite_email IS NOT NULL;

ALTER TABLE loan_parties ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 4. TRANSACTIONS TABLE (Canonical Ledger)
-- ============================================================

CREATE TABLE transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  
  txn_date date NOT NULL,
  txn_type text NOT NULL CHECK (
    txn_type IN ('repayment', 'principal_increase', 'principal_decrease', 
                 'interest_adjustment', 'reversal')
  ),
  
  amount numeric(14,6) NOT NULL CHECK (amount >= 0),
  split_principal numeric(14,6) NOT NULL DEFAULT 0 CHECK (split_principal >= 0),
  split_interest numeric(14,6) NOT NULL DEFAULT 0 CHECK (split_interest >= 0),
  
  payment_method text NULL CHECK (
    payment_method IN ('cash', 'bank', 'upi', 'cheque', 'other')
  ),
  reference text NULL,
  notes text NULL,
  
  reversed_txn_id uuid NULL REFERENCES transactions(id),
  
  client_id text NOT NULL,
  edit_window_minutes int NOT NULL DEFAULT 10,
  locked_at timestamptz NULL,
  
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  
  CONSTRAINT amount_split_valid CHECK (split_principal + split_interest <= amount)
);

CREATE UNIQUE INDEX transactions_idempotent ON transactions(loan_id, client_id);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 5. ATTACHMENTS TABLE
-- ============================================================

CREATE TABLE attachments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  uploaded_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  
  storage_path text NOT NULL,
  file_name text NOT NULL,
  mime_type text NOT NULL,
  size_bytes int NOT NULL CHECK (size_bytes > 0),
  
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE attachments ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 6. REMINDERS TABLE (Stub)
-- ============================================================

CREATE TABLE reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id uuid NOT NULL REFERENCES loans(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES profiles(id) ON DELETE RESTRICT,
  
  remind_at timestamptz NOT NULL,
  tone text NOT NULL CHECK (tone IN ('gentle', 'neutral', 'firm')),
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'cancelled')),
  
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- 7. AUDIT LOG TABLE
-- ============================================================

CREATE TABLE audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  table_name text NOT NULL,
  record_id uuid NOT NULL,
  action text NOT NULL CHECK (action IN ('insert', 'update', 'delete')),
  
  old_values jsonb NULL,
  new_values jsonb NULL,
  
  changed_by uuid NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- 8. RLS POLICIES
-- ============================================================

-- LOANS: SELECT for members
CREATE POLICY select_loans ON loans FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM loan_parties
    WHERE loan_parties.loan_id = loans.id
      AND loan_parties.user_id = auth.uid()
      AND loan_parties.status = 'active'
  )
);

-- LOANS: INSERT for creator
CREATE POLICY insert_loans ON loans FOR INSERT
WITH CHECK (created_by = auth.uid());

-- LOANS: UPDATE for editor/admin
CREATE POLICY update_loans ON loans FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM loan_parties
    WHERE loan_parties.loan_id = loans.id
      AND loan_parties.user_id = auth.uid()
      AND loan_parties.permission IN ('editor', 'admin')
      AND loan_parties.status = 'active'
  )
);

-- LOANS: DELETE for admin only
CREATE POLICY delete_loans ON loans FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM loan_parties
    WHERE loan_parties.loan_id = loans.id
      AND loan_parties.user_id = auth.uid()
      AND loan_parties.permission = 'admin'
      AND loan_parties.status = 'active'
  )
);

-- LOAN_PARTIES: SELECT for members
CREATE POLICY select_loan_parties ON loan_parties FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM loan_parties AS lp
    WHERE lp.loan_id = loan_parties.loan_id
      AND lp.user_id = auth.uid()
      AND lp.status = 'active'
  )
);

-- LOAN_PARTIES: INSERT for admin only
CREATE POLICY insert_loan_parties ON loan_parties FOR INSERT
WITH CHECK (
  invited_by = auth.uid() AND
  EXISTS (
    SELECT 1 FROM loan_parties AS lp
    WHERE lp.loan_id = loan_parties.loan_id
      AND lp.user_id = auth.uid()
      AND lp.permission = 'admin'
      AND lp.status = 'active'
  )
);

-- LOAN_PARTIES: UPDATE for admin only
CREATE POLICY update_loan_parties ON loan_parties FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM loan_parties AS lp
    WHERE lp.loan_id = loan_parties.loan_id
      AND lp.user_id = auth.uid()
      AND lp.permission = 'admin'
      AND lp.status = 'active'
  )
);

-- TRANSACTIONS: SELECT for members
CREATE POLICY select_transactions ON transactions FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM loan_parties
    WHERE loan_parties.loan_id = transactions.loan_id
      AND loan_parties.user_id = auth.uid()
      AND loan_parties.status = 'active'
  )
);

-- TRANSACTIONS: INSERT for editor/admin
CREATE POLICY insert_transactions ON transactions FOR INSERT
WITH CHECK (
  created_by = auth.uid() AND
  EXISTS (
    SELECT 1 FROM loan_parties
    WHERE loan_parties.loan_id = transactions.loan_id
      AND loan_parties.user_id = auth.uid()
      AND loan_parties.permission IN ('editor', 'admin')
      AND loan_parties.status = 'active'
  )
);

-- TRANSACTIONS: UPDATE for creator within edit window
CREATE POLICY update_transactions ON transactions FOR UPDATE
USING (
  created_by = auth.uid() AND
  locked_at IS NULL AND
  (now() - created_at) <= (edit_window_minutes || ' minutes')::interval
);

-- ============================================================
-- 9. TRIGGERS
-- ============================================================

-- Audit trigger function
CREATE OR REPLACE FUNCTION audit_trigger_func()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'DELETE') THEN
    INSERT INTO audit_log (table_name, record_id, action, old_values, changed_by)
    VALUES (TG_TABLE_NAME, OLD.id, 'delete', row_to_json(OLD), auth.uid());
    RETURN OLD;
  ELSIF (TG_OP = 'UPDATE') THEN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values, changed_by)
    VALUES (TG_TABLE_NAME, NEW.id, 'update', row_to_json(OLD), row_to_json(NEW), auth.uid());
    RETURN NEW;
  ELSIF (TG_OP = 'INSERT') THEN
    INSERT INTO audit_log (table_name, record_id, action, new_values, changed_by)
    VALUES (TG_TABLE_NAME, NEW.id, 'insert', row_to_json(NEW), auth.uid());
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER audit_loans AFTER INSERT OR UPDATE OR DELETE ON loans
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

CREATE TRIGGER audit_transactions AFTER INSERT OR UPDATE OR DELETE ON transactions
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

CREATE TRIGGER audit_loan_parties AFTER INSERT OR UPDATE OR DELETE ON loan_parties
FOR EACH ROW EXECUTE FUNCTION audit_trigger_func();

-- Last admin protection
CREATE OR REPLACE FUNCTION check_last_admin()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'DELETE' OR (TG_OP = 'UPDATE' AND NEW.permission != 'admin')) THEN
    IF NOT EXISTS (
      SELECT 1 FROM loan_parties
      WHERE loan_id = OLD.loan_id
        AND permission = 'admin'
        AND status = 'active'
        AND id != OLD.id
    ) THEN
      RAISE EXCEPTION 'Cannot remove last admin from loan';
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_last_admin_removal
BEFORE UPDATE OR DELETE ON loan_parties
FOR EACH ROW EXECUTE FUNCTION check_last_admin();

-- Transaction auto-lock
CREATE OR REPLACE FUNCTION lock_transaction()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.locked_at IS NULL AND 
     (now() - NEW.created_at) > (NEW.edit_window_minutes || ' minutes')::interval THEN
    NEW.locked_at = now();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_lock_transaction
BEFORE UPDATE ON transactions
FOR EACH ROW EXECUTE FUNCTION lock_transaction();

-- ============================================================
-- DONE! Schema created successfully.
-- ============================================================
