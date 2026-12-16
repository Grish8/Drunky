import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";
export function Button({className,variant="primary",...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?: "primary"|"secondary"|"ghost"|"danger"}){return <button className={cn("rounded-button px-4 py-2 font-semibold transition disabled:opacity-50",variant==="primary"&&"bg-primary hover:bg-secondary",variant==="secondary"&&"bg-card border border-border",variant==="ghost"&&"hover:bg-card",variant==="danger"&&"bg-danger",className)} {...props}/>}
