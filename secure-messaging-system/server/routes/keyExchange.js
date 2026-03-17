const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  initiateKeyExchange,
  respondToKeyExchange,
  confirmKeyExchange,
  getKeyExchangeSession,
  getPendingSessions
} = require('../controllers/keyExchangeController');
const { protect } = require('../middleware/auth');

// Validation rules
const initiateValidation = [
  body('recipientUsername').notEmpty().withMessage('Recipient username is required'),
  body('ecdhPublicKey').notEmpty().withMessage('ECDH public key is required'),
  body('signature').notEmpty().withMessage('Signature is required')
];

const respondValidation = [
  body('sessionId').notEmpty().withMessage('Session ID is required'),
  body('ecdhPublicKey').notEmpty().withMessage('ECDH public key is required'),
  body('signature').notEmpty().withMessage('Signature is required')
];

const confirmValidation = [
  body('sessionId').notEmpty().withMessage('Session ID is required'),
  body('confirmation').notEmpty().withMessage('Confirmation is required')
];

// Routes
router.post('/initiate', protect, initiateValidation, initiateKeyExchange);
router.post('/respond', protect, respondValidation, respondToKeyExchange);
router.post('/confirm', protect, confirmValidation, confirmKeyExchange);
router.get('/pending/:username', protect, getPendingSessions);
router.get('/:sessionId', protect, getKeyExchangeSession);

module.exports = router;