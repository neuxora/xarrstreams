import * as React from "react";
import * as SelectPrimitive from "@radix-ui/react-select";
import { cn } from "@/lib/utils";

/** Kata atau baris yang membuka menunya dari tempatnya sendiri. */
export function WordSelect({
  label,
  value,
  options,
  onChange,
  className = "sentence-word",
  children,
}: {
  label: string;
  value: string;
  options: (readonly [string, string])[];
  onChange: (value: string) => void;
  className?: string;
  /** Isi tombol di samping nilai terpilih. */
  children?: React.ReactNode;
}) {
  return (
    <SelectPrimitive.Root value={value} onValueChange={onChange}>
      <SelectPrimitive.Trigger aria-label={label} className={className}>
        {children}
        <SelectPrimitive.Value>
          {options.find(([option]) => option === value)?.[1]}
        </SelectPrimitive.Value>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          sideOffset={10}
          collisionPadding={12}
          className="word-menu"
        >
          <SelectPrimitive.Viewport
            className={cn("grid p-1.5", options.length > 9 && "grid-cols-2")}
          >
            {options.map(([option, text]) => (
              <SelectPrimitive.Item
                key={option}
                value={option}
                className="flex h-11 cursor-pointer select-none items-center whitespace-nowrap rounded-xl px-3.5 text-base font-semibold text-[#FAFAFA] outline-none data-[highlighted]:bg-white/10 data-[state=checked]:bg-[#F7F4EF] data-[state=checked]:text-[#09090B]"
              >
                <SelectPrimitive.ItemText>{text}</SelectPrimitive.ItemText>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
