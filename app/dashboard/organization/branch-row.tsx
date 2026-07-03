"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Loader2, Pencil, X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  archiveBranch,
  assignBranchMember,
  removeBranchMember,
  renameBranch,
  type BranchFormState,
} from "@/app/actions/branch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type OrgMember = { userId: string; name: string | null; email: string };
type RoleOption = { id: string; name: string };
type BranchMember = OrgMember & { roleId: string; roleName: string };

export function BranchRow({
  branch,
  isAdmin,
  orgMembers,
  roles,
  members,
}: {
  branch: { id: string; name: string };
  isAdmin: boolean;
  orgMembers: OrgMember[];
  roles: RoleOption[];
  members: BranchMember[];
}) {
  const t = useTranslations("branch");
  const [editing, setEditing] = useState(false);
  const [membersOpen, setMembersOpen] = useState(false);
  const [isArchiving, startArchive] = useTransition();

  // Driven manually (rather than useActionState) so edit mode only closes
  // on a successful rename — a validation error keeps the input open for
  // the user to fix instead of vanishing along with the form.
  const [isRenaming, startRename] = useTransition();
  const [renameState, setRenameState] = useState<BranchFormState>(undefined);

  function onRenameSubmit(formData: FormData) {
    startRename(async () => {
      const result = await renameBranch(branch.id, undefined, formData);
      if (result?.error || result?.fieldErrors) {
        setRenameState(result);
      } else {
        setRenameState(undefined);
        setEditing(false);
      }
    });
  }

  function onArchive() {
    if (!confirm(t("archiveConfirm"))) return;
    startArchive(() => archiveBranch(branch.id));
  }

  return (
    <li className="flex flex-col gap-3 p-4">
      <div className="flex items-center gap-3">
        {editing ? (
          <form
            action={onRenameSubmit}
            className="flex flex-1 items-center gap-2"
          >
            <Input
              name="name"
              defaultValue={branch.name}
              required
              minLength={2}
              maxLength={100}
              autoFocus
              className="h-8 max-w-64"
            />
            <Button type="submit" size="sm" disabled={isRenaming}>
              {t("save")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isRenaming}
              onClick={() => setEditing(false)}
            >
              {t("cancel")}
            </Button>
          </form>
        ) : (
          <>
            <span className="flex-1 truncate text-sm font-medium">
              {branch.name}
            </span>
            {isAdmin && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="cursor-pointer"
                aria-label={t("rename")}
                onClick={() => setEditing(true)}
              >
                <Pencil />
              </Button>
            )}
          </>
        )}

        {!editing && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="cursor-pointer gap-1 text-muted-foreground"
            onClick={() => setMembersOpen((open) => !open)}
          >
            {t("membersCount", { count: members.length })}
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                membersOpen && "rotate-180",
              )}
            />
          </Button>
        )}

        {!editing && isAdmin && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="cursor-pointer"
            disabled={isArchiving}
            onClick={onArchive}
          >
            {isArchiving && <Loader2 className="size-4 animate-spin" />}
            {t("archive")}
          </Button>
        )}
      </div>

      {renameState?.error && (
        <p className="text-sm text-destructive">{renameState.error}</p>
      )}
      {renameState?.fieldErrors?.name?.[0] && (
        <p className="text-sm text-destructive">
          {renameState.fieldErrors.name[0]}
        </p>
      )}

      {membersOpen && (
        <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3">
          {members.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("noMembers")}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {members.map((member) => (
                <BranchMemberRow
                  key={member.userId}
                  branchId={branch.id}
                  member={member}
                  isAdmin={isAdmin}
                />
              ))}
            </ul>
          )}
          {isAdmin && (
            <AssignMemberForm
              branchId={branch.id}
              orgMembers={orgMembers}
              roles={roles}
            />
          )}
        </div>
      )}
    </li>
  );
}

function BranchMemberRow({
  branchId,
  member,
  isAdmin,
}: {
  branchId: string;
  member: BranchMember;
  isAdmin: boolean;
}) {
  const t = useTranslations("branch");
  const [isRemoving, startRemove] = useTransition();

  return (
    <li className="flex items-center gap-3 text-sm">
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">
          {member.name ?? member.email}
        </span>
        <span className="text-xs text-muted-foreground">
          {member.roleName}
        </span>
      </div>
      {isAdmin && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="cursor-pointer text-muted-foreground"
          aria-label={t("remove")}
          disabled={isRemoving}
          onClick={() =>
            startRemove(() => removeBranchMember(branchId, member.userId))
          }
        >
          {isRemoving ? <Loader2 className="animate-spin" /> : <X />}
        </Button>
      )}
    </li>
  );
}

function AssignMemberForm({
  branchId,
  orgMembers,
  roles,
}: {
  branchId: string;
  orgMembers: OrgMember[];
  roles: RoleOption[];
}) {
  const t = useTranslations("branch");
  const [isPending, startTransition] = useTransition();
  const [state, setState] = useState<BranchFormState>(undefined);
  // Bumped on a successful add to remount the form and clear both Selects —
  // they're uncontrolled custom elements, not native <select>s, so a plain
  // form reset after a fetch-based action wouldn't otherwise clear them.
  const [formKey, setFormKey] = useState(0);

  const memberLabels = Object.fromEntries(
    orgMembers.map((m) => [m.userId, m.name ?? m.email]),
  );
  const roleLabels = Object.fromEntries(roles.map((r) => [r.id, r.name]));

  function onSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await assignBranchMember(branchId, undefined, formData);
      if (result?.error || result?.fieldErrors) {
        setState(result);
      } else {
        setState(undefined);
        setFormKey((key) => key + 1);
      }
    });
  }

  if (orgMembers.length === 0) return null;

  return (
    <form
      key={formKey}
      action={onSubmit}
      className="flex flex-wrap items-center gap-2"
    >
      <Select name="userId" items={memberLabels}>
        <SelectTrigger className="h-8 min-w-40">
          <SelectValue placeholder={t("selectMember")} />
        </SelectTrigger>
        <SelectContent>
          {orgMembers.map((m) => (
            <SelectItem key={m.userId} value={m.userId}>
              {m.name ?? m.email}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select name="roleId" items={roleLabels}>
        <SelectTrigger className="h-8 min-w-36">
          <SelectValue placeholder={t("selectRole")} />
        </SelectTrigger>
        <SelectContent>
          {roles.map((role) => (
            <SelectItem key={role.id} value={role.id}>
              {role.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" size="sm" disabled={isPending}>
        {isPending && <Loader2 className="size-4 animate-spin" />}
        {t("addMember")}
      </Button>
      {state?.error && (
        <p className="w-full text-sm text-destructive">{state.error}</p>
      )}
    </form>
  );
}
