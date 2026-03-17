// COMPLETE Chat component with file upload/download functionality
import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  generateECDHKeyPair,
  exportECDHPublicKey,
  importECDHPublicKey,
  deriveSharedSecret,
  deriveSessionKey,
  generateSigningKeyPair,
  signData,
  exportSigningPrivateKey,
  encryptAES,
  decryptAES,
  generateIV,
  generateNonce,
  arrayBufferToBase64,
  base64ToArrayBuffer,
  createKeyConfirmation,
  importSigningPrivateKey,
  readFileAsArrayBuffer,
  encryptFile,
  decryptFile,
  downloadFile
} from '../utils/crypto';
import {
  storeSessionKey,
  storeSigningPrivateKey,
  getSigningPrivateKey,
  getSessionKey
} from '../utils/storage';
import { keyExchangeAPI, messageAPI, authAPI, fileAPI } from '../services/api';
import '../styles/Chat.css';

const Chat = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  
  const [recipientUsername, setRecipientUsername] = useState('');
  const [recipient, setRecipient] = useState(null);
  const [messages, setMessages] = useState([]);
  const [files, setFiles] = useState([]);
  const [decryptedMessages, setDecryptedMessages] = useState({});
  const [messageInput, setMessageInput] = useState('');
  const [sessionKey, setSessionKey] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [keyExchangeStatus, setKeyExchangeStatus] = useState('');
  const [sequenceNumber, setSequenceNumber] = useState(0);
  const [signingPrivateKey, setSigningPrivateKey] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  
  const messagesEndRef = useRef(null);
  const pollIntervalRef = useRef(null);
  const messagePollingRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const loadSigningKey = async () => {
      try {
        const signingKeyJWK = await getSigningPrivateKey(user.id);
        const privateKey = await importSigningPrivateKey(signingKeyJWK);
        setSigningPrivateKey(privateKey);
      } catch (error) {
        console.log('No signing key yet');
      }
    };
    if (user) loadSigningKey();
  }, [user]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, files]);

  useEffect(() => {
    if (recipient && sessionKey) {
      messagePollingRef.current = setInterval(async () => {
        await loadMessages(recipient.username);
        await loadFiles(recipient.username);
      }, 3000);
      
      return () => {
        if (messagePollingRef.current) {
          clearInterval(messagePollingRef.current);
        }
      };
    }
  }, [recipient, sessionKey]);

  useEffect(() => {
    const loadStoredSessionKey = async () => {
      if (!recipient || !sessionId) return;
      
      try {
        const storedKey = await getSessionKey(sessionId);
        if (storedKey) {
          setSessionKey(storedKey);
          console.log('Loaded session key from storage');
        }
      } catch (err) {
        console.log('No stored session key found');
      }
    };
    
    loadStoredSessionKey();
  }, [recipient, sessionId]);

  useEffect(() => {
    const decryptMessages = async () => {
      if (!sessionKey || messages.length === 0) return;
      
      console.log('Decrypting', messages.length, 'messages...');
      const decrypted = {};
      
      for (const msg of messages) {
        try {
          const ciphertextBuffer = base64ToArrayBuffer(msg.encryptedContent);
          const ivBuffer = base64ToArrayBuffer(msg.iv);
          const authTagBuffer = base64ToArrayBuffer(msg.authTag);
          
          const combined = new Uint8Array(ciphertextBuffer.byteLength + authTagBuffer.byteLength);
          combined.set(new Uint8Array(ciphertextBuffer), 0);
          combined.set(new Uint8Array(authTagBuffer), ciphertextBuffer.byteLength);
          
          const decryptedText = await decryptAES(sessionKey, combined.buffer, ivBuffer);
          decrypted[msg._id] = decryptedText;
          
        } catch (err) {
          console.error('Decrypt error for message', msg._id, ':', err);
          decrypted[msg._id] = '[Decryption failed]';
        }
      }
      
      setDecryptedMessages(decrypted);
      console.log('Finished decrypting all messages');
    };
    
    decryptMessages();
  }, [messages, sessionKey]);

  const startChat = async () => {
    if (!recipientUsername.trim()) {
      setError('Please enter a username');
      return;
    }

    try {
      setLoading(true);
      setError('');
      setKeyExchangeStatus('Looking up user...');

      const response = await authAPI.getUserByUsername(recipientUsername.trim());
      
      if (!response.success) {
        setError('User not found');
        setLoading(false);
        return;
      }

      const foundUser = response.user;
      setRecipient(foundUser);
      
      setKeyExchangeStatus('Checking for pending requests...');
      
      try {
        const pendingResponse = await keyExchangeAPI.getPendingForRecipient(user.username);
        
        if (pendingResponse.success && pendingResponse.data && pendingResponse.data.length > 0) {
          const pendingSession = pendingResponse.data.find(
            s => s.initiatorUsername === recipientUsername.trim()
          );
          
          if (pendingSession) {
            console.log('Found pending session - auto-responding!');
            setKeyExchangeStatus('Found pending request! Responding...');
            await respondToSession(pendingSession, foundUser);
            setLoading(false);
            return;
          }
        }
      } catch (pendingErr) {
        console.log('No pending sessions (normal)');
      }

      await initiateNewSession(foundUser);

    } catch (err) {
      console.error('Start chat error:', err);
      setError(err.response?.data?.message || 'Failed to start chat');
    } finally {
      setLoading(false);
    }
  };

  const respondToSession = async (pendingSession, recipientUser) => {
    try {
      let signingKey = signingPrivateKey;
      if (!signingKey) {
        const signingKeyPair = await generateSigningKeyPair();
        signingKey = signingKeyPair.privateKey;
        const signingPrivateKeyJWK = await exportSigningPrivateKey(signingKey);
        await storeSigningPrivateKey(user.id, signingPrivateKeyJWK);
        setSigningPrivateKey(signingKey);
      }

      const ecdhKeyPair = await generateECDHKeyPair();
      const ecdhPublicKey = await exportECDHPublicKey(ecdhKeyPair.publicKey);
      const signature = await signData(signingKey, ecdhPublicKey);

      const response = await keyExchangeAPI.respond({
        sessionId: pendingSession.sessionId,
        ecdhPublicKey,
        signature
      });

      if (response.success) {
        const initiatorPublicKey = await importECDHPublicKey(response.data.initiatorECDHPublicKey);
        const sharedSecret = await deriveSharedSecret(ecdhKeyPair.privateKey, initiatorPublicKey);
        const derivedSessionKey = await deriveSessionKey(sharedSecret, 'secure-messaging-salt', 'session-key-info');
        const confirmation = await createKeyConfirmation(derivedSessionKey, response.data.initiatorECDHPublicKey, ecdhPublicKey);

        await keyExchangeAPI.confirm({ sessionId: pendingSession.sessionId, confirmation });
        await storeSessionKey(pendingSession.sessionId, derivedSessionKey);
        
        setSessionKey(derivedSessionKey);
        setSessionId(pendingSession.sessionId);
        setKeyExchangeStatus('Complete! You can now send encrypted messages.');
        
        await loadMessages(recipientUser.username);
        await loadFiles(recipientUser.username);
        
        console.log('KEY EXCHANGE SUCCESSFUL (RESPONDED)!');
      }
    } catch (err) {
      console.error('Respond error:', err);
      setError('Failed to respond: ' + err.message);
      setKeyExchangeStatus('Failed to respond');
    }
  };

  const initiateNewSession = async (targetUser) => {
    try {
      setKeyExchangeStatus('Initiating key exchange...');

      let signingKey = signingPrivateKey;
      if (!signingKey) {
        const signingKeyPair = await generateSigningKeyPair();
        signingKey = signingKeyPair.privateKey;
        const signingPrivateKeyJWK = await exportSigningPrivateKey(signingKey);
        await storeSigningPrivateKey(user.id, signingPrivateKeyJWK);
        setSigningPrivateKey(signingKey);
      }

      const ecdhKeyPair = await generateECDHKeyPair();
      const ecdhPublicKey = await exportECDHPublicKey(ecdhKeyPair.publicKey);
      const signature = await signData(signingKey, ecdhPublicKey);

      const keyExchangeResponse = await keyExchangeAPI.initiate({
        recipientUsername: targetUser.username,
        ecdhPublicKey,
        signature
      });

      setSessionId(keyExchangeResponse.data.sessionId);
      setKeyExchangeStatus('Waiting for ' + targetUser.username + '...');
      window.tempECDH = ecdhKeyPair.privateKey;

      await loadMessages(targetUser.username);
      await loadFiles(targetUser.username);

      let pollCount = 0;
      pollIntervalRef.current = setInterval(async () => {
        pollCount++;
        try {
          const sessionResponse = await keyExchangeAPI.getSession(keyExchangeResponse.data.sessionId);
          console.log('Poll ' + pollCount + ': Status = ' + sessionResponse.data.status);
          
          if (sessionResponse.data.status === 'responded' || sessionResponse.data.status === 'confirmed') {
            clearInterval(pollIntervalRef.current);
            if (sessionResponse.data.responderECDHPublicKey) {
              await completeKeyExchange(keyExchangeResponse.data.sessionId, sessionResponse.data);
            }
          }
        } catch (err) {
          console.error('Poll error:', err);
        }
      }, 3000);

      setTimeout(() => {
        if (pollIntervalRef.current) {
          clearInterval(pollIntervalRef.current);
          setKeyExchangeStatus('Key exchange timed out');
        }
      }, 120000);

    } catch (err) {
      console.error('Initiate error:', err);
      setError('Failed to initiate: ' + err.message);
      throw err;
    }
  };

  const completeKeyExchange = async (sid, sessionData) => {
    try {
      setKeyExchangeStatus('Completing...');

      const responderPublicKey = await importECDHPublicKey(sessionData.responderECDHPublicKey);
      const sharedSecret = await deriveSharedSecret(window.tempECDH, responderPublicKey);
      const derivedSessionKey = await deriveSessionKey(sharedSecret, 'secure-messaging-salt', 'session-key-info');
      const confirmation = await createKeyConfirmation(derivedSessionKey, sessionData.initiatorECDHPublicKey, sessionData.responderECDHPublicKey);

      await keyExchangeAPI.confirm({ sessionId: sid, confirmation });
      await storeSessionKey(sid, derivedSessionKey);
      
      setSessionKey(derivedSessionKey);
      setKeyExchangeStatus('Complete! You can now send encrypted messages.');
      delete window.tempECDH;
      
      console.log('KEY EXCHANGE SUCCESSFUL (INITIATED)!');
      
      if (recipient && recipient.username) {
        await loadMessages(recipient.username);
        await loadFiles(recipient.username);
      }
      
    } catch (err) {
      console.error('Complete error:', err);
      setKeyExchangeStatus('Failed');
      setError('Key exchange failed: ' + err.message);
    }
  };

  const loadMessages = async (username) => {
    try {
      const response = await messageAPI.getMessages(username);
      if (response.success) {
        setMessages(response.data);
        
        if (response.data.length > 0) {
          const maxSeq = Math.max(...response.data.map(m => m.sequenceNumber || 0));
          setSequenceNumber(maxSeq + 1);
        } else {
          setSequenceNumber(0);
        }
      }
    } catch (err) {
      console.error('Load messages error:', err);
    }
  };

  const loadFiles = async (username) => {
    try {
      const response = await fileAPI.getUserFiles(username);
      if (response.success) {
        setFiles(response.data);
        console.log('Loaded', response.data.length, 'files');
      }
    } catch (err) {
      console.error('Load files error:', err);
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !sessionKey || !recipient) {
      setError('Complete key exchange first');
      return;
    }

    try {
      const iv = generateIV();
      const encryptedContent = await encryptAES(sessionKey, messageInput.trim(), iv);
      const encryptedArray = new Uint8Array(encryptedContent);
      const ciphertext = encryptedArray.slice(0, -16);
      const authTag = encryptedArray.slice(-16);
      const nonce = generateNonce();
      const timestamp = new Date().toISOString();
      const dataToSign = arrayBufferToBase64(ciphertext.buffer) + arrayBufferToBase64(iv) + nonce + timestamp;
      const signature = await signData(signingPrivateKey, dataToSign);

      const response = await messageAPI.send({
        recipientUsername: recipient.username,
        encryptedContent: arrayBufferToBase64(ciphertext.buffer),
        iv: arrayBufferToBase64(iv),
        authTag: arrayBufferToBase64(authTag.buffer),
        nonce,
        sequenceNumber,
        signature,
        timestamp
      });

      if (response.success) {
        setSequenceNumber(prev => prev + 1);
        setMessageInput('');
        await loadMessages(recipient.username);
        console.log('Message sent!');
      } else {
        setError('Failed to send message');
      }
    } catch (err) {
      console.error('Send error:', err);
      setError('Failed to send: ' + err.message);
    }
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!sessionKey || !recipient) {
      setError('Complete key exchange first');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File too large (max 10MB)');
      return;
    }

    try {
      setLoading(true);
      setUploadProgress(0);
      setError('');

      const fileBuffer = await readFileAsArrayBuffer(file);
      setUploadProgress(25);

      const iv = generateIV();
      const encryptedFileBuffer = await encryptFile(sessionKey, fileBuffer, iv);
      setUploadProgress(50);

      const encryptedArray = new Uint8Array(encryptedFileBuffer);
      const ciphertext = encryptedArray.slice(0, -16);
      const authTag = encryptedArray.slice(-16);

      const encryptedData = arrayBufferToBase64(ciphertext.buffer);
      const ivBase64 = arrayBufferToBase64(iv);
      const authTagBase64 = arrayBufferToBase64(authTag.buffer);

      setUploadProgress(75);

      const dataToSign = encryptedData + ivBase64 + file.name + file.type;
      const signature = await signData(signingPrivateKey, dataToSign);

      const response = await fileAPI.upload({
        recipientUsername: recipient.username,
        encryptedData,
        iv: ivBase64,
        authTag: authTagBase64,
        signature,
        originalName: file.name,
        mimeType: file.type,
        size: file.size,
        sessionId
      });

      if (response.success) {
        setUploadProgress(100);
        console.log('File uploaded!');
        await loadFiles(recipient.username);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      }

    } catch (err) {
      console.error('File upload error:', err);
      setError('Failed to upload file: ' + err.message);
    } finally {
      setLoading(false);
      setTimeout(() => setUploadProgress(0), 1000);
    }
  };

  const handleDownloadFile = async (file) => {
    try {
      setLoading(true);
      setError('');

      const response = await fileAPI.download(file._id);
      if (!response.success) {
        throw new Error('Failed to download file');
      }

      const fileData = response.data;

      const ciphertextBuffer = base64ToArrayBuffer(fileData.encryptedData);
      const ivBuffer = base64ToArrayBuffer(fileData.iv);
      const authTagBuffer = base64ToArrayBuffer(fileData.authTag);

      const combined = new Uint8Array(ciphertextBuffer.byteLength + authTagBuffer.byteLength);
      combined.set(new Uint8Array(ciphertextBuffer), 0);
      combined.set(new Uint8Array(authTagBuffer), ciphertextBuffer.byteLength);

      const decryptedBuffer = await decryptFile(sessionKey, combined.buffer, ivBuffer);
      downloadFile(decryptedBuffer, fileData.originalName, fileData.mimeType);

      console.log('File downloaded and decrypted!');

    } catch (err) {
      console.error('Download error:', err);
      setError('Failed to download file: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-container">
      <header className="chat-header">
        <div className="header-content">
          <h1>Secure Messaging</h1>
          <div className="user-info">
            <span className="username">{user?.username}</span>
            <button onClick={() => { logout(); navigate('/login'); }} className="logout-button">Logout</button>
          </div>
        </div>
      </header>

      <main className="chat-main">
        {!recipient ? (
          <div className="start-chat-container">
            <div className="start-chat-card">
              <h2>Start Secure Chat</h2>
              <p style={{color: '#d9534f', fontWeight: 'bold'}}>Username is CASE-SENSITIVE!</p>
              {error && <div className="error-message">{error}</div>}
              {keyExchangeStatus && <div className="status-message">{keyExchangeStatus}</div>}
              <input 
                type="text" 
                value={recipientUsername} 
                onChange={(e) => setRecipientUsername(e.target.value)} 
                placeholder="Enter EXACT username" 
                disabled={loading}
                onKeyPress={(e) => e.key === 'Enter' && !loading && startChat()} 
              />
              <button onClick={startChat} disabled={loading}>
                {loading ? 'Connecting...' : 'Start Chat'}
              </button>
              
              <div style={{marginTop: '20px', padding: '15px', background: '#d4edda', borderRadius: '8px', fontSize: '13px'}}>
                <strong>E2E ENCRYPTED CHAT</strong>
                <p style={{marginTop: '10px', textAlign: 'left'}}>
                  Messages and files are encrypted end-to-end using AES-256-GCM. The server cannot read your content!
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="chat-window">
            <div className="chat-recipient">
              <h3>Chat with {recipient.username}</h3>
              {keyExchangeStatus && <span className="key-status">{keyExchangeStatus}</span>}
            </div>
            
            {keyExchangeStatus && keyExchangeStatus.includes('Waiting') && (
              <div style={{padding: '20px', background: '#fff3cd', margin: '10px', borderRadius: '8px'}}>
                <p style={{margin: '0 0 10px 0', fontWeight: 'bold'}}>Waiting for {recipient.username}...</p>
                <p style={{margin: '0', fontSize: '13px', color: '#856404'}}>
                  Ask them to start a chat with: <strong>{user.username}</strong>
                </p>
              </div>
            )}

            {error && (
              <div style={{padding: '15px', background: '#f8d7da', margin: '10px', borderRadius: '8px', color: '#721c24'}}>
                <strong>Error:</strong> {error}
              </div>
            )}

            <div className="messages-container">
              {messages.length === 0 && files.length === 0 ? (
                <div className="no-messages">
                  <p>No messages yet</p>
                  <p className="encryption-note">All messages are E2E encrypted</p>
                </div>
              ) : (
                <>
                  {[...messages.map(m => ({...m, type: 'message'})), ...files.map(f => ({...f, type: 'file'}))]
                    .sort((a, b) => new Date(a.timestamp || a.createdAt) - new Date(b.timestamp || b.createdAt))
                    .map((item) => (
                      item.type === 'message' ? (
                        <div key={item._id} className={'message ' + (item.senderId === user.id ? 'sent' : 'received')}>
                          <div className="message-content">
                            <p>{decryptedMessages[item._id] || 'Decrypting...'}</p>
                            <span className="message-time">
                              {new Date(item.timestamp).toLocaleTimeString([], { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </span>
                            <small style={{fontSize: '10px', opacity: 0.7}}>E2E Encrypted</small>
                          </div>
                        </div>
                      ) : (
                        <div key={item._id} className={'message file-message ' + (item.senderId === user.id ? 'sent' : 'received')}>
                          <div className="message-content">
                            <div style={{display: 'flex', alignItems: 'center', gap: '10px', padding: '10px', background: '#f0f0f0', borderRadius: '8px'}}>
                              <span style={{fontSize: '24px'}}>[FILE]</span>
                              <div style={{flex: 1}}>
                                <strong style={{display: 'block', fontSize: '14px'}}>{item.originalName}</strong>
                                <small style={{display: 'block', color: '#666'}}>{(item.size / 1024).toFixed(2)} KB</small>
                              </div>
                              <button 
                                onClick={() => handleDownloadFile(item)}
                                disabled={loading}
                                style={{
                                  padding: '8px 15px',
                                  background: '#007bff',
                                  color: 'white',
                                  border: 'none',
                                  borderRadius: '5px',
                                  cursor: loading ? 'not-allowed' : 'pointer',
                                  fontSize: '12px'
                                }}
                              >
                                Download
                              </button>
                            </div>
                            <span className="message-time">
                              {new Date(item.createdAt).toLocaleTimeString([], { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </span>
                            <small style={{fontSize: '10px', opacity: 0.7}}>E2E Encrypted File</small>
                          </div>
                        </div>
                      )
                    ))}
                </>
              )}
              <div ref={messagesEndRef} />
            </div>
            
            {uploadProgress > 0 && (
              <div style={{padding: '10px', background: '#e9ecef', margin: '10px', borderRadius: '5px'}}>
                <div style={{height: '20px', background: '#fff', borderRadius: '10px', overflow: 'hidden', position: 'relative'}}>
                  <div style={{
                    width: uploadProgress + '%',
                    height: '100%',
                    background: 'linear-gradient(90deg, #007bff, #0056b3)',
                    transition: 'width 0.3s ease',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontSize: '12px',
                    fontWeight: 'bold'
                  }}>
                    {uploadProgress}%
                  </div>
                </div>
              </div>
            )}
            
            <form onSubmit={sendMessage} style={{display: 'flex', gap: '10px', padding: '10px'}}>
              <input 
                type="text" 
                value={messageInput} 
                onChange={(e) => setMessageInput(e.target.value)} 
                placeholder={sessionKey ? 'Type your message...' : 'Waiting for key exchange...'} 
                disabled={!sessionKey}
                style={{flex: 1, padding: '10px', borderRadius: '5px', border: '1px solid #ccc'}}
              />
              <input 
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                style={{display: 'none'}}
              />
              <button 
                type="button"
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                disabled={!sessionKey || loading}
                style={{
                  padding: '10px 15px',
                  background: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: (!sessionKey || loading) ? 'not-allowed' : 'pointer',
                  fontSize: '18px'
                }}
                title="Attach file"
              >
                Attach
              </button>
              <button 
                type="submit" 
                disabled={!sessionKey || !messageInput.trim()}
                style={{
                  padding: '10px 20px',
                  background: sessionKey && messageInput.trim() ? '#007bff' : '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '5px',
                  cursor: (!sessionKey || !messageInput.trim()) ? 'not-allowed' : 'pointer'
                }}
              >
                Send
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
};

export default Chat;