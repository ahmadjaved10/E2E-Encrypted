const crypto = require('crypto');
const KeyExchange = require('../models/KeyExchange');
const User = require('../models/User');
const { logSecurityEvent, LOG_TYPES } = require('../middleware/securityLogger');

// Generate unique session ID
const generateSessionId = () => {
  return crypto.randomBytes(32).toString('hex');
};

// @desc    Initiate key exchange
// @route   POST /api/keyexchange/initiate
// @access  Private
exports.initiateKeyExchange = async (req, res) => {
  try {
    const { recipientUsername, ecdhPublicKey, signature } = req.body;

    // Validate inputs
    if (!recipientUsername || !ecdhPublicKey || !signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Get recipient user
    const recipient = await User.findOne({ username: recipientUsername });
    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: 'Recipient not found'
      });
    }

    // Prevent self-exchange
    if (recipient._id.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot initiate key exchange with yourself'
      });
    }

    // Generate session ID
    const sessionId = generateSessionId();

    // Create key exchange record
    const keyExchange = await KeyExchange.create({
      initiatorId: req.user.id,
      responderId: recipient._id,
      sessionId,
      initiatorECDHPublicKey: ecdhPublicKey,
      initiatorSignature: signature,
      status: 'initiated'
    });

    // Log security event
    logSecurityEvent(LOG_TYPES.KEY_EXCHANGE, {
      sessionId,
      initiator: req.user.username,
      responder: recipient.username,
      action: 'initiated'
    });

    res.status(201).json({
      success: true,
      message: 'Key exchange initiated',
      data: {
        sessionId,
        recipientPublicKey: recipient.publicKey,
        initiatorId: req.user.id,
        recipientId: recipient._id
      }
    });
  } catch (error) {
    console.error('Initiate key exchange error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during key exchange initiation',
      error: error.message
    });
  }
};

// @desc    Respond to key exchange
// @route   POST /api/keyexchange/respond
// @access  Private
exports.respondToKeyExchange = async (req, res) => {
  try {
    const { sessionId, ecdhPublicKey, signature } = req.body;

    // Validate inputs
    if (!sessionId || !ecdhPublicKey || !signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Find key exchange session
    const keyExchange = await KeyExchange.findOne({ sessionId });
    if (!keyExchange) {
      return res.status(404).json({
        success: false,
        message: 'Key exchange session not found'
      });
    }

    // Verify user is the responder
    if (keyExchange.responderId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to respond to this key exchange'
      });
    }

    // Check if already responded
    if (keyExchange.status !== 'initiated') {
      return res.status(400).json({
        success: false,
        message: 'Key exchange already responded to or expired'
      });
    }

    // Check expiration
    if (new Date() > keyExchange.expiresAt) {
      keyExchange.status = 'expired';
      await keyExchange.save();
      return res.status(400).json({
        success: false,
        message: 'Key exchange session expired'
      });
    }

    // Update key exchange with response
    keyExchange.responderECDHPublicKey = ecdhPublicKey;
    keyExchange.responderSignature = signature;
    keyExchange.status = 'responded';
    await keyExchange.save();

    // Get initiator public key
    const initiator = await User.findById(keyExchange.initiatorId);

    // Log security event
    logSecurityEvent(LOG_TYPES.KEY_EXCHANGE, {
      sessionId,
      initiator: initiator.username,
      responder: req.user.username,
      action: 'responded'
    });

    res.status(200).json({
      success: true,
      message: 'Key exchange response sent',
      data: {
        sessionId,
        initiatorECDHPublicKey: keyExchange.initiatorECDHPublicKey,
        initiatorPublicKey: initiator.publicKey
      }
    });
  } catch (error) {
    console.error('Respond to key exchange error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during key exchange response',
      error: error.message
    });
  }
};

// @desc    Confirm key exchange
// @route   POST /api/keyexchange/confirm
// @access  Private
exports.confirmKeyExchange = async (req, res) => {
  try {
    const { sessionId, confirmation } = req.body;

    // Validate inputs
    if (!sessionId || !confirmation) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // Find key exchange session
    const keyExchange = await KeyExchange.findOne({ sessionId });
    if (!keyExchange) {
      return res.status(404).json({
        success: false,
        message: 'Key exchange session not found'
      });
    }

    // Verify user is a participant
    const isInitiator = keyExchange.initiatorId.toString() === req.user.id;
    const isResponder = keyExchange.responderId.toString() === req.user.id;

    if (!isInitiator && !isResponder) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to confirm this key exchange'
      });
    }

    // Update confirmation
    if (isInitiator) {
      keyExchange.initiatorConfirmation = confirmation;
    } else {
      keyExchange.responderConfirmation = confirmation;
    }

    // Check if both confirmed
    if (keyExchange.initiatorConfirmation && keyExchange.responderConfirmation) {
      keyExchange.status = 'confirmed';
      keyExchange.completedAt = new Date();
    }

    await keyExchange.save();

    // Log security event
    logSecurityEvent(LOG_TYPES.KEY_EXCHANGE, {
      sessionId,
      user: req.user.username,
      action: 'confirmed',
      completed: keyExchange.status === 'confirmed'
    });

    res.status(200).json({
      success: true,
      message: 'Key exchange confirmed',
      data: {
        sessionId,
        status: keyExchange.status
      }
    });
  } catch (error) {
    console.error('Confirm key exchange error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during key exchange confirmation',
      error: error.message
    });
  }
};

// @desc    Get key exchange session
// @route   GET /api/keyexchange/:sessionId
// @access  Private
exports.getKeyExchangeSession = async (req, res) => {
  try {
    const { sessionId } = req.params;

    const keyExchange = await KeyExchange.findOne({ sessionId })
      .populate('initiatorId', 'username publicKey')
      .populate('responderId', 'username publicKey');

    if (!keyExchange) {
      return res.status(404).json({
        success: false,
        message: 'Key exchange session not found'
      });
    }

    // Verify user is a participant
    const isParticipant = 
      keyExchange.initiatorId._id.toString() === req.user.id ||
      keyExchange.responderId._id.toString() === req.user.id;

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this key exchange'
      });
    }

    res.status(200).json({
      success: true,
      data: keyExchange
    });
  } catch (error) {
    console.error('Get key exchange session error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get pending key exchange sessions for a user
// @route   GET /api/keyexchange/pending/:username
// @access  Private
exports.getPendingSessions = async (req, res) => {
  try {
    const { username } = req.params;
    
    // Find user by username
    const responder = await User.findOne({ username });
    if (!responder) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Only allow users to check their own pending sessions
    if (responder._id.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    
    // Find pending sessions where this user is the responder
    const pendingSessions = await KeyExchange.find({
      responderId: responder._id,
      status: 'initiated',
      expiresAt: { $gt: new Date() }
    })
    .populate('initiatorId', 'username')
    .sort({ createdAt: -1 })
    .limit(5);
    
    res.json({
      success: true,
      data: pendingSessions.map(session => ({
        sessionId: session.sessionId,
        initiatorUsername: session.initiatorId.username,
        initiatorId: session.initiatorId._id,
        createdAt: session.createdAt,
        initiatorECDHPublicKey: session.initiatorECDHPublicKey
      }))
    });
  } catch (err) {
    console.error('Get pending sessions error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};