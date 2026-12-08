import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

const getStoredAuth = () => {
  try {
    const raw = localStorage.getItem('medslot_auth');
    return raw ? JSON.parse(raw) : { user: null, token: null, role: null };
  } catch {
    return { user: null, token: null, role: null };
  }
};

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState(getStoredAuth);

  const login = (user, token) => {
    const nextAuth = {
      user,
      token,
      role: user?.role || null,
    };
    setAuth(nextAuth);
    localStorage.setItem('medslot_auth', JSON.stringify(nextAuth));
  };

  const logout = () => {
    const emptyAuth = { user: null, token: null, role: null };
    setAuth(emptyAuth);
    localStorage.removeItem('medslot_auth');
  };

  return (
    <AuthContext.Provider
      value={{
        user: auth.user,
        token: auth.token,
        role: auth.role,
        login,
        logout,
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

