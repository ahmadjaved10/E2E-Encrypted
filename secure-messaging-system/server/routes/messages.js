const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  sendMessage,
  getMessages,
  markAsRead,
  getConversations
} = require('../controllers/messageController');
const { protect } = require('../middleware/auth');

// Validation rules
const sendMessageValidation = [
  body('recipientUsername').notEmpty().withMessage('Recipient username is required'),
  body('encryptedContent').notEmpty().withMessage('Encrypted content is required'),
  body('iv').notEmpty().withMessage('IV is required'),
  body('authTag').notEmpty().withMessage('Auth tag is required'),
  body('nonce').notEmpty().withMessage('Nonce is required'),
  body('signature').notEmpty().withMessage('Signature is required'),
  body('timestamp').notEmpty().withMessage('Timestamp is required')
];

// Routes
router.post('/send', protect, sendMessageValidation, sendMessage);
router.get('/conversations', protect, getConversations);
router.get('/:username', protect, getMessages);
router.put('/read/:username', protect, markAsRead);

module.exports = router;