import { create } from 'zustand';
import * as WebBrowser from 'expo-web-browser';
import * as AuthSession from 'expo-auth-session';
import { supabase } from '@/supabase/client';
import type { Profile } from '@/types/domain';
import type { AuthState } from '@/types/store';
import type { UpdateProfileInput } from '@/types/api';

// For OAuth redirect
WebBrowser.maybeCompleteAuthSession();

export const useAuthStore = create<AuthState>((set, get) => ({
    session: null,
    profile: null,
    user: null,
    authStatus: 'loading',

    setSession: (session) => {
        set({
            session,
            user: session?.user ?? null,
            authStatus: session ? 'authenticated' : 'unauthenticated',
        });
    },

    setProfile: (profile) => {
        set({ profile });
    },

    updateProfile: async (data: UpdateProfileInput) => {
        const session = get().session;
        if (!session) throw new Error('Not authenticated');

        const { data: updated, error } = await supabase
            .from('profiles')
            .update(data)
            .eq('id', session.user.id)
            .select()
            .single();

        if (error) throw error;
        if (updated) {
            set({ profile: updated });
        }
    },


    signInWithGoogle: async () => {
        try {
            const { data, error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo: typeof window !== 'undefined'
                        ? window.location.origin + '/loans-app/'
                        : AuthSession.makeRedirectUri({ path: 'auth/callback' }),
                },
            });

            if (error) throw error;

            // On web, signInWithOAuth will redirect automatically
            // On mobile, we need to handle the browser session
            if (data.url && typeof window === 'undefined') {
                const redirectUrl = AuthSession.makeRedirectUri({
                    path: 'auth/callback',
                });

                const result = await WebBrowser.openAuthSessionAsync(
                    data.url,
                    redirectUrl
                );

                if (result.type === 'success') {
                    const url = new URL(result.url);
                    const access_token = url.searchParams.get('access_token');
                    const refresh_token = url.searchParams.get('refresh_token');

                    if (access_token && refresh_token) {
                        const { data: sessionData, error: sessionError } =
                            await supabase.auth.setSession({
                                access_token,
                                refresh_token,
                            });

                        if (sessionError) throw sessionError;

                        set({
                            session: sessionData.session,
                            authStatus: 'authenticated',
                        });

                        // Fetch or create profile
                        await get().refreshSession();
                    }
                }
            }
        } catch (error) {
            console.error('Google sign in error:', error);
            throw error;
        }
    },

    signInWithEmail: async (email: string) => {
        try {
            const { error } = await supabase.auth.signInWithOtp({
                email,
                options: {
                    emailRedirectTo: AuthSession.makeRedirectUri({
                        path: 'auth/callback',
                    }),
                },
            });

            if (error) throw error;
            // User will receive magic link email
        } catch (error) {
            console.error('Email sign in error:', error);
            throw error;
        }
    },

    signOut: async () => {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;

            set({
                session: null,
                user: null,
                profile: null,
                authStatus: 'unauthenticated',
            });
        } catch (error) {
            console.error('Sign out error:', error);
            throw error;
        }
    },

    refreshSession: async () => {
        try {
            const { data: { session }, error } = await supabase.auth.getSession();

            if (error) throw error;

            if (session) {
                set({ session, user: session.user, authStatus: 'authenticated' });

                // Fetch profile
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', session.user.id)
                    .single();

                if (profile) {
                    set({ profile });
                } else {
                    // Create profile for new user
                    const newProfile: Partial<Profile> = {
                        id: session.user.id,
                        email: session.user.email!,
                        display_name: session.user.user_metadata?.full_name ||
                            session.user.email!.split('@')[0],
                        avatar_url: session.user.user_metadata?.avatar_url,
                    };

                    const { data: created } = await supabase
                        .from('profiles')
                        .insert(newProfile)
                        .select()
                        .single();

                    if (created) {
                        set({ profile: created });
                    }
                }
            } else {
                set({ session: null, user: null, profile: null, authStatus: 'unauthenticated' });
            }
        } catch (error) {
            console.error('Refresh session error:', error);
            set({ authStatus: 'unauthenticated' });
        }
    },
}));
