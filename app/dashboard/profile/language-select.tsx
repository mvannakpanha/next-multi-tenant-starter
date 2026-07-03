"use client";

import { Check } from "lucide-react";
import { useTransition } from "react";
import { useLocale } from "next-intl";
import { setLocale } from "@/app/actions/locale";
import { cn } from "@/lib/utils";

// Native names and flags are locale-invariant, so they live here rather
// than in the translation files.
const languages = [
  { value: "en", flag: "🇺🇸", native: "English", label: "English" },
  { value: "km", flag: "🇰🇭", native: "ភាសាខ្មែរ", label: "Khmer" },
] as const;

export function LanguageSelect() {
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();

  return (
    <div
      role="radiogroup"
      className="grid gap-4 sm:max-w-md sm:grid-cols-2"
    >
      {languages.map((language) => {
        const selected = locale === language.value;
        return (
          <button
            key={language.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={isPending}
            onClick={() => startTransition(() => setLocale(language.value))}
            className={cn(
              "relative flex cursor-pointer flex-col items-start rounded-xl border p-4 text-left outline-none transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50",
              selected && "border-primary/20 bg-primary/10 hover:bg-primary/10"
            )}
          >
            <span className="text-2xl leading-none">{language.flag}</span>
            {selected && (
              <span className="absolute top-4 right-4 flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Check className="size-3.5" />
              </span>
            )}
            <span className="mt-3 font-semibold">{language.native}</span>
            <span className="mt-0.5 text-sm text-muted-foreground">
              {language.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
