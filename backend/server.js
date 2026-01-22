const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const dotenv = require('dotenv');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');
const Message = require('./models/Message');
const User = require('./models/User');
const messageRoutes = require('./routes/messages');
const authRoutes = require('./routes/auth');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    methods: ["GET", "POST"]
  }
});


app.use(cors());
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/messages', messageRoutes);


connectDB();


const activeUsers = new Map();


io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error: No token provided'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-change-in-production');
    const user = await User.findById(decoded.userId);
    
    if (!user) {
      return next(new Error('Authentication error: User not found'));
    }

    socket.userId = user._id.toString();
    socket.username = user.username;
    next();
  } catch (error) {
    next(new Error('Authentication error: Invalid token'));
  }
});

io.on('connection', (socket) => {
  console.log('New client connected:', socket.id, socket.username);

 
  socket.on('user_join', async () => {
    try {
      const username = socket.username;
      activeUsers.set(socket.id, username);
      
     
      await User.findByIdAndUpdate(socket.userId, {
        socketId: socket.id,
        isOnline: true,
        lastSeen: new Date()
      });

    
      const onlineUsers = Array.from(activeUsers.values());
      io.emit('user_list', onlineUsers);
      io.emit('user_joined', username);
      
      console.log(`${username} joined the chat`);
    } catch (error) {
      console.error('Error handling user join:', error);
    }
  });

 
  socket.on('send_message', async (data) => {
    try {
      const { message } = data;
      const username = socket.username;
      
      
      const newMessage = new Message({
        username,
        message,
        timestamp: new Date()
      });
      await newMessage.save();


      io.emit('receive_message', {
        username,
        message,
        timestamp: newMessage.timestamp
      });
    } catch (error) {
      console.error('Error handling message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  
  socket.on('typing', (data) => {
    socket.broadcast.emit('user_typing', {
      username: socket.username,
      isTyping: data.isTyping
    });
  });

  
  socket.on('disconnect', async () => {
    try {
      const username = socket.username;
      if (username) {
        activeUsers.delete(socket.id);
        
        
        await User.findByIdAndUpdate(socket.userId, {
          isOnline: false,
          lastSeen: new Date()
        });

       
        const onlineUsers = Array.from(activeUsers.values());
        io.emit('user_list', onlineUsers);
        io.emit('user_left', username);
        
        console.log(`${username} left the chat`);
      }
    } catch (error) {
      console.error('Error handling disconnect:', error);
    }
  });
});

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
