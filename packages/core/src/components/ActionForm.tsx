"use client";
import { startTransition, useActionState } from "react";
import { Loader2 } from "lucide-react";

export type Result = { error?: string; ok?: string } | null;

/** A form wired to a server action. What was typed stays put when the server says no. */
export function ActionForm({ action, children, submit, className = "space-y-4", submitClass = "btn-primary", confirm }: {
  action: (s: Result, fd: FormData) => Promise<Result>;
  children?: React.ReactNode;
  submit: React.ReactNode;
  className?: string;
  submitClass?: string;
  confirm?: string;
}) {
  const [state, act, pending] = useActionState(action, null);
  return (
    <form
      action={act}
      className={className}
      onSubmit={(e) => {
        e.preventDefault(); // React would clear the fields after a plain action
        if (confirm && !window.confirm(confirm)) return;
        const form = e.currentTarget, fd = new FormData(form);
        startTransition(() => act(fd));
      }}
    >
      {children}
      <Flash state={state} />
      <button className={submitClass} disabled={pending}>{pending && <Loader2 size={16} className="animate-spin" aria-hidden />}{submit}</button>
    </form>
  );
}

export function Flash({ state }: { state: Result }) {
  return (
    <div aria-live="polite" className="empty:hidden">
      {state?.error && <p className="rounded-md border border-ox/30 bg-rose-mist px-4 py-3 text-sm font-medium text-ox-dark">{state.error}</p>}
      {state?.ok && <p className="rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">{state.ok}</p>}
    </div>
  );
}
