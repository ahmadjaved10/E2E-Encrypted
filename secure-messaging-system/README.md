# Secure End-to-End Encrypted Messaging & File-Sharing System

## 📋 Iteration 3 - Completed Features

### Backend
- ✅ Encrypted file upload and storage
- ✅ File download and decryption
- ✅ File metadata management
- ✅ Replay attack protection for files (nonces)
- ✅ File size limits and validation
- ✅ Enhanced security logging
- ✅ MITM attack demonstration script
- ✅ Replay attack demonstration script

### Frontend
- ✅ File encryption before upload (AES-256-GCM)
- ✅ File selection and upload UI
- ✅ Encrypted file download
- ✅ Client-side file decryption
- ✅ File list display with metadata
- ✅ Automatic file download trigger

### Security Demonstrations
- ✅ **MITM Attack Demo** - Shows vulnerability without signatures and protection with signatures
- ✅ **Replay Attack Demo** - Demonstrates nonce, timestamp, and sequence number protection
- ✅ **STRIDE Threat Model** - Comprehensive threat analysis document
- ✅ **Attack Prevention Verification** - Logs showing rejected attacks

### Documentation
- ✅ Complete STRIDE threat model analysis
- ✅ Attack demonstration documentation
- ✅ Risk matrix and mitigation strategies
- ✅ Production readiness recommendations

## 📋 All Completed Features (Iterations 1-3)

### Backend
- ✅ Custom ECDH key exchange protocol implementation
- ✅ Digital signature verification for key exchange
- ✅ Session key derivation using HKDF
- ✅ Encrypted message storage with metadata
- ✅ Replay attack protection (nonces, timestamps, sequence numbers)
- ✅ Real-time messaging with Socket.io
- ✅ Message delivery and read status tracking
- ✅ Security event logging for key exchange and messages

### Frontend
- ✅ ECDH key pair generation (P-256 curve)
- ✅ ECDSA signing key generation for authentication
- ✅ Secure key exchange protocol implementation
- ✅ Session key derivation (ECDH + HKDF)
- ✅ End-to-end message encryption (AES-256-GCM)
- ✅ Message signing and verification
- ✅ Real-time message delivery via WebSocket
- ✅ Replay attack protection (nonce generation and validation)
- ✅ Chat interface with encrypted messaging

### Security Features Implemented
- 🔒 **Key Exchange Protocol:**
  - ECDH (Elliptic Curve Diffie-Hellman) with P-256 curve
  - Digital signatures (ECDSA) for authentication
  - Session key derivation using HKDF-SHA256
  - Key confirmation messages
  
- 🔒 **Message Encryption:**
  - AES-256-GCM (Authenticated Encryption)
  - Unique IV per message (96-bit)
  - Authentication tag (128-bit)
  - Digital signatures on encrypted content
  
- 🔒 **Replay Attack Protection:**
  - Cryptographic nonces (unique per message)
  - Message timestamps (5-minute validity window)
  - Sequence numbers for ordering
  - Server-side nonce tracking

- 🔒 **Real-time Security:**
  - WebSocket connections for instant delivery
  - Socket authentication
  - Encrypted message notifications

## 🔐 Cryptographic Protocol Details

### Key Exchange Protocol Flow

**Step 1: Initiation**
```
Initiator → Server:
- Generate ephemeral ECDH key pair
- Sign ECDH public key with ECDSA
- Send: (ECDH_Pub_Initiator, Signature_Initiator, Recipient_ID)
```

**Step 2: Response**
```
Responder → Server:
- Receive initiator's ECDH public key
- Generate own ephemeral ECDH key pair
- Sign ECDH public key with ECDSA
- Send: (ECDH_Pub_Responder, Signature_Responder, Session_ID)
```

**Step 3: Key Derivation**
```
Both Parties (Client-Side):
1. Verify signatures
2. Compute shared secret: ECDH(ECDH_Priv_Local, ECDH_Pub_Remote)
3. Derive session key: HKDF(shared_secret, salt, info)
4. Create confirmation: SHA256(session_key || public_keys)
5. Send confirmation to server
```

**Step 4: Confirmation**
```
Both Parties → Server:
- Send key confirmation hash
- Server verifies both confirmations match
- Session established
```

### Message Encryption Flow

**Sending**
```
1. Generate random IV (96-bit)
2. Generate unique nonce (128-bit)
3. Get current timestamp
4. Encrypt: AES-256-GCM(session_key, message, IV) → ciphertext + auth_tag
5. Sign: ECDSA(signing_key, ciphertext || IV || nonce || timestamp)
6. Send: (ciphertext, IV, auth_tag, nonce, sequence_num, signature, timestamp)
```

**Receiving**
```
1. Verify nonce is unique
2. Verify timestamp is within 5 minutes
3. Verify signature
4. Decrypt: AES-256-GCM(session_key, ciphertext, IV, auth_tag)
5. Display decrypted message
```

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (running locally or connection string)
- npm or yarn

### Backend Setup

1. Navigate to server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
Edit `.env` file and update if needed:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/secure_messaging
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_12345
JWT_EXPIRE=7d
NODE_ENV=development
CLIENT_URL=http://localhost:3000
```

4. Start MongoDB (if running locally):
```bash
mongod
```

5. Start the server:
```bash
npm start
```

Server will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to client directory:
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

Application will open on `http://localhost:3000`

## 📝 Testing the Application

### Complete End-to-End Encrypted Chat Test

1. **Register Two Users:**
   - Open two browser windows (or use incognito)
   - Register User A in window 1
   - Register User B in window 2

2. **Start Key Exchange:**
   - User A: Click "Start Secure Chat"
   - Enter User B's username
   - Click "Start Chat"
   - System initiates ECDH key exchange

3. **Complete Key Exchange:**
   - User B will see key exchange request
   - User B accepts and responds with their ECDH public key
   - Both parties derive session key using HKDF
   - Key confirmation messages exchanged

4. **Send Encrypted Messages:**
   - Once "Key exchange complete! ✓" appears
   - Type message and send
   - Message encrypted with AES-256-GCM before sending
   - Real-time delivery via WebSocket
   - Replay protection automatically applied

5. **Verify Security Features:**
   - Check browser console for cryptographic operations
   - Inspect network tab - only ciphertext transmitted
   - Check server logs for security events
   - Verify nonce uniqueness and timestamp validation

## 🔍 Security Logging

Security logs are stored in `server/logs/security_audit.log`

New log events include:
- Key exchange attempts (initiated, responded, confirmed)
- Message encryption/decryption events
- Replay attack detections
- Invalid signature detections
- Metadata access logs

Example log entry:
```json
{
  "timestamp": "2024-12-01T13:45:23.456Z",
  "type": "KEY_EXCHANGE",
  "sessionId": "abc123...",
  "initiator": "alice",
  "responder": "bob",
  "action": "confirmed"
}
```

## 📂 Project Structure (Updated)

```
secure-messaging-system/
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── keyExchangeController.js      [NEW]
│   │   └── messageController.js          [NEW]
│   ├── middleware/
│   │   ├── auth.js
│   │   └── securityLogger.js
│   ├── models/
│   │   ├── User.js
│   │   ├── KeyExchange.js                [NEW]
│   │   └── Message.js                    [NEW]
│   ├── routes/
│   │   ├── auth.js
│   │   ├── keyExchange.js                [NEW]
│   │   └── messages.js                   [NEW]
│   ├── logs/
│   │   └── security_audit.log
│   ├── .env
│   ├── package.json
│   └── server.js                         [UPDATED - Socket.io]
└── client/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── Login.js
    │   │   ├── Register.js
    │   │   ├── Dashboard.js              [UPDATED]
    │   │   ├── Chat.js                   [NEW]
    │   │   └── PrivateRoute.js
    │   ├── context/
    │   │   └── AuthContext.js
    │   ├── services/
    │   │   ├── api.js                    [UPDATED]
    │   │   └── socket.js                 [NEW]
    │   ├── styles/
    │   │   ├── Auth.css
    │   │   ├── Dashboard.css             [UPDATED]
    │   │   └── Chat.css                  [NEW]
    │   ├── utils/
    │   │   ├── crypto.js                 [UPDATED - ECDH/ECDSA]
    │   │   └── storage.js                [UPDATED]
    │   ├── App.js                        [UPDATED]
    │   ├── App.css
    │   ├── index.js
    │   └── index.css
    ├── .env
    └── package.json
```

## 🎯 API Endpoints (Updated)

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)
- `GET /api/auth/user/:username` - Get user by username (protected)

### Key Exchange [NEW]
- `POST /api/keyexchange/initiate` - Initiate key exchange
- `POST /api/keyexchange/respond` - Respond to key exchange
- `POST /api/keyexchange/confirm` - Confirm key exchange
- `GET /api/keyexchange/:sessionId` - Get session details

### Messages [NEW]
- `POST /api/messages/send` - Send encrypted message
- `GET /api/messages/:username` - Get conversation messages
- `PUT /api/messages/read/:username` - Mark messages as read
- `GET /api/messages/conversations` - Get all conversations

### WebSocket Events [NEW]
- `authenticate` - Authenticate socket connection
- `message:sent` - Notify message sent
- `message:received` - Receive message notification
- `typing:start/stop` - Typing indicators
- `keyexchange:initiated/responded` - Key exchange notifications

## 🛡️ Replay Attack Protection

The system implements three layers of replay protection:

1. **Nonces:** 
   - 128-bit cryptographic nonces
   - Unique per message
   - Server tracks used nonces
   - Database uniqueness constraint

2. **Timestamps:**
   - ISO 8601 format
   - 5-minute validity window
   - Server validates age
   - Prevents old message replay

3. **Sequence Numbers:**
   - Client-side counter
   - Increments per message
   - Enables message ordering
   - Detects missing messages

## 🧪 Testing Replay Attacks

To test replay protection:

1. Send a message normally
2. Capture the request in browser DevTools
3. Try to replay the exact same request
4. Server will reject with "Replay attack detected"
5. Check security logs for detection event

## 🎭 Security Attack Demonstrations

### Running the Demonstrations

Navigate to the server directory and run:

```bash
cd server
./run_demos.sh
```

This will present you with options to run:
1. **MITM Attack Demo** - Shows how Man-in-the-Middle attacks work and how digital signatures prevent them
2. **Replay Attack Demo** - Demonstrates replay attack scenarios and our multi-layer protection
3. **All Demos** - Runs both demonstrations sequentially

### Manual Demo Execution

```bash
# MITM Attack Demo
node demos/mitm_attack_demo.js

# Replay Attack Demo
node demos/replay_attack_demo.js
```

### What the Demos Show

**MITM Attack Demo:**
- ✅ Scenario 1: Key exchange WITHOUT signatures (VULNERABLE)
  - Shows attacker successfully intercepting and replacing public keys
  - Demonstrates how attacker can decrypt all messages
- ✅ Scenario 2: Key exchange WITH signatures (PROTECTED)
  - Shows signature verification detecting tampered keys
  - Demonstrates attack prevention and rejection

**Replay Attack Demo:**
- ✅ Scenario 1: System WITHOUT protection (VULNERABLE)
  - Shows same message being processed multiple times
  - Demonstrates unauthorized repeated transactions
- ✅ Scenario 2: Nonce protection (PROTECTED)
  - Shows duplicate nonce detection
  - Demonstrates message rejection
- ✅ Scenario 3: Timestamp protection (PROTECTED)
  - Shows old message rejection
  - Demonstrates time-based validation
- ✅ Scenario 4: Sequence numbers (PROTECTED)
  - Shows out-of-order detection
  - Demonstrates ordering verification

### Viewing Security Logs

```bash
# Watch security logs in real-time
tail -f server/logs/security_audit.log

# View recent security events
tail -100 server/logs/security_audit.log
```

Log events include:
- Key exchange attempts and confirmations
- Message encryption/decryption
- Replay attack detections
- Invalid signature detections
- File upload/download events

## 📚 Threat Model Documentation

A comprehensive STRIDE threat analysis is available in `THREAT_MODEL.md`:

```bash
# View threat model
cat THREAT_MODEL.md

# Or open in your preferred viewer
```

The threat model covers:
- **Spoofing** - Identity attacks and MITM
- **Tampering** - Message and key exchange integrity
- **Repudiation** - Non-repudiation through signatures
- **Information Disclosure** - Eavesdropping and data breaches
- **Denial of Service** - Resource exhaustion attacks
- **Elevation of Privilege** - Authorization bypasses

Each threat includes:
- Description and attack vectors
- Impact assessment
- Implemented mitigations
- Residual risks
- Recommendations

## 📊 Evaluation Criteria Met (All Iterations)

✅ User authentication system  
✅ Secure password storage (bcrypt)  
✅ RSA key generation (client-side)  
✅ **Custom ECDH key exchange protocol**  
✅ **Digital signatures for authentication**  
✅ **Session key derivation (HKDF)**  
✅ **End-to-end message encryption (AES-256-GCM)**  
✅ **End-to-end encrypted file sharing**  
✅ **File chunking (client-side encryption)**  
✅ **Replay attack protection (nonces, timestamps, sequence numbers)**  
✅ **MITM attack demonstration**  
✅ **Replay attack demonstration**  
✅ **Attack prevention verification**  
✅ **STRIDE threat modeling**  
✅ **Comprehensive security logging**  
✅ Real-time messaging  
✅ Code quality and organization  
✅ Complete documentation  

## 📁 Complete Project Structure

```
secure-messaging-system/
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── keyExchangeController.js
│   │   ├── messageController.js
│   │   └── fileController.js                [NEW]
│   ├── demos/                               [NEW]
│   │   ├── mitm_attack_demo.js             [NEW]
│   │   └── replay_attack_demo.js           [NEW]
│   ├── middleware/
│   │   ├── auth.js
│   │   └── securityLogger.js
│   ├── models/
│   │   ├── User.js
│   │   ├── KeyExchange.js
│   │   ├── Message.js
│   │   └── File.js                         [NEW]
│   ├── routes/
│   │   ├── auth.js
│   │   ├── keyExchange.js
│   │   ├── messages.js
│   │   └── files.js                        [NEW]
│   ├── logs/
│   │   └── security_audit.log
│   ├── .env
│   ├── package.json
│   ├── run_demos.sh                         [NEW]
│   └── server.js
├── client/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Chat.js                     [UPDATED]
│   │   │   └── PrivateRoute.js
│   │   ├── context/
│   │   │   └── AuthContext.js
│   │   ├── services/
│   │   │   ├── api.js                      [UPDATED]
│   │   │   └── socket.js
│   │   ├── styles/
│   │   │   ├── Auth.css
│   │   │   ├── Dashboard.css
│   │   │   └── Chat.css                    [UPDATED]
│   │   ├── utils/
│   │   │   ├── crypto.js                   [UPDATED]
│   │   │   └── storage.js
│   │   ├── App.js
│   │   ├── App.css
│   │   ├── index.js
│   │   └── index.css
│   ├── .env
│   └── package.json
├── README.md                                [UPDATED]
├── THREAT_MODEL.md                          [NEW]
├── .gitignore
└── setup.sh
```

## 🔐 Complete Security Features

### Cryptographic Protocols
- **Key Exchange:** ECDH (P-256) + ECDSA signatures + HKDF
- **Encryption:** AES-256-GCM with unique IVs
- **Signatures:** ECDSA (P-256) on all messages and files
- **Hashing:** SHA-256 for key derivation and confirmations
- **Random Generation:** Crypto-secure PRNG for nonces and IVs

### Replay Attack Protection (3 Layers)
1. **Nonces:** 128-bit cryptographic nonces, unique per message/file
2. **Timestamps:** 5-minute validity window with clock skew tolerance
3. **Sequence Numbers:** Client-side counters for message ordering

### Authentication & Authorization
- **Passwords:** bcrypt hashing with 12 rounds + salt
- **Sessions:** JWT tokens with 7-day expiration
- **API Protection:** Bearer token authentication on all protected routes
- **Key Authentication:** Digital signatures prevent impersonation

### Data Protection
- **In Transit:** HTTPS/WSS (TLS 1.2+)
- **At Rest (Client):** IndexedDB for private keys (origin-isolated)
- **At Rest (Server):** Only encrypted ciphertext stored
- **Forward Secrecy:** New session keys per conversation

### Logging & Monitoring
- Authentication attempts (success/failure)
- Key exchange events (initiated, responded, confirmed)
- Message encryption/decryption
- File upload/download
- Replay attack detections
- Invalid signature detections
- Metadata access events

## ⚠️ Important Security Notes

1. **Private Keys:** Never leave client device (stored in IndexedDB)
2. **Session Keys:** Derived from ECDH, never transmitted
3. **Ephemeral Keys:** Deleted after key exchange
4. **Server Knowledge:** Server cannot decrypt messages
5. **Forward Secrecy:** New session keys per conversation
6. **Replay Protection:** Multiple layers of validation

## 🚀 Next Iteration Preview

Iteration 3 will implement:
- Encrypted file sharing
- File chunking and streaming
- MITM attack demonstration
- Attack prevention verification
- Threat modeling documentation
- Enhanced UI/UX

## 👥 Team Development Guidelines

- Use Git branches for features
- Commit frequently with clear messages
- Each member should contribute equally
- Test all security features thoroughly
- Document all protocol decisions

### Backend
- ✅ User registration with secure password hashing (bcrypt with 12 rounds)
- ✅ User authentication with JWT tokens
- ✅ MongoDB integration for user data
- ✅ Security audit logging system
- ✅ Input validation middleware
- ✅ Protected routes with JWT verification

### Frontend
- ✅ React-based user interface
- ✅ User registration form with validation
- ✅ User login form
- ✅ RSA-2048 key pair generation (client-side using Web Crypto API)
- ✅ Secure private key storage in IndexedDB
- ✅ Public key distribution to server
- ✅ Protected dashboard route
- ✅ Authentication context for state management

### Security Features Implemented
- 🔒 Password hashing with bcrypt (salt rounds: 12)
- 🔒 JWT-based authentication
- 🔒 RSA-2048 key generation using Web Crypto API
- 🔒 Private keys never leave client device
- 🔒 Private keys stored securely in IndexedDB
- 🔒 Public keys registered on server
- 🔒 Security event logging (auth attempts, registrations)

## 🚀 Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (running locally or connection string)
- npm or yarn

### Backend Setup

1. Navigate to server directory:
```bash
cd server
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
Edit `.env` file and update if needed:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/secure_messaging
JWT_SECRET=your_super_secret_jwt_key_change_this_in_production_12345
JWT_EXPIRE=7d
NODE_ENV=development
```

4. Start MongoDB (if running locally):
```bash
mongod
```

5. Start the server:
```bash
npm start
```

Server will run on `http://localhost:5000`

### Frontend Setup

1. Navigate to client directory:
```bash
cd client
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

Application will open on `http://localhost:3000`

## 📝 Testing the Application

1. **Register a new user:**
   - Navigate to `http://localhost:3000/register`
   - Fill in username, email, and password
   - Password must be at least 8 characters with uppercase, lowercase, and number
   - Upon registration, RSA key pair is automatically generated
   - Private key is stored in IndexedDB
   - Public key is sent to server

2. **Login:**
   - Navigate to `http://localhost:3000/login`
   - Enter registered email and password
   - Upon successful login, you'll be redirected to dashboard

3. **View Dashboard:**
   - See user information
   - View security status
   - Confirm key generation and storage

## 🔍 Security Logging

Security logs are stored in `server/logs/security_audit.log`

Log events include:
- Authentication attempts (success/failure)
- User registrations
- Timestamps and IP addresses

## 📂 Project Structure

```
secure-messaging-system/
├── server/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   └── authController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── securityLogger.js
│   ├── models/
│   │   └── User.js
│   ├── routes/
│   │   └── auth.js
│   ├── logs/
│   │   └── security_audit.log
│   ├── .env
│   ├── package.json
│   └── server.js
└── client/
    ├── public/
    │   └── index.html
    ├── src/
    │   ├── components/
    │   │   ├── Login.js
    │   │   ├── Register.js
    │   │   ├── Dashboard.js
    │   │   └── PrivateRoute.js
    │   ├── context/
    │   │   └── AuthContext.js
    │   ├── services/
    │   │   └── api.js
    │   ├── styles/
    │   │   ├── Auth.css
    │   │   └── Dashboard.css
    │   ├── utils/
    │   │   ├── crypto.js
    │   │   └── storage.js
    │   ├── App.js
    │   ├── App.css
    │   ├── index.js
    │   └── index.css
    ├── .env
    └── package.json
```

## 🔐 Cryptographic Implementation Details

### RSA Key Generation
- Algorithm: RSA-OAEP
- Key Size: 2048 bits
- Hash: SHA-256
- Modulus: 65537 (standard)
- Generated using Web Crypto API (`window.crypto.subtle`)

### Key Storage
- **Private Keys:** Stored in IndexedDB (never sent to server)
- **Public Keys:** Exported as PEM format and stored on server
- **Database:** IndexedDB with object store "keyStore"

## 🎯 Next Iteration Preview

Iteration 2 will implement:
- Custom key exchange protocol (ECDH + Digital Signatures)
- Session key derivation
- End-to-end message encryption (AES-256-GCM)
- Real-time messaging
- Message metadata storage

## ⚠️ Important Notes

1. **Private Keys:** Never leave the client device
2. **Server Storage:** Only stores encrypted data and public keys
3. **Password Security:** Passwords are hashed with bcrypt (12 rounds)
4. **JWT Tokens:** Used for authentication, expire after 7 days
5. **Development Only:** Current setup is for development - production requires HTTPS

## 🧪 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)
- `GET /api/auth/user/:username` - Get user by username (protected)

### Health Check
- `GET /api/health` - Server health check

## 👥 Team Development

- Each team member should work on different features
- Use Git for version control
- Maintain equal code contributions
- Document all security implementations

## 📊 Evaluation Criteria Met (Iteration 1)

✅ User authentication system
✅ Secure password storage (bcrypt)
✅ RSA key generation (client-side)
✅ Secure key storage (IndexedDB)
✅ Security logging
✅ Code quality and organization
✅ Documentation

---

## 🎭 Iteration 3 Features

### Encrypted File Sharing
- Client-side file encryption before upload
- AES-256-GCM encryption using session key
- File metadata protection
- Secure download and decryption
- 10MB file size limit

### Attack Demonstrations  
Run the security demonstration suite:
```bash
cd server
./run_demos.sh
```

**Available Demos:**
1. MITM Attack - Shows attack with and without digital signatures
2. Replay Attack - Demonstrates nonce, timestamp, and sequence protection

### Threat Model
Complete STRIDE analysis available in `THREAT_MODEL.md`

---

## 📝 Project Completion Summary

All three iterations are complete with:
✅ Full E2EE messaging system
✅ Encrypted file sharing
✅ Custom key exchange protocol  
✅ Replay attack protection
✅ MITM attack prevention
✅ Comprehensive threat model
✅ Security demonstrations
✅ Production recommendations

**Total Project Files:** 40+
**Lines of Code:** 5000+
**Security Features:** 15+
**Documentation Pages:** 3

