/**
 * ContactAutocomplete Component
 * Autocomplete input with Google Contacts suggestions
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { TextInput, Avatar, Divider, ActivityIndicator, Button as PaperButton } from 'react-native-paper';
import { useContactsStore } from '@/stores/contactsStore';
import { googleContactsService, useGoogleAuth } from '@/services/googleContactsService';
import type { SimplifiedContact } from '@/services/googleContactsService';
import { SIZES } from '@/constants/sizes';

interface ContactAutocompleteProps {
    label: string;
    value: string;
    onSelect: (contact: SimplifiedContact) => void;
    onChangeText: (text: string) => void;
    placeholder?: string;
    error?: string;
    keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
    autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
}

export function ContactAutocomplete({
    label,
    value,
    onSelect,
    onChangeText,
    placeholder,
    error,
    keyboardType = 'default',
    autoCapitalize = 'words',
}: ContactAutocompleteProps) {
    const [focused, setFocused] = useState(false);
    const [suggestions, setSuggestions] = useState<SimplifiedContact[]>([]);
    const { searchContacts, loading, fetchContacts, error: storeError } = useContactsStore();
    const { request, response, promptAsync } = useGoogleAuth();

    // Handle Google Auth Response seamlessly
    useEffect(() => {
        if (response?.type === 'success') {
            const { authentication } = response;
            if (authentication?.accessToken) {
                googleContactsService.setAccessToken(authentication.accessToken)
                    .then(() => fetchContacts(true));
            }
        }
    }, [response]);

    // Debounced search
    useEffect(() => {
        if (!value || value.length < 2) {
            setSuggestions([]);
            return;
        }

        const timer = setTimeout(() => {
            const results = searchContacts(value);
            setSuggestions(results);
        }, 300); // 300ms debounce

        return () => clearTimeout(timer);
    }, [value, searchContacts]);

    // Load contacts on mount
    useEffect(() => {
        fetchContacts();
    }, []);

    const handleSelectContact = useCallback((contact: SimplifiedContact) => {
        onSelect(contact);
        setSuggestions([]);
        setFocused(false);
    }, [onSelect]);

    const showSuggestions = focused && suggestions.length > 0;

    return (
        <View style={styles.container}>
            <TextInput
                label={label}
                value={value}
                onChangeText={onChangeText}
                placeholder={placeholder}
                mode="outlined"
                error={!!error}
                keyboardType={keyboardType}
                autoCapitalize={autoCapitalize}
                onFocus={() => setFocused(true)}
                onBlur={() => {
                    // Delay blur to allow click on suggestions
                    setTimeout(() => setFocused(false), 200);
                }}
                right={loading ? <TextInput.Icon icon={() => <ActivityIndicator size="small" />} /> : undefined}
            />

            {error && <Text style={styles.errorText}>{error}</Text>}
            {storeError?.includes('access token') && focused && (
                <View style={[styles.suggestionsContainer, { padding: 16, alignItems: 'center' }]}>
                    <Text style={{ textAlign: 'center', marginBottom: 8, color: '#6B7280' }}>
                        Connect Google to sync contacts
                    </Text>
                    <PaperButton
                        mode="contained"
                        onPress={() => promptAsync()}
                        disabled={!request}
                        icon="google"
                        buttonColor="#4285F4"
                    >
                        Connect Google Contacts
                    </PaperButton>
                </View>
            )}

            {showSuggestions && !storeError && (
                <View style={styles.suggestionsContainer}>
                    <FlatList
                        data={suggestions}
                        keyExtractor={(item) => item.id}
                        renderItem={({ item }) => (
                            <TouchableOpacity
                                style={styles.suggestionItem}
                                onPress={() => handleSelectContact(item)}
                            >
                                <Avatar.Text
                                    size={40}
                                    label={item.name.substring(0, 2).toUpperCase()}
                                    style={styles.avatar}
                                />
                                <View style={styles.contactInfo}>
                                    <Text style={styles.contactName}>{item.name}</Text>
                                    <Text style={styles.contactEmail}>{item.email}</Text>
                                    {item.phone && (
                                        <Text style={styles.contactPhone}>{item.phone}</Text>
                                    )}
                                </View>
                                {item.source === 'google' && (
                                    <Text style={styles.sourceTag}>Google</Text>
                                )}
                            </TouchableOpacity>
                        )}
                        ItemSeparatorComponent={() => <Divider />}
                        style={styles.suggestionsList}
                        keyboardShouldPersistTaps="handled"
                    />

                    {/* Manual entry option */}
                    <Divider />
                    <TouchableOpacity
                        style={styles.manualEntry}
                        onPress={() => {
                            setSuggestions([]);
                            setFocused(false);
                        }}
                    >
                        <Text style={styles.manualEntryText}>
                            ➕ Use "{value}" (manual entry)
                        </Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginBottom: SIZES.SPACING_MD,
        zIndex: 9999,
        position: 'relative',
    },
    errorText: {
        color: '#DC2626',
        fontSize: SIZES.FONT_SIZE_XS,
        marginTop: 4,
        marginLeft: 12,
    },
    suggestionsContainer: {
        position: 'absolute',
        top: 60,
        left: 0,
        right: 0,
        backgroundColor: '#FFFFFF',
        borderRadius: 8,
        maxHeight: 300,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
        elevation: 999,
        zIndex: 99999,
    },
    suggestionsList: {
        maxHeight: 250,
    },
    suggestionItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: SIZES.SPACING_MD,
        backgroundColor: '#FFFFFF',
    },
    avatar: {
        backgroundColor: '#3B82F6',
        marginRight: SIZES.SPACING_MD,
    },
    contactInfo: {
        flex: 1,
    },
    contactName: {
        fontSize: SIZES.FONT_SIZE_MD,
        fontWeight: '600',
        color: '#111827',
        marginBottom: 2,
    },
    contactEmail: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#6B7280',
        marginBottom: 2,
    },
    contactPhone: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#9CA3AF',
    },
    sourceTag: {
        fontSize: SIZES.FONT_SIZE_XS,
        color: '#3B82F6',
        backgroundColor: '#EFF6FF',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
    },
    manualEntry: {
        padding: SIZES.SPACING_MD,
        backgroundColor: '#F9FAFB',
    },
    manualEntryText: {
        fontSize: SIZES.FONT_SIZE_SM,
        color: '#3B82F6',
        fontWeight: '500',
    },
});
