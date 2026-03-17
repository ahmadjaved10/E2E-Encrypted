const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  uploadFile,
  getFiles,
  downloadFile,
  deleteFile
} = require('../controllers/fileController');
const { protect } = require('../middleware/auth');

// Validation rules
const uploadValidation = [
  body('recipientUsername').notEmpty().withMessage('Recipient username is required'),
  body('encryptedData').notEmpty().withMessage('Encrypted data is required'),
  body('iv').notEmpty().withMessage('IV is required'),
  body('authTag').notEmpty().withMessage('Auth tag is required'),
  body('signature').notEmpty().withMessage('Signature is required'),
  body('originalName').notEmpty().withMessage('Original filename is required'),
  body('mimeType').notEmpty().withMessage('MIME type is required'),
  body('size').notEmpty().withMessage('File size is required'),
  body('sessionId').notEmpty().withMessage('Session ID is required')
];

// Routes
router.post('/upload', protect, uploadValidation, uploadFile);
router.get('/:username', protect, getFiles);
router.get('/download/:fileId', protect, downloadFile);
router.delete('/:fileId', protect, deleteFile);

module.exports = router;