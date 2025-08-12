import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useThemeStore = create(
  persist(
    (set, get) => ({
      theme: 'light', // 'light', 'dark', 'system'
      systemTheme: 'light', // 'light' or 'dark'
      
      // Set theme
      setTheme: (theme) => {
        set({ theme });
        applyTheme(theme);
      },
      
      // Set system theme (detected from OS)
      setSystemTheme: (systemTheme) => {
        set({ systemTheme });
        const { theme } = get();
        if (theme === 'system') {
          applyTheme(systemTheme);
        }
      },
      
      // Get current effective theme
      getEffectiveTheme: () => {
        const { theme, systemTheme } = get();
        return theme === 'system' ? systemTheme : theme;
      },
      
      // Toggle between light and dark
      toggleTheme: () => {
        const { theme } = get();
        const newTheme = theme === 'dark' ? 'light' : 'dark';
        set({ theme: newTheme });
        applyTheme(newTheme);
      },
      
      // Initialize theme
      initialize: () => {
        const { theme } = get();
        applyTheme(theme);
        
        // Listen for system theme changes
        if (typeof window !== 'undefined') {
          const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
          const handleChange = (e) => {
            const newSystemTheme = e.matches ? 'dark' : 'light';
            get().setSystemTheme(newSystemTheme);
          };
          
          mediaQuery.addEventListener('change', handleChange);
          get().setSystemTheme(mediaQuery.matches ? 'dark' : 'light');
        }
      }
    }),
    {
      name: 'theme-storage',
      partialize: (state) => ({ theme: state.theme })
    }
  )
);

// Helper function to apply theme to DOM
const applyTheme = (theme) => {
  if (typeof window === 'undefined') return;
  
  const root = window.document.documentElement;
  root.classList.remove('light', 'dark');
  
  if (theme === 'system') {
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    root.classList.add(systemTheme);
  } else {
    root.classList.add(theme);
  }
};

export { useThemeStore }; 