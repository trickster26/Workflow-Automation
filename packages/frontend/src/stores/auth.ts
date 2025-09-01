import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authApi } from '../services/api';
import { toast } from 'sonner';

interface User {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role: string;
  isEmailVerified: boolean;
  settings?: any;
}

interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, firstName?: string, lastName?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  initAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      tokens: null,
      isAuthenticated: false,
      isLoading: true,

      login: async (email: string, password: string) => {
        try {
          const response = await authApi.login({ email, password });
          const { user, tokens } = response;

          set({
            user,
            tokens,
            isAuthenticated: true,
            isLoading: false,
          });

          toast.success('Login successful!');
        } catch (error: any) {
          toast.error(error?.response?.data?.error || 'Login failed');
          throw error;
        }
      },

      register: async (email: string, password: string, firstName?: string, lastName?: string) => {
        try {
          await authApi.register({ email, password, firstName, lastName });
          toast.success('Registration successful! Please log in.');
        } catch (error: any) {
          toast.error(error?.response?.data?.error || 'Registration failed');
          throw error;
        }
      },

      logout: async () => {
        try {
          const { tokens } = get();
          if (tokens) {
            await authApi.logout();
          }
        } catch (error) {
          console.error('Logout error:', error);
        } finally {
          set({
            user: null,
            tokens: null,
            isAuthenticated: false,
            isLoading: false,
          });
          toast.success('Logged out successfully');
        }
      },

      refreshToken: async () => {
        try {
          const { tokens } = get();
          if (!tokens?.refreshToken) {
            throw new Error('No refresh token available');
          }

          const response = await authApi.refreshToken(tokens.refreshToken);
          const newTokens = response.tokens;

          set((state) => ({
            ...state,
            tokens: newTokens,
          }));
        } catch (error) {
          console.error('Token refresh error:', error);
          // If refresh fails, logout the user
          set({
            user: null,
            tokens: null,
            isAuthenticated: false,
            isLoading: false,
          });
        }
      },

      initAuth: async () => {
        try {
          const { tokens } = get();
          
          if (!tokens?.accessToken) {
            set({ isLoading: false });
            return;
          }

          // Verify the token is still valid by fetching user info
          const response = await authApi.me();
          set({
            user: response.user,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          console.error('Auth initialization error:', error);
          // Try to refresh the token
          try {
            await get().refreshToken();
            // If refresh succeeds, try to get user info again
            const response = await authApi.me();
            set({
              user: response.user,
              isAuthenticated: true,
              isLoading: false,
            });
          } catch (refreshError) {
            console.error('Token refresh failed:', refreshError);
            set({
              user: null,
              tokens: null,
              isAuthenticated: false,
              isLoading: false,
            });
          }
        }
      },
    }),
    {
      name: 'auth-store',
      partialize: (state) => ({
        tokens: state.tokens,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

// Initialize auth when the app loads
useAuthStore.getState().initAuth();