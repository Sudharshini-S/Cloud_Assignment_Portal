"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { onAuthStateChanged, User as FirebaseUser } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { getUserProfile, UserProfile } from "@/lib/authService";

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  setProfile: (p: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  profile: null,
  loading: true,
  setProfile: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfileState] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const thisRequestId = ++requestIdRef.current;
      setLoading(true);
      setFirebaseUser(user);

      if (!user) {
        setProfileState(null);
        setLoading(false);
        return;
      }

      const p = await getUserProfile(user.uid);

      if (thisRequestId === requestIdRef.current) {
        setProfileState(p);
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  function setProfile(p: UserProfile | null) {
    requestIdRef.current += 1;
    setProfileState(p);
    setLoading(false);
  }

  return (
    <AuthContext.Provider value={{ firebaseUser, profile, loading, setProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}