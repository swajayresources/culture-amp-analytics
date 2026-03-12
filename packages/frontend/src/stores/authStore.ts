import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { immer } from 'zustand/middleware/immer';
import type { User, AuthState } from '@/types';
import { TOKEN_KEY, USER_KEY } from '@/lib/constants';

interface AuthStore extends AuthState {
  // Actions
  login: (user: User, token: string) => void;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
  setLoading: (loading: boolean) => void;
  initialize: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    immer((set, get) => ({
      // Initial state
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: true,

      // Actions
      login: (user: User, token: string) => {
        set((state) => {
          state.user = user;
          state.token = token;
          state.isAuthenticated = true;
          state.isLoading = false;
        });
      },

      logout: () => {
        set((state) => {
          state.user = null;
          state.token = null;
          state.isAuthenticated = false;
          state.isLoading = false;
        });

        // Clear localStorage
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
      },

      updateUser: (userData: Partial<User>) => {
        set((state) => {
          if (state.user) {
            state.user = { ...state.user, ...userData };
          }
        });
      },

      setLoading: (loading: boolean) => {
        set((state) => {
          state.isLoading = loading;
        });
      },

      initialize: async () => {
        try {
          const token = localStorage.getItem(TOKEN_KEY);
          const userStr = localStorage.getItem(USER_KEY);

          if (token && userStr) {
            const user = JSON.parse(userStr);

            // Validate token by making a request to the server
            // This would typically be done with an API call
            // For now, we'll assume the token is valid if it exists
            set((state) => {
              state.user = user;
              state.token = token;
              state.isAuthenticated = true;
              state.isLoading = false;
            });
          } else {
            set((state) => {
              state.isLoading = false;
            });
          }
        } catch (error) {
          console.error('Failed to initialize auth:', error);
          set((state) => {
            state.isLoading = false;
          });
        }
      }
    })),
    {
      name: 'auth-store',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);

// Selectors
export const selectUser = (state: AuthStore) => state.user;
export const selectToken = (state: AuthStore) => state.token;
export const selectIsAuthenticated = (state: AuthStore) => state.isAuthenticated;
export const selectIsLoading = (state: AuthStore) => state.isLoading;
export const selectUserRole = (state: AuthStore) => state.user?.role;
export const selectUserDepartment = (state: AuthStore) => state.user?.department;

// Helper functions
export const hasRole = (requiredRoles: string[]) => {
  const user = useAuthStore.getState().user;
  return user ? requiredRoles.includes(user.role) : false;
};

export const hasMinimumRole = (minimumRole: string) => {
  const user = useAuthStore.getState().user;
  if (!user) return false;

  const roleHierarchy = {
    EMPLOYEE: 1,
    MANAGER: 2,
    HR_ADMIN: 3,
    SUPER_ADMIN: 4
  };

  const userRoleLevel = roleHierarchy[user.role as keyof typeof roleHierarchy] || 0;
  const minimumRoleLevel = roleHierarchy[minimumRole as keyof typeof roleHierarchy] || 0;

  return userRoleLevel >= minimumRoleLevel;
};