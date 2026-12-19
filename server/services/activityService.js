import ActivityLog from '../models/ActivityLog.js';

export async function logActivity({ userId, action, resourceType, resourceId = null, description }) {
  try {
    return await ActivityLog.create({ userId, action, resourceType, resourceId, description });
  } catch (err) {
    // Activity logging must never break the primary operation
    console.error('Failed to write activity log:', err.message);
    return null;
  }
}
