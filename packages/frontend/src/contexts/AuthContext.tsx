import React, { createContext, useContext, useEffect, useReducer, ReactNode } from 'react';
import { AuthState, User, LoginCredentials } from '@/types/auth';
import { apiClient, AuthenticationError } from '@/lib/api';

// Auth actions
type AuthAction =
  | { type: 'AUTH_START' }
  | { type: 'AUTH_SUCCESS'; payload: { user: User; token: string; expiresIn?: number } }
  | { type: 'AUTH_FAILURE'; payload: string }
  | { type: 'LOGOUT' }
  | { type: 'UPDATE_USER'; payload: User }
  | { type: 'CLEAR_ERROR' };

// Auth reducer
function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'AUTH_START':
      return {
        ...state,
        loading: true,
        error: undefined,
      };

    case 'AUTH_SUCCESS':
      return {
        isAuthenticated: true,
        user: action.payload.user,
        token: action.payload.token,
        expiresIn: action.payload.expiresIn,
        loading: false,
        error: undefined,
      };

    case 'AUTH_FAILURE':
      return {
        isAuthenticated: false,
        user: null,
        token: null,
        loading: false,
        error: action.payload,
      };

    case 'LOGOUT':
      return {
        isAuthenticated: false,
        user: null,
        token: null,
        loading: false,
        error: undefined,
      };

    case 'UPDATE_USER':
      return {
        ...state,
        user: action.payload,
      };

    case 'CLEAR_ERROR':
      return {
        ...state,
        error: undefined,
      };

    default:
      return state;
  }
}

// Initial state
const initialState: AuthState = {
  isAuthenticated: false,
  user: null,
  token: null,
  loading: true,
  error: undefined,
};

// Context types
interface AuthContextType {
  state: AuthState;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
  clearError: () => void;
  checkPermission: (resource: string, action: string) => boolean;
  hasRole: (role: string | string[]) => boolean;
}

// Create context
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Auth provider props
interface AuthProviderProps {
  children: ReactNode;
}

// Token refresh manager
class TokenRefreshManager {
  private refreshTimer: NodeJS.Timeout | null = null;
  private refreshPromise: Promise<void> | null = null;

  scheduleRefresh(expiresIn: number, refreshCallback: () => Promise<void>) {
    this.clearRefresh();

    // Refresh 5 minutes before expiry (or halfway through if less than 10 minutes)
    const refreshTime = Math.max(expiresIn - 300, expiresIn / 2);

    if (refreshTime > 0) {
      this.refreshTimer = setTimeout(async () => {
        try {
          await refreshCallback();
        } catch (error) {
          console.error('Token refresh failed:', error);
        }
      }, refreshTime * 1000);
    }
  }

  clearRefresh() {
    if (this.refreshTimer) {
      clearTimeout(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  async refresh(refreshCallback: () => Promise<void>): Promise<void> {
    // Prevent multiple simultaneous refresh attempts
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = refreshCallback();

    try {
      await this.refreshPromise;
    } finally {
      this.refreshPromise = null;
    }
  }
}

// Auth provider component
export function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(authReducer, initialState);
  const refreshManager = new TokenRefreshManager();

  // Initialize auth state on mount
  useEffect(() => {
    initializeAuth();

    return () => {
      refreshManager.clearRefresh();
    };
  }, []);

  const initializeAuth = async () => {
    try {
      const token = localStorage.getItem('auth_token');

      if (!token) {
        dispatch({ type: 'AUTH_FAILURE', payload: 'No token found' });
        return;
      }

      // Validate token and get user profile
      const user = await apiClient.getProfile();

      dispatch({
        type: 'AUTH_SUCCESS',
        payload: { user, token }
      });

      // Schedule token refresh
      scheduleTokenRefresh();

    } catch (error) {
      if (error instanceof AuthenticationError) {
        // Token is invalid or expired
        localStorage.removeItem('auth_token');
      }

      dispatch({
        type: 'AUTH_FAILURE',
        payload: error instanceof Error ? error.message : 'Authentication failed'
      });
    }
  };

  const scheduleTokenRefresh = (expiresIn?: number) => {
    if (!expiresIn) return;

    refreshManager.scheduleRefresh(expiresIn, async () => {
      try {
        const response = await apiClient.refreshToken();

        dispatch({
          type: 'AUTH_SUCCESS',
          payload: {
            user: response.user,
            token: response.token,
            expiresIn: response.expiresIn
          }
        });

        // Schedule next refresh
        scheduleTokenRefresh(response.expiresIn);

      } catch (error) {
        console.error('Token refresh failed:', error);
        await logout();
      }
    });
  };

  const login = async (credentials: LoginCredentials) => {
    dispatch({ type: 'AUTH_START' });

    try {
      const response = await apiClient.login(credentials);

      dispatch({
        type: 'AUTH_SUCCESS',
        payload: {
          user: response.user!,
          token: response.token!,
          expiresIn: response.expiresIn
        }
      });

      // Schedule token refresh
      scheduleTokenRefresh(response.expiresIn);

    } catch (error) {
      dispatch({
        type: 'AUTH_FAILURE',
        payload: error instanceof Error ? error.message : 'Login failed'
      });
      throw error;
    }
  };

  const logout = async () => {
    try {
      await apiClient.logout();
    } catch (error) {
      // Continue with logout even if server request fails
      console.warn('Logout request failed:', error);
    }

    refreshManager.clearRefresh();
    dispatch({ type: 'LOGOUT' });
  };

  const updateUser = (user: User) => {
    dispatch({ type: 'UPDATE_USER', payload: user });
  };

  const clearError = () => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const checkPermission = (resource: string, action: string): boolean => {
    if (!state.user?.permissions) return false;

    return state.user.permissions.some(permission =>
      permission.resource === resource && permission.actions.includes(action)
    );
  };

  const hasRole = (role: string | string[]): boolean => {
    if (!state.user?.role) return false;

    const roles = Array.isArray(role) ? role : [role];
    return roles.includes(state.user.role);
  };

  const contextValue: AuthContextType = {
    state,
    login,
    logout,
    updateUser,
    clearError,
    checkPermission,
    hasRole,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

// Auth hook
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
}

// Higher-order component for route protection
interface RequireAuthProps {
  children: ReactNode;
  fallback?: ReactNode;
  roles?: string[];
  permissions?: { resource: string; action: string }[];
}

export function RequireAuth({
  children,
  fallback = <div>Loading...</div>,
  roles,
  permissions
}: RequireAuthProps) {
  const { state, hasRole, checkPermission } = useAuth();

  // Show loading state
  if (state.loading) {
    return <>{fallback}</>;
  }

  // Redirect to login if not authenticated
  if (!state.isAuthenticated) {
    return <div>Please log in to access this page.</div>;
  }

  // Check role requirements
  if (roles && !roles.some(role => hasRole(role))) {
    return <div>Access denied. Insufficient permissions.</div>;
  }

  // Check permission requirements
  if (permissions && !permissions.every(perm => checkPermission(perm.resource, perm.action))) {
    return <div>Access denied. Missing required permissions.</div>;
  }

  return <>{children}</>;
}

// Hook for conditional rendering based on permissions
export function usePermissions() {
  const { checkPermission, hasRole } = useAuth();

  return {
    canRead: (resource: string) => checkPermission(resource, 'read'),
    canWrite: (resource: string) => checkPermission(resource, 'write'),
    canDelete: (resource: string) => checkPermission(resource, 'delete'),
    canManage: (resource: string) => checkPermission(resource, 'manage'),
    isAdmin: () => hasRole('admin'),
    isManager: () => hasRole(['admin', 'manager']),
    hasRole,
    checkPermission,
  };
}