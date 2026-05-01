import { useEffect } from 'react';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PaperProvider, MD3LightTheme, MD3DarkTheme } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { supabase } from '@/supabase/client';
import { useAuthStore } from '@/stores/authStore';
import { useThemeStore } from '@/stores/themeStore';
import { GlobalSnackbar } from '@/components/shared/GlobalSnackbar';
import { loanPartyRepo } from '@/repositories/loanPartyRepo';

export default function RootLayout() {
    const { setSession, refreshSession } = useAuthStore();
    const { isDarkMode } = useThemeStore();

    useEffect(() => {
        // Initialize auth state
        refreshSession();

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            (event, session) => {
                setSession(session);
                if (session) {
                    refreshSession();
                    if (event === 'SIGNED_IN') {
                        loanPartyRepo.claimInvitations().catch(console.error);
                    }
                }
            }
        );

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    // Use dark or light theme based on user preference
    const theme = isDarkMode ? MD3DarkTheme : MD3LightTheme;

    return (
        <GestureHandlerRootView style={styles.container}>
            <SafeAreaProvider>
                <PaperProvider theme={theme}>
                    <Slot />
                    <GlobalSnackbar />
                    <StatusBar style={isDarkMode ? 'light' : 'dark'} />
                </PaperProvider>
            </SafeAreaProvider>
        </GestureHandlerRootView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
});
