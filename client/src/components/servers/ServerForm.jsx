import { useState } from 'react';
import Button from '../common/Button';

export const REGIONS = ['us-east-1', 'us-west-2', 'eu-west-1', 'eu-central-1', 'ap-south-1', 'ap-southeast-1'];
export const ENVIRONMENTS = ['Development', 'Staging', 'Production'];

export const EMPTY_SERVER = {
  name: '', hostname: '', region: 'us-east-1', environment: 'Development', description: '',
  thresholds: { cpu: 80, memory: 80, disk: 85, network: 800 },
};

export function validateServerForm(v) {
  const e = {};
  if (!v.name.trim()) e.name = 'Server name is required';
  else if (v.name.length > 80) e.name = 'Server name is too long';
  if (!v.hostname.trim()) e.hostname = 'Hostname is required';
  else if (!/^[a-zA-Z0-9]([a-zA-Z0-9.\-_]*[a-zA-Z0-9])?$/.test(v.hostname.trim())) e.hostname = 'Hostname contains invalid characters';
  if (!v.region.trim()) e.region = 'Region is required';
  for (const k of ['cpu', 'memory', 'disk']) {
    const n = Number(v.thresholds[k]);
    if (!Number.isFinite(n) || n < 1 || n > 100) e[k] = 'Must be between 1 and 100';
  }
  const net = Number(v.thresholds.network);
  if (!Number.isFinite(net) || net < 1) e.network = 'Must be a positive number';
  return e;
}

function Field({ label, error, children, htmlFor }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="label">{label}</label>
      {children}
      {error && <p role="alert" className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
}

export default function ServerForm({ initial, onSubmit, onCancel, submitting, submitLabel = 'Save server' }) {
  const [values, setValues] = useState(() => ({ ...EMPTY_SERVER, ...initial, thresholds: { ...EMPTY_SERVER.thresholds, ...initial?.thresholds } }));
  const [errors, setErrors] = useState({});
  const set = (k, v) => setValues((s) => ({ ...s, [k]: v }));
  const setTh = (k, v) => setValues((s) => ({ ...s, thresholds: { ...s.thresholds, [k]: v } }));

  const submit = (e) => {
    e.preventDefault();
    const errs = validateServerForm(values);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    onSubmit({
      name: values.name.trim(), hostname: values.hostname.trim(), region: values.region, environment: values.environment,
      description: values.description.trim(),
      thresholds: { cpu: Number(values.thresholds.cpu), memory: Number(values.thresholds.memory), disk: Number(values.thresholds.disk), network: Number(values.thresholds.network) },
    });
  };

  const regions = REGIONS.includes(values.region) ? REGIONS : [values.region, ...REGIONS];

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid sm:grid-cols-2 gap-4">
        <Field label="Server name" error={errors.name} htmlFor="sf-name"><input id="sf-name" className="input" value={values.name} onChange={(e) => set('name', e.target.value)} placeholder="api-prod-01" /></Field>
        <Field label="Hostname" error={errors.hostname} htmlFor="sf-host"><input id="sf-host" className="input" value={values.hostname} onChange={(e) => set('hostname', e.target.value)} placeholder="api-prod-01.example.internal" /></Field>
        <Field label="Region" error={errors.region} htmlFor="sf-region">
          <select id="sf-region" className="input" value={values.region} onChange={(e) => set('region', e.target.value)}>{regions.map((r) => <option key={r}>{r}</option>)}</select>
        </Field>
        <Field label="Environment" htmlFor="sf-env">
          <select id="sf-env" className="input" value={values.environment} onChange={(e) => set('environment', e.target.value)}>{ENVIRONMENTS.map((r) => <option key={r}>{r}</option>)}</select>
        </Field>
      </div>
      <Field label="Description" htmlFor="sf-desc"><textarea id="sf-desc" rows={2} maxLength={500} className="input resize-none" value={values.description} onChange={(e) => set('description', e.target.value)} /></Field>
      <fieldset>
        <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">Warning thresholds</legend>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[['cpu', 'CPU (%)'], ['memory', 'Memory (%)'], ['disk', 'Disk (%)'], ['network', 'Network (Mbps)']].map(([k, l]) => (
            <Field key={k} label={l} error={errors[k]} htmlFor={`sf-th-${k}`}>
              <input id={`sf-th-${k}`} type="number" className="input" value={values.thresholds[k]} onChange={(e) => setTh(k, e.target.value)} />
            </Field>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">A warning alert is raised at the threshold; critical when usage passes halfway to the maximum (network: 125%).</p>
      </fieldset>
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" loading={submitting}>{submitLabel}</Button>
      </div>
    </form>
  );
}
