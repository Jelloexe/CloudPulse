import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import ServerForm, { validateServerForm, EMPTY_SERVER } from './ServerForm';

describe('validateServerForm', () => {
  it('flags required fields and out-of-range thresholds', () => {
    const e = validateServerForm({ ...EMPTY_SERVER, name: '', hostname: 'bad host', thresholds: { cpu: 150, memory: 0, disk: 50, network: -1 } });
    expect(e.name).toBeTruthy(); expect(e.hostname).toBeTruthy(); expect(e.cpu).toBeTruthy(); expect(e.memory).toBeTruthy(); expect(e.network).toBeTruthy();
    expect(e.disk).toBeUndefined();
  });
  it('accepts a valid server', () => {
    expect(validateServerForm({ ...EMPTY_SERVER, name: 'api-1', hostname: 'api-1.example.com' })).toEqual({});
  });
});

describe('ServerForm', () => {
  it('blocks submit when invalid and submits normalized payload when valid', async () => {
    const onSubmit = vi.fn();
    render(<MemoryRouter><ServerForm onSubmit={onSubmit} onCancel={() => {}} /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: /save server/i }));
    expect(await screen.findByText('Server name is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText('Server name'), ' web-01 ');
    await userEvent.type(screen.getByLabelText('Hostname'), 'web-01.local');
    await userEvent.click(screen.getByRole('button', { name: /save server/i }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ name: 'web-01', hostname: 'web-01.local', region: 'us-east-1', environment: 'Development', thresholds: { cpu: 80, memory: 80, disk: 85, network: 800 } });
  });
});
