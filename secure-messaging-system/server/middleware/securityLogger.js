const fs = require('fs');
const path = require('path');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir);
}

const logFilePath = path.join(logsDir, 'security_audit.log');

// Log event types
const LOG_TYPES = {
  AUTH_SUCCESS: 'AUTH_SUCCESS',
  AUTH_FAILURE: 'AUTH_FAILURE',
  REGISTRATION: 'REGISTRATION',
  KEY_EXCHANGE: 'KEY_EXCHANGE',
  MESSAGE_DECRYPT_FAIL: 'MESSAGE_DECRYPT_FAIL',
  REPLAY_ATTACK_DETECTED: 'REPLAY_ATTACK_DETECTED',
  INVALID_SIGNATURE: 'INVALID_SIGNATURE',
  METADATA_ACCESS: 'METADATA_ACCESS'
};

// Security logger function
const logSecurityEvent = (type, details) => {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    type,
    ...details
  };

  const logLine = JSON.stringify(logEntry) + '\n';

  // Append to log file
  fs.appendFile(logFilePath, logLine, (err) => {
    if (err) {
      console.error('Failed to write to security log:', err);
    }
  });

  // Also log to console in development
  if (process.env.NODE_ENV === 'development') {
    console.log(`[SECURITY LOG] ${type}:`, details);
  }
};

// Middleware to log authentication attempts
const logAuthAttempt = (req, res, next) => {
  const originalJson = res.json;

  res.json = function(data) {
    if (req.path.includes('/login') || req.path.includes('/register')) {
      const logType = data.success ? 
        (req.path.includes('/register') ? LOG_TYPES.REGISTRATION : LOG_TYPES.AUTH_SUCCESS) : 
        LOG_TYPES.AUTH_FAILURE;

      logSecurityEvent(logType, {
        username: req.body.username || req.body.email,
        ip: req.ip || req.connection.remoteAddress,
        userAgent: req.headers['user-agent'],
        endpoint: req.path,
        success: data.success
      });
    }

    originalJson.call(this, data);
  };

  next();
};

module.exports = {
  logSecurityEvent,
  logAuthAttempt,
  LOG_TYPES
};
