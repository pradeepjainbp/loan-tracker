/**
 * Invitation Service
 * Handles sending invitations and claiming pending invites
 */

import { supabase } from '@/supabase/client';
import type { LoanParty } from '@/types/domain';
import type { InviteUserInput, UpdatePartyInput } from '@/types/api';

export const invitationService = {
    /**
     * Invite a user to a loan by email
     */
    async inviteUser(input: InviteUserInput): Promise<LoanParty> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        // Check if user is already a party
        const { data: existingByEmail } = await supabase
            .from('loan_parties')
            .select('*')
            .eq('loan_id', input.loan_id)
            .eq('invite_email', input.invite_email)
            .maybeSingle();

        if (existingByEmail) {
            throw new Error('This email has already been invited to this loan');
        }

        // Check if the user exists in profiles
        const { data: existingUser } = await supabase
            .from('profiles')
            .select('id')
            .eq('email', input.invite_email)
            .maybeSingle();

        // Create invitation
        const partyData: Partial<LoanParty> = {
            loan_id: input.loan_id,
            user_id: existingUser?.id || null, // If user exists, link directly
            invite_email: existingUser ? null : input.invite_email, // Only store email if user doesn't exist
            permission: input.permission,
            relationship: input.relationship,
            status: existingUser ? 'active' : 'pending', // Active if user exists, pending if invite
            invited_by: user.id,
        };

        const { data, error } = await supabase
            .from('loan_parties')
            .insert(partyData)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Get pending invitations for current user (by email)
     */
    async getPendingInvitations(): Promise<LoanParty[]> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user?.email) throw new Error('Not authenticated');

        const { data, error } = await supabase
            .from('loan_parties')
            .select(`
                *,
                loan:loans(*)
            `)
            .eq('invite_email', user.email)
            .eq('status', 'pending');

        if (error) throw error;
        return data || [];
    },

    /**
     * Claim a pending invitation
     */
    async claimInvitation(partyId: string): Promise<LoanParty> {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('Not authenticated');

        const { data, error } = await supabase
            .from('loan_parties')
            .update({
                user_id: user.id,
                invite_email: null,
                status: 'active',
            })
            .eq('id', partyId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Reject/decline an invitation
     */
    async declineInvitation(partyId: string): Promise<void> {
        const { error } = await supabase
            .from('loan_parties')
            .delete()
            .eq('id', partyId);

        if (error) throw error;
    },

    /**
     * Update party permission/status
     */
    async updateParty(partyId: string, input: UpdatePartyInput): Promise<LoanParty> {
        const { data, error } = await supabase
            .from('loan_parties')
            .update(input)
            .eq('id', partyId)
            .select()
            .single();

        if (error) throw error;
        return data;
    },

    /**
     * Remove a party from a loan
     */
    async removeParty(partyId: string): Promise<void> {
        const { error } = await supabase
            .from('loan_parties')
            .update({ status: 'revoked' })
            .eq('id', partyId);

        if (error) throw error;
    },

    /**
     * Get all parties for a loan
     */
    async getLoanParties(loanId: string): Promise<LoanParty[]> {
        const { data, error } = await supabase
            .from('loan_parties')
            .select(`
                *,
                user:profiles(id, display_name, avatar_url, email)
            `)
            .eq('loan_id', loanId)
            .order('created_at');

        if (error) throw error;
        return data || [];
    },
};
