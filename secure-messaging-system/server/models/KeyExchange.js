const mongoose = require('mongoose');

const keyExchangeSchema = new mongoose.Schema({
  // Participants
  initiatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  responderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Session ID
  sessionId: {
    type: String,
    required: true,
    unique: true
  },
  // ECDH Public Keys (ephemeral)
  initiatorECDHPublicKey: {
    type: String,
    required: true
  },
  responderECDHPublicKey: {
    type: String
  },
  // Digital Signatures
  initiatorSignature: {
    type: String,
    required: true
  },
  responderSignature: {
    type: String
  },
  // Key Confirmation
  initiatorConfirmation: {
    type: String
  },
  responderConfirmation: {
    type: String
  },
  // Status
  status: {
    type: String,
    enum: ['initiated', 'responded', 'confirmed', 'expired', 'failed'],
    default: 'initiated'
  },
  // Timestamps
  initiatedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 5 * 60 * 1000) // 5 minutes
  }
}, {
  timestamps: true
});

// Index for efficient lookups
keyExchangeSchema.index({ sessionId: 1 });
keyExchangeSchema.index({ initiatorId: 1, responderId: 1 });
keyExchangeSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

module.exports = mongoose.model('KeyExchange', keyExchangeSchema);
