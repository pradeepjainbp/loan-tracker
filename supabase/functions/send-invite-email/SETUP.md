# Invite Email Setup — Remaining Steps

## What's already done
- [x] Edge Function code: `supabase/functions/send-invite-email/index.ts`
- [x] RLS fix applied in Supabase: `supabase/migrations/002_fix_invitation_rls.sql`
- [x] Auto-claim on login: `app/_layout.tsx` calls `claimInvitations()` on SIGNED_IN
- [x] Resend account created (pradeepjainbp)

---

## Step 1 — Verify domain in Resend
1. Resend dashboard → **Domains** → **Add Domain** → enter `pradeepjainbp.in`
2. Resend shows DNS records (SPF, DKIM, DMARC)
3. Log in to **Cloudflare** (dash.cloudflare.com) → select `pradeepjainbp.in` → **DNS** tab
4. Add each record Resend gives you
5. Back in Resend, click **Verify** — takes a few minutes

## Step 2 — Get Resend API Key
Resend dashboard → **API Keys** → **Create API Key** → name it `loan-tracker`
Copy the key (shown once only — save it).

## Step 3 — Deploy the Edge Function
Open terminal in `app-src` folder:

```bash
npx supabase login
npx supabase functions deploy send-invite-email --project-ref <your-project-ref>
```

Your project ref is the ID in your Supabase project URL:
`https://supabase.com/dashboard/project/<project-ref>`

## Step 4 — Set the Resend API key as a Supabase secret
```bash
npx supabase secrets set RESEND_API_KEY=re_xxxxxxxxxxxx --project-ref <your-project-ref>
```

## Step 5 — Create Database Webhook in Supabase
1. Supabase dashboard → **Database** → **Webhooks** → **Create a new hook**
2. Fill in:
   - **Name**: `on_invite_created`
   - **Table**: `loan_parties`
   - **Events**: Insert only ✅
   - **Type**: Supabase Edge Functions
   - **Function**: `send-invite-email`
3. Save

## Step 6 — Deploy the app
Run `deploy.bat` from the project root to rebuild and push to Cloudflare.
This activates the auto-claim-on-login fix for new sign-ins.

---

## What happens after all steps are complete
1. You invite someone by email → DB row created → webhook fires → Edge Function runs
2. Invitee receives email from `noreply@pradeepjainbp.in`
3. They click "Open Loan Tracker" → sign in with Google
4. `claimInvitations()` auto-runs on SIGNED_IN → loan appears in their dashboard instantly
