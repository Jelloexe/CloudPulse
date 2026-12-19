import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import authService from '../services/authService';
import { getErrorMessage } from '../services/api';
import Button from '../components/common/Button';
import Select from '../components/common/Select';
import { TIME_RANGES, initials } from '../utils/formatters';

const INTERVALS = [{ value: '5', label: '5 seconds' }, { value: '10', label: '10 seconds' }, { value: '30', label: '30 seconds' }, { value: '60', label: '1 minute' }, { value: '300', label: '5 minutes' }];

export function validatePasswordChange({ currentPassword, newPassword, confirm }) {
  const e = {};
  if (!currentPassword) e.currentPassword = 'Current password is required';
  if (newPassword.length < 8) e.newPassword = 'New password must be at least 8 characters';
  if (confirm !== newPassword) e.confirm = 'Passwords do not match';
  return e;
}

function Section({ title, description, children }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="text-sm font-semibold text-white">{title}</h2>
      {description && <p className="text-xs text-slate-500 mt-1">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function Settings() {
  const { user, updateUser, logout } = useAuth();
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [nameError, setNameError] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [prefs, setPrefs] = useState({ refreshInterval: user.preferences?.refreshInterval ?? 10, defaultTimeRange: user.preferences?.defaultTimeRange ?? '1h', compactTables: user.preferences?.compactTables ?? false });
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPw, setSavingPw] = useState(false);

  const saveName = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return setNameError('Name must be at least 2 characters');
    setNameError(''); setSavingName(true);
    try { const r = await authService.updateProfile({ name: name.trim() }); updateUser(r.user); toast.success('Profile updated'); }
    catch (err) { toast.error(getErrorMessage(err)); } finally { setSavingName(false); }
  };
  const savePrefs = async (e) => {
    e.preventDefault(); setSavingPrefs(true);
    try { const r = await authService.updateProfile({ preferences: { ...prefs, refreshInterval: Number(prefs.refreshInterval) } }); updateUser(r.user); toast.success('Preferences saved'); }
    catch (err) { toast.error(getErrorMessage(err)); } finally { setSavingPrefs(false); }
  };
  const savePw = async (e) => {
    e.preventDefault();
    const errs = validatePasswordChange(pw); setPwErrors(errs);
    if (Object.keys(errs).length) return;
    setSavingPw(true);
    try { await authService.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword }); toast.success('Password changed'); setPw({ currentPassword: '', newPassword: '', confirm: '' }); }
    catch (err) { toast.error(getErrorMessage(err)); } finally { setSavingPw(false); }
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <Section title="Profile" description="Your account information.">
        <div className="flex items-center gap-4 mb-5">
          <div className="h-14 w-14 rounded-full bg-gradient-to-br from-accent to-accent-cyan text-white text-lg font-semibold flex items-center justify-center">{initials(user.name)}</div>
          <div><p className="text-sm text-white font-medium">{user.name}</p><p className="text-xs text-slate-500">{user.email} · {user.role}</p></div>
        </div>
        <form onSubmit={saveName} className="flex flex-col sm:flex-row gap-3 sm:items-end" noValidate>
          <div className="flex-1"><label htmlFor="s-name" className="label">Full name</label><input id="s-name" className="input" value={name} onChange={(e) => setName(e.target.value)} />{nameError && <p className="mt-1 text-xs text-red-400">{nameError}</p>}</div>
          <Button type="submit" loading={savingName}>Update name</Button>
        </form>
      </Section>

      <Section title="Monitoring & display preferences" description="Controls how often pages poll the API and how data is displayed.">
        <form onSubmit={savePrefs} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <Select label="Monitoring refresh interval" value={String(prefs.refreshInterval)} onChange={(v) => setPrefs({ ...prefs, refreshInterval: v })} options={INTERVALS} />
            <Select label="Default dashboard time range" value={prefs.defaultTimeRange} onChange={(v) => setPrefs({ ...prefs, defaultTimeRange: v })} options={TIME_RANGES.filter((r) => r.value !== '15m')} />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-300"><input type="checkbox" checked={prefs.compactTables} onChange={(e) => setPrefs({ ...prefs, compactTables: e.target.checked })} className="accent-blue-500" /> Compact tables</label>
          <p className="text-xs text-slate-500">Theme: dark (the only theme currently available).</p>
          <Button type="submit" loading={savingPrefs}>Save preferences</Button>
        </form>
      </Section>

      <Section title="Change password">
        <form onSubmit={savePw} className="space-y-4 max-w-md" noValidate>
          {[['currentPassword', 'Current password', 'current-password'], ['newPassword', 'New password', 'new-password'], ['confirm', 'Confirm new password', 'new-password']].map(([k, l, ac]) => (
            <div key={k}><label htmlFor={`pw-${k}`} className="label">{l}</label><input id={`pw-${k}`} type="password" autoComplete={ac} className="input" value={pw[k]} onChange={(e) => setPw({ ...pw, [k]: e.target.value })} />{pwErrors[k] && <p className="mt-1 text-xs text-red-400">{pwErrors[k]}</p>}</div>
          ))}
          <Button type="submit" loading={savingPw}>Change password</Button>
        </form>
      </Section>

      <Section title="Session"><Button variant="danger" icon={LogOut} onClick={logout}>Log out</Button></Section>
    </div>
  );
}
