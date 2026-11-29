import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "bg-white/10 text-[#FAFAFA] border border-white/[0.08]",
        new: "bg-[#10B981]/15 text-[#34D399] border border-[#10B981]/30",
        warm: "bg-[#F7F4EF] text-[#09090B]",
        muted: "bg-[#1E1E24] text-[#A1A1AA] border border-white/[0.06]",
        live: "bg-[#E11D48]/15 text-[#FDA4AF] border border-[#E11D48]/30",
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
