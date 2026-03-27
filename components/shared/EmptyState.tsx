import React from 'react';
import { View, Text, StyleSheet, Animated } from 'react-native';
import { Button } from 'react-native-paper';
import { SIZES } from '@/constants/sizes';

interface EmptyStateProps {
    icon?: string;
    title: string;
    message: string;
    actionLabel?: string;
    onAction?: () => void;
    variant?: 'default' | 'compact';
}

export function EmptyState({
    icon = '📋',
    title,
    message,
    actionLabel,
    onAction,
    variant = 'default',
}: EmptyStateProps) {
    const scaleAnim = React.useRef(new Animated.Value(0.8)).current;
    const opacityAnim = React.useRef(new Animated.Value(0)).current;

    React.useEffect(() => {
        Animated.parallel([
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 50,
                friction: 7,
                useNativeDriver: true,
            }),
            Animated.timing(opacityAnim, {
                toValue: 1,
                duration: 300,
                useNativeDriver: true,
            }),
        ]).start();
    }, [scaleAnim, opacityAnim]);

    const isCompact = variant === 'compact';

    return (
        <Animated.View
            style={[
                styles.container,
                isCompact && styles.containerCompact,
                { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
            ]}
        >
            <View style={[styles.iconContainer, isCompact && styles.iconContainerCompact]}>
                <Text style={[styles.icon, isCompact && styles.iconCompact]}>{icon}</Text>
            </View>
            <Text style={[styles.title, isCompact && styles.titleCompact]}>{title}</Text>
            <Text style={[styles.message, isCompact && styles.messageCompact]}>{message}</Text>
            {actionLabel && onAction && (
                <Button
                    mode="contained"
                    onPress={onAction}
                    style={styles.button}
                    contentStyle={styles.buttonContent}
                >
                    {actionLabel}
                </Button>
            )}
        </Animated.View>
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
    containerCompact: {
        minHeight: 200,
        padding: SIZES.SPACING_LG,
    },
    iconContainer: {
        width: 100,
        height: 100,
        borderRadius: 50,
        backgroundColor: '#EEF2FF',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: SIZES.SPACING_LG,
        shadowColor: '#6366F1',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 4,
    },
    iconContainerCompact: {
        width: 70,
        height: 70,
        borderRadius: 35,
    },
    icon: {
        fontSize: 48,
    },
    iconCompact: {
        fontSize: 32,
    },
    title: {
        fontSize: SIZES.FONT_SIZE_XL,
        fontWeight: '700',
        color: '#111827',
        marginBottom: SIZES.SPACING_SM,
        textAlign: 'center',
    },
    titleCompact: {
        fontSize: SIZES.FONT_SIZE_LG,
    },
    message: {
        fontSize: SIZES.FONT_SIZE_MD,
        color: '#6B7280',
        textAlign: 'center',
        lineHeight: 24,
        marginBottom: SIZES.SPACING_LG,
        maxWidth: 300,
    },
    messageCompact: {
        fontSize: SIZES.FONT_SIZE_SM,
        lineHeight: 20,
        maxWidth: 250,
    },
    button: {
        marginTop: SIZES.SPACING_SM,
        backgroundColor: '#6366F1',
        borderRadius: 12,
    },
    buttonContent: {
        paddingHorizontal: SIZES.SPACING_XL,
        paddingVertical: SIZES.SPACING_XS,
    },
});

