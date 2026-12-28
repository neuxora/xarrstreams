import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "bg-black/75 text-[#FAFAFA] border border-white/20 backdrop-blur-md shadow-sm",
        new: "bg-[#064E3B]/85 text-[#6EE7B7] border border-[#10B981]/50 backdrop-blur-md shadow-sm",
        warm: "bg-[#F7F4EF] text-[#09090B]",
        muted: "bg-[#1E1E24] text-[#A1A1AA] border border-white/[0.06]",
        live: "bg-[#881337]/85 text-[#FDA4AF] border border-[#E11D48]/50 backdrop-blur-md shadow-sm",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
