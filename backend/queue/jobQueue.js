/**
 * JobQueue — In-memory FIFO queue (concurrency 1) with exponential retry backoff and dead-letter list
 * Owner: A06 | Used by: notificationListener, admin system controller
 */

const RETRY_DELAYS_MS = [500, 1000, 2000];

class InMemoryJobQueue {
  constructor() {
    this.queue = [];
    this.active = 0;
    this.completed = 0;
    this.failed = 0;
    this.deadLetter = [];
    this.retryDelays = RETRY_DELAYS_MS;
  }

  /**
   * Enqueue an async job with automatic retries (up to 3 retries).
   * @param {string} name
   * @param {object} payload
   * @param {(payload: object, attempt: number) => Promise<void>} handler
   * @param {{ onExhausted?: (payload: object, err: Error, attempts: number) => Promise<void> }} [opts]
   */
  enqueue(name, payload, handler, opts = {}) {
    this.queue.push({ name, payload, handler, opts, attempt: 0 });
    this._drain();
  }

  async _drain() {
    if (this.active > 0 || this.queue.length === 0) return;
    const job = this.queue.shift();
    this.active = 1;
    try {
      await this._runWithRetries(job);
      this.completed++;
    } catch (err) {
      this.failed++;
      this.deadLetter.push({
        name: job.name,
        payload: job.payload,
        error: err.message,
        attempts: job.attempt,
        failedAt: new Date().toISOString(),
      });
      if (typeof job.opts.onExhausted === 'function') {
        try { await job.opts.onExhausted(job.payload, err, job.attempt); } catch {}
      }
    } finally {
      this.active = 0;
      if (this.queue.length > 0) this._drain();
    }
  }

  async _runWithRetries(job) {
    while (true) {
      job.attempt++;
      try {
        await job.handler(job.payload, job.attempt);
        return;
      } catch (err) {
        const retryIdx = job.attempt - 1;
        if (retryIdx >= this.retryDelays.length) throw err;
        await new Promise((r) => setTimeout(r, this.retryDelays[retryIdx]));
      }
    }
  }

  /**
   * Return queue counters for admin monitoring.
   */
  stats() {
    return {
      waiting: this.queue.length,
      active: this.active,
      completed: this.completed,
      failed: this.failed,
      deadLetter: this.deadLetter.slice(-20),
    };
  }
}

const defaultQueue = new InMemoryJobQueue();
module.exports = Object.assign(defaultQueue, { InMemoryJobQueue });
