export function validatePlaygroundInput(form) {
  const errors = {};

  if (!form.clientId || !form.clientId.trim()) {
    errors.clientId = 'Client ID must not be blank.';
  }

  if (!form.endpoint || !form.endpoint.trim()) {
    errors.endpoint = 'Endpoint must not be blank.';
  }

  if (form.algorithm === 'sliding-window') {
    const limit = Number(form.limit);
    const windowMs = Number(form.windowMs);

    if (form.limit === '' || !Number.isInteger(limit) || limit < 1) {
      errors.limit = 'Limit must be an integer greater than 0.';
    }
    if (form.windowMs === '' || !Number.isInteger(windowMs) || windowMs < 1) {
      errors.windowMs = 'Window duration must be an integer greater than 0 ms.';
    }
  } else if (form.algorithm === 'token-bucket') {
    const capacity = Number(form.capacity);
    const refillRate = Number(form.refillRate);

    if (form.capacity === '' || !Number.isInteger(capacity) || capacity < 1) {
      errors.capacity = 'Capacity must be an integer greater than 0.';
    }
    if (form.refillRate === '' || !Number.isFinite(refillRate) || refillRate < 0) {
      errors.refillRate = 'Refill rate must be a finite number >= 0.';
    }
  } else {
    errors.algorithm = 'Select either sliding-window or token-bucket.';
  }

  return errors;
}

export function buildRateLimitPayload(form) {
  if (form.algorithm === 'sliding-window') {
    return {
      clientId: form.clientId.trim(),
      endpoint: form.endpoint.trim(),
      algorithm: 'sliding-window',
      limit: Number(form.limit),
      windowMs: Number(form.windowMs),
      capacity: null,
      refillRate: null,
    };
  }

  return {
    clientId: form.clientId.trim(),
    endpoint: form.endpoint.trim(),
    algorithm: 'token-bucket',
    limit: null,
    windowMs: null,
    capacity: Number(form.capacity),
    refillRate: Number(form.refillRate),
  };
}
