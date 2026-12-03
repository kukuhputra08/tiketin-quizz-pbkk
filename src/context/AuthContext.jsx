import { createContext, useContext, useState } from 'react';
import * as api from '../api/mockApi';

const AuthContext = createContext(null);
const KEY = 'tiketin_session';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem(KEY) || 'null'));

  const persist = (u) => {
    setUser(u);
    if (u) localStorage.setItem(KEY, JSON.stringify(u));
    else localStorage.removeItem(KEY);
  };

  const value = {
    user,
    login: async (cred) => {
      const u = await api.login(cred);
      persist(u);
      return u;
    },
    register: async (data) => {
      await api.register(data);
      persist(await api.login(data));
    },
    logout: () => persist(null),
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
