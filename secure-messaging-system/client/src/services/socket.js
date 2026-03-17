import { io } from 'socket.io-client';

const SOCKET_URL = process.env.REACT_APP_API_URL?.replace('/api', '') || 'http://localhost:5000';

class SocketService {
  constructor() {
    this.socket = null;
    this.connected = false;
  }

  connect(userId) {
    if (this.socket) {
      return;
    }

    this.socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: 5
    });

    this.socket.on('connect', () => {
      console.log('Socket connected:', this.socket.id);
      this.connected = true;
      
      // Authenticate user
      if (userId) {
        this.socket.emit('authenticate', userId);
      }
    });

    this.socket.on('disconnect', () => {
      console.log('Socket disconnected');
      this.connected = false;
    });

    this.socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error);
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
    }
  }

  // Message events
  onMessageReceived(callback) {
    if (this.socket) {
      this.socket.on('message:received', callback);
    }
  }

  emitMessageSent(recipientId, messageData) {
    if (this.socket) {
      this.socket.emit('message:sent', { recipientId, messageData });
    }
  }

  // Typing events
  emitTypingStart(recipientId, username) {
    if (this.socket) {
      this.socket.emit('typing:start', { recipientId, username });
    }
  }

  emitTypingStop(recipientId, username) {
    if (this.socket) {
      this.socket.emit('typing:stop', { recipientId, username });
    }
  }

  onTypingStarted(callback) {
    if (this.socket) {
      this.socket.on('typing:started', callback);
    }
  }

  onTypingStopped(callback) {
    if (this.socket) {
      this.socket.on('typing:stopped', callback);
    }
  }

  // Key exchange events
  emitKeyExchangeInitiated(recipientId, sessionData) {
    if (this.socket) {
      this.socket.emit('keyexchange:initiated', { recipientId, sessionData });
    }
  }

  emitKeyExchangeResponded(initiatorId, sessionData) {
    if (this.socket) {
      this.socket.emit('keyexchange:responded', { initiatorId, sessionData });
    }
  }

  onKeyExchangeRequest(callback) {
    if (this.socket) {
      this.socket.on('keyexchange:request', callback);
    }
  }

  onKeyExchangeResponse(callback) {
    if (this.socket) {
      this.socket.on('keyexchange:response', callback);
    }
  }

  // Remove all listeners
  removeAllListeners() {
    if (this.socket) {
      this.socket.removeAllListeners();
    }
  }
}

const socketService = new SocketService();
export default socketService;
