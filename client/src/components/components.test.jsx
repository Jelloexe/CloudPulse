import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import StatusBadge from './common/StatusBadge';
import MetricCard from './dashboard/MetricCard';
import AlertCard from './alerts/AlertCard';
import ConfirmDialog from './common/ConfirmDialog';
import EmptyState from './common/EmptyState';
import ErrorMessage from './common/ErrorMessage';
import { timeAgo, formatPercent } from '../utils/formatters';
import { getBreadcrumbs } from './layout/Navbar';

vi.mock('../services/alertService', () => ({ default: { list: vi.fn() } }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: {}, logout: vi.fn() }) }));

describe('key components', () => {
  it('StatusBadge renders status label', () => {
    render(<StatusBadge status="offline" />);
    expect(screen.getByText('offline')).toBeInTheDocument();
  });
  it('MetricCard renders label and value', () => {
    render(<MetricCard label="Total Servers" value={7} />);
    expect(screen.getByTestId('metric-total-servers')).toHaveTextContent('7');
  });
  it('AlertCard shows resolve only for active alerts', async () => {
    const onResolve = vi.fn();
    const base = { _id: '1', severity: 'critical', metricType: 'cpu', message: 'CPU high', value: 95, threshold: 80, createdAt: new Date().toISOString(), server: { _id: 's', name: 'api-1', region: 'r', environment: 'Production' } };
    const { rerender } = render(<MemoryRouter><AlertCard alert={{ ...base, status: 'active' }} onResolve={onResolve} /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: /resolve/i }));
    expect(onResolve).toHaveBeenCalled();
    rerender(<MemoryRouter><AlertCard alert={{ ...base, status: 'resolved', resolvedAt: new Date().toISOString() }} onResolve={onResolve} /></MemoryRouter>);
    expect(screen.queryByRole('button', { name: /resolve/i })).toBeNull();
  });
  it('ConfirmDialog confirms and cancels', async () => {
    const onConfirm = vi.fn(); const onCancel = vi.fn();
    render(<ConfirmDialog open message="Really delete?" confirmLabel="Delete" onConfirm={onConfirm} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onConfirm).toHaveBeenCalled(); expect(onCancel).toHaveBeenCalled();
  });
  it('EmptyState and ErrorMessage render', async () => {
    const retry = vi.fn();
    render(<><EmptyState title="Nothing here" /><ErrorMessage message="Boom" onRetry={retry} /></>);
    expect(screen.getByText('Nothing here')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /retry/i }));
    expect(retry).toHaveBeenCalled();
  });
  it('formatters and breadcrumbs', () => {
    expect(formatPercent(12.345)).toBe('12.3%');
    expect(formatPercent(null)).toBe('—');
    expect(timeAgo(new Date(Date.now() - 5 * 60e3))).toBe('5m ago');
    expect(getBreadcrumbs('/servers/abc').map((c) => c.label)).toEqual(['CloudPulse', 'Servers', 'Details']);
  });
});
