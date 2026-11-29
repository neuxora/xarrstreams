import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#09090B] disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#F7F4EF] text-[#09090B] hover:bg-white shadow-sm",
        accent:
          "bg-[#E11D48] text-white hover:bg-[#F43F5E] shadow-sm",
        secondary:
          "bg-[#1E1E24] text-[#FAFAFA] border border-white/[0.08] hover:bg-[#27272F]",
        glass:
          "bg-white/10 text-[#FAFAFA] backdrop-blur-md border border-white/[0.12] hover:bg-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
        ghost:
          "text-[#A1A1AA] hover:text-[#FAFAFA] hover:bg-white/[0.06]",
        outline:
          "border border-white/[0.12] bg-transparent text-[#FAFAFA] hover:bg-white/[0.06]",
      },
      size: {
        default: "h-11 px-4 py-2",
        sm: "h-9 px-3 text-xs",
        lg: "h-12 px-6 text-base",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
