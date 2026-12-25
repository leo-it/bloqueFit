import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
};

export function Button({ className, variant = "primary", ...props }: Props) {
  return (
    <button
      className={cn(
        "inline-flex min-h-touch min-w-touch items-center justify-center rounded-xl px-4 py-2 text-base font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-accent text-accentText hover:brightness-110",
        variant === "secondary" && "border border-line bg-raised text-text hover:bg-surface",
        variant === "ghost" && "text-text hover:bg-raised",
        variant === "danger" && "bg-danger text-bg hover:brightness-110",
        className,
      )}
      {...props}
    />
  );
}
