import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Button } from 'react-native-paper';
import { SIZES } from '@/constants/sizes';

interface ErrorStateProps {
    title?: string;
    message?: string;
    icon?: string;
    onRetry?: () => void;
    retryLabel?: string;
}

export function ErrorState({
    title = 'Something went wrong',
    message = 'We couldn\'t load the data. Please try again.',
    icon = '⚠️',
    onRetry,
    retryLabel = 'Try Again',
}: ErrorStateProps) {
    return (
        <View style={styles.container}>
            <Text style={styles.icon}>{icon}</Text>
            <Text style={styles.title}>{title}</Text>
            <Text style={styles.message}>{message}</Text>
            {onRetry && (
                <Button
                    mode="contained"
                    onPress={onRetry}
                    style={styles.button}
                >
                    {retryLabel}
                </Button>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: SIZES.SPACING_XL,
        minHeight: 300,
    },
    icon: {
        fontSize: 48,
        marginBottom: SIZES.SPACING_MD,
    },
    title: {
        fontSize: SIZES.FONT_SIZE_LG,
        fontWeight: '600',
        color: '#111827',
        marginBottom: SIZES.SPACING_SM,
        textAlign: 'center',
    },
    message: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        textAlign: 'center',
        marginBottom: SIZES.SPACING_LG,
        maxWidth: 280,
    },
    button: {
        backgroundColor: '#6366F1',
    },
});
