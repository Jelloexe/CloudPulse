// Pure, dependency-free simulation helpers. Everything produced here is SIMULATED data.
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const round = (v) => Math.round(v * 100) / 100;

/** Random walk step with occasional spikes. `rng` is injectable for deterministic tests. */
export function generateMetrics(prev = null, rng = Math.random) {
  const walk = (value, base, volatility, spikeChance = 0.04, spikeSize = 35) => {
    const start = value ?? base + (rng() - 0.5) * 20;
    let next = start + (rng() - 0.5) * 2 * volatility + (base - start) * 0.1;
    if (rng() < spikeChance) next += rng() * spikeSize;
    return clamp(next, 0, 100);
  };
  const cpu = walk(prev?.cpu, 45, 9);
  const memory = walk(prev?.memory, 58, 4, 0.02, 25);
  // Disk grows slowly; occasionally a "cleanup" frees space
  let disk = (prev?.disk ?? 40 + rng() * 30) + rng() * 0.05 - 0.005;
  if (disk > 92 && rng() < 0.2) disk -= 10 + rng() * 10;
  disk = clamp(disk, 0, 100);
  // Network mean-reverts toward a baseline so it does not drift to saturation; rare bursts
  const net = (value, base, noise) => {
    const start = value ?? base + (rng() - 0.5) * 60;
    return Math.max(0, start + (base - start) * 0.2 + (rng() - 0.5) * noise + (rng() < 0.02 ? rng() * 450 : 0));
  };
  const networkIn = net(prev?.networkIn, 160, 90);
  const networkOut = net(prev?.networkOut, 110, 70);
  return {
    cpu: round(cpu),
    memory: round(memory),
    disk: round(disk),
    networkIn: round(Math.min(networkIn, 1500)),
    networkOut: round(Math.min(networkOut, 1500)),
    isSimulated: true,
  };
}

/** Validates a metric snapshot. Returns array of error strings (empty => valid). */
export function validateMetric(m) {
  const errors = [];
  for (const k of ['cpu', 'memory', 'disk']) {
    if (typeof m?.[k] !== 'number' || Number.isNaN(m[k]) || m[k] < 0 || m[k] > 100) errors.push(`${k} must be a number between 0 and 100`);
  }
  for (const k of ['networkIn', 'networkOut']) {
    if (typeof m?.[k] !== 'number' || Number.isNaN(m[k]) || m[k] < 0) errors.push(`${k} must be a non-negative number`);
  }
  return errors;
}

/** Evaluates threshold breaches. Critical = halfway between threshold and the ceiling (network: 125%). */
export function evaluateThresholds(metric, thresholds) {
  const breaches = [];
  const check = (type, value, threshold, criticalAt) => {
    if (value >= threshold) breaches.push({ metricType: type, value, threshold, severity: value >= criticalAt ? 'critical' : 'warning' });
  };
  for (const t of ['cpu', 'memory', 'disk']) {
    const th = thresholds[t];
    check(t, metric[t], th, th + (100 - th) / 2);
  }
  const net = metric.networkIn + metric.networkOut;
  check('network', round(net), thresholds.network, thresholds.network * 1.25);
  return breaches;
}

export function deriveStatus(breaches, isOffline = false) {
  if (isOffline) return 'offline';
  return breaches.length ? 'warning' : 'online';
}
