import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "brand" | "ghost";
type Size = "sm" | "md";

const baseClass =
  "inline-flex items-center justify-center rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";

const sizeClass: Record<Size, string> = {
  sm: "px-3 py-1 text-xs",
  md: "px-4 py-2 text-sm",
};

const variantClass: Record<Variant, string> = {
  primary: "bg-white text-zinc-900 hover:bg-zinc-200",
  secondary: "border border-zinc-700 text-zinc-200 hover:bg-zinc-800",
  danger: "border border-red-500/40 text-red-400 hover:bg-red-500/10",
  brand:
    "bg-gradient-to-r from-rose-500 to-orange-400 text-white shadow-sm hover:shadow-md",
  ghost: "text-zinc-300 hover:bg-white/10 hover:text-white",
};

export function getButtonClass(
  variant: Variant = "secondary",
  size: Size = "md",
  extra = ""
) {
  return [baseClass, sizeClass[size], variantClass[variant], extra]
    .filter(Boolean)
    .join(" ");
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
};

// Use for actions (delete, submit, etc.). type defaults to "button",
// so pass type="submit" explicitly for form submit buttons.
export function Button({
  variant = "secondary",
  size = "md",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClass(variant, size, className)}
      {...props}
    />
  );
}

type ButtonLinkProps = {
  href: string;
  variant?: Variant;
  size?: Size;
  className?: string;
  children: ReactNode;
};

// Use for navigation (Edit, Create post, etc.)
export function ButtonLink({
  href,
  variant = "secondary",
  size = "md",
  className = "",
  children,
}: ButtonLinkProps) {
  return (
    <Link href={href} className={getButtonClass(variant, size, className)}>
      {children}
    </Link>
  );
}