/**
 * Contacts Store
 * Manages contact data with local caching and search
 */

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { googleContactsService, SimplifiedContact } from '@/services/googleContactsService';

const STORAGE_KEY = 'contacts_cache';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

interface ContactsState {
    contacts: SimplifiedContact[];
    recentContacts: SimplifiedContact[];
    loading: boolean;
    error: string | null;
    lastSynced: Date | null;

    // Actions
    fetchContacts: (forceRefresh?: boolean) => Promise<void>;
    searchContacts: (query: string) => SimplifiedContact[];
    addManualContact: (contact: Omit<SimplifiedContact, 'id' | 'source'>) => void;
    addRecentContact: (contact: SimplifiedContact) => void;
    clearCache: () => Promise<void>;
    requestPermission: () => Promise<boolean>;
}

export const useContactsStore = create<ContactsState>((set, get) => ({
    contacts: [],
    recentContacts: [],
    loading: false,
    error: null,
    lastSynced: null,

    /**
     * Fetch contacts from Google or cache
     */
    fetchContacts: async (forceRefresh = false) => {
        const state = get();

        // Check if cache is still valid
        if (!forceRefresh && state.lastSynced) {
            const timeSinceSync = Date.now() - state.lastSynced.getTime();
            if (timeSinceSync < CACHE_DURATION && state.contacts.length > 0) {
                console.log('Using cached contacts');
                return;
            }
        }

        set({ loading: true, error: null });

        try {
            // Try to load from AsyncStorage first
            const cached = await AsyncStorage.getItem(STORAGE_KEY);
            if (cached && !forceRefresh) {
                const { contacts, lastSynced } = JSON.parse(cached);
                const timeSinceSync = Date.now() - new Date(lastSynced).getTime();

                if (timeSinceSync < CACHE_DURATION) {
                    set({
                        contacts,
                        lastSynced: new Date(lastSynced),
                        loading: false
                    });
                    return;
                }
            }

            // Fetch from Google
            const contacts = await googleContactsService.fetchContacts();
            const lastSynced = new Date();

            // Save to AsyncStorage
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
                contacts,
                lastSynced: lastSynced.toISOString(),
            }));

            set({
                contacts,
                lastSynced,
                loading: false,
                error: null,
            });
        } catch (error) {
            console.error('Failed to fetch contacts:', error);
            set({
                loading: false,
                error: error instanceof Error ? error.message : 'Failed to fetch contacts'
            });
        }
    },

    /**
     * Search contacts locally (fast)
     */
    searchContacts: (query: string): SimplifiedContact[] => {
        const state = get();
        if (!query) return state.recentContacts.slice(0, 5);

        const lowerQuery = query.toLowerCase();

        return state.contacts.filter(contact =>
            contact.name.toLowerCase().includes(lowerQuery) ||
            contact.email.toLowerCase().includes(lowerQuery) ||
            (contact.phone && contact.phone.includes(query))
        ).slice(0, 10); // Limit to 10 results
    },

    /**
     * Add a manually entered contact
     */
    addManualContact: (contactData) => {
        const newContact: SimplifiedContact = {
            id: `manual_${Date.now()}`,
            ...contactData,
            source: 'manual',
        };

        set(state => ({
            contacts: [newContact, ...state.contacts],
            recentContacts: [newContact, ...state.recentContacts.filter(c => c.id !== newContact.id)].slice(0, 10),
        }));

        // Save to AsyncStorage
        get().saveToStorage();
    },

    /**
     * Track recently used contacts
     */
    addRecentContact: (contact) => {
        set(state => ({
            recentContacts: [
                contact,
                ...state.recentContacts.filter(c => c.id !== contact.id)
            ].slice(0, 10), // Keep only 10 recent
        }));
    },

    /**
     * Clear all cached data
     */
    clearCache: async () => {
        await AsyncStorage.removeItem(STORAGE_KEY);
        set({
            contacts: [],
            recentContacts: [],
            lastSynced: null,
            error: null,
        });
    },

    /**
     * Request Google Contacts permission
     */
    requestPermission: async () => {
        try {
            const granted = await googleContactsService.requestContactsPermission();
            if (granted) {
                await get().fetchContacts(true);
            }
            return granted;
        } catch (error) {
            console.error('Permission request failed:', error);
            return false;
        }
    },

    /**
     * Helper to save to AsyncStorage
     */
    saveToStorage: async () => {
        const state = get();
        try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
                contacts: state.contacts,
                lastSynced: state.lastSynced?.toISOString(),
            }));
        } catch (error) {
            console.error('Failed to save contacts to storage:', error);
        }
    },
}));
