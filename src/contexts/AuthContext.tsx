import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import auth, { FirebaseAuthTypes } from '@react-native-firebase/auth';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { firestoreService, getPhotoUrls } from '../utils/firestore';

GoogleSignin.configure({
  webClientId: '1007252351630-60kddtk628l7p380459gpao4g9sivjt8.apps.googleusercontent.com',
});

interface AuthContextType {
  user: FirebaseAuthTypes.User | null;
  isLoading: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<FirebaseAuthTypes.User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged((firebaseUser) => {
      setUser(firebaseUser);
      setIsLoading(false);
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    const idToken = response.data?.idToken;
    if (!idToken) {
      throw new Error('Google Sign-In failed: no idToken');
    }
    const googleCredential = auth.GoogleAuthProvider.credential(idToken);
    await auth().signInWithCredential(googleCredential);
  };

  const signOut = async () => {
    await auth().signOut();
    try {
      await GoogleSignin.revokeAccess();
    } catch {}
  };

  const deleteAccount = async () => {
    const currentUser = auth().currentUser;
    if (!currentUser) { return; }
    // 로그인한 지 오래되면 계정 삭제가 거절된다. 데이터만 지워지는 일이 없도록 먼저 다시 인증한다.
    const silent = await GoogleSignin.signInSilently();
    const idToken = silent.data?.idToken ?? (await GoogleSignin.signIn()).data?.idToken;
    if (!idToken) {
      throw new Error('Reauthentication failed: no idToken');
    }
    await currentUser.reauthenticateWithCredential(
      auth.GoogleAuthProvider.credential(idToken),
    );

    const { uid } = currentUser;
    const [plans, gears] = await Promise.all([
      firestoreService.loadPlans(uid),
      firestoreService.loadGears(uid),
    ]);
    await firestoreService.deleteAllPhotos(uid, getPhotoUrls(plans, gears));
    await firestoreService.removeInquiries(uid);
    await firestoreService.removeUserData(uid);
    await currentUser.delete();
    // Google 연동 해제
    try {
      await GoogleSignin.revokeAccess();
    } catch {}
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, signInWithGoogle, signOut, deleteAccount }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
