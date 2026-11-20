import { vi } from 'vitest';
import { debounce } from './debounce';

describe('debounce', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('should invoke the function once after the delay with the latest arguments', () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const debounced = debounce((value: string) => calls.push(value), 500);

    debounced('a');
    debounced('b');
    debounced('c');

    expect(calls).toEqual([]);

    vi.advanceTimersByTime(499);
    expect(calls).toEqual([]);

    vi.advanceTimersByTime(1);
    expect(calls).toEqual(['c']);
  });

  it('should cancel a pending invocation', () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const debounced = debounce((value: string) => calls.push(value), 500);

    debounced('a');
    debounced.cancel();

    vi.advanceTimersByTime(1000);
    expect(calls).toEqual([]);
  });

  it('should not cancel a future invocation after a previous one has been cancelled', () => {
    vi.useFakeTimers();
    const calls: string[] = [];
    const debounced = debounce((value: string) => calls.push(value), 500);

    debounced('a');
    debounced.cancel();

    debounced('b');
    vi.advanceTimersByTime(500);

    expect(calls).toEqual(['b']);
  });
});
