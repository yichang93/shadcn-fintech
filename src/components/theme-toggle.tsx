"use client"

import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"
import { Button } from "@/components/ui/button"

const emptySubscribe = () => () => {}
const useIsMounted = () =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )

function ContrastIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
      <path d="M12 3l0 18" />
      <path d="M12 9l4.65 -4.65" />
      <path d="M12 14.3l7.37 -7.37" />
      <path d="M12 19.6l8.85 -8.85" />
    </svg>
  )
}

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useIsMounted()

  if (!mounted) {
    return (
      <Button variant="ghost" size="icon" className="size-8 rounded-full">
        <span className="sr-only">Toggle theme</span>
      </Button>
    )
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      className="size-8 rounded-full"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <ContrastIcon className="size-[18px]" />
      <span className="sr-only">Toggle theme</span>
    </Button>
  )
}

export function BrandToggle() {
  function toggleBrand() {
    const root = document.documentElement
    const brand = root.dataset.brand === "cyan" ? "original" : "cyan"
    root.dataset.brand = brand
    try {
      localStorage.setItem("fintech-brand", brand)
    } catch {
      // A storage restriction only affects persistence.
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={toggleBrand}
      title="Switch between Cyan and Original"
    >
      <span className="size-3 rounded-full bg-button-fill ring-1 ring-foreground/20" />
      <span className="in-[[data-brand=original]]:hidden">
        Cyan<span className="sr-only">, switch to Original</span>
      </span>
      <span className="in-[[data-brand=cyan]]:hidden">
        Original<span className="sr-only">, switch to Cyan</span>
      </span>
    </Button>
  )
}
