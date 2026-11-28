import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useColorScheme } from 'react-native';
import {
  mapFirebaseAuthError,
  registerWithEmail,
  sendResetPassword,
  signInWithEmail,
  signInWithGoogleIdToken,
  signOutFirebase,
  subscribeFirebaseAuth,
} from '@/services/firebase/authService';
import { isFirebaseConfigured } from '@/services/firebase/config';
import {
  subscribeFirestoreTickets,
  syncWithFirestore,
} from '@/services/firebase/firestoreSyncService';
import { weighingRepository } from '@/services/local/sqliteRepository';
import {
  DarkThemeColors,
  LightThemeColors,
  type AppThemeColors,
} from '@/theme/colors';
import type {
  CloudUserProfile,
  CreateTicketInput,
  SyncState,
  TicketWithEntries,
  WeighEntry,
  WeighingTicket,
} from '@/types/weighing';
import { generateId } from '@/utils/id';
import { SoundFeedback } from '@/utils/soundFeedback';

const PREF_AUTO_SYNC = 'candanang_auto_sync_v1';
const PREF_LAST_SYNC = 'candanang_last_sync_v1';
const PREF_SOUND_ENABLED = 'candanang_sound_enabled_v1';

interface WeighingContextValue {
  colors: AppThemeColors;
  isDark: boolean;
  isLoading: boolean;
  tickets: TicketWithEntries[];
  filteredTickets: TicketWithEntries[];
  selectedFilter: string;
  searchQuery: string;
  isSoundEnabled: boolean;
  currentNumpadInput: string;
  currentUser: CloudUserProfile | null;
  syncState: SyncState;
  isFirebaseReady: boolean;
  setSelectedFilter: (filter: string) => void;
  setSearchQuery: (query: string) => void;
  toggleSound: () => void;
  setAutoSync: (enabled: boolean) => Promise<void>;
  resetSyncState: () => void;
  getTicketById: (id: string) => TicketWithEntries | undefined;
  createTicket: (input: CreateTicketInput) => Promise<string>;
  updateTicketConfig: (
    ticketId: string,
    updates: {
      unitPrice: number;
      tarePerBag: number;
      moisturePercent?: number;
      depositAmount?: number;
      laborCost?: number;
      bonusAmount?: number;
    }
  ) => Promise<void>;
  deleteTicket: (ticketId: string) => Promise<void>;
  deleteAllTicketsPermanently: () => Promise<void>;
  togglePaidStatus: (ticketId: string) => Promise<void>;
  onDigitClick: (digit: string) => void;
  onDotClick: () => void;
  onBackspaceClick: () => void;
  onClearClick: () => void;
  clearNumpadSilent: () => void;
  onQuickAddWeight: (ticketId: string, weight: number) => Promise<void>;
  onSaveBag: (ticketId: string) => Promise<boolean>;
  onUndoLastBag: (ticketId: string) => Promise<void>;
  onEditEntry: (entry: WeighEntry, newWeight: number) => Promise<void>;
  onDeleteEntry: (entry: WeighEntry) => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<boolean>;
  registerEmail: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<boolean>;
  signInGoogleToken: (idToken: string) => Promise<boolean>;
  sendPasswordReset: (email: string) => Promise<boolean>;
  signOutCloud: () => Promise<void>;
  performCloudSync: () => Promise<boolean>;
  restoreFromCloud: () => Promise<boolean>;
}

const WeighingContext = createContext<WeighingContextValue | null>(null);

export function WeighingProvider({ children }: { children: React.ReactNode }) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = isDark ? DarkThemeColors : LightThemeColors;

  const [isLoading, setIsLoading] = useState(true);
  const [tickets, setTickets] = useState<TicketWithEntries[]>([]);
  const [selectedFilter, setSelectedFilter] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSoundEnabled, setIsSoundEnabled] = useState(true);
  const [currentNumpadInput, setCurrentNumpadInput] = useState('');
  const [currentUser, setCurrentUser] = useState<CloudUserProfile | null>(null);
  const [syncState, setSyncState] = useState<SyncState>({ status: 'idle' });

  const isSyncingRef = useRef(false);
  const autoSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentUserRef = useRef<CloudUserProfile | null>(null);

  useEffect(() => {
    currentUserRef.current = currentUser;
  }, [currentUser]);

  const refreshTickets = useCallback(async () => {
    const list = await weighingRepository.getAllTicketsWithEntries(false);
    setTickets(list);
  }, []);

  const runCloudSync = useCallback(
    async (user: CloudUserProfile, silent = false): Promise<boolean> => {
      if (isSyncingRef.current) return false;
      isSyncingRef.current = true;

      if (!silent) {
        setSyncState({
          status: 'syncing',
          message: 'Đang kết nối Firebase Cloud Firestore...',
          progress: 0.1,
        });
      }

      try {
        const report = await syncWithFirestore(
          user,
          weighingRepository,
          (message, progress) => {
            if (!silent) {
              setSyncState({ status: 'syncing', message, progress });
            }
          }
        );

        await AsyncStorage.setItem(PREF_LAST_SYNC, String(report.syncTimestamp));
        setCurrentUser((prev) =>
          prev ? { ...prev, lastSyncTime: report.syncTimestamp } : prev
        );
        await refreshTickets();

        const parts: string[] = [];
        if (report.pushedCount > 0) parts.push(`đẩy ${report.pushedCount} phiếu`);
        if (report.pulledCount > 0) parts.push(`tải ${report.pulledCount} phiếu`);
        if (report.deletedCount > 0) parts.push(`xóa ${report.deletedCount} phiếu`);

        const summary =
          parts.length > 0
            ? `Đồng bộ Firestore thành công (${parts.join(', ')}).`
            : 'Dữ liệu trên máy và Firestore đã đồng bộ hoàn toàn.';

        setSyncState({
          status: 'success',
          message: summary,
          timestamp: report.syncTimestamp,
        });
        return true;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Lỗi đồng bộ Firestore';
        if (!silent) {
          setSyncState({ status: 'error', errorMessage });
        }
        return false;
      } finally {
        isSyncingRef.current = false;
      }
    },
    [refreshTickets]
  );

  const scheduleAutoSync = useCallback(() => {
    const user = currentUserRef.current;
    if (!user || !user.autoSync || !isFirebaseConfigured()) return;

    if (autoSyncTimerRef.current) {
      clearTimeout(autoSyncTimerRef.current);
    }
    autoSyncTimerRef.current = setTimeout(() => {
      const latest = currentUserRef.current;
      if (latest && latest.autoSync) {
        void runCloudSync(latest, true);
      }
    }, 1500);
  }, [runCloudSync]);

  // Bootstrap SQLite & local settings
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const savedSound = await AsyncStorage.getItem(PREF_SOUND_ENABLED);
        if (active && savedSound !== null) {
          setIsSoundEnabled(savedSound === 'true');
        }
        await weighingRepository.seedInitialDataIfEmpty();
        await refreshTickets();
      } finally {
        if (active) setIsLoading(false);
      }
    })();

    return () => {
      active = false;
      if (autoSyncTimerRef.current) {
        clearTimeout(autoSyncTimerRef.current);
      }
    };
  }, [refreshTickets]);

  // Firebase Auth state & realtime Firestore listener
  useEffect(() => {
    let unsubSnapshot: (() => void) | null = null;

    const unsubAuth = subscribeFirebaseAuth(async (profile) => {
      if (unsubSnapshot) {
        unsubSnapshot();
        unsubSnapshot = null;
      }

      if (!profile) {
        setCurrentUser(null);
        return;
      }

      const [savedAuto, savedLastSync] = await Promise.all([
        AsyncStorage.getItem(PREF_AUTO_SYNC),
        AsyncStorage.getItem(PREF_LAST_SYNC),
      ]);
      const autoSync = savedAuto !== null ? savedAuto === 'true' : true;
      const lastSyncTime = savedLastSync ? Number(savedLastSync) || 0 : 0;

      const hydrated: CloudUserProfile = {
        ...profile,
        autoSync,
        lastSyncTime,
      };
      setCurrentUser(hydrated);

      if (autoSync) {
        void runCloudSync(hydrated, true);
      }

      unsubSnapshot = subscribeFirestoreTickets(profile.uid, () => {
        const latest = currentUserRef.current;
        if (latest?.autoSync && !isSyncingRef.current) {
          void runCloudSync(latest, true);
        }
      });
    });

    return () => {
      unsubAuth();
      if (unsubSnapshot) unsubSnapshot();
    };
  }, [runCloudSync]);

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tickets.filter((item) => {
      const matchFilter =
        selectedFilter === 'Tất cả' ||
        item.ticket.commodityType.toLowerCase() === selectedFilter.toLowerCase();
      const matchQuery =
        q.length === 0 ||
        item.ticket.title.toLowerCase().includes(q) ||
        item.ticket.customerName.toLowerCase().includes(q) ||
        item.ticket.customerPhone.toLowerCase().includes(q) ||
        item.ticket.variety.toLowerCase().includes(q);
      return matchFilter && matchQuery;
    });
  }, [tickets, selectedFilter, searchQuery]);

  const toggleSound = useCallback(() => {
    setIsSoundEnabled((prev) => {
      const next = !prev;
      void AsyncStorage.setItem(PREF_SOUND_ENABLED, String(next));
      return next;
    });
  }, []);

  const setAutoSync = useCallback(async (enabled: boolean) => {
    await AsyncStorage.setItem(PREF_AUTO_SYNC, String(enabled));
    setCurrentUser((prev) => (prev ? { ...prev, autoSync: enabled } : prev));
  }, []);

  const resetSyncState = useCallback(() => {
    setSyncState({ status: 'idle' });
  }, []);

  const getTicketById = useCallback(
    (id: string) => tickets.find((item) => item.ticket.id === id),
    [tickets]
  );

  const createTicket = useCallback(
    async (input: CreateTicketInput): Promise<string> => {
      const now = Date.now();
      const id = generateId('tkt');
      const ticket: WeighingTicket = {
        id,
        userId: currentUserRef.current?.uid ?? null,
        title: input.title,
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        address: input.address,
        commodityType: input.commodityCategory.displayName,
        variety: input.variety,
        unitPrice: input.unitPrice,
        tarePerBag: input.tarePerBag,
        moisturePercent: input.moisturePercent,
        depositAmount: input.depositAmount,
        laborCost: input.laborCost,
        bonusAmount: input.bonusAmount,
        note: input.note,
        createdAt: now,
        updatedAt: now,
        isPaid: false,
        isSynced: false,
        cloudSyncTimestamp: 0,
        isDeleted: false,
      };
      await weighingRepository.insertTicket(ticket);
      await refreshTickets();
      setCurrentNumpadInput('');
      scheduleAutoSync();
      return id;
    },
    [refreshTickets, scheduleAutoSync]
  );

  const updateTicketConfig = useCallback(
    async (
      ticketId: string,
      updates: {
        unitPrice: number;
        tarePerBag: number;
        moisturePercent?: number;
        depositAmount?: number;
        laborCost?: number;
        bonusAmount?: number;
      }
    ) => {
      const existing = await weighingRepository.getTicketOnce(ticketId);
      if (!existing) return;
      await weighingRepository.updateTicket({
        ...existing.ticket,
        unitPrice: updates.unitPrice,
        tarePerBag: updates.tarePerBag,
        moisturePercent:
          updates.moisturePercent ?? existing.ticket.moisturePercent,
        depositAmount: updates.depositAmount ?? existing.ticket.depositAmount,
        laborCost: updates.laborCost ?? existing.ticket.laborCost,
        bonusAmount: updates.bonusAmount ?? existing.ticket.bonusAmount,
        updatedAt: Date.now(),
        isSynced: false,
      });
      await refreshTickets();
      scheduleAutoSync();
    },
    [refreshTickets, scheduleAutoSync]
  );

  const deleteTicket = useCallback(
    async (ticketId: string) => {
      await weighingRepository.softDeleteTicket(ticketId);
      await refreshTickets();
      scheduleAutoSync();
    },
    [refreshTickets, scheduleAutoSync]
  );

  const deleteAllTicketsPermanently = useCallback(async () => {
    setCurrentNumpadInput('');
    await weighingRepository.deleteAllTicketsPermanently();
    await refreshTickets();
    scheduleAutoSync();
  }, [refreshTickets, scheduleAutoSync]);

  const togglePaidStatus = useCallback(
    async (ticketId: string) => {
      const existing = await weighingRepository.getTicketOnce(ticketId);
      if (!existing) return;
      await weighingRepository.togglePaidStatus(ticketId, !existing.ticket.isPaid);
      await refreshTickets();
      scheduleAutoSync();
    },
    [refreshTickets, scheduleAutoSync]
  );

  const onDigitClick = useCallback(
    (digit: string) => {
      SoundFeedback.playKeyBeep(isSoundEnabled);
      setCurrentNumpadInput((prev) => (prev.length < 7 ? prev + digit : prev));
    },
    [isSoundEnabled]
  );

  const onDotClick = useCallback(() => {
    SoundFeedback.playKeyBeep(isSoundEnabled);
    setCurrentNumpadInput((prev) => {
      if (prev.includes('.')) return prev;
      if (prev.length === 0) return '0.';
      return `${prev}.`;
    });
  }, [isSoundEnabled]);

  const onBackspaceClick = useCallback(() => {
    SoundFeedback.playKeyBeep(isSoundEnabled);
    setCurrentNumpadInput((prev) => prev.slice(0, -1));
  }, [isSoundEnabled]);

  const onClearClick = useCallback(() => {
    SoundFeedback.playKeyBeep(isSoundEnabled);
    setCurrentNumpadInput('');
  }, [isSoundEnabled]);

  const clearNumpadSilent = useCallback(() => {
    setCurrentNumpadInput('');
  }, []);

  const onQuickAddWeight = useCallback(
    async (ticketId: string, weight: number) => {
      if (weight <= 0) return;
      await weighingRepository.addWeighEntry(ticketId, weight);
      SoundFeedback.playSaveBeep(isSoundEnabled);
      await refreshTickets();
      scheduleAutoSync();
    },
    [isSoundEnabled, refreshTickets, scheduleAutoSync]
  );

  const onSaveBag = useCallback(
    async (ticketId: string): Promise<boolean> => {
      const weight = Number.parseFloat(currentNumpadInput);
      if (!Number.isFinite(weight) || weight <= 0) {
        SoundFeedback.playErrorBeep(isSoundEnabled);
        return false;
      }
      await weighingRepository.addWeighEntry(ticketId, weight);
      setCurrentNumpadInput('');
      SoundFeedback.playSaveBeep(isSoundEnabled);
      await refreshTickets();
      scheduleAutoSync();
      return true;
    },
    [currentNumpadInput, isSoundEnabled, refreshTickets, scheduleAutoSync]
  );

  const onUndoLastBag = useCallback(
    async (ticketId: string) => {
      const undone = await weighingRepository.undoLastEntry(ticketId);
      if (undone) {
        SoundFeedback.playSaveBeep(isSoundEnabled);
        await refreshTickets();
        scheduleAutoSync();
      } else {
        SoundFeedback.playErrorBeep(isSoundEnabled);
      }
    },
    [isSoundEnabled, refreshTickets, scheduleAutoSync]
  );

  const onEditEntry = useCallback(
    async (entry: WeighEntry, newWeight: number) => {
      if (!Number.isFinite(newWeight) || newWeight <= 0) {
        SoundFeedback.playErrorBeep(isSoundEnabled);
        return;
      }
      await weighingRepository.updateEntry({ ...entry, weight: newWeight });
      SoundFeedback.playSaveBeep(isSoundEnabled);
      await refreshTickets();
      scheduleAutoSync();
    },
    [isSoundEnabled, refreshTickets, scheduleAutoSync]
  );

  const onDeleteEntry = useCallback(
    async (entry: WeighEntry) => {
      await weighingRepository.deleteEntry(entry);
      SoundFeedback.playSaveBeep(isSoundEnabled);
      await refreshTickets();
      scheduleAutoSync();
    },
    [isSoundEnabled, refreshTickets, scheduleAutoSync]
  );

  const signInEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setSyncState({
        status: 'syncing',
        message: 'Đang đăng nhập Firebase Auth...',
        progress: 0.25,
      });
      try {
        const profile = await signInWithEmail(email, password);
        setCurrentUser(profile);
        await runCloudSync(profile, false);
        return true;
      } catch (err) {
        setSyncState({
          status: 'error',
          errorMessage: mapFirebaseAuthError(err),
        });
        return false;
      }
    },
    [runCloudSync]
  );

  const registerEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName: string
    ): Promise<boolean> => {
      setSyncState({
        status: 'syncing',
        message: 'Đang đăng ký tài khoản Firebase...',
        progress: 0.25,
      });
      try {
        const profile = await registerWithEmail(email, password, displayName);
        setCurrentUser(profile);
        await runCloudSync(profile, false);
        return true;
      } catch (err) {
        setSyncState({
          status: 'error',
          errorMessage: mapFirebaseAuthError(err),
        });
        return false;
      }
    },
    [runCloudSync]
  );

  const signInGoogleToken = useCallback(
    async (idToken: string): Promise<boolean> => {
      setSyncState({
        status: 'syncing',
        message: 'Đang xác thực Google với Firebase...',
        progress: 0.25,
      });
      try {
        const profile = await signInWithGoogleIdToken(idToken);
        setCurrentUser(profile);
        await runCloudSync(profile, false);
        return true;
      } catch (err) {
        setSyncState({
          status: 'error',
          errorMessage: mapFirebaseAuthError(err),
        });
        return false;
      }
    },
    [runCloudSync]
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<boolean> => {
    try {
      await sendResetPassword(email);
      setSyncState({
        status: 'success',
        message: `Đã gửi email khôi phục mật khẩu tới ${email.trim()}.`,
        timestamp: Date.now(),
      });
      return true;
    } catch (err) {
      setSyncState({
        status: 'error',
        errorMessage: mapFirebaseAuthError(err),
      });
      return false;
    }
  }, []);

  const signOutCloud = useCallback(async () => {
    await signOutFirebase();
    setCurrentUser(null);
    setSyncState({ status: 'idle' });
  }, []);

  const performCloudSync = useCallback(async (): Promise<boolean> => {
    const user = currentUserRef.current;
    if (!user) {
      setSyncState({
        status: 'error',
        errorMessage: 'Vui lòng đăng nhập Firebase để đồng bộ.',
      });
      return false;
    }
    return runCloudSync(user, false);
  }, [runCloudSync]);

  const restoreFromCloud = useCallback(async (): Promise<boolean> => {
    const user = currentUserRef.current;
    if (!user) {
      setSyncState({
        status: 'error',
        errorMessage: 'Vui lòng đăng nhập Firebase để khôi phục dữ liệu.',
      });
      return false;
    }
    return runCloudSync(user, false);
  }, [runCloudSync]);

  const value = useMemo<WeighingContextValue>(
    () => ({
      colors,
      isDark,
      isLoading,
      tickets,
      filteredTickets,
      selectedFilter,
      searchQuery,
      isSoundEnabled,
      currentNumpadInput,
      currentUser,
      syncState,
      isFirebaseReady: isFirebaseConfigured(),
      setSelectedFilter,
      setSearchQuery,
      toggleSound,
      setAutoSync,
      resetSyncState,
      getTicketById,
      createTicket,
      updateTicketConfig,
      deleteTicket,
      deleteAllTicketsPermanently,
      togglePaidStatus,
      onDigitClick,
      onDotClick,
      onBackspaceClick,
      onClearClick,
      clearNumpadSilent,
      onQuickAddWeight,
      onSaveBag,
      onUndoLastBag,
      onEditEntry,
      onDeleteEntry,
      signInEmail,
      registerEmail,
      signInGoogleToken,
      sendPasswordReset,
      signOutCloud,
      performCloudSync,
      restoreFromCloud,
    }),
    [
      colors,
      isDark,
      isLoading,
      tickets,
      filteredTickets,
      selectedFilter,
      searchQuery,
      isSoundEnabled,
      currentNumpadInput,
      currentUser,
      syncState,
      toggleSound,
      setAutoSync,
      resetSyncState,
      getTicketById,
      createTicket,
      updateTicketConfig,
      deleteTicket,
      deleteAllTicketsPermanently,
      togglePaidStatus,
      onDigitClick,
      onDotClick,
      onBackspaceClick,
      onClearClick,
      clearNumpadSilent,
      onQuickAddWeight,
      onSaveBag,
      onUndoLastBag,
      onEditEntry,
      onDeleteEntry,
      signInEmail,
      registerEmail,
      signInGoogleToken,
      sendPasswordReset,
      signOutCloud,
      performCloudSync,
      restoreFromCloud,
    ]
  );

  return (
    <WeighingContext.Provider value={value}>{children}</WeighingContext.Provider>
  );
}

export function useWeighing(): WeighingContextValue {
  const ctx = useContext(WeighingContext);
  if (!ctx) {
    throw new Error('useWeighing must be used within WeighingProvider');
  }
  return ctx;
}
