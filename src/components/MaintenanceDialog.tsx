import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
  X,
  AlertTriangle,
} from 'lucide-react';
import type { DiagnosticEvent, HealthScanReport } from '../types/drama';
import {
  clearDiagnostics,
  getDiagnostics,
  subscribeDiagnostics,
} from '../utils/selfHealing';

interface MaintenanceDialogProps {
  open: boolean;
  onClose: () => void;
  onRunScan: () => Promise<HealthScanReport>;
  onAutoHeal: () => { repairedCount: number; notes: string[] };
  onResetCaches: () => { clearedPosters: number };
}

export function MaintenanceDialog({
  open,
  onClose,
  onRunScan,
  onAutoHeal,
  onResetCaches,
}: MaintenanceDialogProps) {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [scanning, setScanning] = useState(false);
  const [report, setReport] = useState<HealthScanReport | null>(null);
  const [actionMessage, setActionMessage] = useState('');
  const [events, setEvents] = useState<readonly DiagnosticEvent[]>(() => getDiagnostics());

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    setEvents(getDiagnostics());

    const unsubscribe = subscribeDiagnostics(() => {
      setEvents([...getDiagnostics()]);
    });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      unsubscribe();
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open || report || scanning) return;
    setScanning(true);
    onRunScan()
      .then((res) => setReport(res))
      .finally(() => setScanning(false));
  }, [open, report, scanning, onRunScan]);

  if (!open) return null;

  const handleRunScan = async () => {
    setScanning(true);
    setActionMessage('');
    try {
      const next = await onRunScan();
      setReport(next);
      setActionMessage(
        next.repairedCount > 0
          ? `Scan complete — automatically repaired ${next.repairedCount} item(s).`
          : 'Scan complete — all security, catalog, and sync checks verified.'
      );
    } finally {
      setScanning(false);
    }
  };

  const handleAutoHeal = () => {
    const res = onAutoHeal();
    setActionMessage(
      res.repairedCount > 0
        ? `Self-healing repaired ${res.repairedCount} storage issue(s): ${res.notes.join(' ')}`
        : 'Self-healing verified browser watchlist, theme, and cache — no issues found.'
    );
  };

  const handleResetCaches = () => {
    const res = onResetCaches();
    setActionMessage(
      `Cleared web archive cache and reset ${res.clearedPosters} poster recovery record(s).`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="maintenance-dialog-title"
        data-testid="maintenance-dialog"
        className="relative sm:my-auto w-full max-w-2xl max-h-[92vh] sm:max-h-[88vh] overflow-y-auto rounded-t-2xl sm:rounded-md border border-stone-200 dark:border-stone-800 bg-[#F9F8F4] dark:bg-[#141619] text-stone-900 dark:text-stone-100 shadow-2xl"
      >
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <span className="h-1 w-10 rounded-full bg-stone-300 dark:bg-stone-700" aria-hidden="true" />
        </div>

        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-stone-200 dark:border-stone-800 bg-[#F9F8F4]/95 dark:bg-[#141619]/95 backdrop-blur-sm px-5 sm:px-6 py-3.5 sm:py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#1D3A72] dark:text-[#8AB0F4]" aria-hidden="true" />
            <h2
              id="maintenance-dialog-title"
              className="font-serif text-lg sm:text-xl font-semibold text-stone-950 dark:text-stone-100"
            >
              Self-Healing, Security &amp; Maintenance
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close maintenance panel"
            className="inline-flex h-10 w-10 sm:h-9 sm:w-9 items-center justify-center rounded-md border border-stone-200 dark:border-stone-700 text-stone-600 dark:text-stone-300 hover:bg-stone-200/70 dark:hover:bg-stone-800 transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6 pb-8">
          <p className="text-xs sm:text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            Verify catalog &amp; schedule integrity, external poster HTTPS allowlists, browser storage health, and Google Cloud Firestore connectivity.
          </p>

          {/* Maintenance Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              data-testid="run-security-scan-btn"
              onClick={handleRunScan}
              disabled={scanning}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1D3A72] hover:bg-[#162D59] dark:bg-[#8AB0F4] dark:text-[#0E131D] rounded-md transition-colors disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${scanning ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{scanning ? 'Scanning...' : 'Run security & health scan'}</span>
            </button>

            <button
              type="button"
              onClick={handleAutoHeal}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Auto-heal storage</span>
            </button>

            <button
              type="button"
              onClick={handleResetCaches}
              className="min-h-[44px] sm:min-h-0 inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-stone-800 dark:text-stone-200 border border-stone-300 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md transition-colors"
            >
              <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset poster cache</span>
            </button>
          </div>

          {actionMessage && (
            <p
              role="status"
              className="rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] px-3.5 py-2.5 text-xs text-[#1D3A72] dark:text-[#8AB0F4]"
            >
              {actionMessage}
            </p>
          )}

          {/* Live Security & Health Checks */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs text-stone-500 dark:text-stone-400">
              <span className="font-mono uppercase tracking-[0.12em]">
                Verification Checklist
              </span>
              {report && (
                <span className="font-mono tabular-nums">
                  Last run: {new Date(report.scannedAtIso).toLocaleTimeString()}
                </span>
              )}
            </div>

            {report ? (
              <ul
                data-testid="security-scan-results"
                className="divide-y divide-stone-200 dark:divide-stone-800 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E]"
              >
                {report.checks.map((item) => (
                  <li key={item.id} className="p-3.5 flex items-start gap-3">
                    {item.status === 'warn' ? (
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-xs sm:text-sm font-medium text-stone-900 dark:text-stone-100">
                          {item.area}
                        </p>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-stone-500 dark:text-stone-400">
                          [{item.status}]
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-stone-500 dark:text-stone-400">
                Running diagnostic verification...
              </p>
            )}
          </div>

          {/* Diagnostic & Recovery Log */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs uppercase tracking-[0.12em] text-stone-500 dark:text-stone-400">
                Diagnostic &amp; Recovery Log ({events.length})
              </span>
              {events.length > 0 && (
                <button
                  type="button"
                  onClick={() => clearDiagnostics()}
                  className="inline-flex items-center gap-1 text-xs text-stone-500 hover:text-stone-900 dark:hover:text-stone-200"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  <span>Clear log</span>
                </button>
              )}
            </div>

            {events.length > 0 ? (
              <ul className="max-h-48 overflow-y-auto divide-y divide-stone-200 dark:divide-stone-800 rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] text-xs">
                {events.map((ev) => (
                  <li key={ev.id} className="px-3.5 py-2 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="font-mono uppercase text-[10px] text-[#7C5620] dark:text-[#D4A96A] mr-2">
                        {ev.category}
                      </span>
                      <span className="text-stone-700 dark:text-stone-300">{ev.message}</span>
                    </div>
                    <span className="font-mono text-[10px] tabular-nums text-stone-400 shrink-0">
                      {new Date(ev.timestampIso).toLocaleTimeString()}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-md border border-stone-200 dark:border-stone-800 bg-white dark:bg-[#181A1E] px-3.5 py-3 text-xs text-stone-500 dark:text-stone-400">
                No diagnostic events recorded yet in this session.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
