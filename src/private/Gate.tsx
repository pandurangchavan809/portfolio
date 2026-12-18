import { useState, type ReactNode } from "react";
import { Icon } from "../components/ui";
import { KEY_HASH, isUnlocked, lock, unlock } from "./lock";

/** Shows the passphrase screen until unlocked, then the page. Passes a lock action when a passphrase is set. */
export function PrivateGate({ children }: { children: (onLock?: () => void) => ReactNode }) {
  const [open, setOpen] = useState(isUnlocked);
  if (!open) return <LockScreen onUnlock={() => setOpen(true)} />;
  return <>{children(KEY_HASH ? () => (lock(), setOpen(false)) : undefined)}</>;
}

const PAGES = [
  { id: "applications", label: "Applications", href: "#/applications" },
  { id: "studio", label: "Resume Studio", href: "#/studio" },
] as const;

/** Switches between the private pages. */
export function PrivateNav({ current }: { current: (typeof PAGES)[number]["id"] }) {
  return (
    <div className="mr-2 flex rounded-full border border-line p-0.5" role="navigation" aria-label="Private pages">
      {PAGES.map((p) => (
        <a
          key={p.id}
          href={p.href}
          aria-current={p.id === current ? "page" : undefined}
          className={`rounded-full px-3 py-1 font-display text-sm font-semibold transition-colors ${
            p.id === current ? "bg-violet/15 text-ink" : "text-muted hover:text-ink"
          }`}
        >
          {p.label}
        </a>
      ))}
    </div>
  );
}

function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <form
        className="card w-full max-w-sm p-7"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const ok = await unlock(value);
          setBusy(false);
          if (ok) onUnlock();
          else setError(true);
        }}
      >
        <div className="flex items-center gap-2 text-violet">
          <Icon name="shield" className="h-5 w-5" />
          <h1 className="font-display text-xl font-semibold text-ink">Private area</h1>
        </div>
        <label htmlFor="private-pass" className="mt-5 block text-sm text-muted">
          Passphrase
        </label>
        <input
          id="private-pass"
          type="password"
          autoFocus
          autoComplete="current-password"
          className="field mt-2"
          value={value}
          onChange={(e) => (setValue(e.target.value), setError(false))}
        />
        {error && <p className="mt-2 text-sm text-red-500">That passphrase is not right.</p>}
        <div className="mt-5 flex items-center justify-between">
          <a href="#" className="text-sm text-muted hover:text-ink">
            Back to portfolio
          </a>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !value}>
            {busy ? "Checking..." : "Unlock"}
          </button>
        </div>
      </form>
    </main>
  );
}
