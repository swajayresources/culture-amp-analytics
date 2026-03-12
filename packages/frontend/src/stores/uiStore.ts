import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import { STORAGE_KEYS } from '@/lib/constants';

interface UIStore {
  // Layout state
  sidebarCollapsed: boolean;
  sidebarWidth: number;

  // Theme state
  theme: 'light' | 'dark' | 'system';

  // Modal state
  modals: Record<string, boolean>;

  // Loading states
  globalLoading: boolean;
  loadingStates: Record<string, boolean>;

  // Notifications
  notifications: Array<{
    id: string;
    type: 'success' | 'error' | 'warning' | 'info';
    title: string;
    message?: string;
    autoClose?: boolean;
    duration?: number;
    timestamp: number;
  }>;

  // Table preferences
  tablePreferences: Record<string, {
    pageSize: number;
    sortColumn?: string;
    sortDirection?: 'asc' | 'desc';
    hiddenColumns: string[];
  }>;

  // Filter panel state
  filterPanelOpen: boolean;

  // Actions
  setSidebarCollapsed: (collapsed: boolean) => void;
  setSidebarWidth: (width: number) => void;
  toggleSidebar: () => void;

  setTheme: (theme: 'light' | 'dark' | 'system') => void;

  openModal: (modalId: string) => void;
  closeModal: (modalId: string) => void;
  toggleModal: (modalId: string) => void;
  closeAllModals: () => void;

  setGlobalLoading: (loading: boolean) => void;
  setLoading: (key: string, loading: boolean) => void;
  getLoadingState: (key: string) => boolean;

  addNotification: (notification: Omit<UIStore['notifications'][0], 'id' | 'timestamp'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;

  setTablePreference: (tableId: string, preferences: Partial<UIStore['tablePreferences'][string]>) => void;
  getTablePreference: (tableId: string) => UIStore['tablePreferences'][string] | undefined;

  setFilterPanelOpen: (open: boolean) => void;
  toggleFilterPanel: () => void;
}

const defaultTablePreferences = {
  pageSize: 20,
  hiddenColumns: []
};

export const useUIStore = create<UIStore>()(
  persist(
    immer((set, get) => ({
      // Initial state
      sidebarCollapsed: false,
      sidebarWidth: 256,
      theme: 'system',
      modals: {},
      globalLoading: false,
      loadingStates: {},
      notifications: [],
      tablePreferences: {},
      filterPanelOpen: false,

      // Layout actions
      setSidebarCollapsed: (collapsed: boolean) => {
        set((state) => {
          state.sidebarCollapsed = collapsed;
        });
      },

      setSidebarWidth: (width: number) => {
        set((state) => {
          state.sidebarWidth = Math.max(200, Math.min(400, width));
        });
      },

      toggleSidebar: () => {
        set((state) => {
          state.sidebarCollapsed = !state.sidebarCollapsed;
        });
      },

      // Theme actions
      setTheme: (theme: 'light' | 'dark' | 'system') => {
        set((state) => {
          state.theme = theme;
        });
      },

      // Modal actions
      openModal: (modalId: string) => {
        set((state) => {
          state.modals[modalId] = true;
        });
      },

      closeModal: (modalId: string) => {
        set((state) => {
          state.modals[modalId] = false;
        });
      },

      toggleModal: (modalId: string) => {
        set((state) => {
          state.modals[modalId] = !state.modals[modalId];
        });
      },

      closeAllModals: () => {
        set((state) => {
          Object.keys(state.modals).forEach(key => {
            state.modals[key] = false;
          });
        });
      },

      // Loading actions
      setGlobalLoading: (loading: boolean) => {
        set((state) => {
          state.globalLoading = loading;
        });
      },

      setLoading: (key: string, loading: boolean) => {
        set((state) => {
          state.loadingStates[key] = loading;
        });
      },

      getLoadingState: (key: string) => {
        return get().loadingStates[key] || false;
      },

      // Notification actions
      addNotification: (notification) => {
        const id = `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const newNotification = {
          ...notification,
          id,
          timestamp: Date.now(),
          autoClose: notification.autoClose ?? true,
          duration: notification.duration ?? 5000
        };

        set((state) => {
          state.notifications.unshift(newNotification);
          // Keep only the last 10 notifications
          if (state.notifications.length > 10) {
            state.notifications = state.notifications.slice(0, 10);
          }
        });

        // Auto remove notification
        if (newNotification.autoClose) {
          setTimeout(() => {
            get().removeNotification(id);
          }, newNotification.duration);
        }
      },

      removeNotification: (id: string) => {
        set((state) => {
          state.notifications = state.notifications.filter(n => n.id !== id);
        });
      },

      clearNotifications: () => {
        set((state) => {
          state.notifications = [];
        });
      },

      // Table preference actions
      setTablePreference: (tableId: string, preferences) => {
        set((state) => {
          if (!state.tablePreferences[tableId]) {
            state.tablePreferences[tableId] = { ...defaultTablePreferences };
          }
          state.tablePreferences[tableId] = {
            ...state.tablePreferences[tableId],
            ...preferences
          };
        });
      },

      getTablePreference: (tableId: string) => {
        return get().tablePreferences[tableId];
      },

      // Filter panel actions
      setFilterPanelOpen: (open: boolean) => {
        set((state) => {
          state.filterPanelOpen = open;
        });
      },

      toggleFilterPanel: () => {
        set((state) => {
          state.filterPanelOpen = !state.filterPanelOpen;
        });
      }
    })),
    {
      name: 'ui-store',
      partialize: (state) => ({
        sidebarCollapsed: state.sidebarCollapsed,
        sidebarWidth: state.sidebarWidth,
        theme: state.theme,
        tablePreferences: state.tablePreferences
      })
    }
  )
);

// Selectors
export const selectSidebarCollapsed = (state: UIStore) => state.sidebarCollapsed;
export const selectSidebarWidth = (state: UIStore) => state.sidebarWidth;
export const selectTheme = (state: UIStore) => state.theme;
export const selectModals = (state: UIStore) => state.modals;
export const selectGlobalLoading = (state: UIStore) => state.globalLoading;
export const selectLoadingStates = (state: UIStore) => state.loadingStates;
export const selectNotifications = (state: UIStore) => state.notifications;
export const selectTablePreferences = (state: UIStore) => state.tablePreferences;
export const selectFilterPanelOpen = (state: UIStore) => state.filterPanelOpen;

// Helper hooks
export const useModal = (modalId: string) => {
  const isOpen = useUIStore((state) => state.modals[modalId] || false);
  const openModal = useUIStore((state) => state.openModal);
  const closeModal = useUIStore((state) => state.closeModal);
  const toggleModal = useUIStore((state) => state.toggleModal);

  return {
    isOpen,
    open: () => openModal(modalId),
    close: () => closeModal(modalId),
    toggle: () => toggleModal(modalId)
  };
};

export const useLoading = (key: string) => {
  const isLoading = useUIStore((state) => state.getLoadingState(key));
  const setLoading = useUIStore((state) => state.setLoading);

  return {
    isLoading,
    setLoading: (loading: boolean) => setLoading(key, loading)
  };
};

export const useNotification = () => {
  const addNotification = useUIStore((state) => state.addNotification);

  return {
    success: (title: string, message?: string) =>
      addNotification({ type: 'success', title, message }),
    error: (title: string, message?: string) =>
      addNotification({ type: 'error', title, message, autoClose: false }),
    warning: (title: string, message?: string) =>
      addNotification({ type: 'warning', title, message }),
    info: (title: string, message?: string) =>
      addNotification({ type: 'info', title, message })
  };
};