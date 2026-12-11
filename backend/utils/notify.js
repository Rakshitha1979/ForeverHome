const Notification = require('../models/Notification');

/**
 * Creates a notification for a user without ever crashing the caller's request.
 */
async function createNotification(userId, type, message, link = '') {
  try {
    if (!userId || !type || !message) return null;
    return await Notification.create({
      user: userId,
      type,
      message,
      link,
    });
  } catch (error) {
    console.error('Notification creation error:', error.message);
    return null;
  }
}

module.exports = { createNotification };
