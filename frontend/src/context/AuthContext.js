import {onSessionExpired} from '../services/sessionEvents';
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
} from 'react';

import {
  authService,
} from '../services/authService';

const AuthContext =
  createContext(null);

export const AuthProvider = ({
  children,
}) => {
  const [user, setUser] =
    useState(null);

  const [isLoading, setIsLoading] =
    useState(true);

  // ==========================================================
  // CHECK STORED LOGIN
  // ==========================================================

  useEffect(() => {
    checkStoredAuth();
    return onSessionExpired(()=>setUser(null));
  }, []);

  const checkStoredAuth = async () => {
    try {
      const storedUser =
        await authService.getStoredUser();

      if (storedUser) {

        setUser(storedUser);
      }
    } catch (error) {
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================================
  // LOGIN
  // ==========================================================

  const login = async (
    email,
    password
  ) => {
    setIsLoading(true);

    try {
      const cleanEmail =
        String(email || '')
          .trim()
          .toLowerCase();

      const response =
        await authService.login({
          email: cleanEmail,
          password,
        });

      if (!response?.user) {
        throw new Error(
          'Login failed: user information was not received.'
        );
      }

      setUser(response.user);

      return response.user;
    } catch (error) {

      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================================
  // REGISTER
  // ==========================================================

  const register = async (
    userData
  ) => {
    setIsLoading(true);

    try {
      const response =
        await authService.register(
          userData
        );

      if (!response?.user) {
        throw new Error(
          'Registration failed: user information was not received.'
        );
      }

      setUser(response.user);

      return response.user;
    } catch (error) {

      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================================
  // UPDATE USER
  // ==========================================================

  const updateUser = async (
    updates
  ) => {
    try {
      const updatedUser =
        await authService.updateProfile(
          updates
        );

      if (!updatedUser) {
        throw new Error(
          'Profile update failed.'
        );
      }

      setUser(updatedUser);

      return updatedUser;
    } catch (error) {

      throw error;
    }
  };

  // ==========================================================
  // LOGOUT
  // ==========================================================

  const logout = async () => {

    try {
      await authService.logout();
    } catch (error) {
    } finally {
      setUser(null);
    }
  };

  // ==========================================================
  // CONTEXT
  // ==========================================================

  return (
    <AuthContext.Provider
      value={{
        user,

        isLoading,

        login,

        register,

        updateUser,

        logout,

        isAuthenticated:
          !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// ============================================================
// HOOK
// ============================================================

export const useAuth = () => {
  const context =
    useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within AuthProvider'
    );
  }

  return context;
};

export default AuthContext;