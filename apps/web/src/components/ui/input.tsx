import { cn } from "@/lib/utils";
import { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
};

export function Input({ label, id, className, ...props }: Props) {
  const inputId = id ?? props.name;
  return (
    <label className="flex flex-col gap-2 text-sm font-medium text-text" htmlFor={inputId}>
      {label}
      <input
        id={inputId}
        className={cn(
          "min-h-touch rounded-xl border border-line bg-bg px-3 text-base text-text placeholder:text-muted",
          className,
        )}
        {...props}
      />
    </label>
  );
}
