import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ROLE_COLORS } from '@/constants/colors';
import { SIZES } from '@/constants/sizes';
import { formatCurrency } from '@/utils/formatting/currency';
import type { UserRole } from '@/types/domain';

interface SummaryCardProps {
    role: UserRole;
    label: string;
    amount?: number;
    currency?: string;
    count?: number;
    onPress?: () => void;
    isActive?: boolean;
}

export function SummaryCard({
    role,
    label,
    amount,
    currency = 'INR',
    count,
    onPress,
    isActive = false,
}: SummaryCardProps) {
    const color = ROLE_COLORS[role];

    const CardContent = (
        <View style={[
            styles.container,
            { borderTopColor: color },
            isActive && { borderWidth: 2, borderColor: color, backgroundColor: color + '10' }
        ]}>
            <View style={styles.header}>
                <View style={[styles.indicator, { backgroundColor: color }]} />
                <Text style={styles.label}>{label}</Text>
                {isActive && <Text style={[styles.activeIndicator, { color }]}> ✓</Text>}
            </View>
            {amount !== undefined && role !== 'observer' && (
                <Text style={styles.amount}>{formatCurrency(amount, currency)}</Text>
            )}
            {count !== undefined && (
                <Text style={styles.count}>
                    {count} {count === 1 ? 'loan' : 'loans'}
                </Text>
            )}
        </View>
    );

    if (onPress) {
        return (
            <TouchableOpacity onPress={onPress} style={{ flex: 1 }} activeOpacity={0.7}>
                {CardContent}
            </TouchableOpacity>
        );
    }

    return CardContent;
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: SIZES.CARD_PADDING,
        borderTopWidth: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: SIZES.SPACING_SM,
    },
    indicator: {
        width: 8,
        height: 8,
        borderRadius: 4,
        marginRight: SIZES.SPACING_XS,
    },
    label: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        fontWeight: '500',
    },
    activeIndicator: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '700',
        marginLeft: 4,
    },
    amount: {
        fontSize: SIZES.FONT_SIZE_XL,
        fontWeight: '700',
        color: '#111827',
        marginBottom: 2,
    },
    count: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#9CA3AF',
    },
});
