"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { LoaderCircle, Trash2 } from "lucide-react";
import { cn } from "@/lib/format";

const variants: Record<string, string> = {
  primary: "bg-forest text-white hover:bg-forest-deep shadow-[0_10px_24px_-14px_rgba(16,57,44,0.9)]",
  lime: "bg-lime text-forest-deep hover:bg-[#cbe95a] shadow-[0_10px_24px_-14px_rgba(16,57,44,0.7)]",
  ghost: "border border-line bg-paper text-ink hover:bg-mist",
  danger: "bg-[#fbe6df] text-[#963c22] ring-1 ring-inset ring-[#f2c9bb] hover:bg-[#f7d7cb]",
  clay: "bg-clay text-white hover:bg-[#d56742]",
};

export function SubmitButton({
  children, pendingText, variant = "primary", className, icon,
}: { children: ReactNode; pendingText?: string; variant?: keyof typeof variants; className?: string; icon?: ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-70",
        variants[variant],
        className,
      )}
    >
      {pending ? <LoaderCircle size={16} className="animate-spin" /> : icon}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}

export function DeleteForm({
  action, confirmMessage, label = "Hapus", className, compact = false,
}: {
  action: (formData: FormData) => void | Promise<void>;
  confirmMessage: string;
  label?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <form
      action={action}
      className={cn("inline-flex", className)}
      onSubmit={(event) => {
        if (!window.confirm(confirmMessage)) event.preventDefault();
      }}
    >
      <button
        type="submit"
        className={cn(
          "inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-semibold transition",
          compact ? "h-10 w-10 text-[#963c22] hover:bg-[#fbe6df] sm:h-8 sm:w-8" : "bg-[#fbe6df] px-4 py-2.5 text-[#963c22] ring-1 ring-inset ring-[#f2c9bb] hover:bg-[#f7d7cb]",
        )}
        title={label}
        aria-label={label}
      >
        <Trash2 size={15} />
        {compact ? null : label}
      </button>
    </form>
  );
}
