import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';

export interface PlatformUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  companyName: string;
  phone: string;
  role: string;
  status: string;
  mfaEnabled: boolean;
  notificationPrefs: {
    emailUpdates: boolean;
    projectAlerts: boolean;
    appointmentReminders: boolean;
  };
}

interface AuthContextValue {
  firebaseUser: User | null;
  dbUser: PlatformUser | null;
  isStaff: boolean;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  authFetch: (url: string, options?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<PlatformUser | null>(null);
  const [isStaff, setIsStaff] = useState(false);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const fetchMe = useCallback(async (user: User) => {
    try {
      const token = await user.getIdToken();
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Unable to verify session.');
      }
      const data = await res.json();
      setDbUser(data.user);
      setIsStaff(Boolean(data.isStaff));
      setAuthError(null);
    } catch (error: any) {
      console.error('Auth sync error:', error);
      setAuthError(error?.message || 'Unable to synchronize account.');
      setDbUser(null);
      setIsStaff(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await fetchMe(user);
      } else {
        setDbUser(null);
        setIsStaff(false);
      }
      setLoading(false);
    });
    return () => unsub();
  }, [fetchMe]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleAuthProvider);
      if (result.user) {
        await fetchMe(result.user);
      }
    } catch (error: any) {
      if (error?.code !== 'auth/popup-closed-by-user') {
        setAuthError(error?.message || 'Google Sign-In failed. Please allow popups and try again.');
      }
    }
  }, [fetchMe]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setDbUser(null);
    setIsStaff(false);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (firebaseUser) {
      await fetchMe(firebaseUser);
    }
  }, [firebaseUser, fetchMe]);

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      if (!firebaseUser) {
        throw new Error('Please sign in first.');
      }
      const token = await firebaseUser.getIdToken();
      const headers = new Headers(options.headers || {});
      headers.set('Authorization', `Bearer ${token}`);
      return fetch(url, { ...options, headers });
    },
    [firebaseUser],
  );

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        dbUser,
        isStaff,
        loading,
        authError,
        signInWithGoogle,
        logout,
        refreshProfile,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
