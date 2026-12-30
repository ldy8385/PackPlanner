/** src/contexts/AuthContext.tsx 대신 쓴다. 로그인 없이, 이 브라우저를 한 사람으로 본다. */
import React, { createContext, useContext } from 'react';

const nothing = async () => {};
const device = {
  user: { uid: 'device', displayName: null, email: null },
  isLoading: false,
  signInWithGoogle: nothing,
  signOut: nothing,
  deleteAccount: nothing,
};
const AuthContext = createContext(device);

export const AuthProvider = ({ children }) => <AuthContext.Provider value={device}>{children}</AuthContext.Provider>;
export const useAuth = () => useContext(AuthContext);
