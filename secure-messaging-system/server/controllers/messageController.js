// Enhanced Message Controller with Replay Attack Protection
const Message = require('../models/Message');
const User = require('../models/User');
const { logSecurityEvent, LOG_TYPES } = require('../middleware/securityLogger');

// In-memory nonce store (in production, use Redis with TTL)
const usedNonces = new Map(); // Map<nonce, timestamp>
const NONCE_EXPIRY = 5 * 60 * 1000; // 5 minutes

// Cleanup old nonces every minute
setInterval(() => {
  const now = Date.now();
  for (const [nonce, timestamp] of usedNonces.entries()) {
    if (now - timestamp > NONCE_EXPIRY) {
      usedNonces.delete(nonce);
    }
  }
}, 60000);

// Message sequence tracking (per conversation pair)
const sequenceTracking = new Map(); // Map<"userId1-userId2", lastSequence>

const getConversationKey = (userId1, userId2) => {
  return [userId1, userId2].sort().join('-');
};

// @desc    Send encrypted message with replay protection
// @route   POST /api/messages/send
// @access  Private
exports.sendMessage = async (req, res) => {
  try {
    const {
      recipientUsername,
      encryptedContent,
      iv,
      authTag,
      nonce,
      sequenceNumber,
      signature,
      timestamp
    } = req.body;

    // Validate required fields
    if (!recipientUsername || !encryptedContent || !iv || !authTag || 
        !nonce || sequenceNumber === undefined || !signature || !timestamp) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    // REPLAY PROTECTION #1: Check nonce uniqueness
    if (usedNonces.has(nonce)) {
      logSecurityEvent(LOG_TYPES.REPLAY_ATTACK, {
        userId: req.user.id,
        username: req.user.username,
        nonce,
        reason: 'Duplicate nonce detected'
      });
      
      return res.status(400).json({
        success: false,
        message: 'Invalid nonce - possible replay attack'
      });
    }

    // REPLAY PROTECTION #2: Validate timestamp (reject messages older than 5 minutes)
    const messageTime = new Date(timestamp).getTime();
    const now = Date.now();
    const timeDiff = now - messageTime;
    
    if (timeDiff > NONCE_EXPIRY) {
      logSecurityEvent(LOG_TYPES.REPLAY_ATTACK, {
        userId: req.user.id,
        username: req.user.username,
        timestamp,
        timeDiff,
        reason: 'Message timestamp too old'
      });
      
      return res.status(400).json({
        success: false,
        message: 'Message timestamp expired - possible replay attack'
      });
    }
    
    // Reject messages from the future (clock skew tolerance: 1 minute)
    if (timeDiff < -60000) {
      logSecurityEvent(LOG_TYPES.REPLAY_ATTACK, {
        userId: req.user.id,
        username: req.user.username,
        timestamp,
        timeDiff,
        reason: 'Message timestamp from future'
      });
      
      return res.status(400).json({
        success: false,
        message: 'Invalid timestamp - possible replay attack'
      });
    }

    // Get recipient
    const recipient = await User.findOne({ username: recipientUsername });
    if (!recipient) {
      return res.status(404).json({
        success: false,
        message: 'Recipient not found'
      });
    }

    // REPLAY PROTECTION #3: Validate sequence number
    const conversationKey = getConversationKey(req.user.id, recipient._id.toString());
    const lastSequence = sequenceTracking.get(conversationKey) || -1;
    
    if (sequenceNumber <= lastSequence) {
      logSecurityEvent(LOG_TYPES.REPLAY_ATTACK, {
        userId: req.user.id,
        username: req.user.username,
        recipientId: recipient._id,
        sequenceNumber,
        expectedSequence: lastSequence + 1,
        reason: 'Invalid sequence number - out of order or duplicate'
      });
      
      return res.status(400).json({
        success: false,
        message: 'Invalid sequence number - possible replay attack'
      });
    }

    // Store nonce
    usedNonces.set(nonce, Date.now());
    
    // Update sequence tracking
    sequenceTracking.set(conversationKey, sequenceNumber);

    // Create message
    const message = await Message.create({
      senderId: req.user.id,
      receiverId: recipient._id,
      encryptedContent,
      iv,
      authTag,
      nonce,
      sequenceNumber,
      signature,
      timestamp: new Date(timestamp)
    });

    // Log successful message
    logSecurityEvent(LOG_TYPES.MESSAGE_SENT, {
      messageId: message._id,
      senderId: req.user.id,
      receiverId: recipient._id,
      sequenceNumber,
      timestamp
    });

    res.status(201).json({
      success: true,
      data: message
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get messages between two users
// @route   GET /api/messages/:username
// @access  Private
exports.getMessages = async (req, res) => {
  try {
    const { username } = req.params;
    const { limit = 50, before } = req.query;

    // Find other user
    const otherUser = await User.findOne({ username });
    if (!otherUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Build query
    const query = {
      $or: [
        { senderId: req.user.id, receiverId: otherUser._id },
        { senderId: otherUser._id, receiverId: req.user.id }
      ]
    };

    if (before) {
      query.createdAt = { $lt: new Date(before) };
    }

    // Get messages
    const messages = await Message.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    res.json({
      success: true,
      data: messages.reverse()
    });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Mark messages as read
// @route   PUT /api/messages/read/:username
// @access  Private
exports.markAsRead = async (req, res) => {
  try {
    const { username } = req.params;

    const otherUser = await User.findOne({ username });
    if (!otherUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    await Message.updateMany(
      {
        senderId: otherUser._id,
        receiverId: req.user.id,
        read: false
      },
      { read: true }
    );

    res.json({
      success: true,
      message: 'Messages marked as read'
    });

  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get conversations list
// @route   GET /api/messages/conversations
// @access  Private
exports.getConversations = async (req, res) => {
  try {
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { senderId: req.user._id },
            { receiverId: req.user._id }
          ]
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: {
            $cond: [
              { $eq: ['$senderId', req.user._id] },
              '$receiverId',
              '$senderId'
            ]
          },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$receiverId', req.user._id] },
                    { $eq: ['$read', false] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      {
        $unwind: '$user'
      },
      {
        $project: {
          userId: '$user._id',
          username: '$user.username',
          lastMessage: 1,
          unreadCount: 1
        }
      },
      {
        $sort: { 'lastMessage.createdAt': -1 }
      }
    ]);

    res.json({
      success: true,
      data: conversations
    });

  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

module.exports = exports;