import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { ROLE_COLORS } from '@/constants/colors';
import { SIZES } from '@/constants/sizes';
import { formatCurrency } from '@/utils/formatting/currency';
import type { UserRole } from '@/types/domain';

interface LoanCardProps {
    id: string;
    counterpartyName: string;
    role: UserRole;
    amount: number;
    currency: string;
    status: 'active' | 'settled' | 'closed';
    dueText?: string;
    progress?: number;
    onPress: () => void;
}

export function LoanCard({
    counterpartyName,
    role,
    amount,
    currency,
    status,
    dueText,
    progress = 0,
    onPress,
}: LoanCardProps) {
    const roleColor = ROLE_COLORS[role];
    const roleLabel = role === 'lent' ? 'I Lent' : role === 'borrowed' ? 'I Borrowed' : 'Observer';

    return (
        <Pressable
            style={({ pressed }) => [
                styles.container,
                { borderLeftColor: roleColor },
                pressed && styles.pressed,
            ]}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${roleLabel} to ${counterpartyName}, ${formatCurrency(amount, currency)}`}
        >
            <View style={styles.header}>
                <View style={styles.roleContainer}>
                    <View style={[styles.roleBadge, { backgroundColor: roleColor }]}>
                        <Text style={styles.roleText}>{roleLabel}</Text>
                    </View>
                    {status !== 'active' && (
                        <View style={styles.statusBadge}>
                            <Text style={styles.statusText}>
                                {status === 'settled' ? 'Settled' : 'Closed'}
                            </Text>
                        </View>
                    )}
                </View>
                <Text style={styles.amount} numberOfLines={1}>
                    {formatCurrency(amount, currency)}
                </Text>
            </View>

            <View style={styles.body}>
                <Text style={styles.counterparty} numberOfLines={1}>
                    {counterpartyName}
                </Text>
                {dueText && (
                    <Text style={styles.dueText} numberOfLines={1}>
                        {dueText}
                    </Text>
                )}
            </View>

            {status === 'active' && progress > 0 && (
                <View style={styles.progressContainer}>
                    <View style={styles.progressBackground}>
                        <View
                            style={[
                                styles.progressBar,
                                { width: `${Math.min(progress, 100)}%`, backgroundColor: roleColor },
                            ]}
                        />
                    </View>
                    <Text style={styles.progressText}>{progress}% repaid</Text>
                </View>
            )}
        </Pressable>
    );
}

const styles = StyleSheet.create({
    container: {
        backgroundColor: '#FFFFFF',
        borderRadius: 12,
        padding: SIZES.CARD_PADDING,
        marginBottom: SIZES.SPACING_MD,
        borderLeftWidth: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
        elevation: 2,
    },
    pressed: {
        opacity: 0.9,
        transform: [{ scale: 0.99 }],
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: SIZES.SPACING_SM,
    },
    roleContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SIZES.SPACING_XS,
    },
    roleBadge: {
        paddingHorizontal: SIZES.SPACING_SM,
        paddingVertical: 4,
        borderRadius: 4,
    },
    roleText: {
        color: '#FFFFFF',
        fontSize: SIZES.FONT_SIZE_XS,
        fontWeight: '600',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
    },
    statusBadge: {
        backgroundColor: '#F3F4F6',
        paddingHorizontal: SIZES.SPACING_SM,
        paddingVertical: 4,
        borderRadius: 4,
    },
    statusText: {
        color: '#6B7280',
        fontSize: SIZES.FONT_SIZE_XS,
        fontWeight: '500',
    },
    amount: {
        fontSize: SIZES.FONT_SIZE_LG,
        fontWeight: '700',
        color: '#111827',
    },
    body: {
        marginBottom: SIZES.SPACING_SM,
    },
    counterparty: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '600',
        color: '#374151',
        marginBottom: 2,
    },
    dueText: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
    },
    progressContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: SIZES.SPACING_SM,
    },
    progressBackground: {
        flex: 1,
        height: 6,
        backgroundColor: '#E5E7EB',
        borderRadius: 3,
        overflow: 'hidden',
    },
    progressBar: {
        height: '100%',
        borderRadius: 3,
    },
    progressText: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#9CA3AF',
        minWidth: 70,
        textAlign: 'right',
    },
});
