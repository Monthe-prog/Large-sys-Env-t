function createRateLimiter({ maxRequests = 10, windowMs = 60_000, now = Date.now } = {}) {
  const buckets = new Map();

  function check(key) {
    const currentTime = now();
    const existing = buckets.get(key);
    const bucket = existing && existing.resetAt > currentTime
      ? existing
      : { count: 0, resetAt: currentTime + windowMs };

    bucket.count += 1;
    buckets.set(key, bucket);

    const remaining = Math.max(maxRequests - bucket.count, 0);
    const retryAfterSeconds = Math.max(1, Math.ceil((bucket.resetAt - currentTime) / 1000));

    return {
      allowed: bucket.count <= maxRequests,
      limit: maxRequests,
      remaining,
      retryAfterSeconds,
      resetAt: bucket.resetAt,
    };
  }

  function reset() {
    buckets.clear();
  }

  return { check, reset };
}

module.exports = { createRateLimiter };
