"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

const baseStyles =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00ff41] focus-visible:ring-offset-2 focus-visible:ring-offset-[#02130c] disabled:pointer-events-none disabled:opacity-50";

const variantStyles = {
  default:
    "bg-[#00ff41] text-[#02130c] shadow-[0_0_20px_rgba(0,255,65,0.55)] hover:bg-[#16ff64]",
  outline:
    "border border-[#00ff41]/40 bg-transparent text-[#00ff41] hover:bg-[#00ff41]/10",
  ghost:
    "bg-transparent text-[#7cffb7] hover:bg-[#00ff41]/10 hover:text-[#00ff41]",
  redpill:
    "bg-gradient-to-r from-[#ff003c] to-[#ff1f7a] text-white shadow-[0_0_25px_rgba(255,0,60,0.55)] hover:scale-[1.02]",
  bluepill:
    "bg-gradient-to-r from-[#004cff] to-[#00c3ff] text-white shadow-[0_0_25px_rgba(0,102,255,0.55)] hover:scale-[1.02]",
  subtle:
    "bg-[#0b1d16]/60 text-[#b4f8c8] border border-[#00ff41]/20 hover:border-[#00ff41]/40",
} as const;

const sizeStyles = {
  default: "h-11 px-8",
  sm: "h-9 px-5 text-xs",
  lg: "h-12 px-10 text-base",
  icon: "h-10 w-10",
} as const;

type ButtonVariant = keyof typeof variantStyles;
type ButtonSize = keyof typeof sizeStyles;

type ButtonVariantOptions = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
};

export const buttonVariants = ({
  variant = "default",
  size = "default",
  className,
}: ButtonVariantOptions = {}) =>
  cn(baseStyles, variantStyles[variant], sizeStyles[size], className);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {
    return (
      <button
        className={buttonVariants({ variant, size, className })}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button };
