"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
}

const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, label, children, ...props }, ref) => {
    return (
      <div className="flex flex-col gap-2">
        {label && (
          <label className="text-xs font-mono uppercase tracking-[0.4em] text-white/50">
            {label}
          </label>
        )}
        <select
          className={cn(
            "flex h-10 w-full rounded-full border border-white/10 bg-black/40 px-4 py-2 text-sm font-mono text-white backdrop-blur-sm transition-colors",
            "focus:border-[#00ff41]/50 focus:outline-none focus:ring-2 focus:ring-[#00ff41]/20",
            "hover:border-white/20",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "[&>option]:bg-[#010a07] [&>option]:text-white",
            className,
          )}
          ref={ref}
          {...props}
        >
          {children}
        </select>
      </div>
    );
  },
);

Select.displayName = "Select";

export { Select };
