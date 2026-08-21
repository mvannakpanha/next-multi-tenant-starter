"use client";

import { LogOut, UserRound } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { logout } from "@/app/(auth)/actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type UserMenuProps = {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
  };
  /** The role governing what this user can do in the active branch — e.g. "Sales", "Branch Admin", or "Admin" for an Org Admin bypass. */
  roleName?: string | null;
};

function initials(user: UserMenuProps["user"]) {
  const source = user.name ?? user.email ?? "?";
  return source
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function UserMenu({ user, roleName }: UserMenuProps) {
  const t = useTranslations("userMenu");
  const roleLabel = roleName ?? t("noRole");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="group flex cursor-pointer items-center gap-3 rounded-sm p-1.5 outline-none hover:bg-primary/10 focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-primary/10">
        <div className="hidden flex-col items-end sm:flex">
          <span className="text-sm font-medium group-hover:text-primary group-aria-expanded:text-primary">
            {user.name ?? user.email}
          </span>
          <span className="max-w-44 truncate text-xs text-muted-foreground">
            {roleLabel}
          </span>
        </div>
        <Avatar className="size-9 ring-0 ring-primary/50 transition-shadow group-hover:ring-2 group-aria-expanded:ring-2">
          {user.image && <AvatarImage src={user.image} alt="" />}
          <AvatarFallback className="text-xs">{initials(user)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
            <span className="text-sm font-medium">
              {user.name ?? t("account")}
            </span>
            <span className="text-xs text-muted-foreground">{user.email}</span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/dashboard/profile" />}>
          <UserRound />
          {t("profile")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={() => logout()}>
          <LogOut />
          {t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
