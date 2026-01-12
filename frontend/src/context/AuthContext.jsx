import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authAPI, setAuthToken } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const persist = (nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken) {
      localStorage.setItem('devinsight_token', nextToken);
      setAuthToken(nextToken);
    } else {
      localStorage.removeItem('devinsight_token');
      setAuthToken(null);
    }
    if (nextUser) {
      localStorage.setItem('devinsight_user', JSON.stringify(nextUser));
    } else {
      localStorage.removeItem('devinsight_user');
    }
  };

  const bootstrap = useCallback(() => {
    const savedToken = localStorage.getItem('devinsight_token');
    const savedUser = localStorage.getItem('devinsight_user');
    if (savedToken && savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        persist(savedToken, parsed);
      } catch (e) {
        persist(null, null);
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  const login = async (form) => {
    setError('');
    try {
      const res = await authAPI.login(form);
      // Backend returns: { success: true, data: { token, user } }
      if (res.success && res.data) {
        persist(res.data.token, res.data.user);
        return res.data;
      } else {
        throw new Error(res.error || 'Login failed');
      }
    } catch (error) {
      setError(error.response?.data?.error || error.message || 'Login failed');
      throw error;
    }
  };

  const signup = async (form) => {
    setError('');
    try {
      const res = await authAPI.signup(form);
      // Backend returns: { success: true, data: { token, user } }
      if (res.success && res.data) {
        persist(res.data.token, res.data.user);
        return res.data;
      } else {
        throw new Error(res.error || 'Signup failed');
      }
    } catch (error) {
      setError(error.response?.data?.error || error.message || 'Signup failed');
      throw error;
    }
  };

  const logout = () => {
    persist(null, null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        setError,
        login,
        signup,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

