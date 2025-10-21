const Notification = require('../models/Notification');

class NotificationService {
  // Create a new notification
  static async createNotification(userId, title, message, options = {}) {
    try {
      const notification = new Notification({
        userId,
        title,
        message,
        type: options.type || 'message',
        priority: options.priority || 'medium',
        data: options.data || {},
        relatedId: options.relatedId || null
      });

      await notification.save();
      return notification;
    } catch (error) {
      console.error('Error creating notification:', error);
      throw error;
    }
  }

  // Create notification for new message
  static async createMessageNotification(senderId, receiverId, messageContent, messageId) {
    try {
      const notification = await this.createNotification(
        receiverId,
        'New Message',
        `You have a new message`,
        {
          type: 'message',
          priority: 'high',
          data: {
            senderId,
            messageContent: messageContent.substring(0, 100), // Truncate for preview
            messageId
          },
          relatedId: messageId
        }
      );

      return notification;
    } catch (error) {
      console.error('Error creating message notification:', error);
      throw error;
    }
  }

  // Create notification for user online/offline
  static async createPresenceNotification(userId, isOnline, username) {
    try {
      const notification = await this.createNotification(
        userId,
        isOnline ? 'User Online' : 'User Offline',
        `${username} is now ${isOnline ? 'online' : 'offline'}`,
        {
          type: isOnline ? 'user_online' : 'user_offline',
          priority: 'low',
          data: {
            username,
            isOnline
          }
        }
      );

      return notification;
    } catch (error) {
      console.error('Error creating presence notification:', error);
      throw error;
    }
  }

  // Create system notification
  static async createSystemNotification(userId, title, message, priority = 'medium') {
    try {
      const notification = await this.createNotification(
        userId,
        title,
        message,
        {
          type: 'system',
          priority,
          data: {}
        }
      );

      return notification;
    } catch (error) {
      console.error('Error creating system notification:', error);
      throw error;
    }
  }

  // Get notifications for user
  static async getUserNotifications(userId, options = {}) {
    try {
      const {
        page = 1,
        limit = 20,
        type,
        isRead,
        sortBy = 'createdAt',
        sortOrder = -1
      } = options;

      const query = { userId };
      
      if (type) query.type = type;
      if (isRead !== undefined) query.isRead = isRead;

      const notifications = await Notification.find(query)
        .sort({ [sortBy]: sortOrder })
        .limit(limit)
        .skip((page - 1) * limit)
        .populate('userId', 'username email');

      return notifications;
    } catch (error) {
      console.error('Error getting user notifications:', error);
      throw error;
    }
  }

  // Mark notification as read
  static async markAsRead(notificationId, userId) {
    try {
      const notification = await Notification.findOneAndUpdate(
        { _id: notificationId, userId },
        { isRead: true, readAt: new Date() },
        { new: true }
      );

      return notification;
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  // Mark all notifications as read for user
  static async markAllAsRead(userId) {
    try {
      const result = await Notification.updateMany(
        { userId, isRead: false },
        { isRead: true, readAt: new Date() }
      );

      return result;
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  // Get unread count for user
  static async getUnreadCount(userId) {
    try {
      const count = await Notification.countDocuments({
        userId,
        isRead: false
      });

      return count;
    } catch (error) {
      console.error('Error getting unread count:', error);
      throw error;
    }
  }

  // Delete old notifications (cleanup)
  static async deleteOldNotifications(daysOld = 30) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysOld);

      const result = await Notification.deleteMany({
        createdAt: { $lt: cutoffDate },
        isRead: true
      });

      return result;
    } catch (error) {
      console.error('Error deleting old notifications:', error);
      throw error;
    }
  }
}

module.exports = NotificationService;
