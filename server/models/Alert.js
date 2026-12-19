import mongoose from 'mongoose';

const alertSchema = new mongoose.Schema(
  {
    serverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Server', required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    metricType: { type: String, enum: ['cpu', 'memory', 'disk', 'network', 'availability'], required: true },
    severity: { type: String, enum: ['warning', 'critical'], required: true },
    message: { type: String, required: true },
    value: { type: Number, required: true },
    threshold: { type: Number, required: true },
    status: { type: String, enum: ['active', 'resolved'], default: 'active' },
    resolvedAt: { type: Date, default: null },
    resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

alertSchema.index({ owner: 1, status: 1, createdAt: -1 });
alertSchema.index({ serverId: 1, metricType: 1, status: 1 });
// Database-level guarantee: only one active alert per server+metric
alertSchema.index(
  { serverId: 1, metricType: 1 },
  { unique: true, partialFilterExpression: { status: 'active' }, name: 'unique_active_alert' }
);

export default mongoose.model('Alert', alertSchema);
