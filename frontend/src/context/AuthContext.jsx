import { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut
} from 'firebase/auth';
import { auth } from '../config/firebase';
import { api } from '../utils/api';
import Loader from '../components/Loader';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // MOCK AUTH FOR DEVELOPMENT (if firebase config is empty)
  const isDevMock = !import.meta.env.VITE_FIREBASE_API_KEY;

  useEffect(() => {
    if (isDevMock) {
      console.warn("Using dev mock user because Firebase is not configured.");
      setCurrentUser({ uid: "dev-user", email: "dev@primetrade.ai", displayName: "Dev User" });
      setLoading(false);
      return;
    }

    // Removed getRedirectResult handling as we are using signInWithPopup now

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          // Sync with backend
          await api.post('/api/auth/verify', { id_token: await user.getIdToken() });
          setCurrentUser(user);
        } catch (err) {
          console.error("Backend sync failed", err);
          setCurrentUser(user); // still set user so UI works
        }
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, [isDevMock]);

  const login = (email, password) => {
    if (isDevMock) return Promise.resolve();
    return signInWithEmailAndPassword(auth, email, password);
  };

  const signup = (email, password) => {
    if (isDevMock) return Promise.resolve();
    return createUserWithEmailAndPassword(auth, email, password);
  };

  const loginWithGoogle = () => {
    if (isDevMock) return Promise.resolve();
    const provider = new GoogleAuthProvider();
    // Use popup instead of redirect to avoid COOP browser policy blocks
    return signInWithPopup(auth, provider);
  };

  const logout = () => {
    if (isDevMock) {
      setCurrentUser(null);
      return Promise.resolve();
    }
    return signOut(auth);
  };

  const value = {
    currentUser,
    login,
    signup,
    loginWithGoogle,
    logout,
  };

  return (
    <AuthContext.Provider value={value}>
      {loading ? <Loader /> : children}
    </AuthContext.Provider>
  );
};
