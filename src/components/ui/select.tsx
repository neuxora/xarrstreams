"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface SelectContextValue {
  value: string;
  onValueChange: (val: string) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
  listboxId: string;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  contentRef: React.RefObject<HTMLDivElement | null>;
  labelsMap: React.MutableRefObject<Map<string, React.ReactNode>>;
  registerLabel: (val: string, label: React.ReactNode) => void;
  labelVersion: number;
}

const SelectContext = React.createContext<SelectContextValue | null>(null);

function useSelectContext() {
  const ctx = React.useContext(SelectContext);
  if (!ctx) {
    throw new Error("Select components must be rendered inside <Select>");
  }
  return ctx;
}

interface SelectProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  children: React.ReactNode;
}

function Select({
  value: controlledValue,
  defaultValue = "",
  onValueChange,
  children,
}: SelectProps) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const [open, setOpen] = React.useState(false);
  const [labelVersion, setLabelVersion] = React.useState(0);
  const listboxId = React.useId();
  const triggerRef = React.useRef<HTMLButtonElement | null>(null);
  const contentRef = React.useRef<HTMLDivElement | null>(null);
  const labelsMap = React.useRef<Map<string, React.ReactNode>>(new Map());

  const value = controlledValue !== undefined ? controlledValue : uncontrolledValue;

  const handleValueChange = React.useCallback(
    (next: string) => {
      if (controlledValue === undefined) {
        setUncontrolledValue(next);
      }
      onValueChange?.(next);
      setOpen(false);
    },
    [controlledValue, onValueChange]
  );

  const registerLabel = React.useCallback(
    (val: string, label: React.ReactNode) => {
      const prev = labelsMap.current.get(val);
      if (prev !== label) {
        labelsMap.current.set(val, label);
        setLabelVersion((v) => v + 1);
      }
    },
    []
  );

  // Non-modal outside click: lets user click directly onto another Select in 1 click!
  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target)) return;
      if (contentRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown, true);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <SelectContext.Provider
      value={{
        value,
        onValueChange: handleValueChange,
        open,
        setOpen,
        listboxId,
        triggerRef,
        contentRef,
        labelsMap,
        registerLabel,
        labelVersion,
      }}
    >
      {children}
    </SelectContext.Provider>
  );
}

const SelectGroup = ({ children }: { children: React.ReactNode }) => (
  <div role="group">{children}</div>
);

interface SelectValueProps {
  placeholder?: string;
}

function SelectValue({ placeholder }: SelectValueProps) {
  const { value, labelsMap, labelVersion } = useSelectContext();
  void labelVersion;
  const label = value ? labelsMap.current.get(value) : undefined;
  return <span>{label ?? placeholder ?? ""}</span>;
}

const SelectTrigger = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement>
>(({ className, children, onClick, ...props }, forwardedRef) => {
  const { open, setOpen, listboxId, triggerRef } = useSelectContext();

  const setRefs = React.useCallback(
    (node: HTMLButtonElement | null) => {
      triggerRef.current = node;
      if (typeof forwardedRef === "function") {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef, triggerRef]
  );

  return (
    <button
      ref={setRefs}
      type="button"
      role="combobox"
      aria-expanded={open}
      aria-controls={listboxId}
      aria-haspopup="listbox"
      data-state={open ? "open" : "closed"}
      onClick={(e) => {
        setOpen(!open);
        onClick?.(e);
      }}
      className={cn(
        "group liquid-glass-subtle flex h-11 w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-sm text-[#FAFAFA] placeholder:text-[#A1A1AA] transition-transform duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F7F4EF]/80 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 cursor-pointer",
        className
      )}
      {...props}
    >
      {children}
      <ChevronDown
        className="h-4 w-4 shrink-0 opacity-75 transition-transform duration-200 group-data-[state=open]:rotate-180"
        strokeWidth={1.75}
      />
    </button>
  );
});
SelectTrigger.displayName = "SelectTrigger";

const SelectScrollUpButton = () => null;
const SelectScrollDownButton = () => null;

interface SelectContentProps extends React.HTMLAttributes<HTMLDivElement> {
  position?: "popper" | "item-aligned";
}

const SelectContent = React.forwardRef<HTMLDivElement, SelectContentProps>(
  ({ className, children, style, ...props }, forwardedRef) => {
    const { open, listboxId, triggerRef, contentRef } = useSelectContext();
    const [coords, setCoords] = React.useState<{
      top: number;
      left: number;
      width: number;
    } | null>(null);

    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        contentRef.current = node;
        if (typeof forwardedRef === "function") {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [contentRef, forwardedRef]
    );

    const updatePosition = React.useCallback(() => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const menuWidth = Math.max(rect.width, 160);
      const maxLeft = Math.max(8, window.innerWidth - menuWidth - 8);
      const left = Math.min(Math.max(8, rect.left), maxLeft);
      const spaceBelow = window.innerHeight - rect.bottom;
      const estimatedHeight = 280;
      const top =
        spaceBelow < 180 && rect.top > estimatedHeight
          ? Math.max(8, rect.top - estimatedHeight - 6)
          : rect.bottom + 6;
      setCoords({ top, left, width: menuWidth });
    }, [triggerRef]);

    React.useLayoutEffect(() => {
      if (!open) return;
      updatePosition();
      window.addEventListener("scroll", updatePosition, true);
      window.addEventListener("resize", updatePosition);
      return () => {
        window.removeEventListener("scroll", updatePosition, true);
        window.removeEventListener("resize", updatePosition);
      };
    }, [open, updatePosition]);

    // Hidden render when closed so SelectItem children register their labels for SelectValue
    if (!open) {
      return <div className="hidden">{children}</div>;
    }

    if (typeof document === "undefined" || !coords) return null;

    return createPortal(
      <div
        ref={setRefs}
        id={listboxId}
        role="listbox"
        data-state="open"
        style={{
          position: "fixed",
          top: coords.top,
          left: coords.left,
          width: coords.width,
          ...style,
        }}
        className={cn(
          "lg-popover z-[140] max-h-72 overflow-y-auto rounded-2xl border border-white/20 bg-[#0B0E17]/95 p-1.5 text-[#FAFAFA] backdrop-blur-2xl shadow-[inset_1px_1px_0_rgba(255,255,255,0.28),inset_-1px_-1px_0_rgba(255,255,255,0.08),0_20px_48px_-10px_rgba(0,0,0,0.92)]",
          className
        )}
        {...props}
      >
        <div className="space-y-0.5">{children}</div>
      </div>,
      document.body
    );
  }
);
SelectContent.displayName = "SelectContent";

interface SelectItemProps extends React.HTMLAttributes<HTMLButtonElement> {
  value: string;
  disabled?: boolean;
}

const SelectItem = React.forwardRef<HTMLButtonElement, SelectItemProps>(
  ({ className, children, value, disabled, ...props }, ref) => {
    const { value: selectedValue, onValueChange, registerLabel } =
      useSelectContext();
    const isChecked = selectedValue === value;

    React.useEffect(() => {
      registerLabel(value, children);
    }, [value, children, registerLabel]);

    return (
      <button
        ref={ref}
        type="button"
        role="option"
        aria-selected={isChecked}
        disabled={disabled}
        data-state={isChecked ? "checked" : "unchecked"}
        onClick={() => {
          if (!disabled) onValueChange(value);
        }}
        className={cn(
          "relative flex w-full cursor-pointer select-none items-center rounded-xl py-2.5 pl-9 pr-3 text-left text-sm text-[#E4E4E7] outline-none transition-all duration-150 active:scale-[0.98] hover:bg-white/[0.14] hover:text-[#FAFAFA] hover:shadow-[inset_1px_1px_0_rgba(255,255,255,0.28),inset_-1px_-1px_0_rgba(255,255,255,0.06)] focus-visible:bg-white/[0.14] focus-visible:text-[#FAFAFA] disabled:pointer-events-none disabled:opacity-50",
          isChecked && "bg-[#F7F4EF]/15 font-medium text-[#FAFAFA]",
          className
        )}
        {...props}
      >
        <span className="absolute left-2.5 flex h-4 w-4 items-center justify-center">
          {isChecked && (
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#F7F4EF] text-[#09090B] shadow-sm">
              <Check className="h-3 w-3" strokeWidth={2.5} />
            </span>
          )}
        </span>
        <span className="truncate">{children}</span>
      </button>
    );
  }
);
SelectItem.displayName = "SelectItem";

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectScrollUpButton,
  SelectScrollDownButton,
};
