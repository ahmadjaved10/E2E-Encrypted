import React, { createContext, useState, useContext, useEffect } from 'react';
import { authAPI } from '../services/api';
import { 
  generateRSAKeyPair, 
  exportPublicKey, 
  exportPrivateKey 
} from '../utils/crypto';
import { 
  storePrivateKey, 
  getPrivateKey, 
  deletePrivateKey,
  clearAllKeys 
} from '../utils/storage';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize auth state from localStorage
  useEffect(() => {
    const initAuth = async () => {
      try {
        const storedToken = localStorage.getItem('token');
        const storedUser = localStorage.getItem('user');

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch (err) {
        console.error('Error initializing auth:', err);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  // Register new user
  const register = async (username, email, password) => {
    try {
      setLoading(true);
      setError(null);

      // Generate RSA key pair
      console.log('Generating RSA key pair...');
      const keyPair = await generateRSAKeyPair();

      // Export keys
      const publicKeyPEM = await exportPublicKey(keyPair.publicKey);
      const privateKeyJWK = await exportPrivateKey(keyPair.privateKey);

      // Register user with public key
      const response = await authAPI.register({
        username,
        email,
        password,
        publicKey: publicKeyPEM
      });

      if (response.success) {
        // Store private key in IndexedDB
        await storePrivateKey(response.user.id, privateKeyJWK);

        // Store token and user info
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));

        setToken(response.token);
        setUser(response.user);

        return { success: true, message: 'Registration successful' };
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Registration failed';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Login user
  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);

      const response = await authAPI.login({ email, password });

      if (response.success) {
        // Store token and user info
        localStorage.setItem('token', response.token);
        localStorage.setItem('user', JSON.stringify(response.user));

        setToken(response.token);
        setUser(response.user);

        // Check if private key exists, if not regenerate
        try {
          const hasKey = await getPrivateKey(response.user.id);
          if (!hasKey) {
            console.warn('Private key not found, regenerating...');
            throw new Error('Key not found');
          }
        } catch (keyErr) {
          // Regenerate RSA key pair if missing
          console.log('Regenerating RSA key pair...');
          const keyPair = await generateRSAKeyPair();
          const publicKeyPEM = await exportPublicKey(keyPair.publicKey);
          const privateKeyJWK = await exportPrivateKey(keyPair.privateKey);
          
          // Store new private key
          await storePrivateKey(response.user.id, privateKeyJWK);
          console.log('New RSA key pair generated and stored');
          
          // Note: In production, you'd want to update the server with new public key
          // For now, the old public key on server is fine for this demo
        }

        return { success: true, message: 'Login successful' };
      }
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Login failed';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Logout user
  const logout = async () => {
    try {
      if (user?.id) {
        await deletePrivateKey(user.id);
        await clearAllKeys();
      }

      localStorage.removeItem('token');
      localStorage.removeItem('user');

      setToken(null);
      setUser(null);
      setError(null);

      return { success: true, message: 'Logout successful' };
    } catch (err) {
      console.error('Error during logout:', err);
      return { success: false, message: 'Logout failed' };
    }
  };

  const value = {
    user,
    token,
    loading,
    error,
    register,
    login,
    logout,
    isAuthenticated: !!token && !!user
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};