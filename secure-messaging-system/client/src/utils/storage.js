import { openDB } from 'idb';

const DB_NAME = 'SecureMessagingDB';
const DB_VERSION = 1;
const STORE_NAME = 'keyStore';

// Initialize IndexedDB
export const initDB = async () => {
  try {
    const db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      }
    });
    return db;
  } catch (error) {
    console.error('Error initializing IndexedDB:', error);
    throw new Error('Failed to initialize database');
  }
};

// Store private key in IndexedDB
export const storePrivateKey = async (userId, privateKeyJWK) => {
  try {
    const db = await initDB();
    await db.put(STORE_NAME, privateKeyJWK, `privateKey_${userId}`);
    console.log('Private key stored successfully');
  } catch (error) {
    console.error('Error storing private key:', error);
    throw new Error('Failed to store private key');
  }
};

// Retrieve private key from IndexedDB
export const getPrivateKey = async (userId) => {
  try {
    const db = await initDB();
    const privateKeyJWK = await db.get(STORE_NAME, `privateKey_${userId}`);
    
    if (!privateKeyJWK) {
      throw new Error('Private key not found');
    }
    
    return privateKeyJWK;
  } catch (error) {
    console.error('Error retrieving private key:', error);
    throw error;
  }
};

// Check if private key exists
export const hasPrivateKey = async (userId) => {
  try {
    const db = await initDB();
    const privateKeyJWK = await db.get(STORE_NAME, `privateKey_${userId}`);
    return privateKeyJWK !== undefined;
  } catch (error) {
    console.error('Error checking private key:', error);
    return false;
  }
};

// Delete private key (logout)
export const deletePrivateKey = async (userId) => {
  try {
    const db = await initDB();
    await db.delete(STORE_NAME, `privateKey_${userId}`);
    console.log('Private key deleted successfully');
  } catch (error) {
    console.error('Error deleting private key:', error);
    throw new Error('Failed to delete private key');
  }
};

// Store session keys
export const storeSessionKey = async (sessionId, sessionKey) => {
  try {
    const db = await initDB();
    await db.put(STORE_NAME, sessionKey, `session_${sessionId}`);
    console.log('Session key stored successfully');
  } catch (error) {
    console.error('Error storing session key:', error);
    throw new Error('Failed to store session key');
  }
};

// Get session key
export const getSessionKey = async (sessionId) => {
  try {
    const db = await initDB();
    const sessionKey = await db.get(STORE_NAME, `session_${sessionId}`);
    
    if (!sessionKey) {
      throw new Error('Session key not found');
    }
    
    return sessionKey;
  } catch (error) {
    console.error('Error retrieving session key:', error);
    throw error;
  }
};

// Delete session key
export const deleteSessionKey = async (sessionId) => {
  try {
    const db = await initDB();
    await db.delete(STORE_NAME, `session_${sessionId}`);
    console.log('Session key deleted successfully');
  } catch (error) {
    console.error('Error deleting session key:', error);
    throw new Error('Failed to delete session key');
  }
};

// Clear all keys (complete logout)
export const clearAllKeys = async () => {
  try {
    const db = await initDB();
    await db.clear(STORE_NAME);
    console.log('All keys cleared successfully');
  } catch (error) {
    console.error('Error clearing keys:', error);
    throw new Error('Failed to clear keys');
  }
};

// ==================== ECDH Key Storage ====================

// Store ECDH private key
export const storeECDHPrivateKey = async (userId, privateKeyRaw) => {
  try {
    const db = await initDB();
    await db.put(STORE_NAME, privateKeyRaw, `ecdhPrivateKey_${userId}`);
    console.log('ECDH private key stored successfully');
  } catch (error) {
    console.error('Error storing ECDH private key:', error);
    throw new Error('Failed to store ECDH private key');
  }
};

// Get ECDH private key
export const getECDHPrivateKey = async (userId) => {
  try {
    const db = await initDB();
    const privateKeyRaw = await db.get(STORE_NAME, `ecdhPrivateKey_${userId}`);
    
    if (!privateKeyRaw) {
      throw new Error('ECDH private key not found');
    }
    
    return privateKeyRaw;
  } catch (error) {
    console.error('Error retrieving ECDH private key:', error);
    throw error;
  }
};

// Store signing key pair
export const storeSigningPrivateKey = async (userId, privateKeyJWK) => {
  try {
    const db = await initDB();
    await db.put(STORE_NAME, privateKeyJWK, `signingPrivateKey_${userId}`);
    console.log('Signing private key stored successfully');
  } catch (error) {
    console.error('Error storing signing private key:', error);
    throw new Error('Failed to store signing private key');
  }
};

// Get signing private key
export const getSigningPrivateKey = async (userId) => {
  try {
    const db = await initDB();
    const privateKeyJWK = await db.get(STORE_NAME, `signingPrivateKey_${userId}`);
    
    if (!privateKeyJWK) {
      throw new Error('Signing private key not found');
    }
    
    return privateKeyJWK;
  } catch (error) {
    console.error('Error retrieving signing private key:', error);
    throw error;
  }
};
