import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

const Dialog = DialogPrimitive.Root;
const DialogTrigger = DialogPrimitive.Trigger;
const DialogPortal = DialogPrimitive.Portal;
const DialogClose = DialogPrimitive.Close;

const DialogOverlay = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Overlay>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Overlay>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Overlay
    ref={ref}
    className={cn(
      "lg-overlay fixed inset-0 z-50 bg-black/70 backdrop-blur-md",
      className
    )}
    {...props}
  />
));
DialogOverlay.displayName = DialogPrimitive.Overlay.displayName;

const DialogContent = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> & {
    showCloseButton?: boolean;
  }
>(({ className, children, showCloseButton = true, ...props }, ref) => (
  <DialogPortal>
    <DialogOverlay />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "liquid-glass lg-dialog fixed left-1/2 top-1/2 z-50 grid max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-3xl p-6 text-[#FAFAFA] focus:outline-none",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close
          aria-label="Close dialog"
          className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 text-[#FAFAFA] backdrop-blur-md transition-colors hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF] cursor-pointer"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </DialogPrimitive.Close>
      )}
    </DialogPrimitive.Content>
  </DialogPortal>
));
DialogContent.displayName = DialogPrimitive.Content.displayName;

// Dialog layar penuh membesar dari tombol yang baru ditekan, atau dari tengah bila lewat keyboard.
const CENTER = { "--x": "50vw", "--y": "50vh" };
let origin = CENTER;
if (typeof document !== "undefined") {
  document.addEventListener("keydown", () => (origin = CENTER), true);
  document.addEventListener(
    "click",
    (event) => {
      const box = (event.target as Element | null)
        ?.closest?.("button, a")
        ?.getBoundingClientRect();
      if (!box) return;
      origin = {
        "--x": `${box.left + box.width / 2}px`,
        "--y": `${box.top + box.height / 2}px`,
      };
    },
    true
  );
}

interface DialogFullProps
  extends React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content> {
  /** Gambar yang diburamkan jadi latar. */
  artUrl?: string | null;
  /** Panel di sisi kanan, bukan layar penuh. */
  side?: boolean;
}

// Dipasang di dalam Portal supaya titik asalnya dibaca tepat saat dialog dibuka.
function DialogFullContent({
  artUrl,
  side,
  className,
  children,
  ...props
}: DialogFullProps) {
  const [from] = React.useState(origin);
  return (
    <DialogPrimitive.Content
      aria-describedby={undefined}
      className={cn("xd", side ? "xd-side" : "xd-full", className)}
      style={from as React.CSSProperties}
      {...props}
    >
      {artUrl && (
        <div className="dw" aria-hidden="true">
          <img src={artUrl} alt="" />
        </div>
      )}
      {children}
      <DialogPrimitive.Close aria-label="Close dialog" className="cl">
        <X className="h-6 w-6" strokeWidth={1.75} />
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  );
}

const DialogFull = (props: DialogFullProps) => (
  <DialogPortal>
    <DialogFullContent {...props} />
  </DialogPortal>
);

const DialogHeader = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn("flex flex-col space-y-1.5 text-left pr-10", className)}
    {...props}
  />
);
DialogHeader.displayName = "DialogHeader";

const DialogFooter = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) => (
  <div
    className={cn(
      "flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-2",
      className
    )}
    {...props}
  />
);
DialogFooter.displayName = "DialogFooter";

const DialogTitle = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("font-display text-lg font-semibold leading-none tracking-tight text-[#FAFAFA]", className)}
    {...props}
  />
));
DialogTitle.displayName = DialogPrimitive.Title.displayName;

const DialogDescription = React.forwardRef<
  React.ComponentRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("text-sm text-[#A1A1AA]", className)}
    {...props}
  />
));
DialogDescription.displayName = DialogPrimitive.Description.displayName;

export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogClose,
  DialogTrigger,
  DialogContent,
  DialogFull,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
