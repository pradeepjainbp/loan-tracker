import React from 'react';
import { View, StyleSheet, Animated, Easing } from 'react-native';
import { SIZES } from '@/constants/sizes';

interface SkeletonProps {
    width?: number | string;
    height?: number;
    borderRadius?: number;
    style?: object;
}

export function Skeleton({
    width = '100%',
    height = 20,
    borderRadius = 4,
    style,
}: SkeletonProps) {
    const animatedValue = React.useRef(new Animated.Value(0)).current;

    React.useEffect(() => {
        const animation = Animated.loop(
            Animated.sequence([
                Animated.timing(animatedValue, {
                    toValue: 1,
                    duration: 1000,
                    easing: Easing.ease,
                    useNativeDriver: true,
                }),
                Animated.timing(animatedValue, {
                    toValue: 0,
                    duration: 1000,
                    easing: Easing.ease,
                    useNativeDriver: true,
                }),
            ])
        );
        animation.start();
        return () => animation.stop();
    }, [animatedValue]);

    const opacity = animatedValue.interpolate({
        inputRange: [0, 1],
        outputRange: [0.3, 0.7],
    });

    return (
        <Animated.View
            style={[
                styles.skeleton,
                {
                    width,
                    height,
                    borderRadius,
                    opacity,
                },
                style,
            ]}
        />
    );
}

export function SkeletonCard() {
    return (
        <View style={styles.card}>
            <View style={styles.cardHeader}>
                <Skeleton width={60} height={24} borderRadius={12} />
                <Skeleton width={80} height={16} />
            </View>
            <Skeleton width="70%" height={24} style={styles.mb8} />
            <Skeleton width="40%" height={32} style={styles.mb8} />
            <View style={styles.cardFooter}>
                <Skeleton width={100} height={16} />
                <Skeleton width={80} height={16} />
            </View>
        </View>
    );
}

export function SkeletonList({ count = 3 }: { count?: number }) {
    return (
        <View style={styles.list}>
            {Array.from({ length: count }).map((_, index) => (
                <SkeletonCard key={index} />
            ))}
        </View>
    );
}

export function SkeletonSummaryCards() {
    return (
        <View style={styles.summaryRow}>
            <View style={styles.summaryCard}>
                <Skeleton width={80} height={16} style={styles.mb8} />
                <Skeleton width="100%" height={32} />
            </View>
            <View style={styles.summaryCard}>
                <Skeleton width={80} height={16} style={styles.mb8} />
                <Skeleton width="100%" height={32} />
            </View>
        </View>
    );
}

// Alias for backwards compatibility
export const LoanCardSkeleton = SkeletonCard;

const styles = StyleSheet.create({
    skeleton: {
        backgroundColor: '#E5E7EB',
    },
    card: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: SIZES.SPACING_LG,
        marginBottom: SIZES.SPACING_MD,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: SIZES.SPACING_MD,
    },
    cardFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    mb8: {
        marginBottom: 8,
    },
    list: {
        paddingHorizontal: SIZES.SPACING_LG,
    },
    summaryRow: {
        flexDirection: 'row',
        paddingHorizontal: SIZES.SPACING_LG,
        gap: SIZES.SPACING_MD,
        marginBottom: SIZES.SPACING_LG,
    },
    summaryCard: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: SIZES.SPACING_LG,
        elevation: 2,
    },
});
