import * as React from "react";
import { useRouter } from "@tanstack/react-router";

type Props = Omit<React.ComponentPropsWithRef<"a">, "href"> & {
  href: string;
  prefetch?: boolean | null;
  scroll?: boolean;
  replace?: boolean;
};

export default function Link({ href, prefetch, scroll, replace, onClick, ...rest }: Props) {
  void prefetch;
  const router = useRouter();
  return (
    <a
      {...rest}
      href={href}
      onClick={(event) => {
        onClick?.(event);
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey ||
          (rest.target && rest.target !== "_self") ||
          rest.download !== undefined ||
          !href.startsWith("/")
        ) {
          return;
        }
        event.preventDefault();
        void router.navigate({ href, replace, resetScroll: scroll });
      }}
    />
  );
}
