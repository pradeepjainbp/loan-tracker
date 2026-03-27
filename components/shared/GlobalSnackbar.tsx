import React from 'react';
import { StyleSheet } from 'react-native';
import { Snackbar } from 'react-native-paper';
import { useUIStore } from '@/stores/uiStore';

export function GlobalSnackbar() {
    const { snackbars, dismissSnackbar } = useUIStore();

    // Get the first snackbar to show
    const currentSnackbar = snackbars[0];

    const getBackgroundColor = (type: string) => {
        switch (type) {
            case 'success': return '#22C55E';
            case 'error': return '#EF4444';
            case 'warning': return '#F59E0B';
            default: return '#6366F1';
        }
    };

    if (!currentSnackbar) return null;

    return (
        <Snackbar
            visible={true}
            onDismiss={() => dismissSnackbar(currentSnackbar.id)}
            duration={currentSnackbar.duration || 3000}
            style={[styles.snackbar, { backgroundColor: getBackgroundColor(currentSnackbar.type) }]}
            action={{
                label: 'Dismiss',
                textColor: '#FFFFFF',
                onPress: () => dismissSnackbar(currentSnackbar.id),
            }}
        >
            {currentSnackbar.message}
        </Snackbar>
    );
}

const styles = StyleSheet.create({
    snackbar: {
        margin: 16,
    },
});
