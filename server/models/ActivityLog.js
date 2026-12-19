import mongoose from 'mongoose';

export const ACTIONS = [
  'user_registered', 'user_login', 'profile_updated', 'password_changed',
  'server_created', 'server_updated', 'server_deleted',
  'alert_created', 'alert_resolved',
];

const activityLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, enum: ACTIONS, required: true },
  resourceType: { type: String, enum: ['user', 'server', 'alert'], required: true },
  resourceId: { type: mongoose.Schema.Types.ObjectId, default: null },
  description: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

activityLogSchema.index({ userId: 1, timestamp: -1 });

export default mongoose.model('ActivityLog', activityLogSchema);
