"use client";

import { Check } from "lucide-react";
import { useState, useTransition } from "react";
import { setOrganizationTheme } from "@/app/actions/organization";
import { themeColors, themeVariables, type ThemeColor } from "@/lib/theme";
import { cn } from "@/lib/utils";

type ThemeColorPickerProps = {
  organizationId: string;
  color: string;
  disabled?: boolean;
};

// Instant feedback: paint the <body> CSS variables directly on click, then
// persist via the server action (which revalidates the layout).
function applyBodyTheme(color: string) {
  for (const [property, value] of Object.entries(themeVariables(color))) {
    document.body.style.setProperty(property, value);
  }
}

export function ThemeColorPicker({
  organizationId,
  color,
  disabled,
}: ThemeColorPickerProps) {
  const [optimistic, setOptimistic] = useState<ThemeColor | null>(null);
  const [, startTransition] = useTransition();
  const selected = optimistic ?? color;

  function pick(next: ThemeColor) {
    if (next === selected) return;
    setOptimistic(next);
    applyBodyTheme(next);
    startTransition(async () => {
      const result = await setOrganizationTheme(organizationId, next);
      if (result?.error) applyBodyTheme(color);
      setOptimistic(null);
    });
  }

  return (
    <div role="radiogroup" className="flex max-w-md flex-wrap gap-2.5">
      {(Object.keys(themeColors) as ThemeColor[]).map((name) => {
        const isSelected = selected === name;
        return (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={name}
            title={name}
            disabled={disabled}
            onClick={() => pick(name)}
            style={{ backgroundColor: themeColors[name] }}
            className={cn(
              "flex size-8 cursor-pointer items-center justify-center rounded-full text-white outline-none transition-transform hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
              isSelected && "ring-2 ring-foreground/30 ring-offset-2 ring-offset-background"
            )}
          >
            {isSelected && <Check className="size-4" />}
          </button>
        );
      })}
    </div>
  );
}
