import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger";

const baseClass =
  "inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";

const variantClass: Record<Variant, string> = {
  primary: "bg-white text-zinc-900 hover:bg-zinc-200",
  secondary: "border border-zinc-700 text-zinc-200 hover:bg-zinc-800",
  danger: "border border-red-500/40 text-red-400 hover:bg-red-500/10",
};

export function getButtonClass(variant: Variant = "secondary", extra = "") {
  return [baseClass, variantClass[variant], extra].filter(Boolean).join(" ");
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

// Use for actions (delete, submit, etc.). type defaults to "button",
// so pass type="submit" explicitly for form submit buttons.
export function Button({
  variant = "secondary",
  className = "",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={getButtonClass(variant, className)}
      {...props}
    />
  );
}

type ButtonLinkProps = {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
};

// Use for navigation (Edit, Create post, etc.)
export function ButtonLink({
  href,
  variant = "secondary",
  className = "",
  children,
}: ButtonLinkProps) {
  return (
    <Link href={href} className={getButtonClass(variant, className)}>
      {children}
    </Link>
  );
}