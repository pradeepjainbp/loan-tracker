import { supabase } from '@/supabase/client';
import type { LoanParty } from '@/types/domain';
import type { InviteUserInput, UpdatePartyInput } from '@/types/api';

export const loanPartyRepo = {
    /**
     * Fetches all parties for a loan.
     */
    async getByLoanId(loanId: string): Promise<LoanParty[]> {
        const { data, error } = await supabase
            .from('loan_parties')
            .select('*')
            .eq('loan_id', loanId)
            .order('created_at', { ascending: true });

        if (error) throw error;
        return data || [];
    },

    /**
     * Gets the current user's party record for a loan.
     */
    async getCurrentUserParty(loanId: string): Promise<LoanParty | null> {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) return null;

        const { data, error } = await supabase
            .from('loan_parties')
            .select('*')
            .eq('loan_id', loanId)
            .eq('user_id', user.user.id)
            .eq('status', 'active')
            .single();

        if (error) return null;
        return data;
    },

    /**
     * Invites a user to a loan.
     */
    async invite(input: InviteUserInput): Promise<LoanParty> {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) throw new Error('Not authenticated');

        // Check if already invited
        const { data: existing } = await supabase
            .from('loan_parties')
            .select('*')
            .eq('loan_id', input.loan_id)
            .eq('invite_email', input.invite_email.toLowerCase())
            .single();

        if (existing) {
            throw new Error('This email has already been invited');
        }

        const { data, error } = await supabase
            .from('loan_parties')
            .insert({
                loan_id: input.loan_id,
                invite_email: input.invite_email.toLowerCase(),
                permission: input.permission,
                relationship: input.relationship,
                status: 'pending',
                invited_by: user.user.id,
            })
            .select()
            .single();

        if (error) throw error;
        if (!data) throw new Error('Failed to create invitation');
        return data;
    },

    /**
     * Updates a party's permission or status.
     */
    async update(id: string, input: UpdatePartyInput): Promise<void> {
        const { error } = await supabase
            .from('loan_parties')
            .update({
                ...input,
                updated_at: new Date().toISOString(),
            })
            .eq('id', id);

        if (error) throw error;
    },

    /**
     * Revokes access (sets status to 'revoked').
     */
    async revoke(id: string): Promise<void> {
        await this.update(id, { status: 'revoked' });
    },

    /**
     * Claims pending invitations for the current user.
     * Called after sign-in/sign-up.
     */
    async claimInvitations(): Promise<number> {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user?.email) return 0;

        const email = user.user.email.toLowerCase();

        // Find pending invitations
        const { data: pending, error: fetchError } = await supabase
            .from('loan_parties')
            .select('*')
            .eq('invite_email', email)
            .eq('status', 'pending');

        if (fetchError || !pending) return 0;

        // Claim each invitation
        let claimed = 0;
        for (const invite of pending) {
            const { error: updateError } = await supabase
                .from('loan_parties')
                .update({
                    user_id: user.user.id,
                    invite_email: null,
                    status: 'active',
                    updated_at: new Date().toISOString(),
                })
                .eq('id', invite.id);

            if (!updateError) claimed++;
        }

        return claimed;
    },
};
