-- ============================================================
-- Fix invitation RLS policies
--
-- Problem: Pending invitees have user_id=NULL in loan_parties,
-- so the existing SELECT/UPDATE policies (which require an
-- active user_id row) block them from seeing or claiming their
-- own invitations.
-- ============================================================

-- Allow users to SELECT their own pending invitations by email
CREATE POLICY select_own_pending_invitation ON loan_parties FOR SELECT
USING (
    invite_email = (auth.jwt() ->> 'email')
);

-- Allow users to claim (UPDATE) their own pending invitation:
-- the row must match their email and be pending,
-- and the only allowed update is to set user_id + clear email + mark active.
CREATE POLICY claim_own_invitation ON loan_parties FOR UPDATE
USING (
    invite_email = (auth.jwt() ->> 'email')
    AND status = 'pending'
)
WITH CHECK (
    user_id = auth.uid()
    AND invite_email IS NULL
    AND status = 'active'
);
