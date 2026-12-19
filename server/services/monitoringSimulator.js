import Server from '../models/Server.js';
import Metric from '../models/Metric.js';
import { generateMetrics, evaluateThresholds, deriveStatus, validateMetric } from '../utils/generateMetrics.js';
import { evaluateMetricAlerts, raiseOfflineAlert } from './alertService.js';

const OFFLINE_CHANCE = 0.01;
const RECOVER_CHANCE = 0.3;

/** Simulate one server tick: persists a metric and updates status. Exported for testing. */
export async function simulateServer(server, { rng = Math.random, forceMetric = null, forceOffline = null } = {}) {
  let goOffline;
  if (forceOffline !== null) goOffline = forceOffline;
  else if (server.status === 'offline') goOffline = rng() > RECOVER_CHANCE;
  else goOffline = rng() < OFFLINE_CHANCE;

  if (goOffline) {
    server.status = 'offline';
    await server.save();
    await raiseOfflineAlert(server);
    return { server, metric: null };
  }

  const prev = await Metric.findOne({ serverId: server._id }).sort({ timestamp: -1 }).lean();
  const data = forceMetric ?? generateMetrics(prev, rng);
  const errors = validateMetric(data);
  if (errors.length) throw new Error(`Invalid metric: ${errors.join('; ')}`);

  const metric = await Metric.create({ serverId: server._id, ...data, isSimulated: true });
  const breaches = evaluateThresholds(metric, server.thresholds);
  server.status = deriveStatus(breaches, false);
  server.lastMetricAt = metric.timestamp;
  await server.save();
  await evaluateMetricAlerts(server, metric);
  return { server, metric };
}

export async function runCycle(opts = {}) {
  const servers = await Server.find({});
  let processed = 0;
  for (const s of servers) {
    try {
      await simulateServer(s, opts);
      processed++;
    } catch (err) {
      console.error(`Simulation failed for ${s._id}:`, err.message);
    }
  }
  return processed;
}

let timer = null;
let running = false;

export function startSimulator(intervalMs = Number(process.env.SIMULATION_INTERVAL_MS) || 10000) {
  if (timer) return false; // prevent duplicate initialization
  const tick = async () => {
    if (running) return; // prevent overlapping cycles
    running = true;
    try { await runCycle(); } catch (e) { console.error('Simulation cycle error:', e.message); } finally { running = false; }
  };
  timer = setInterval(tick, intervalMs);
  timer.unref?.();
  console.log(`[simulator] started (every ${intervalMs}ms) - generating SIMULATED metrics only`);
  return true;
}

export function stopSimulator() {
  if (timer) { clearInterval(timer); timer = null; }
}

export const isSimulatorRunning = () => timer !== null;
