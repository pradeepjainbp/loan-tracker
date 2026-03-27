import { create } from 'zustand';
import type { UIState, ThemeMode, SnackbarType, Snackbar } from '@/types/store';

export const useUIStore = create<UIState>((set, get) => ({
    theme: 'system',
    snackbars: [],
    loadingKeys: new Set(),

    showSnackbar: (message: string, type: SnackbarType = 'info', duration = 5000) => {
        const id = `${Date.now()}-${Math.random()}`;
        const snackbar: Snackbar = { id, message, type, duration };

        set((state) => ({
            snackbars: [...state.snackbars, snackbar],
        }));

        // Auto-dismiss
        if (duration > 0) {
            setTimeout(() => {
                get().dismissSnackbar(id);
            }, duration);
        }
    },

    dismissSnackbar: (id: string) => {
        set((state) => ({
            snackbars: state.snackbars.filter((s) => s.id !== id),
        }));
    },

    setLoading: (key: string, loading: boolean) => {
        set((state) => {
            const newKeys = new Set(state.loadingKeys);
            if (loading) {
                newKeys.add(key);
            } else {
                newKeys.delete(key);
            }
            return { loadingKeys: newKeys };
        });
    },

    isLoading: (key: string) => {
        return get().loadingKeys.has(key);
    },

    setTheme: (theme: ThemeMode) => {
        set({ theme });
    },
}));
