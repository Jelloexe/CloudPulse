import mongoose from 'mongoose';

const pct = { type: Number, min: 1, max: 100 };

const serverSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    hostname: { type: String, required: true, trim: true, maxlength: 255 },
    region: { type: String, required: true, trim: true },
    environment: { type: String, enum: ['Development', 'Staging', 'Production'], default: 'Development' },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    status: { type: String, enum: ['online', 'offline', 'warning'], default: 'online' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    thresholds: {
      cpu: { ...pct, default: 80 },
      memory: { ...pct, default: 80 },
      disk: { ...pct, default: 85 },
      network: { type: Number, min: 1, default: 800 }, // Mbps (in+out combined)
    },
    lastMetricAt: { type: Date, default: null },
  },
  { timestamps: true }
);

serverSchema.index({ owner: 1, name: 1 });
serverSchema.index({ owner: 1, status: 1 });

export default mongoose.model('Server', serverSchema);
