"use client";

import { useTransition } from "react";
import { Check, ChevronsUpDown, GitBranch } from "lucide-react";
import { useTranslations } from "next-intl";
import { switchBranch } from "@/app/actions/branch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

type BranchOption = { id: string; name: string };

/** Icon badge shared by every state so the control reads the same whether it's live, static, or empty. */
function BranchGlyph({ muted = false }: { muted?: boolean }) {
  return (
    <div
      className={cn(
        "flex aspect-square size-8 shrink-0 items-center justify-center rounded-md",
        muted
          ? "bg-sidebar-accent text-sidebar-foreground/50"
          : "bg-primary/10 text-primary",
      )}
    >
      <GitBranch className="size-4" />
    </div>
  );
}

/**
 * Lives at the top of the sidebar, above the nav groups (CLAUDE.md's
 * Branch Selection: "Current Branch: Branch A ▼" right under the active
 * workspace). Styled as a bordered, select-like control (icon + bold branch
 * name + muted "Branch" subtitle, matched-width menu) so it reads clearly
 * as "this is the branch you're working in" rather than a nav link. Not a
 * blocking gate like the org onboarding modal — a persistent row that
 * degrades per state.
 */
export function BranchSwitcher({
  branches,
  activeBranchId,
}: {
  branches: BranchOption[] | null;
  activeBranchId: string | null;
}) {
  const t = useTranslations("branch");
  const [isPending, startTransition] = useTransition();

  if (branches === null) return null;

  if (branches.length === 0) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            variant="outline"
            disabled
            tooltip={t("switcher.noAccess")}
          >
            <BranchGlyph muted />
            <span className="truncate text-sm text-sidebar-foreground/60">
              {t("switcher.noAccess")}
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  const activeBranch = branches.find((b) => b.id === activeBranchId);

  // Nothing to switch between — show the resolved branch as a static,
  // non-interactive control (single-branch users don't need a switcher,
  // it's auto-selected), but still legible at a glance which one it is.
  if (branches.length === 1) {
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            variant="outline"
            tooltip={branches[0].name}
            className="cursor-default hover:bg-background hover:text-sidebar-foreground active:bg-background"
          >
            <BranchGlyph />
            <div className="grid flex-1 text-left leading-tight">
              <span className="truncate text-sm font-semibold">
                {branches[0].name}
              </span>
              <span className="truncate text-xs text-sidebar-foreground/60">
                {t("switcher.current")}
              </span>
            </div>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                variant="outline"
                tooltip={activeBranch?.name ?? t("switcher.select")}
                disabled={isPending}
                className="cursor-pointer"
              />
            }
          >
            <BranchGlyph />
            <div className="grid flex-1 text-left leading-tight">
              <span className="truncate text-sm font-semibold">
                {activeBranch?.name ?? t("switcher.select")}
              </span>
              <span className="truncate text-xs text-sidebar-foreground/60">
                {t("switcher.current")}
              </span>
            </div>
            <ChevronsUpDown className="size-4 shrink-0 text-sidebar-foreground/50 group-data-[collapsible=icon]:hidden" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="bottom" sideOffset={4}>
            <DropdownMenuGroup>
              <DropdownMenuLabel>{t("switcher.current")}</DropdownMenuLabel>
              {branches.map((branch) => (
                <DropdownMenuItem
                  key={branch.id}
                  className="gap-2"
                  onClick={() =>
                    startTransition(() => switchBranch(branch.id))
                  }
                >
                  <GitBranch className="size-4 text-sidebar-foreground/50" />
                  <span className="flex-1 truncate">{branch.name}</span>
                  {branch.id === activeBranchId && (
                    <Check className="size-4 text-primary" />
                  )}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
