import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')!;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const APP_URL = 'https://pradeepjainbp.in/loans-app/';
const FROM_EMAIL = 'Loan Tracker <noreply@pradeepjainbp.in>';

const ROLE_LABEL: Record<string, string> = {
    lender: 'Lender',
    borrower: 'Borrower',
    observer: 'Observer',
};

const ROLE_COLOR: Record<string, string> = {
    lender: '#166534',
    borrower: '#991B1B',
    observer: '#1E40AF',
};

const ROLE_BG: Record<string, string> = {
    lender: '#DCFCE7',
    borrower: '#FEE2E2',
    observer: '#DBEAFE',
};

function formatCurrency(amount: number, currency: string): string {
    try {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency,
            maximumFractionDigits: 0,
        }).format(amount);
    } catch {
        return `${currency} ${amount.toLocaleString('en-IN')}`;
    }
}

function buildEmailHtml(params: {
    inviterName: string;
    inviteeEmail: string;
    role: string;
    loanNotes: string | null;
    loanAmount: number;
    loanCurrency: string;
}): string {
    const { inviterName, role, loanNotes, loanAmount, loanCurrency } = params;
    const roleLabel = ROLE_LABEL[role] ?? role;
    const roleColor = ROLE_COLOR[role] ?? '#374151';
    const roleBg = ROLE_BG[role] ?? '#F3F4F6';
    const formattedAmount = formatCurrency(loanAmount, loanCurrency);
    const loanTitle = loanNotes || 'a loan';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>You've been invited to a loan</title>
</head>
<body style="margin:0;padding:0;background:#F9FAFB;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#F9FAFB;padding:32px 16px;">
    <tr>
      <td align="center">
        <table width="100%" style="max-width:520px;background:#FFFFFF;border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:#6366F1;padding:28px 32px;text-align:center;">
              <p style="margin:0;font-size:22px;font-weight:700;color:#FFFFFF;letter-spacing:-0.3px;">
                💰 Loan Tracker
              </p>
              <p style="margin:8px 0 0;font-size:13px;color:#C7D2FE;">Track loans with clarity</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:32px;">

              <p style="margin:0 0 8px;font-size:18px;font-weight:600;color:#111827;">
                You've been invited to a loan
              </p>
              <p style="margin:0 0 24px;font-size:14px;color:#6B7280;line-height:1.6;">
                <strong style="color:#111827;">${inviterName}</strong> has invited you to track
                <strong style="color:#111827;">${loanTitle}</strong> on Loan Tracker.
              </p>

              <!-- Loan Card -->
              <table width="100%" cellpadding="0" cellspacing="0"
                style="background:#F3F4F6;border-radius:10px;margin-bottom:24px;">
                <tr>
                  <td style="padding:20px 24px;">
                    <p style="margin:0 0 4px;font-size:13px;color:#6B7280;font-weight:500;text-transform:uppercase;letter-spacing:0.5px;">
                      Loan Amount
                    </p>
                    <p style="margin:0 0 16px;font-size:26px;font-weight:700;color:#111827;">
                      ${formattedAmount}
                    </p>
                    <table cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="background:${roleBg};color:${roleColor};font-size:11px;font-weight:700;
                          padding:4px 10px;border-radius:20px;letter-spacing:0.5px;">
                          YOUR ROLE: ${roleLabel.toUpperCase()}
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- CTA -->
              <p style="margin:0 0 20px;font-size:14px;color:#374151;line-height:1.6;">
                Sign in with the same email address to see the loan in your dashboard.
                Your access will be granted automatically.
              </p>

              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="${APP_URL}"
                      style="display:inline-block;background:#6366F1;color:#FFFFFF;text-decoration:none;
                        font-size:15px;font-weight:600;padding:13px 36px;border-radius:8px;">
                      Open Loan Tracker →
                    </a>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:16px 32px 24px;border-top:1px solid #F3F4F6;">
              <p style="margin:0;font-size:12px;color:#9CA3AF;text-align:center;line-height:1.6;">
                You received this because ${inviterName} entered your email address.<br/>
                If you weren't expecting this, you can safely ignore it.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

Deno.serve(async (req) => {
    try {
        const payload = await req.json();
        const record = payload.record;

        // Only process new pending invitations that have an email address
        if (!record?.invite_email || record.status !== 'pending') {
            return new Response('skipped', { status: 200 });
        }

        const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

        // Fetch loan details
        const { data: loan } = await supabase
            .from('loans')
            .select('principal_initial, currency, notes')
            .eq('id', record.loan_id)
            .single();

        if (!loan) {
            return new Response('loan not found', { status: 200 });
        }

        // Fetch inviter's name
        const { data: inviter } = await supabase
            .from('profiles')
            .select('display_name')
            .eq('id', record.invited_by)
            .single();

        const inviterName = inviter?.display_name ?? 'Someone';

        const html = buildEmailHtml({
            inviterName,
            inviteeEmail: record.invite_email,
            role: record.relationship,
            loanNotes: loan.notes,
            loanAmount: loan.principal_initial,
            loanCurrency: loan.currency,
        });

        const roleLabel = ROLE_LABEL[record.relationship] ?? 'a loan';
        const subject = `${inviterName} invited you to track a loan on Loan Tracker`;

        const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${RESEND_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: FROM_EMAIL,
                to: record.invite_email,
                subject,
                html,
            }),
        });

        if (!emailRes.ok) {
            const err = await emailRes.text();
            console.error('Resend error:', err);
            return new Response('email failed', { status: 500 });
        }

        return new Response('sent', { status: 200 });
    } catch (err) {
        console.error('Edge function error:', err);
        return new Response('error', { status: 500 });
    }
});
