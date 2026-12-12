"use client";

import type { ReactNode } from "react";
import { LazyMotion, domAnimation } from "motion/react";
import { Toaster } from "sonner";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={domAnimation} strict>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          classNames: {
            toast:
              "border border-zinc-200 bg-white text-zinc-950 shadow-lg dark:border-zinc-800 dark:bg-[#111113] dark:text-zinc-50",
            description: "text-zinc-600 dark:text-zinc-400",
          },
        }}
      />
    </LazyMotion>
  );
}
