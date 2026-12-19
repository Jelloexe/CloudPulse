import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import usePolling from './usePolling';

describe('usePolling', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('calls immediately, polls on interval and stops after unmount', async () => {
    const cb = vi.fn().mockResolvedValue();
    const { unmount } = renderHook(() => usePolling(cb, 1000));
    await act(async () => {});
    expect(cb).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 3; i++) await act(async () => { await vi.advanceTimersByTimeAsync(1000); });
    expect(cb).toHaveBeenCalledTimes(4);
    const n = cb.mock.calls.length;
    unmount();
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(cb).toHaveBeenCalledTimes(n);
  });

  it('does not start a new call while the previous one is still in flight', async () => {
    let resolve;
    const cb = vi.fn(() => new Promise((r) => { resolve = r; }));
    const { unmount } = renderHook(() => usePolling(cb, 1000));
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });
    expect(cb).toHaveBeenCalledTimes(1);
    resolve();
    unmount();
  });
});
