import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
};

export function Button({
  className,
  variant = "primary",
  loading = false,
  disabled,
  children,
  ...props
}: Props) {
  return (
    <button
      className={cn(
        "inline-flex min-h-touch min-w-touch items-center justify-center gap-2 rounded-xl px-4 py-2 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-accent text-accentText hover:brightness-110",
        variant === "secondary" && "border border-line bg-raised text-text hover:bg-surface",
        variant === "ghost" && "text-text hover:bg-raised",
        variant === "danger" && "bg-danger text-bg hover:brightness-110",
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <Spinner
          className={
            variant === "primary"
              ? "border-accentText/30 border-t-accentText"
              : variant === "danger"
                ? "border-bg/30 border-t-bg"
                : undefined
          }
        />
      ) : null}
      {children}
    </button>
  );
}
