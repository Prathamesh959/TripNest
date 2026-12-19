import { useEffect, useState } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";

export function FormError({ children }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
      <CircleAlert size={18} className="shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function Notice({ message, error = false }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (error) return;
    const timeout = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(timeout);
  }, [error]);

  if (!visible) return null;
  const Icon = error ? CircleAlert : CircleCheck;
  return (
    <div role={error ? "alert" : "status"}
      className="pointer-events-auto flex w-fit max-w-full items-center gap-3 rounded-xl border border-divider bg-white py-2 pr-2 pl-4 text-sm font-semibold shadow-lg">
      <Icon aria-hidden="true" size={20} className={error ? "shrink-0 text-primary" : "shrink-0 text-emerald-700"} />
      <span className="wrap-anywhere">{message}</span>
      <button type="button" aria-label="Dismiss notification" onClick={() => setVisible(false)}
        className="cursor-pointer rounded-lg p-2 text-secondary hover:bg-footer"><X size={18} /></button>
    </div>
  );
}

export function Notifications({ children }) {
  return (
    <div className="pointer-events-none fixed inset-x-4 top-24 z-30 flex flex-col items-center gap-2">
      {children}
    </div>
  );
}
