import React, { useState, useEffect } from 'react';
import io from 'socket.io-client';
import axios from 'axios';
import ChatWindow from './components/ChatWindow';
import LoginForm from './components/LoginForm';
import { getToken, setToken, setUser, getUser, removeToken, removeUser } from './utils/auth';
import './styles/App.css';

const SOCKET_SERVER_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';
const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

function App() {
  const [socket, setSocket] = useState(null);
  const [user, setUserState] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user is already logged in
    const checkAuth = async () => {
      const token = getToken();
      const savedUser = getUser();
      
      if (token && savedUser) {
        try {
          // Verify token is still valid
          const response = await axios.get(`${API_URL}/auth/me`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          
          setUserState(response.data.user);
          setIsLoggedIn(true);
        } catch (error) {
          // Token invalid, clear storage
          removeToken();
          removeUser();
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, []);

  useEffect(() => {
    // Load message history when logged in
    if (isLoggedIn) {
      const loadMessages = async () => {
        try {
          const response = await axios.get(`${API_URL}/messages`);
          setMessages(response.data);
        } catch (error) {
          console.error('Error loading messages:', error);
        }
      };
      loadMessages();
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (isLoggedIn && user) {
      const token = getToken();
      // Initialize socket connection with authentication
      const newSocket = io(SOCKET_SERVER_URL, {
        auth: {
          token: token
        }
      });

      setSocket(newSocket);

      // Join the chat after connection
      newSocket.on('connect', () => {
        newSocket.emit('user_join');
      });

      // Listen for messages
      newSocket.on('receive_message', (data) => {
        setMessages((prev) => [...prev, data]);
      });

      // Listen for user list updates
      newSocket.on('user_list', (users) => {
        setOnlineUsers(users);
      });

      // Listen for typing indicators
      newSocket.on('user_typing', (data) => {
        if (data.isTyping) {
          setTypingUsers((prev) => {
            if (!prev.includes(data.username) && data.username !== user.username) {
              return [...prev, data.username];
            }
            return prev;
          });
        } else {
          setTypingUsers((prev) => prev.filter((u) => u !== data.username));
        }
      });

      // Handle authentication errors
      newSocket.on('connect_error', (error) => {
        if (error.message.includes('Authentication')) {
          handleLogout();
        }
      });

      // Cleanup on unmount
      return () => {
        newSocket.close();
      };
    }
  }, [isLoggedIn, user]);

  const handleLogin = async (authData) => {
    try {
      setToken(authData.token);
      setUser(authData.user);
      setUserState(authData.user);
      setIsLoggedIn(true);
    } catch (error) {
      throw error;
    }
  };

  const handleLogout = () => {
    if (socket) {
      socket.close();
    }
    removeToken();
    removeUser();
    setUserState(null);
    setIsLoggedIn(false);
    setMessages([]);
    setOnlineUsers([]);
    setTypingUsers([]);
  };

  const handleSendMessage = (message) => {
    if (socket && message.trim()) {
      socket.emit('send_message', {
        message: message.trim()
      });
    }
  };

  const handleTyping = (isTyping) => {
    if (socket) {
      socket.emit('typing', { isTyping });
    }
  };

  if (loading) {
    return (
      <div className="App">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return <LoginForm onLogin={handleLogin} />;
  }

  return (
    <div className="App">
      <ChatWindow
        username={user?.username}
        messages={messages}
        onlineUsers={onlineUsers}
        typingUsers={typingUsers}
        onSendMessage={handleSendMessage}
        onTyping={handleTyping}
        onLogout={handleLogout}
      />
    </div>
  );
}

export default App;
