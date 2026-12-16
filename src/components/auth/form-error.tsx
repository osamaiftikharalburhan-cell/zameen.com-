import { CircleAlertIcon } from "lucide-react";

export function FormError({ message, children }: { message?: string; children?: React.ReactNode }) {
  if (!message) return null;

  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      <CircleAlertIcon className="mt-0.5 size-4 shrink-0" />
      <div className="space-y-1">
        <p>{message}</p>
        {children}
      </div>
    </div>
  );
}
