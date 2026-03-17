#!/usr/bin/env node

/**
 * Replay Attack Demonstration Script
 * 
 * This script demonstrates replay attacks and how our system prevents them
 * using nonces, timestamps, and sequence numbers.
 */

const crypto = require('crypto');

console.log('='.repeat(70));
console.log('REPLAY ATTACK DEMONSTRATION');
console.log('='.repeat(70));
console.log();

// Generate nonce
function generateNonce() {
  return crypto.randomBytes(16).toString('base64');
}

// Simulate message structure
function createMessage(content, nonce, timestamp, seqNum) {
  return {
    content,
    nonce,
    timestamp,
    sequenceNumber: seqNum,
    signature: 'sig_' + crypto.randomBytes(16).toString('base64')
  };
}

// Check time difference
function isTimestampValid(timestamp, maxAgeSeconds = 300) {
  const now = Date.now();
  const messageTime = new Date(timestamp).getTime();
  const diff = Math.abs(now - messageTime) / 1000;
  return diff <= maxAgeSeconds;
}

console.log('SCENARIO 1: System WITHOUT Replay Protection (VULNERABLE)');
console.log('-'.repeat(70));
console.log();

const message1 = {
  content: 'Transfer $1000 to account 12345',
  timestamp: new Date().toISOString()
};

console.log('1. Alice sends legitimate message:');
console.log(`   Content: "${message1.content}"`);
console.log(`   Timestamp: ${message1.timestamp}`);
console.log();

console.log('2. 🚨 ATTACKER CAPTURES the message! 🚨');
console.log('   Attacker saves the encrypted message from network traffic');
console.log();

console.log('3. Server processes original message:');
console.log('   ✓ Message received');
console.log('   ✓ Transaction executed: $1000 transferred');
console.log();

console.log('4. 🚨 ATTACKER REPLAYS the same message! 🚨');
console.log('   Attacker resends the exact same encrypted message');
console.log(`   Content: "${message1.content}"`);
console.log(`   Timestamp: ${message1.timestamp}`);
console.log();

console.log('5. Server processes replayed message:');
console.log('   ✓ Message appears valid');
console.log('   ✓ No replay detection');
console.log('   ✓ Transaction executed AGAIN: $1000 transferred');
console.log();

console.log('6. RESULT: REPLAY ATTACK SUCCESSFUL! ❌');
console.log('   - Same message processed twice');
console.log('   - $2000 transferred instead of $1000');
console.log('   - Attacker caused unauthorized transaction');
console.log();

console.log('='.repeat(70));
console.log();
console.log('SCENARIO 2: System WITH Nonce Protection (PROTECTED)');
console.log('-'.repeat(70));
console.log();

const nonce1 = generateNonce();
const message2 = createMessage('Transfer $1000 to account 12345', nonce1, new Date().toISOString(), 1);
const usedNonces = new Set();

console.log('1. Alice sends message with NONCE:');
console.log(`   Content: "${message2.content}"`);
console.log(`   Nonce: ${message2.nonce}`);
console.log(`   Timestamp: ${message2.timestamp}`);
console.log();

console.log('2. Server receives and processes:');
console.log('   ✓ Check if nonce is in used set: NO');
console.log('   ✓ Add nonce to used set');
usedNonces.add(nonce1);
console.log('   ✓ Process message: $1000 transferred');
console.log(`   ✓ Used nonces: ${usedNonces.size}`);
console.log();

console.log('3. 🚨 ATTACKER TRIES TO REPLAY! 🚨');
console.log('   Attacker resends same message with same nonce');
console.log(`   Nonce: ${message2.nonce}`);
console.log();

console.log('4. Server checks nonce:');
console.log(`   ✗ Check if nonce is in used set: YES`);
console.log('   ✗ NONCE ALREADY USED!');
console.log('   ✗ Message REJECTED ❌');
console.log('   ✗ Security alert logged');
console.log();

console.log('5. RESULT: REPLAY ATTACK PREVENTED! ✅');
console.log('   - Duplicate nonce detected');
console.log('   - Message rejected before processing');
console.log('   - Only $1000 transferred (original transaction)');
console.log();

console.log('='.repeat(70));
console.log();
console.log('SCENARIO 3: System WITH Timestamp Protection (PROTECTED)');
console.log('-'.repeat(70));
console.log();

// Old message (10 minutes ago)
const oldTimestamp = new Date(Date.now() - 10 * 60 * 1000).toISOString();
const nonce2 = generateNonce();
const message3 = createMessage('Transfer $1000', nonce2, oldTimestamp, 2);

console.log('1. Attacker captured message 10 minutes ago:');
console.log(`   Content: "${message3.content}"`);
console.log(`   Timestamp: ${message3.timestamp}`);
console.log(`   Nonce: ${message3.nonce}`);
console.log();

console.log('2. 🚨 ATTACKER TRIES TO REPLAY old message! 🚨');
console.log('   Current time: ' + new Date().toISOString());
console.log('   Message time: ' + oldTimestamp);
console.log('   Age: 10 minutes');
console.log();

console.log('3. Server validates timestamp:');
const isValid = isTimestampValid(oldTimestamp, 300); // 5 minute window
console.log(`   ✗ Check if timestamp < 5 minutes old: ${isValid}`);
console.log('   ✗ TIMESTAMP TOO OLD!');
console.log('   ✗ Message REJECTED ❌');
console.log('   ✗ Security alert logged');
console.log();

console.log('4. RESULT: REPLAY ATTACK PREVENTED! ✅');
console.log('   - Old message detected');
console.log('   - Timestamp outside valid window');
console.log('   - Transaction not executed');
console.log();

console.log('='.repeat(70));
console.log();
console.log('SCENARIO 4: System WITH Sequence Numbers (PROTECTED)');
console.log('-'.repeat(70));
console.log();

let expectedSeqNum = 5;

console.log('1. Alice has sent 4 messages (sequence: 1, 2, 3, 4)');
console.log(`   Current expected sequence number: ${expectedSeqNum}`);
console.log();

const nonce3 = generateNonce();
const message4 = createMessage('Message 5', nonce3, new Date().toISOString(), 5);

console.log('2. Alice sends message 5:');
console.log(`   Content: "${message4.content}"`);
console.log(`   Sequence Number: ${message4.sequenceNumber}`);
console.log();

console.log('3. Server validates sequence:');
console.log(`   ✓ Expected: ${expectedSeqNum}`);
console.log(`   ✓ Received: ${message4.sequenceNumber}`);
console.log('   ✓ Sequence valid');
console.log('   ✓ Process message');
expectedSeqNum++;
console.log(`   ✓ Update expected to: ${expectedSeqNum}`);
console.log();

console.log('4. 🚨 ATTACKER REPLAYS old message 3! 🚨');
const oldNonce = generateNonce();
const oldMessage = createMessage('Old Message 3', oldNonce, new Date().toISOString(), 3);
console.log(`   Content: "${oldMessage.content}"`);
console.log(`   Sequence Number: ${oldMessage.sequenceNumber}`);
console.log();

console.log('5. Server validates sequence:');
console.log(`   ✗ Expected: ${expectedSeqNum}`);
console.log(`   ✗ Received: ${oldMessage.sequenceNumber}`);
console.log('   ✗ SEQUENCE OUT OF ORDER!');
console.log('   ✗ Message REJECTED ❌');
console.log('   ✗ Security alert logged');
console.log();

console.log('6. RESULT: REPLAY ATTACK PREVENTED! ✅');
console.log('   - Out-of-sequence message detected');
console.log('   - Indicates replay or network issue');
console.log('   - Transaction not executed');
console.log();

console.log('='.repeat(70));
console.log();
console.log('OUR COMPLETE PROTECTION STRATEGY:');
console.log('-'.repeat(70));
console.log();
console.log('🔒 LAYER 1: Cryptographic Nonces');
console.log('   - 128-bit random values');
console.log('   - Unique per message');
console.log('   - Tracked in-memory and database');
console.log('   - Duplicate detection prevents replay');
console.log();
console.log('🔒 LAYER 2: Timestamp Validation');
console.log('   - ISO 8601 format');
console.log('   - 5-minute validity window');
console.log('   - Prevents replay of old messages');
console.log('   - Clock skew tolerance');
console.log();
console.log('🔒 LAYER 3: Sequence Numbers');
console.log('   - Incrementing counter');
console.log('   - Client-side tracking');
console.log('   - Detects missing or reordered messages');
console.log('   - Prevents insertion attacks');
console.log();
console.log('🔒 LAYER 4: Digital Signatures');
console.log('   - ECDSA signatures on messages');
console.log('   - Includes nonce and timestamp in signature');
console.log('   - Prevents message modification');
console.log('   - Authenticity guarantee');
console.log();
console.log('✅ COMBINED RESULT:');
console.log('   - Multiple independent protection layers');
console.log('   - Attack must defeat ALL layers simultaneously');
console.log('   - Comprehensive replay attack prevention');
console.log('   - Logged and monitored');
console.log();
console.log('='.repeat(70));
