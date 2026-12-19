import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import AuthShell from '../components/common/AuthShell';
import Button from '../components/common/Button';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegister({ name, email, password, confirm }) {
  const e = {};
  if (name.trim().length < 2) e.name = 'Name must be at least 2 characters';
  if (!EMAIL.test(email.trim())) e.email = 'Enter a valid email address';
  if (password.length < 8) e.password = 'Password must be at least 8 characters';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) e.password = 'Use letters and at least one number';
  if (confirm !== password) e.confirm = 'Passwords do not match';
  return e;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setApiError('');
    const errs = validateRegister(form);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      await register({ name: form.name.trim(), email: form.email.trim(), password: form.password });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setApiError(getErrorMessage(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  const Err = ({ k }) => (errors[k] ? <p className="mt-1 text-xs text-red-400">{errors[k]}</p> : null);

  return (
    <AuthShell title="Create your account" subtitle="Start exploring simulated infrastructure monitoring"
      footer={<>Already have an account? <Link to="/login" className="text-accent hover:underline">Sign in</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {apiError && <div role="alert" className="rounded-lg border border-crit/30 bg-crit/10 px-3 py-2 text-sm text-red-300">{apiError}</div>}
        <div><label htmlFor="name" className="label">Full name</label><input id="name" autoComplete="name" className="input" value={form.name} onChange={set('name')} /><Err k="name" /></div>
        <div><label htmlFor="email" className="label">Email</label><input id="email" type="email" autoComplete="email" className="input" value={form.email} onChange={set('email')} /><Err k="email" /></div>
        <div>
          <label htmlFor="password" className="label">Password</label>
          <div className="relative">
            <input id="password" type={show ? 'text' : 'password'} autoComplete="new-password" className="input pr-10" value={form.password} onChange={set('password')} />
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
          <Err k="password" />
        </div>
        <div><label htmlFor="confirm" className="label">Confirm password</label><input id="confirm" type={show ? 'text' : 'password'} autoComplete="new-password" className="input" value={form.confirm} onChange={set('confirm')} /><Err k="confirm" /></div>
        <Button type="submit" loading={submitting} className="w-full">Create account</Button>
      </form>
    </AuthShell>
  );
}
