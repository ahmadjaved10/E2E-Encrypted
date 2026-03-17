const File = require('../models/File');
const User = require('../models/User');

// @desc    Upload encrypted file
// @route   POST /api/files/upload
// @access  Private
exports.uploadFile = async (req, res) => {
  try {
    const {
      recipientUsername,
      encryptedData,
      iv,
      authTag,
      signature,
      originalName,
      mimeType,
      size,
      sessionId
    } = req.body;

    // Validate required fields
    if (!recipientUsername || !encryptedData || !iv || !authTag || 
        !signature || !originalName || !mimeType || !size || !sessionId) {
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

    // Create file record
    const file = await File.create({
      senderId: req.user.id,
      receiverId: recipient._id,
      originalName,
      mimeType,
      size,
      encryptedData,
      iv,
      authTag,
      signature,
      sessionId
    });

    res.status(201).json({
      success: true,
      data: {
        fileId: file._id,
        originalName: file.originalName,
        mimeType: file.mimeType,
        size: file.size,
        createdAt: file.createdAt
      },
      message: 'File uploaded successfully'
    });

  } catch (error) {
    console.error('Upload file error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Get files for a conversation
// @route   GET /api/files/:username
// @access  Private
exports.getFiles = async (req, res) => {
  try {
    const { username } = req.params;

    // Get other user
    const otherUser = await User.findOne({ username });
    if (!otherUser) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Get files between these two users
    const files = await File.find({
      $or: [
        { senderId: req.user.id, receiverId: otherUser._id },
        { senderId: otherUser._id, receiverId: req.user.id }
      ]
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      data: files
    });

  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Download a specific file
// @route   GET /api/files/download/:fileId
// @access  Private
exports.downloadFile = async (req, res) => {
  try {
    const { fileId } = req.params;

    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Check if user is sender or receiver
    if (file.senderId.toString() !== req.user.id && 
        file.receiverId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    // Mark as downloaded if receiving
    if (file.receiverId.toString() === req.user.id && !file.downloaded) {
      file.downloaded = true;
      await file.save();
    }

    res.json({
      success: true,
      data: file
    });

  } catch (error) {
    console.error('Download file error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};

// @desc    Delete a file
// @route   DELETE /api/files/:fileId
// @access  Private
exports.deleteFile = async (req, res) => {
  try {
    const { fileId } = req.params;

    const file = await File.findById(fileId);
    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found'
      });
    }

    // Only sender can delete
    if (file.senderId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    await file.deleteOne();

    res.json({
      success: true,
      message: 'File deleted successfully'
    });

  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error',
      error: error.message
    });
  }
};