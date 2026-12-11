import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [toast, setToast] = useState(null);
  const [favoriteIds, setFavoriteIds] = useState(() => new Set());
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshUnreadCount = useCallback(async () => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    try {
      const data = await apiRequest('/api/notifications/unread-count');
      setUnreadCount(typeof data.count === 'number' ? data.count : 0);
    } catch {
      // Silent on polling errors
    }
  }, [token]);

  // Poll unread notifications every 45 seconds when logged in; stop when logged out
  useEffect(() => {
    if (!token) {
      setUnreadCount(0);
      return;
    }
    refreshUnreadCount();
    const interval = setInterval(refreshUnreadCount, 45000);
    return () => clearInterval(interval);
  }, [token, refreshUnreadCount]);

  // Load favorite IDs for logged-in applicants
  useEffect(() => {
    if (!token || user?.role !== 'applicant') {
      setFavoriteIds(new Set());
      return;
    }
    let ignore = false;
    apiRequest('/api/favorites/ids')
      .then((ids) => {
        if (!ignore && Array.isArray(ids)) {
          setFavoriteIds(new Set(ids));
        }
      })
      .catch(() => {
        // Ignore silent fetch errors on mount
      });
    return () => {
      ignore = true;
    };
  }, [token, user?.role]);

  const isFavorite = useCallback(
    (animalId) => favoriteIds.has(animalId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    async (animalId) => {
      const wasFav = favoriteIds.has(animalId);

      // Optimistic update
      setFavoriteIds((prev) => {
        const next = new Set(prev);
        if (wasFav) next.delete(animalId);
        else next.add(animalId);
        return next;
      });

      try {
        if (wasFav) {
          await apiRequest(`/api/favorites/${animalId}`, { method: 'DELETE' });
          showToast('Removed from favourites.', 'info');
        } else {
          await apiRequest(`/api/favorites/${animalId}`, { method: 'POST' });
          showToast('Saved to favourites!', 'success');
        }
      } catch (err) {
        // Rollback on error
        setFavoriteIds((prev) => {
          const next = new Set(prev);
          if (wasFav) next.add(animalId);
          else next.delete(animalId);
          return next;
        });
        showToast(err.message || 'Could not update favourites.', 'error');
      }
    },
    [favoriteIds, showToast]
  );

  const login = useCallback((newToken, newUser) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }, []);

  const logout = useCallback(
    (message = 'You have been logged out.', type = 'info') => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);
      setFavoriteIds(new Set());
      setUnreadCount(0);
      if (message) {
        showToast(message, type);
      }
      navigate('/login');
    },
    [navigate, showToast]
  );

  const updateStoredUser = useCallback((updatedFields) => {
    setUser((prev) => {
      if (!prev) return prev;
      const merged = { ...prev, ...updatedFields };
      localStorage.setItem('user', JSON.stringify(merged));
      return merged;
    });
  }, []);

  // Listen for 401 unauthorized events from the centralized api helper
  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setToken(null);
      setUser(null);
      setFavoriteIds(new Set());
      setUnreadCount(0);
      showToast('Your session has expired. Please log in again.', 'error');
      navigate('/login');
    };

    window.addEventListener('fh:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('fh:unauthorized', handleUnauthorized);
  }, [navigate, showToast]);

  const getDashboardPath = useCallback((role) => {
    if (role === 'admin') return '/admin-dashboard';
    if (role === 'shelter') return '/shelter-dashboard';
    return '/dashboard';
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token && user),
        login,
        logout,
        updateStoredUser,
        getDashboardPath,
        toast,
        showToast,
        clearToast: () => setToast(null),
        favoriteIds,
        isFavorite,
        toggleFavorite,
        unreadCount,
        refreshUnreadCount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
