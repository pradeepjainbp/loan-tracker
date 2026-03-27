import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { IconButton } from 'react-native-paper';
import { SIZES } from '@/constants/sizes';

export interface BreadcrumbItem {
    label: string;
    path?: string; // If undefined, it's the current page (not clickable)
}

interface BreadcrumbProps {
    items: BreadcrumbItem[];
}

export function Breadcrumb({ items }: BreadcrumbProps) {
    const router = useRouter();

    // Only show on web (breadcrumbs are primarily a web pattern)
    if (Platform.OS !== 'web') {
        return null;
    }

    return (
        <View style={styles.container}>
            <TouchableOpacity onPress={() => router.push('/(tabs)/dashboard')} style={styles.homeButton}>
                <IconButton
                    icon="home"
                    size={18}
                    onPress={() => router.push('/(tabs)/dashboard')}
                    style={styles.homeIcon}
                    iconColor="#3B82F6"
                />
            </TouchableOpacity>
            {items.map((item, index) => {
                const isLast = index === items.length - 1;
                const isClickable = !isLast && item.path;

                return (
                    <View key={index} style={styles.itemContainer}>
                        <Text style={styles.separator}>/</Text>

                        {isClickable ? (
                            <TouchableOpacity
                                onPress={() => item.path && router.push(item.path)}
                                style={styles.link}
                            >
                                <Text style={styles.linkText}>{item.label}</Text>
                            </TouchableOpacity>
                        ) : (
                            <Text style={styles.currentText}>{item.label}</Text>
                        )}
                    </View>
                );
            })}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: SIZES.SPACING_MD,
        paddingVertical: SIZES.SPACING_SM,
        backgroundColor: '#F9FAFB',
        borderBottomWidth: 1,
        borderBottomColor: '#E5E7EB',
    },
    homeButton: {
        marginRight: -8,
    },
    homeIcon: {
        margin: 0,
    },
    itemContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    separator: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#9CA3AF',
        marginHorizontal: SIZES.SPACING_XS,
    },
    link: {
        paddingVertical: 4,
        paddingHorizontal: 6,
        borderRadius: 4,
    },
    linkText: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#3B82F6',
        fontWeight: '500',
    },
    currentText: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#111827',
        fontWeight: '600',
    },
});
