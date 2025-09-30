import React, { createContext, useContext, useState, ReactNode } from 'react';
import { User, AuthState } from '../types';

interface AuthContextType extends AuthState {
  login: (phone: string, password: string) => Promise<boolean>;
  logout: () => void;
  register: (name: string, phone: string, password: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock users data
const mockUsers: User[] = [
  {
    id: '1',
    name: 'Admin User',
    email: import.meta.env.VITE_ADMIN_PHONE || '', // admin phone as email
    role: 'admin',
    createdAt: '2024-01-01'
  },
  {
    id: '2',
    name: 'John Customer',
    email: '01800000000',
    role: 'customer',
    createdAt: '2024-01-15'
  }
];

// Load admin credentials from env
const ADMIN_PHONE = import.meta.env.VITE_ADMIN_PHONE;
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD;

export function AuthProvider({ children }: { children: ReactNode }) {
  // Load users from localStorage
  const getStoredUsers = (): User[] => {
    try {
      const stored = localStorage.getItem('admin-users');
      return stored ? JSON.parse(stored) : mockUsers;
    } catch (error) {
      console.error('Error loading users:', error);
      return mockUsers;
    }
  };

  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    isAuthenticated: false
  });

  const login = async (phone: string, password: string): Promise<boolean> => {
    const allUsers = getStoredUsers();

    // Normalize phone numbers for comparison
    const normalizePhone = (phoneNum: string) => {
      return phoneNum.replace(/^(\+880|880)/, '0').replace(/\D/g, '');
    };

    // Check for admin credentials from env
    const normalizedInputPhone = normalizePhone(phone);
    const normalizedAdminPhone = normalizePhone(ADMIN_PHONE);
    
    if (normalizedInputPhone === normalizedAdminPhone && password === ADMIN_PASSWORD) {
      const adminUser = allUsers.find(u => u.role === 'admin') || {
        id: '1',
        name: 'Admin User',
        email: ADMIN_PHONE,
        role: 'admin' as const,
        createdAt: '2024-01-01'
      };
      setAuthState({ user: adminUser, isAuthenticated: true });
      return true;
    }

    // Check all users (including newly registered ones)
    const user = allUsers.find(u => normalizePhone(u.email) === normalizedInputPhone);
    if (user) {
      const correctPassword = user.password || 'password';
      if (password === correctPassword) {
        setAuthState({ user, isAuthenticated: true });
        return true;
      }
    }

    return false;
  };

  const saveUsersToStorage = (users: User[]) => {
    try {
      localStorage.setItem('admin-users', JSON.stringify(users));
    } catch (error) {
      console.error('Error saving users:', error);
    }
  };

  const register = async (name: string, phone: string, password: string): Promise<boolean> => {
    const allUsers = getStoredUsers();

    // Prevent duplicate registration
    const normalizePhone = (phoneNum: string) => {
      return phoneNum.replace(/^(\+880|880)/, '0').replace(/\D/g, '');
    };
    
    const normalizedInputPhone = normalizePhone(phone);
    const normalizedAdminPhone = normalizePhone(ADMIN_PHONE);
    
    const existingUser = allUsers.find(u => normalizePhone(u.email) === normalizedInputPhone);
    if (existingUser) {
      return false; // User already exists
    }

    // If admin credentials used
    if (normalizedInputPhone === normalizedAdminPhone && password === ADMIN_PASSWORD) {
      const adminUser = allUsers.find(u => u.role === 'admin') || {
        id: '1',
        name: 'Admin User',
        email: ADMIN_PHONE,
        role: 'admin' as const,
        createdAt: '2024-01-01'
      };
      setAuthState({ user: adminUser, isAuthenticated: true });
      return true;
    }

    // Regular user registration
    const newUser: User = {
      id: Date.now().toString(),
      name,
      email: phone,
      password,
      role: 'customer',
      createdAt: new Date().toISOString()
    };

    const updatedUsers = [...allUsers, newUser];
    saveUsersToStorage(updatedUsers);

    setAuthState({ user: newUser, isAuthenticated: true });
    return true;
  };

  const logout = () => {
    setAuthState({ user: null, isAuthenticated: false });
  };

  return (
    <AuthContext.Provider value={{ ...authState, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
