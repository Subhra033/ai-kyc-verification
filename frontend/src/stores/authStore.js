import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || '/api';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      tempPassword: null, // Store temporary password for SSO users
      isLoading: false,
      error: null,

      // Login
      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const response = await axios.post(`${API_BASE_URL}/auth/login`, {
            email,
            password
          });

          const { user, token } = response.data.data;
          
          // Set axios default authorization header
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          
          // Fetch complete user profile to get all fields including password_changed_at
          try {
            const profileResponse = await axios.get(`${API_BASE_URL}/auth/profile`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            const completeUser = profileResponse.data.data.user;
            
            set({
              user: completeUser,
              token,
              isLoading: false,
              error: null
            });
          } catch (profileError) {
            // If profile fetch fails, use the user data from login
            console.warn('Failed to fetch complete profile, using login data:', profileError);
            set({
              user,
              token,
              isLoading: false,
              error: null
            });
          }

          return { success: true };
        } catch (error) {
          const errorMessage = error.response?.data?.error?.message || 'Login failed';
          set({
            isLoading: false,
            error: errorMessage
          });
          return { success: false, error: errorMessage };
        }
      },

      // Logout
      logout: () => {
        // Remove axios default authorization header
        delete axios.defaults.headers.common['Authorization'];
        
        set({
          user: null,
          token: null,
          error: null
        });
      },

      // Get user profile
      getProfile: async () => {
        set({ isLoading: true });
        try {
          const { token } = get();
          if (!token) {
            throw new Error('No token available');
          }
          
          const response = await axios.get(`${API_BASE_URL}/auth/profile`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          const { user } = response.data.data;
          
          set({
            user,
            isLoading: false
          });
        } catch (error) {
          console.error('Failed to get profile:', error);
          set({ isLoading: false });
        }
      },

      // Update profile
      updateProfile: async (profileData) => {
        set({ isLoading: true });
        try {
          const { token } = get();
          if (!token) {
            throw new Error('No token available');
          }
          
          const response = await axios.put(`${API_BASE_URL}/auth/profile`, profileData, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          });
          const { user } = response.data.data;
          
          set({
            user,
            isLoading: false
          });
          
          return { success: true };
        } catch (error) {
          const errorMessage = error.response?.data?.error?.message || 'Update failed';
          set({
            isLoading: false,
            error: errorMessage
          });
          return { success: false, error: errorMessage };
        }
      },

      // Initialize auth state
      initialize: async () => {
        const { token } = get();
        if (token) {
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
          // Call getProfile directly
          await get().getProfile();
        }
      },

      // Set user directly (for SSO)
      setUser: (userData) => {
        const { user, token, tempPassword, emailSent } = userData;
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        set({
          user,
          token,
          tempPassword: emailSent ? null : tempPassword, // Only store if email failed
          isLoading: false,
          error: null
        });
      },

      // Check if user has temporary password (for SSO users)
      hasTemporaryPassword: () => {
        const { user } = get();
        if (!user) return false;
        
        // If user has already changed their password, they don't have a temporary password
        if (user.password_changed_at) {
          return false;
        }
        
        // Check if user was created within last 24 hours
        const userCreatedAt = user.created_at;
        if (userCreatedAt) {
          const createdAt = new Date(userCreatedAt);
          const now = new Date();
          const hoursSinceCreation = (now - createdAt) / (1000 * 60 * 60);
          return hoursSinceCreation < 24;
        }
        return false;
      },

      // Clear error
      clearError: () => set({ error: null }),

      // Get temporary password (for SSO users)
      getTempPassword: () => {
        const { tempPassword } = get();
        return tempPassword;
      },

      // Clear temporary password after use
      clearTempPassword: () => {
        set({ tempPassword: null });
      },

      // Check if user has specific role
      hasRole: (role) => {
        const { user } = get();
        return user?.role === role;
      },

      // Check if user has any of the specified roles
      hasAnyRole: (roles) => {
        const { user } = get();
        return roles.includes(user?.role);
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        user: state.user, 
        token: state.token, 
        tempPassword: state.tempPassword 
      }),
      // Encrypt sensitive data before storing
      serialize: (state) => {
        const serialized = JSON.stringify(state);
        // In production, you should use a proper encryption library
        // For now, we'll use a simple base64 encoding as a basic measure
        return btoa(serialized);
      },
      deserialize: (str) => {
        try {
          // Decode the base64 string
          const decoded = atob(str);
          return JSON.parse(decoded);
        } catch (error) {
          console.error('Failed to deserialize auth state:', error);
          return { user: null, token: null, tempPassword: null };
        }
      }
    }
  )
);

export { useAuthStore }; 