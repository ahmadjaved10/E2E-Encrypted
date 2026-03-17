const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  receiverId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  // Encrypted message data
  encryptedContent: {
    type: String,
    required: true
  },
  // Initialization Vector for AES-GCM
  iv: {
    type: String,
    required: true
  },
  // Authentication tag from AES-GCM
  authTag: {
    type: String,
    required: true
  },
  // Nonce for replay attack protection
  nonce: {
    type: String,
    required: true,
    unique: true
  },
  // Sequence number for ordering
  sequenceNumber: {
    type: Number,
    required: true
  },
  // Timestamp for replay attack protection
  timestamp: {
    type: Date,
    required: true,
    default: Date.now
  },
  // Digital signature (sender signs the encrypted content)
  signature: {
    type: String,
    required: true
  },
  // Status
  delivered: {
    type: Boolean,
    default: false
  },
  read: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Compound index for efficient queries
messageSchema.index({ senderId: 1, receiverId: 1, timestamp: -1 });
messageSchema.index({ nonce: 1 }, { unique: true });

module.exports = mongoose.model('Message', messageSchema);
