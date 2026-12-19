import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Dashboard from './Dashboard';
import metricService from '../services/metricService';

vi.mock('../services/metricService', () => ({ default: { dashboardStats: vi.fn(), dashboardMetrics: vi.fn() } }));
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ user: { preferences: { refreshInterval: 0, defaultTimeRange: '1h' } } }) }));
// Recharts needs real layout; stub charts for jsdom
vi.mock('../components/dashboard/ResourceChart', () => ({ default: ({ title }) => <div data-testid="chart">{title}</div> }));

const stats = {
  totalServers: 4, onlineServers: 2, warningServers: 1, offlineServers: 1, activeAlerts: 3, criticalAlerts: 1, healthScore: 65, healthLabel: 'Degraded',
  servers: [{ _id: '1', name: 'api-1', region: 'us-east-1', environment: 'Production', status: 'online', thresholds: { cpu: 80, memory: 80, disk: 85 }, latestMetric: { cpu: 20, memory: 30, disk: 40, timestamp: new Date().toISOString() } }],
  recentAlerts: [], recentActivity: [], lastUpdated: new Date().toISOString(),
};

describe('Dashboard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows a loading state, then backend-provided statistics', async () => {
    metricService.dashboardStats.mockResolvedValue({ data: stats });
    metricService.dashboardMetrics.mockResolvedValue({ data: [] });
    render(<MemoryRouter><Dashboard /></MemoryRouter>);
    expect(screen.getByRole('status')).toHaveTextContent(/loading dashboard/i);
    expect(await screen.findByTestId('metric-total-servers')).toHaveTextContent('4');
    expect(screen.getByTestId('metric-active-alerts')).toHaveTextContent('3');
    expect(screen.getByTestId('metric-offline-servers')).toHaveTextContent('1');
    expect(screen.getByText('Degraded')).toBeInTheDocument();
    expect(screen.getAllByTestId('chart')).toHaveLength(4);
    expect(screen.getAllByText(/simulated data/i).length).toBeGreaterThan(0);
  });

  it('shows an error state when the API fails', async () => {
    metricService.dashboardStats.mockRejectedValue({ response: { data: { message: 'Database unavailable' } } });
    metricService.dashboardMetrics.mockResolvedValue({ data: [] });
    render(<MemoryRouter><Dashboard /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toHaveTextContent('Database unavailable');
  });
});
