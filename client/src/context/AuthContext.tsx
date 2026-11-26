import React, { createContext, useContext, useState, useEffect } from 'react';
import { User } from '../types';
import { api, getAuthToken, setAuthToken, getMediaUrl } from '../services/api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  backgroundImage: string;
  login: (token: string, user: User) => void;
  logout: () => void;
  updateUser: (updatedUser: Partial<User>) => void;
  setBackgroundImage: (url: string) => void;
  refreshProfile: () => Promise<void>;
}

const DEFAULT_BG = '/default-bg.jpg';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  
  // Persistent background image across sessions and reloads
  const [backgroundImage, setBackgroundImageState] = useState<string>(() => {
    return localStorage.getItem('getfit_bg_image') || DEFAULT_BG;
  });

  const setBackgroundImage = (url: string) => {
    const resolvedUrl = getMediaUrl(url);
    setBackgroundImageState(resolvedUrl);
    localStorage.setItem('getfit_bg_image', resolvedUrl);
  };

  const refreshProfile = async () => {
    try {
      const res = await api.getMe();
      if (res && res.user) {
        setUser(res.user);
        if (res.user.background_image) {
          setBackgroundImage(res.user.background_image);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch user session:', err);
      setAuthToken(null);
      setUser(null);
    }
  };

  useEffect(() => {
    const token = getAuthToken();
    if (token) {
      refreshProfile().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  const login = (token: string, userData: User) => {
    setAuthToken(token);
    setUser(userData);
    if (userData.background_image) {
      setBackgroundImage(userData.background_image);
    }
  };

  const logout = () => {
    setAuthToken(null);
    setUser(null);
  };

  const updateUser = (updated: Partial<User>) => {
    if (user) {
      setUser({ ...user, ...updated });
      if (updated.background_image) {
        setBackgroundImage(updated.background_image);
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        backgroundImage,
        login,
        logout,
        updateUser,
        setBackgroundImage,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

