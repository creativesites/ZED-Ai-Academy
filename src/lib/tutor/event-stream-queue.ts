// Pure async queue that feeds arriving TutorEvents one-by-one into a sequential consumer,
// resolving `finish()` once all pushed events have played (or immediately when cancelled / stopped early).
// Pure: zero "@/" or "node:*" imports so node:test runs it directly.

export type EventStreamController<T> = {
  /** Enqueues an item to be consumed in order. Ignored after close/cancel. */
  push(item: T): void;
  /** Marks the stream closed and resolves once every queued item has finished playing. */
  finish(): Promise<void>;
  /** Aborts remaining queued items and resolves `finish()` immediately. */
  cancel(): void;
};

/**
 * Drives `consume(item)` sequentially as items arrive. If `consume` resolves to `false`
 * (e.g. `end_session` or token invalidated by `stop()`), remaining items are skipped.
 */
export function createAsyncEventStream<T>(
  consume: (item: T) => Promise<boolean>,
): EventStreamController<T> {
  const queue: T[] = [];
  let closed = false;
  let cancelled = false;
  let wakeNext: (() => void) | null = null;

  const notify = () => {
    const fn = wakeNext;
    wakeNext = null;
    fn?.();
  };

  const loopPromise = (async () => {
    while (!cancelled) {
      if (queue.length > 0) {
        const next = queue.shift()!;
        const keepGoing = await consume(next);
        if (!keepGoing) {
          cancelled = true;
          queue.length = 0;
          break;
        }
        continue;
      }
      if (closed) break;
      await new Promise<void>((resolve) => {
        wakeNext = resolve;
      });
    }
  })();

  return {
    push(item: T) {
      if (closed || cancelled) return;
      queue.push(item);
      notify();
    },
    finish(): Promise<void> {
      if (!closed) {
        closed = true;
        notify();
      }
      return loopPromise;
    },
    cancel() {
      if (cancelled) return;
      cancelled = true;
      closed = true;
      queue.length = 0;
      notify();
    },
  };
}
