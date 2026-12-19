import Alert from '../models/Alert.js';
import { evaluateThresholds } from '../utils/generateMetrics.js';
import { logActivity } from './activityService.js';

const label = { cpu: 'CPU', memory: 'Memory', disk: 'Disk', network: 'Network', availability: 'Availability' };

/** Create an alert unless an active one already exists for server+metric. Escalates severity if it worsens. */
export async function raiseAlert(server, { metricType, severity, value, threshold, message }) {
  const existing = await Alert.findOne({ serverId: server._id, metricType, status: 'active' });
  if (existing) {
    if (existing.severity === 'warning' && severity === 'critical') {
      existing.severity = severity;
      existing.value = value;
      existing.message = message;
      await existing.save();
    }
    return { alert: existing, created: false };
  }
  try {
    const alert = await Alert.create({ serverId: server._id, owner: server.owner, metricType, severity, message, value, threshold });
    await logActivity({
      userId: server.owner, action: 'alert_created', resourceType: 'alert', resourceId: alert._id,
      description: `${severity.toUpperCase()} alert on ${server.name}: ${message}`,
    });
    return { alert, created: true };
  } catch (err) {
    if (err.code === 11000) return { alert: await Alert.findOne({ serverId: server._id, metricType, status: 'active' }), created: false };
    throw err;
  }
}

export async function evaluateMetricAlerts(server, metric) {
  const breaches = evaluateThresholds(metric, server.thresholds);
  const results = [];
  for (const b of breaches) {
    const unit = b.metricType === 'network' ? ' Mbps' : '%';
    const message = `${label[b.metricType]} at ${b.value}${unit} exceeded threshold of ${b.threshold}${unit} (simulated)`;
    results.push(await raiseAlert(server, { ...b, message }));
  }
  return { breaches, results };
}

export async function raiseOfflineAlert(server) {
  return raiseAlert(server, {
    metricType: 'availability', severity: 'critical', value: 0, threshold: 1,
    message: `${server.name} is unreachable (simulated outage)`,
  });
}

export async function resolveAlert(alert, userId) {
  if (alert.status === 'resolved') return alert;
  alert.status = 'resolved';
  alert.resolvedAt = new Date();
  alert.resolvedBy = userId;
  await alert.save();
  await logActivity({
    userId, action: 'alert_resolved', resourceType: 'alert', resourceId: alert._id,
    description: `Resolved ${alert.severity} ${alert.metricType} alert`,
  });
  return alert;
}
