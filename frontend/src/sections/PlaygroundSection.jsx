import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  WifiOff,
} from 'lucide-react';
import { checkHealth, checkRateLimit } from '../services/rateLimitApi.js';
import {
  buildRateLimitPayload,
  validatePlaygroundInput,
} from '../utils/validation.js';
import { CodeBlock } from '../components/CodeBlock.jsx';

const INITIAL_FORM = {
  clientId: 'user-101',
  endpoint: '/api/orders',
  algorithm: 'sliding-window',
  limit: 3,
  windowMs: 10000,
  capacity: 3,
  refillRate: 1.0,
};

const MAX_HISTORY = 50;

export function PlaygroundSection() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [health, setHealth] = useState({ state: 'idle', data: null, message: '' });

  const runHealthCheck = async () => {
    setHealth({ state: 'loading', data: null, message: '' });
    const res = await checkHealth();
    if (res.ok) {
      setHealth({
        state: 'up',
        data: res.data,
        latencyMs: res.latencyMs,
        message: `${res.data?.service || 'FLUXION'} — ${res.data?.status || 'UP'}`,
      });
    } else {
      setHealth({
        state: 'error',
        data: res.data,
        message: res.message,
      });
    }
  };

  useEffect(() => {
    runHealthCheck();
  }, []);

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleAlgorithmChange = (algorithm) => {
    setForm((prev) => ({ ...prev, algorithm }));
    setErrors({});
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validatePlaygroundInput(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);
    const payload = buildRateLimitPayload(form);
    const response = await checkRateLimit(payload);
    setResult(response);
    setSubmitting(false);

    setHistory((prev) => {
      const entry = {
        id: `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        time: new Date().toLocaleTimeString(),
        clientId: payload.clientId,
        endpoint: payload.endpoint,
        algorithm: payload.algorithm,
        status: response.status,
        kind: response.kind,
        allowed: response.data?.allowed ?? null,
        remaining: response.data?.remaining ?? null,
        resetAfterMs: response.data?.resetAfterMs ?? null,
        latencyMs: response.latencyMs,
      };
      return [entry, ...prev].slice(0, MAX_HISTORY);
    });
  };

  const handleReset = () => {
    setForm(INITIAL_FORM);
    setErrors({});
  };

  const statusMeta = (() => {
    if (!result) return null;
    if (result.kind === 'allowed') {
      return {
        label: 'ALLOWED',
        icon: CheckCircle2,
        textClass: 'text-[var(--ok)]',
        borderClass: 'border-[var(--ok)]/40',
        bgClass: 'bg-[var(--ok-bg)]',
      };
    }
    if (result.kind === 'rejected') {
      return {
        label: 'RATE LIMIT EXCEEDED',
        icon: ShieldAlert,
        textClass: 'text-[var(--warn)]',
        borderClass: 'border-[var(--warn)]/45',
        bgClass: 'bg-[var(--warn-bg)]',
      };
    }
    if (result.kind === 'network-error') {
      return {
        label: 'BACKEND UNAVAILABLE',
        icon: WifiOff,
        textClass: 'text-[var(--err)]',
        borderClass: 'border-[var(--err)]/45',
        bgClass: 'bg-[var(--err-bg)]',
      };
    }
    return {
      label: result.kind === 'invalid' ? 'INVALID REQUEST' : 'SERVER ERROR',
      icon: AlertTriangle,
      textClass: 'text-[var(--err)]',
      borderClass: 'border-[var(--err)]/45',
      bgClass: 'bg-[var(--err-bg)]',
    };
  })();

  const StatusIcon = statusMeta?.icon;

  return (
    <section
      id="playground"
      className="relative bg-[#0c0b0a] border-t border-[var(--line-subtle)] py-24 md:py-32 px-[var(--pad)]"
    >
      <div className="max-w-[1280px] mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-10 border-b border-[var(--line)]">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-[var(--accent)] mb-3">
              Interactive Playground
            </p>
            <h2
              className="text-3xl md:text-5xl font-bold tracking-[-0.04em] leading-[1.02] uppercase"
              data-scroll-scramble="0.025"
            >
              Send live rate-limit checks
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2.5 text-[12px] text-[var(--dim)]">
              <Activity
                className={`w-4 h-4 ${
                  health.state === 'up'
                    ? 'text-[var(--ok)]'
                    : health.state === 'error'
                      ? 'text-[var(--err)]'
                      : 'text-[var(--muted)]'
                }`}
              />
              <span className="tabular-nums">
                {health.state === 'loading' && 'Checking /api/v1/health...'}
                {health.state === 'up' && `${health.message} (${health.latencyMs} ms)`}
                {health.state === 'error' && 'Backend offline'}
                {health.state === 'idle' && 'Health unchecked'}
              </span>
            </div>
            <button
              type="button"
              onClick={runHealthCheck}
              disabled={health.state === 'loading'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[var(--line)] text-[11px] uppercase tracking-[0.06em] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${health.state === 'loading' ? 'animate-spin' : ''}`}
              />
              <span>Check Health</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-10 items-start">
          {/* Request Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="lg:col-span-5 border border-[var(--line)] bg-[var(--bg)] p-6 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[var(--line-subtle)] pb-4">
              <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">
                POST
              </span>
              <button
                type="button"
                onClick={handleReset}
                className="text-[11px] uppercase tracking-[0.06em] text-[var(--muted)] hover:text-[var(--accent)] transition-colors"
              >
                Reset
              </button>
            </div>

            <div>
              <span className="block text-[11px] uppercase tracking-[0.08em] text-[var(--dim)] mb-2">
                Algorithm
              </span>
              <div
                className="grid grid-cols-2 border border-[var(--line)] p-1 gap-1 bg-[#141210]"
                role="tablist"
                aria-label="Rate limiting algorithm"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={form.algorithm === 'sliding-window'}
                  onClick={() => handleAlgorithmChange('sliding-window')}
                  className={`py-2 px-3 text-[12px] font-medium transition-colors whitespace-nowrap ${
                    form.algorithm === 'sliding-window'
                      ? 'bg-[var(--accent)] text-[#101010] font-bold'
                      : 'text-[var(--dim)] hover:text-[var(--text)]'
                  }`}
                >
                  Sliding Window
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={form.algorithm === 'token-bucket'}
                  onClick={() => handleAlgorithmChange('token-bucket')}
                  className={`py-2 px-3 text-[12px] font-medium transition-colors whitespace-nowrap ${
                    form.algorithm === 'token-bucket'
                      ? 'bg-[var(--accent)] text-[#101010] font-bold'
                      : 'text-[var(--dim)] hover:text-[var(--text)]'
                  }`}
                >
                  Token Bucket
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="fx-clientId"
                  className="block text-[11px] uppercase tracking-[0.08em] text-[var(--dim)] mb-1.5"
                >
                  Client ID
                </label>
                <input
                  id="fx-clientId"
                  type="text"
                  value={form.clientId}
                  onChange={(e) => updateField('clientId', e.target.value)}
                  placeholder="user-101"
                  className="w-full px-3 py-2.5 bg-[#161412] border border-[var(--line)] text-[13px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] outline-none transition-colors"
                />
                {errors.clientId && (
                  <p className="mt-1.5 text-[12px] text-[var(--err)]">
                    {errors.clientId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="fx-endpoint"
                  className="block text-[11px] uppercase tracking-[0.08em] text-[var(--dim)] mb-1.5"
                >
                  API Endpoint
                </label>
                <input
                  id="fx-endpoint"
                  type="text"
                  value={form.endpoint}
                  onChange={(e) => updateField('endpoint', e.target.value)}
                  placeholder="/api/orders"
                  className="w-full px-3 py-2.5 bg-[#161412] border border-[var(--line)] text-[13px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] outline-none transition-colors"
                />
                {errors.endpoint && (
                  <p className="mt-1.5 text-[12px] text-[var(--err)]">
                    {errors.endpoint}
                  </p>
                )}
              </div>

              <AnimatePresence mode="wait" initial={false}>
                {form.algorithm === 'sliding-window' ? (
                  <motion.div
                    key="sliding-params"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    <div>
                      <label
                        htmlFor="fx-limit"
                        className="block text-[11px] uppercase tracking-[0.08em] text-[var(--dim)] mb-1.5"
                      >
                        Request Limit
                      </label>
                      <input
                        id="fx-limit"
                        type="number"
                        min="1"
                        step="1"
                        value={form.limit}
                        onChange={(e) =>
                          updateField(
                            'limit',
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        className="w-full px-3 py-2.5 bg-[#161412] border border-[var(--line)] text-[13px] tabular-nums text-[var(--text)] focus:border-[var(--accent)] outline-none"
                      />
                      {errors.limit && (
                        <p className="mt-1.5 text-[12px] text-[var(--err)]">
                          {errors.limit}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="fx-windowMs"
                        className="block text-[11px] uppercase tracking-[0.08em] text-[var(--dim)] mb-1.5"
                      >
                        Window (ms)
                      </label>
                      <input
                        id="fx-windowMs"
                        type="number"
                        min="1"
                        step="500"
                        value={form.windowMs}
                        onChange={(e) =>
                          updateField(
                            'windowMs',
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        className="w-full px-3 py-2.5 bg-[#161412] border border-[var(--line)] text-[13px] tabular-nums text-[var(--text)] focus:border-[var(--accent)] outline-none"
                      />
                      {errors.windowMs && (
                        <p className="mt-1.5 text-[12px] text-[var(--err)]">
                          {errors.windowMs}
                        </p>
                      )}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="token-params"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    <div>
                      <label
                        htmlFor="fx-capacity"
                        className="block text-[11px] uppercase tracking-[0.08em] text-[var(--dim)] mb-1.5"
                      >
                        Bucket Capacity
                      </label>
                      <input
                        id="fx-capacity"
                        type="number"
                        min="1"
                        step="1"
                        value={form.capacity}
                        onChange={(e) =>
                          updateField(
                            'capacity',
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        className="w-full px-3 py-2.5 bg-[#161412] border border-[var(--line)] text-[13px] tabular-nums text-[var(--text)] focus:border-[var(--accent)] outline-none"
                      />
                      {errors.capacity && (
                        <p className="mt-1.5 text-[12px] text-[var(--err)]">
                          {errors.capacity}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="fx-refillRate"
                        className="block text-[11px] uppercase tracking-[0.08em] text-[var(--dim)] mb-1.5"
                      >
                        Refill Rate (tok/s)
                      </label>
                      <input
                        id="fx-refillRate"
                        type="number"
                        min="0"
                        step="0.5"
                        value={form.refillRate}
                        onChange={(e) =>
                          updateField(
                            'refillRate',
                            e.target.value === '' ? '' : Number(e.target.value)
                          )
                        }
                        className="w-full px-3 py-2.5 bg-[#161412] border border-[var(--line)] text-[13px] tabular-nums text-[var(--text)] focus:border-[var(--accent)] outline-none"
                      />
                      {errors.refillRate && (
                        <p className="mt-1.5 text-[12px] text-[var(--err)]">
                          {errors.refillRate}
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 bg-[var(--accent)] text-[#101010] font-bold text-[12px] uppercase tracking-[0.08em] hover:opacity-90 transition-opacity disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Sending Request...</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>Send Request</span>
                </>
              )}
            </button>
          </form>

          {/* Response Output Panel */}
          <div className="lg:col-span-7 space-y-6">
            <div className="border border-[var(--line)] bg-[var(--bg)] p-6">
              <div className="flex items-center justify-between border-b border-[var(--line-subtle)] pb-4 mb-5">
                <span className="text-[11px] uppercase tracking-[0.1em] text-[var(--muted)]">
                  Live Response
                </span>
                {result && (
                  <span className="text-[11px] tabular-nums text-[var(--muted)]">
                    HTTP {result.status || 'ERR'} · {result.latencyMs} ms
                  </span>
                )}
              </div>

              {!result ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-[13px] text-[var(--dim)]">
                    No request sent yet.
                  </p>
                </div>
              ) : (
                <motion.div
                  key={`${result.status}-${result.latencyMs}-${history.length}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-6"
                >
                  <div
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border ${statusMeta.borderClass} ${statusMeta.bgClass}`}
                  >
                    <div className="flex items-center gap-3">
                      <StatusIcon className={`w-5 h-5 shrink-0 ${statusMeta.textClass}`} />
                      <div>
                        <p className={`text-[13px] font-bold tracking-[0.06em] ${statusMeta.textClass}`}>
                          {statusMeta.label}
                        </p>
                        <p className="text-[12.5px] text-[var(--text)] mt-0.5">
                          {result.data?.message || result.errorMessage}
                        </p>
                      </div>
                    </div>
                    <span className={`text-xl font-bold tabular-nums ${statusMeta.textClass}`}>
                      {result.status || 'OFFLINE'}
                    </span>
                  </div>

                  {result.data && (result.kind === 'allowed' || result.kind === 'rejected') && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 border-y border-[var(--line-subtle)] py-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--muted)]">
                          Remaining
                        </p>
                        <p className="text-2xl font-bold tabular-nums mt-1 text-[var(--text)]">
                          {result.data.remaining}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--muted)]">
                          Reset After
                        </p>
                        <p className="text-2xl font-bold tabular-nums mt-1 text-[var(--text)]">
                          {result.data.resetAfterMs} ms
                        </p>
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--muted)]">
                          Algorithm
                        </p>
                        <p className="text-[14px] font-bold mt-2 text-[var(--accent)]">
                          {result.data.algorithm}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Rate limit headers */}
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.08em] text-[var(--muted)] mb-2">
                      Response Headers
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 border border-[var(--line-subtle)] bg-[#141210] p-3.5 text-[12px]">
                      {Object.entries(result.headers).map(([header, value]) => (
                        <div
                          key={header}
                          className="flex items-center justify-between gap-3 py-1 border-b border-[var(--line-subtle)] last:border-0 sm:[&:nth-last-child(2)]:border-0"
                        >
                          <span className="text-[var(--dim)] truncate">{header}</span>
                          <span className="font-bold tabular-nums text-[var(--text)]">
                            {value ?? '—'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Raw JSON */}
                  <CodeBlock
                    code={result.rawJson}
                    language="json"
                    label="Raw JSON Response"
                  />
                </motion.div>
              )}
            </div>
          </div>
        </div>

        {/* Session Request History */}
        <div className="mt-10 border border-[var(--line)] bg-[var(--bg)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-6 py-4 border-b border-[var(--line-subtle)]">
            <div>
              <h3 className="text-[13px] font-bold uppercase tracking-[0.06em] text-[var(--text)]">
                Session Request History
              </h3>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.06em] text-[var(--dim)] hover:text-[var(--err)] transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear History ({history.length})</span>
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="px-6 py-8 text-[12.5px] text-[var(--muted)]">
              Requests submitted during this browser session will appear here.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[12px]">
                <thead>
                  <tr className="border-b border-[var(--line-subtle)] text-[11px] uppercase tracking-[0.06em] text-[var(--muted)]">
                    <th className="py-3 px-4 font-medium">Time</th>
                    <th className="py-3 px-4 font-medium">Client / Endpoint</th>
                    <th className="py-3 px-4 font-medium">Algorithm</th>
                    <th className="py-3 px-4 font-medium">Decision</th>
                    <th className="py-3 px-4 font-medium text-right">Remaining</th>
                    <th className="py-3 px-4 font-medium text-right">Reset (ms)</th>
                    <th className="py-3 px-4 font-medium text-right">HTTP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line-subtle)] tabular-nums">
                  {history.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-[#161412] transition-colors"
                    >
                      <td className="py-2.5 px-4 text-[var(--muted)] whitespace-nowrap">
                        {item.time}
                      </td>
                      <td className="py-2.5 px-4 text-[var(--text)] whitespace-nowrap">
                        {item.clientId} · {item.endpoint}
                      </td>
                      <td className="py-2.5 px-4 text-[var(--dim)] whitespace-nowrap">
                        {item.algorithm}
                      </td>
                      <td
                        className={`py-2.5 px-4 font-bold whitespace-nowrap ${
                          item.kind === 'allowed'
                            ? 'text-[var(--ok)]'
                            : item.kind === 'rejected'
                              ? 'text-[var(--warn)]'
                              : 'text-[var(--err)]'
                        }`}
                      >
                        {item.kind === 'allowed'
                          ? 'Allowed'
                          : item.kind === 'rejected'
                            ? 'Rejected'
                            : item.kind === 'invalid'
                              ? 'Invalid'
                              : 'Error'}
                      </td>
                      <td className="py-2.5 px-4 text-right text-[var(--text)]">
                        {item.remaining ?? '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right text-[var(--text)]">
                        {item.resetAfterMs ?? '—'}
                      </td>
                      <td className="py-2.5 px-4 text-right text-[var(--dim)]">
                        {item.status || 'ERR'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
