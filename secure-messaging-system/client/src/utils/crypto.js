// Cryptography utilities using Web Crypto API

// Generate RSA key pair (RSA-OAEP, 2048 bits)
export const generateRSAKeyPair = async () => {
  try {
    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: 'RSA-OAEP',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]), // 65537
        hash: 'SHA-256'
      },
      true, // extractable
      ['encrypt', 'decrypt']
    );

    return keyPair;
  } catch (error) {
    console.error('Error generating RSA key pair:', error);
    throw new Error('Failed to generate RSA key pair');
  }
};

// Export public key to PEM format
export const exportPublicKey = async (publicKey) => {
  try {
    const exported = await window.crypto.subtle.exportKey('spki', publicKey);
    const exportedAsString = arrayBufferToBase64(exported);
    const pemKey = `-----BEGIN PUBLIC KEY-----\n${exportedAsString}\n-----END PUBLIC KEY-----`;
    return pemKey;
  } catch (error) {
    console.error('Error exporting public key:', error);
    throw new Error('Failed to export public key');
  }
};

// Export private key to JWK format (for storage)
export const exportPrivateKey = async (privateKey) => {
  try {
    const exported = await window.crypto.subtle.exportKey('jwk', privateKey);
    return exported;
  } catch (error) {
    console.error('Error exporting private key:', error);
    throw new Error('Failed to export private key');
  }
};

// Import public key from PEM format
export const importPublicKey = async (pemKey) => {
  try {
    // Remove PEM headers and whitespace
    const pemContents = pemKey
      .replace('-----BEGIN PUBLIC KEY-----', '')
      .replace('-----END PUBLIC KEY-----', '')
      .replace(/\s/g, '');
    
    const binaryDer = base64ToArrayBuffer(pemContents);
    
    const publicKey = await window.crypto.subtle.importKey(
      'spki',
      binaryDer,
      {
        name: 'RSA-OAEP',
        hash: 'SHA-256'
      },
      true,
      ['encrypt']
    );

    return publicKey;
  } catch (error) {
    console.error('Error importing public key:', error);
    throw new Error('Failed to import public key');
  }
};

// Import private key from JWK format
export const importPrivateKey = async (jwkKey) => {
  try {
    const privateKey = await window.crypto.subtle.importKey(
      'jwk',
      jwkKey,
      {
        name: 'RSA-OAEP',
        hash: 'SHA-256'
      },
      true,
      ['decrypt']
    );

    return privateKey;
  } catch (error) {
    console.error('Error importing private key:', error);
    throw new Error('Failed to import private key');
  }
};

// Helper: Convert ArrayBuffer to Base64
export const arrayBufferToBase64 = (buffer) => {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
};

// Helper: Convert Base64 to ArrayBuffer
export const base64ToArrayBuffer = (base64) => {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
};

// Generate random IV for AES
export const generateIV = () => {
  return window.crypto.getRandomValues(new Uint8Array(12)); // 96 bits for GCM
};

// Generate random AES key
export const generateAESKey = async () => {
  try {
    const key = await window.crypto.subtle.generateKey(
      {
        name: 'AES-GCM',
        length: 256
      },
      true,
      ['encrypt', 'decrypt']
    );

    return key;
  } catch (error) {
    console.error('Error generating AES key:', error);
    throw new Error('Failed to generate AES key');
  }
};

// Encrypt with AES-GCM
export const encryptAES = async (key, data, iv) => {
  try {
    const encodedData = new TextEncoder().encode(data);
    
    const encrypted = await window.crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        tagLength: 128 // 128-bit authentication tag
      },
      key,
      encodedData
    );

    return encrypted;
  } catch (error) {
    console.error('Error encrypting with AES:', error);
    throw new Error('Failed to encrypt data');
  }
};

// Decrypt with AES-GCM
export const decryptAES = async (key, encryptedData, iv) => {
  try {
    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        tagLength: 128
      },
      key,
      encryptedData
    );

    const decodedData = new TextDecoder().decode(decrypted);
    return decodedData;
  } catch (error) {
    console.error('Error decrypting with AES:', error);
    throw new Error('Failed to decrypt data');
  }
};

// Export AES key to raw format
export const exportAESKey = async (key) => {
  try {
    const exported = await window.crypto.subtle.exportKey('raw', key);
    return arrayBufferToBase64(exported);
  } catch (error) {
    console.error('Error exporting AES key:', error);
    throw new Error('Failed to export AES key');
  }
};

// Import AES key from raw format
export const importAESKey = async (base64Key) => {
  try {
    const keyData = base64ToArrayBuffer(base64Key);
    
    const key = await window.crypto.subtle.importKey(
      'raw',
      keyData,
      {
        name: 'AES-GCM',
        length: 256
      },
      true,
      ['encrypt', 'decrypt']
    );

    return key;
  } catch (error) {
    console.error('Error importing AES key:', error);
    throw new Error('Failed to import AES key');
  }
};

// ==================== ECDH Functions ====================

// Generate ECDH key pair
export const generateECDHKeyPair = async () => {
  try {
    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: 'ECDH',
        namedCurve: 'P-256' // Using P-256 curve as per requirements
      },
      true,
      ['deriveKey', 'deriveBits']
    );

    return keyPair;
  } catch (error) {
    console.error('Error generating ECDH key pair:', error);
    throw new Error('Failed to generate ECDH key pair');
  }
};

// Export ECDH public key
export const exportECDHPublicKey = async (publicKey) => {
  try {
    const exported = await window.crypto.subtle.exportKey('raw', publicKey);
    return arrayBufferToBase64(exported);
  } catch (error) {
    console.error('Error exporting ECDH public key:', error);
    throw new Error('Failed to export ECDH public key');
  }
};

// Import ECDH public key
export const importECDHPublicKey = async (base64Key) => {
  try {
    const keyData = base64ToArrayBuffer(base64Key);
    
    const publicKey = await window.crypto.subtle.importKey(
      'raw',
      keyData,
      {
        name: 'ECDH',
        namedCurve: 'P-256'
      },
      true,
      []
    );

    return publicKey;
  } catch (error) {
    console.error('Error importing ECDH public key:', error);
    throw new Error('Failed to import ECDH public key');
  }
};

// Derive shared secret using ECDH
export const deriveSharedSecret = async (privateKey, publicKey) => {
  try {
    const sharedSecret = await window.crypto.subtle.deriveBits(
      {
        name: 'ECDH',
        public: publicKey
      },
      privateKey,
      256 // 256 bits
    );

    return sharedSecret;
  } catch (error) {
    console.error('Error deriving shared secret:', error);
    throw new Error('Failed to derive shared secret');
  }
};

// Derive session key from shared secret using HKDF
export const deriveSessionKey = async (sharedSecret, salt, info) => {
  try {
    // Import shared secret as key material
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      sharedSecret,
      { name: 'HKDF' },
      false,
      ['deriveKey']
    );

    // Derive AES-GCM key using HKDF
    const sessionKey = await window.crypto.subtle.deriveKey(
      {
        name: 'HKDF',
        hash: 'SHA-256',
        salt: new TextEncoder().encode(salt),
        info: new TextEncoder().encode(info)
      },
      keyMaterial,
      {
        name: 'AES-GCM',
        length: 256
      },
      true,
      ['encrypt', 'decrypt']
    );

    return sessionKey;
  } catch (error) {
    console.error('Error deriving session key:', error);
    throw new Error('Failed to derive session key');
  }
};

// ==================== Digital Signature Functions ====================

// Generate ECDSA key pair for signing
export const generateSigningKeyPair = async () => {
  try {
    const keyPair = await window.crypto.subtle.generateKey(
      {
        name: 'ECDSA',
        namedCurve: 'P-256'
      },
      true,
      ['sign', 'verify']
    );

    return keyPair;
  } catch (error) {
    console.error('Error generating signing key pair:', error);
    throw new Error('Failed to generate signing key pair');
  }
};

// Sign data with ECDSA
export const signData = async (privateKey, data) => {
  try {
    const encodedData = new TextEncoder().encode(data);
    
    const signature = await window.crypto.subtle.sign(
      {
        name: 'ECDSA',
        hash: 'SHA-256'
      },
      privateKey,
      encodedData
    );

    return arrayBufferToBase64(signature);
  } catch (error) {
    console.error('Error signing data:', error);
    throw new Error('Failed to sign data');
  }
};

// Verify signature with ECDSA
export const verifySignature = async (publicKey, signature, data) => {
  try {
    const signatureBuffer = base64ToArrayBuffer(signature);
    const encodedData = new TextEncoder().encode(data);
    
    const isValid = await window.crypto.subtle.verify(
      {
        name: 'ECDSA',
        hash: 'SHA-256'
      },
      publicKey,
      signatureBuffer,
      encodedData
    );

    return isValid;
  } catch (error) {
    console.error('Error verifying signature:', error);
    return false;
  }
};

// Export ECDSA public key
export const exportSigningPublicKey = async (publicKey) => {
  try {
    const exported = await window.crypto.subtle.exportKey('raw', publicKey);
    return arrayBufferToBase64(exported);
  } catch (error) {
    console.error('Error exporting signing public key:', error);
    throw new Error('Failed to export signing public key');
  }
};

// Import ECDSA public key
export const importSigningPublicKey = async (base64Key) => {
  try {
    const keyData = base64ToArrayBuffer(base64Key);
    
    const publicKey = await window.crypto.subtle.importKey(
      'raw',
      keyData,
      {
        name: 'ECDSA',
        namedCurve: 'P-256'
      },
      true,
      ['verify']
    );

    return publicKey;
  } catch (error) {
    console.error('Error importing signing public key:', error);
    throw new Error('Failed to import signing public key');
  }
};

// Export ECDSA private key (JWK)
export const exportSigningPrivateKey = async (privateKey) => {
  try {
    const exported = await window.crypto.subtle.exportKey('jwk', privateKey);
    return exported;
  } catch (error) {
    console.error('Error exporting signing private key:', error);
    throw new Error('Failed to export signing private key');
  }
};

// Import ECDSA private key (JWK)
export const importSigningPrivateKey = async (jwkKey) => {
  try {
    const privateKey = await window.crypto.subtle.importKey(
      'jwk',
      jwkKey,
      {
        name: 'ECDSA',
        namedCurve: 'P-256'
      },
      true,
      ['sign']
    );

    return privateKey;
  } catch (error) {
    console.error('Error importing signing private key:', error);
    throw new Error('Failed to import signing private key');
  }
};

// ==================== Utility Functions ====================

// Generate random nonce
export const generateNonce = () => {
  const array = new Uint8Array(16);
  window.crypto.getRandomValues(array);
  return arrayBufferToBase64(array.buffer);
};

// Create key confirmation hash
export const createKeyConfirmation = async (sessionKey, publicKey1, publicKey2) => {
  try {
    // Export session key
    const sessionKeyRaw = await window.crypto.subtle.exportKey('raw', sessionKey);
    
    // Concatenate data
    const data = new Uint8Array([
      ...new Uint8Array(sessionKeyRaw),
      ...new TextEncoder().encode(publicKey1),
      ...new TextEncoder().encode(publicKey2)
    ]);

    // Hash the data
    const hash = await window.crypto.subtle.digest('SHA-256', data);
    
    return arrayBufferToBase64(hash);
  } catch (error) {
    console.error('Error creating key confirmation:', error);
    throw new Error('Failed to create key confirmation');
  }
};

// ==================== File Encryption Functions ====================

// Read file as ArrayBuffer
export const readFileAsArrayBuffer = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsArrayBuffer(file);
  });
};

// Encrypt file with AES-GCM
export const encryptFile = async (sessionKey, fileArrayBuffer, iv) => {
  try {
    const encrypted = await window.crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        tagLength: 128
      },
      sessionKey,
      fileArrayBuffer
    );

    return encrypted;
  } catch (error) {
    console.error('Error encrypting file:', error);
    throw new Error('Failed to encrypt file');
  }
};

// Decrypt file with AES-GCM
export const decryptFile = async (sessionKey, encryptedData, iv) => {
  try {
    const decrypted = await window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        tagLength: 128
      },
      sessionKey,
      encryptedData
    );

    return decrypted;
  } catch (error) {
    console.error('Error decrypting file:', error);
    throw new Error('Failed to decrypt file');
  }
};

// Create downloadable file from ArrayBuffer
export const downloadFile = (arrayBuffer, filename, mimeType) => {
  const blob = new Blob([arrayBuffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};
