"use client";

import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      position="top-right"
      toastOptions={{
        style: {
          background: "#121215",
          border: "1px solid rgba(255,255,255,0.1)",
          color: "#FAFAFA",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
