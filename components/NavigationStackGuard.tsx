"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";

const STACK_KEY = "hw_nav_stack";

declare global {
  interface Window {
    __hwGoBack?: () => boolean;
  }
}

export function NavigationStackGuard() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "auto";
    }

    const search = searchParams?.toString();
    const currentUrl = search ? `${pathname}?${search}` : pathname;

    try {
      const raw = sessionStorage.getItem(STACK_KEY);
      const stack: string[] = raw ? JSON.parse(raw) : [];
      if (stack[stack.length - 1] !== currentUrl) {
        stack.push(currentUrl);
        if (stack.length > 50) stack.shift();
        sessionStorage.setItem(STACK_KEY, JSON.stringify(stack));
      }
    } catch {
      // Ignore storage access errors
    }

    window.__hwGoBack = () => {
      try {
        const raw = sessionStorage.getItem(STACK_KEY);
        const stack: string[] = raw ? JSON.parse(raw) : [];
        if (stack.length > 1) {
          stack.pop();
          const prevUrl = stack[stack.length - 1];
          sessionStorage.setItem(STACK_KEY, JSON.stringify(stack));
          if (window.history.length > 1) {
            router.back();
          } else if (prevUrl) {
            router.push(prevUrl);
          }
          return true;
        }
      } catch {
        // Fallback to native history
      }

      if (window.history.length > 1) {
        router.back();
        return true;
      }

      if (pathname !== "/") {
        router.push("/");
        return true;
      }

      return false;
    };
  }, [pathname, searchParams, router]);

  return null;
}

