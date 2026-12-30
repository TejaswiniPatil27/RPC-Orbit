import React, { createContext, useContext, useState } from 'react';

export interface UserProfile {
  id: string;
  employeeCode: string;
  fullName: string;
  loginEmail: string;
  role: string;
  department?: string;
  designation?: string;
  mustChangePassword?: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  setSession: (token: string, user: UserProfile) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('rpc_orbit_token'));
  const [user, setUser] = useState<UserProfile | null>(() => {
    const raw = localStorage.getItem('rpc_orbit_user');
    return raw ? JSON.parse(raw) : null;
  });

  const setSession = (newToken: string, newUser: UserProfile) => {
    localStorage.setItem('rpc_orbit_token', newToken);
    localStorage.setItem('rpc_orbit_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  };

  const logout = () => {
    localStorage.removeItem('rpc_orbit_token');
    localStorage.removeItem('rpc_orbit_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, setSession, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
