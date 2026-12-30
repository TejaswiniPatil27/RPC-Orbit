import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { unregisterFcmTokenFromBackend } from '../services/notifications';

export interface MobileUser {
  id: string;
  employeeCode: string;
  fullName: string;
  loginEmail: string;
  role: string;
  department?: string;
  designation?: string;
  shiftStartTime?: string;
  shiftEndTime?: string;
  mustChangePassword?: boolean;
}

interface AuthContextType {
  user: MobileUser | null;
  token: string | null;
  loading: boolean;
  setSession: (token: string, user: MobileUser) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<MobileUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [t, u] = await Promise.all([
        AsyncStorage.getItem('rpc_orbit_token'),
        AsyncStorage.getItem('rpc_orbit_user'),
      ]);
      if (t && u) {
        setToken(t);
        setUser(JSON.parse(u));
      }
      setLoading(false);
    })();
  }, []);

  const setSession = async (newToken: string, newUser: MobileUser) => {
    await AsyncStorage.setItem('rpc_orbit_token', newToken);
    await AsyncStorage.setItem('rpc_orbit_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = async () => {
    await unregisterFcmTokenFromBackend();
    await AsyncStorage.removeItem('rpc_orbit_token');
    await AsyncStorage.removeItem('rpc_orbit_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
