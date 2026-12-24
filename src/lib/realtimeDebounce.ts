/**
 * Creates a debounced callback trigger for Supabase Realtime subscriptions so
 * bulk database mutations coalesce into a single re-fetch instead of N storms.
 */
export function createDebouncedTrigger(fn: () => void, delayMs = 450) {
  let timer: ReturnType<typeof setTimeout> | null = null;

  return {
    trigger() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        fn();
      }, delayMs);
    },
    cancel() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    },
  };
}
