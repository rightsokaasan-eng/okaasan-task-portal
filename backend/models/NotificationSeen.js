const mongoose = require('mongoose');

const notificationSeenSchema = new mongoose.Schema(
  {
    user_id: { type: String, required: true },
    notification_key: { type: String, required: true },
    seen_at: { type: Date, default: Date.now }
  },
  { timestamps: true }
);

notificationSeenSchema.index({ user_id: 1, notification_key: 1 }, { unique: true });

module.exports = mongoose.models.NotificationSeen || mongoose.model('NotificationSeen', notificationSeenSchema);
