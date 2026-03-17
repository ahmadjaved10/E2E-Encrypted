// COMPLETE api.js with file API endpoints
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },
  
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },
  
  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
  
  getUserByUsername: async (username) => {
    const response = await api.get(`/auth/user/${username}`);
    return response.data;
  }
};

// Health check
export const healthCheck = async () => {
  const response = await api.get('/health');
  return response.data;
};

// Key Exchange API calls
export const keyExchangeAPI = {
  initiate: async (data) => {
    const response = await api.post('/keyexchange/initiate', data);
    return response.data;
  },
  
  respond: async (data) => {
    const response = await api.post('/keyexchange/respond', data);
    return response.data;
  },
  
  confirm: async (data) => {
    const response = await api.post('/keyexchange/confirm', data);
    return response.data;
  },
  
  getSession: async (sessionId) => {
    const response = await api.get(`/keyexchange/${sessionId}`);
    return response.data;
  },

  getPendingForRecipient: async (username) => {
    const response = await api.get(`/keyexchange/pending/${username}`);
    return response.data;
  }
};

// Message API calls
export const messageAPI = {
  send: async (data) => {
    const response = await api.post('/messages/send', data);
    return response.data;
  },
  
  getMessages: async (username, limit, before) => {
    const params = { limit };
    if (before) params.before = before;
    
    const response = await api.get(`/messages/${username}`, { params });
    return response.data;
  },
  
  markAsRead: async (username) => {
    const response = await api.put(`/messages/read/${username}`);
    return response.data;
  },
  
  getConversations: async () => {
    const response = await api.get('/messages/conversations');
    return response.data;
  }
};

// File API calls
export const fileAPI = {
  upload: async (data) => {
    const response = await api.post('/files/upload', data);
    return response.data;
  },
  
  download: async (fileId) => {
    const response = await api.get(`/files/download/${fileId}`);
    return response.data;
  },
  
  getUserFiles: async (username) => {
    const response = await api.get(`/files/${username}`);
    return response.data;
  },
  
  deleteFile: async (fileId) => {
    const response = await api.delete(`/files/${fileId}`);
    return response.data;
  }
};

export default api;