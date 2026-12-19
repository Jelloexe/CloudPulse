import mongoose from 'mongoose';

const metricSchema = new mongoose.Schema({
  serverId: { type: mongoose.Schema.Types.ObjectId, ref: 'Server', required: true },
  cpu: { type: Number, required: true, min: 0, max: 100 },
  memory: { type: Number, required: true, min: 0, max: 100 },
  disk: { type: Number, required: true, min: 0, max: 100 },
  networkIn: { type: Number, required: true, min: 0 }, // Mbps
  networkOut: { type: Number, required: true, min: 0 }, // Mbps
  timestamp: { type: Date, default: Date.now },
  isSimulated: { type: Boolean, default: true },
});

metricSchema.index({ serverId: 1, timestamp: -1 });
// Keep simulated history for 30 days
metricSchema.index({ timestamp: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });

export default mongoose.model('Metric', metricSchema);
