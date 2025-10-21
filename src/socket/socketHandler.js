const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const NotificationService = require('../services/notificationService');

const connectedUsers = new Map();

const authenticateSocket = async (socket, next) => {
  try {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error'));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId).select('-password');
    
    if (!user) {
      return next(new Error('User not found'));
    }

    socket.userId = user._id.toString();
    socket.user = user;
    next();
  } catch (error) {
    next(new Error('Authentication error'));
  }
};

const handleConnection = (io) => {
  return (socket) => {
    console.log(`User connected: ${socket.user.username} (${socket.id})`);
    
    // Store user connection
    connectedUsers.set(socket.userId, {
      socketId: socket.id,
      user: socket.user,
      connectedAt: new Date()
    });

    // Update user online status
    User.findByIdAndUpdate(socket.userId, {
      isOnline: true,
      lastSeen: new Date()
    }).exec();

    // Join user to their personal room
    socket.join(`user_${socket.userId}`);

    // Notify others that user is online
    socket.broadcast.emit('user_online', {
      userId: socket.userId,
      username: socket.user.username,
      isOnline: true
    });

    // Send online users list to the connected user
    const onlineUsers = Array.from(connectedUsers.values()).map(conn => ({
      userId: conn.user._id,
      username: conn.user.username,
      isOnline: true
    }));
    socket.emit('online_users', onlineUsers);

    // Handle private messages
    socket.on('send_message', async (data) => {
      try {
        const { receiverId, content, messageType = 'text' } = data;

        // Validate receiver exists
        const receiver = await User.findById(receiverId);
        if (!receiver) {
          socket.emit('error', { message: 'Receiver not found' });
          return;
        }

        // Create message in database
        const message = new Message({
          senderId: socket.userId,
          receiverId: receiverId,
          message: content,
          messageType
        });

        await message.save();

        // Populate message with user data
        const populatedMessage = await Message.findById(message._id)
          .populate('senderId', 'username')
          .populate('receiverId', 'username');

        // Send to receiver if online
        const receiverConnection = connectedUsers.get(receiverId);
        if (receiverConnection) {
          io.to(receiverConnection.socketId).emit('new_message', populatedMessage);
        } else {
          // Create notification for offline user
          try {
            await NotificationService.createMessageNotification(
              socket.userId,
              receiverId,
              content,
              message._id
            );
          } catch (error) {
            console.error('Error creating message notification:', error);
          }
        }

        // Send confirmation to sender
        socket.emit('message_sent', populatedMessage);

        // Emit typing stop
        socket.to(`user_${receiverId}`).emit('typing_stop', {
          userId: socket.userId,
          username: socket.user.username
        });

      } catch (error) {
        console.error('Error sending message:', error);
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    // Handle typing indicators
    socket.on('typing_start', (data) => {
      socket.to(`user_${data.receiverId}`).emit('typing_start', {
        userId: socket.userId,
        username: socket.user.username
      });
    });

    socket.on('typing_stop', (data) => {
      socket.to(`user_${data.receiverId}`).emit('typing_stop', {
        userId: socket.userId,
        username: socket.user.username
      });
    });

    // Handle message read status
    socket.on('mark_messages_read', async (data) => {
      try {
        const { senderId } = data;

        await Message.updateMany(
          {
            senderId: senderId,
            receiverId: socket.userId,
            isRead: false
          },
          {
            isRead: true,
            readAt: new Date()
          }
        );

        // Notify sender that messages were read
        const senderConnection = connectedUsers.get(senderId);
        if (senderConnection) {
          io.to(senderConnection.socketId).emit('messages_read', {
            userId: socket.userId,
            username: socket.user.username
          });
        }

      } catch (error) {
        console.error('Error marking messages as read:', error);
        socket.emit('error', { message: 'Failed to mark messages as read' });
      }
    });

    // Handle notification events
    socket.on('get_notifications', async () => {
      try {
        const notifications = await NotificationService.getUserNotifications(socket.userId, {
          limit: 20,
          isRead: false
        });
        socket.emit('notifications', notifications);
      } catch (error) {
        console.error('Error getting notifications:', error);
        socket.emit('error', { message: 'Failed to get notifications' });
      }
    });

    socket.on('mark_notification_read', async (data) => {
      try {
        const { notificationId } = data;
        await NotificationService.markAsRead(notificationId, socket.userId);
        socket.emit('notification_read', { notificationId });
      } catch (error) {
        console.error('Error marking notification as read:', error);
        socket.emit('error', { message: 'Failed to mark notification as read' });
      }
    });

    socket.on('mark_all_notifications_read', async () => {
      try {
        await NotificationService.markAllAsRead(socket.userId);
        socket.emit('all_notifications_read');
      } catch (error) {
        console.error('Error marking all notifications as read:', error);
        socket.emit('error', { message: 'Failed to mark all notifications as read' });
      }
    });

    // Handle disconnect
    socket.on('disconnect', async () => {
      console.log(`User disconnected: ${socket.user.username} (${socket.id})`);
      
      // Remove from connected users
      connectedUsers.delete(socket.userId);

      // Update user offline status
      await User.findByIdAndUpdate(socket.userId, {
        isOnline: false,
        lastSeen: new Date()
      });

      // Notify others that user is offline
      socket.broadcast.emit('user_offline', {
        userId: socket.userId,
        username: socket.user.username,
        isOnline: false
      });
    });
  };
};

module.exports = {
  authenticateSocket,
  handleConnection,
  connectedUsers
};
