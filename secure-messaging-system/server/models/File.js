const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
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
  // Original file metadata
  originalName: {
    type: String,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  // Encrypted file data
  encryptedData: {
    type: String,
    required: true
  },
  // Encryption metadata
  iv: {
    type: String,
    required: true
  },
  authTag: {
    type: String,
    required: true
  },
  // Signature for authenticity
  signature: {
    type: String,
    required: true
  },
  // Status
  downloaded: {
    type: Boolean,
    default: false
  },
  // Session ID for key reference
  sessionId: {
    type: String,
    required: true
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
fileSchema.index({ senderId: 1, receiverId: 1, createdAt: -1 });
fileSchema.index({ receiverId: 1, downloaded: false });

module.exports = mongoose.model('File', fileSchema);