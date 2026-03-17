import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import '../styles/Dashboard.css';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const result = await logout();
    if (result.success) {
      navigate('/login');
    }
  };

  const goToChat = () => {
    navigate('/chat');
  };

  return (
    <div className="dashboard-container">
      <header className="dashboard-header">
        <div className="header-content">
          <h1>Secure Messaging System</h1>
          <div className="user-info">
            <span className="username">{user?.username}</span>
            <button onClick={handleLogout} className="logout-button">
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        <div className="welcome-card">
          <h2>Welcome, {user?.username}!</h2>
          <p>Your secure messaging dashboard</p>
          
          <div className="user-details">
            <div className="detail-item">
              <strong>Email:</strong>
              <span>{user?.email}</span>
            </div>
            <div className="detail-item">
              <strong>User ID:</strong>
              <span>{user?.id}</span>
            </div>
            <div className="detail-item">
              <strong>Account Created:</strong>
              <span>{new Date(user?.createdAt).toLocaleDateString()}</span>
            </div>
            <div className="detail-item">
              <strong>Last Login:</strong>
              <span>
                {user?.lastLogin 
                  ? new Date(user.lastLogin).toLocaleString() 
                  : 'First login'}
              </span>
            </div>
          </div>

          <div className="security-info">
            <h3>🔒 Security Status</h3>
            <ul>
              <li>✅ RSA-2048 Key Pair Generated</li>
              <li>✅ Private Key Stored Securely (IndexedDB)</li>
              <li>✅ Public Key Registered on Server</li>
              <li>✅ End-to-End Encryption Ready</li>
            </ul>
          </div>

          <div className="features-info">
            <h3>📋 Iteration 1 Complete</h3>
            <ul>
              <li>User Registration with Secure Password Hashing (bcrypt)</li>
              <li>User Authentication with JWT</li>
              <li>RSA Key Pair Generation (Client-Side)</li>
              <li>Secure Private Key Storage (IndexedDB)</li>
              <li>Public Key Distribution</li>
            </ul>
          </div>

          <div className="features-info">
            <h3>📋 Iteration 2 Complete</h3>
            <ul>
              <li>ECDH Key Exchange Protocol with Digital Signatures</li>
              <li>Session Key Derivation using HKDF</li>
              <li>End-to-End Message Encryption (AES-256-GCM)</li>
              <li>Replay Attack Protection (Nonces, Timestamps, Sequence Numbers)</li>
              <li>Real-time Messaging (Socket.io)</li>
            </ul>
          </div>

          <div className="action-buttons">
            <button onClick={goToChat} className="action-button">
              🔒 Start Secure Chat
            </button>
          </div>

          <div className="next-steps">
            <h3>🚀 Coming Next</h3>
            <p>Iteration 3 will implement encrypted file sharing and attack demonstrations</p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
