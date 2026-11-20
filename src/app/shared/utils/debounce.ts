export type DebouncedFunction<Args extends unknown[]> = ((...args: Args) => void) & {
  cancel: () => void;
};

/**
 * Returns a debounced version of `fn` that delays each invocation until `delay`
 * milliseconds have elapsed since the last call, then runs `fn` with the most
 * recent arguments.
 *
 * The returned function exposes a `cancel()` method that clears any pending
 * invocation (useful when the input is dismissed or a component is destroyed).
 */
export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  delay: number,
): DebouncedFunction<Args> {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const debounced = (...args: Args): void => {
    if (timer !== null) {
      clearTimeout(timer);
    }
    timer = setTimeout(() => {
      timer = null;
      fn(...args);
    }, delay);
  };

  return Object.assign(debounced, {
    cancel(): void {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    },
  });
}
