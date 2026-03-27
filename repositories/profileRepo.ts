import { supabase } from '@/supabase/client';
import type { Profile } from '@/types/domain';
import type { UpdateProfileInput } from '@/types/api';

export const profileRepo = {
    /**
     * Gets the current user's profile.
     */
    async getCurrent(): Promise<Profile | null> {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) return null;

        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.user.id)
            .single();

        if (error) return null;
        return data;
    },

    /**
     * Gets a profile by ID.
     */
    async getById(id: string): Promise<Profile | null> {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', id)
            .single();

        if (error) return null;
        return data;
    },

    /**
     * Updates the current user's profile.
     */
    async update(input: UpdateProfileInput): Promise<void> {
        const { data: user } = await supabase.auth.getUser();
        if (!user.user) throw new Error('Not authenticated');

        const { error } = await supabase
            .from('profiles')
            .update({
                ...input,
                updated_at: new Date().toISOString(),
            })
            .eq('id', user.user.id);

        if (error) throw error;
    },

    /**
     * Creates a profile for a new user.
     */
    async create(profile: Partial<Profile>): Promise<Profile> {
        const { data, error } = await supabase
            .from('profiles')
            .insert(profile)
            .select()
            .single();

        if (error) throw error;
        if (!data) throw new Error('Failed to create profile');
        return data;
    },
};
