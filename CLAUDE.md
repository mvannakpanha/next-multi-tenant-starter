# Project Context

Build a production-ready **multi-tenant SaaS application** using the following technology stack:

### Frontend

* Next.js 16 (App Router)
* React 19
* TypeScript
* Tailwind CSS v4
* Shadcn Base UI
* Lucide React Icons
* Zod form validation

### Typography

* **Google Sans** (`next/font/google`, subsets `latin` + `khmer`) is the app-wide font for both English and Khmer text — it covers the Khmer script natively, so no separate Khmer font is needed. Loaded in `app/layout.tsx` as `--font-google-sans` and mapped to `--font-sans` in `app/globals.css`.
* **JetBrains Mono** is used for displayed numbers (stats, amounts, quantities, IDs). Loaded in `app/layout.tsx` as `--font-jetbrains-mono` and mapped to Tailwind's `font-mono` utility in `app/globals.css`. When rendering numeric values in the UI, apply `font-mono tabular-nums` so digits align in columns.
* Do not introduce other font families without updating this section.

### UI Conventions

* **Organization theme color:** each organization has a `themeColor` (Tailwind palette name, default `"blue"`). The palette map (Tailwind 600-shade oklch values) lives in `lib/theme.ts`; the root layout applies the active org's color as `--primary`/`--ring`/`--sidebar-primary`/`--sidebar-ring` CSS variables on `<body>`. Use `bg-primary`/`text-primary` etc. for anything that should follow the org's brand color — never hardcode a specific palette color for brand accents.

* **Every clickable element (button, link, tab, menu item, selectable card, etc.) must carry Tailwind's `cursor-pointer` class** — Tailwind v4 resets buttons to `cursor: default`, so it is not automatic. Do NOT solve this with custom global CSS rules; place the `cursor-pointer` utility class directly on the element/component. The shared shadcn components (`components/ui/button.tsx`, `dropdown-menu.tsx` items, `sidebar.tsx` menu button) already include it — new interactive components must do the same. Native `<a href>` links already get the pointer from the browser.

### Backend

* Next.js Route Handlers
* Prisma ORM
* PostgreSQL

### Authentication

* NextAuth.js v5
* Support Email/Password authentication initially
* The authentication layer should be designed so OAuth providers (Google, GitHub, Microsoft, etc.) can be added later without major refactoring.
* **NextAuth's Prisma adapter expects its own `User`, `Account`, `Session`, and `VerificationToken` models.** The custom `User` model in this spec must be reconciled with that shape from day one. Even with only a Credentials provider active initially, the `Account` table should exist in the schema so adding OAuth later is a config change, not a migration.

### Validation

* Zod for request validation and form validation.

### Database

* PostgreSQL
* Shared Database
* Shared Schema multi-tenancy architecture

### General Development Principles

* Use TypeScript everywhere with strict typing.
* Follow clean architecture and modular design.
* Build reusable components and services.
* Follow Server Components by default, using Client Components only when necessary.
* Use Server Actions where appropriate.
* Prefer type-safe APIs and avoid unnecessary abstractions.
* Write scalable code suitable for a production SaaS application.
* Design the database and business logic to support future expansion without requiring major schema changes.

---

# Multi-Tenant Architecture Requirements

## Overview

I want to build a **multi-tenant SaaS application** using a **shared database** and **shared schema** architecture. All organizations (tenants) share the same PostgreSQL database and schema, while data isolation is enforced at the application layer using identifiers such as `organizationId` and `branchId`.

The application must support three primary user levels:

1. System Admin
2. Organization Admin
3. Organization Team Member

## 1. System Admin

The System Admin is the highest-level role in the platform.

Responsibilities include:

* Manage all organizations.
* Manage all users.
* View and access every organization.
* Configure global system settings.
* No organization or branch restrictions.

**Storage:** System Admin is platform-level and org-independent, so it must **not** be modeled as a row in `UserOrganization`. Instead, store it directly on the `User` model, e.g. `isSystemAdmin: Boolean` (or a small `SystemRole` enum if more than one platform-level tier is ever needed). The authorization pipeline should check this flag **first**, before resolving organization or branch context, and short-circuit straight to "grant access" when true.

---

## 2. Organization Admin

The Organization Admin is the highest-level user within a specific organization.

Responsibilities include:

* Manage their own organization.
* Create and manage branches.
* Invite team members.
* Assign users to branches.
* Configure roles and permissions.
* Manage organization settings.

An Organization Admin is **not limited to a single organization**.

Example:

* User A is the Organization Admin of Organization A.
* The same User A can also be a Team Member in Organization B.

Likewise:

* User B owns Organization B.
* User B is a member of Organization C.

This creates a **many-to-many relationship** between Users and Organizations.

A user's role is determined **within each organization**, not globally.

**Branch access bypass:** Organization Admins should **not** be required to have an explicit `BranchUser` row for every branch in their organization. Requiring that would mean manually adding the Org Admin to each new branch, which defeats the purpose of the role. Instead, the authorization flow should treat `organizationRole = Admin` as an automatic bypass of branch-membership and branch-role checks *within that organization* — see the updated **Authorization Flow** section below.

---

## 3. Organization Team Member

A Team Member can belong to one or more organizations.

A team member:

* may belong to multiple organizations,
* may have different responsibilities in each organization,
* can later create their own organization and automatically become its Organization Admin while remaining a member of other organizations.

Example:

* User C is a Sales member in Organization A.
* User C creates Organization D.
* User C automatically becomes Organization Admin of Organization D.
* User C remains a Sales member in Organization A.

---

# Organization Structure

Each organization contains multiple branches.

Example:

Organization A

* Branch A
* Branch B
* Branch C

Organization Admins can:

* Create branches.
* Update branches.
* Archive branches.
* Assign users to branches.

**Default branch on creation:** When a new organization is created, it should automatically get a default branch (e.g. "Main" or "Head Office") rather than existing branch-less. This avoids edge cases where a solo user has an organization with zero branches, which complicates the branch switcher, record creation (which requires `branchId`), and onboarding UX. The creator is auto-assigned to this default branch.

**Soft delete / archiving:** Organizations should support the same archive/soft-delete pattern as branches (e.g. `archivedAt` timestamp) rather than hard deletes, to preserve historical business records and support recovery.

---

# Branch Membership

Users are assigned independently to branches.

A user may belong to multiple branches within the same organization.

Example:

Team Member A belongs to:

* Branch A
* Branch B
* Branch D

---

# Dynamic Branch Roles

A user's role is determined **per branch**, not per organization.

Example:

Organization A

Branch A

* Team A → Branch Admin

Branch B

* Team A → Sales

Branch C

* Team A → Inventory Manager

The same person can perform different responsibilities depending on the active branch.

The role assignment should therefore be dynamic and based on:

* Organization
* Branch
* Assigned Role

rather than storing a single role on the User model.

---

# Role & Permission System

Permissions are attached to Roles.

Roles are assigned to users within a specific branch.

Example roles:

Sales

* Create Orders
* View Customers
* Process Payments

Inventory

* Manage Products
* Manage Stock
* Perform Stock Adjustments

Branch Admin

* Manage Branch Users
* Configure Branch Settings
* View Branch Reports

Organization Admin

* Manage Organization
* Manage Branches
* Manage Roles
* Invite Users

The permission system should support custom roles in the future.

**Role scope:** To support "custom roles in the future" without a breaking migration, `Role` should include a nullable `organizationId` from the start:

* `organizationId = null` → a system-default/global role template (e.g. "Sales", "Inventory Manager") available to every organization out of the box.
* `organizationId = <id>` → a custom role created by a specific organization, visible only to that organization.

Adding this nullable FK later, after roles already exist without it, is a much more disruptive migration than including it from day one.

Hierarchy:

Permission

↓

Role

↓

Branch Assignment

↓

User

---

# Invitations

Inviting a team member (by email) generally happens before that person has an account, so invitations need their own model rather than being handled purely through `BranchUser`/`UserOrganization` records. Recommended shape:

```text
Invitation
 ├── id
 ├── email
 ├── organizationId
 ├── branchId        (nullable — org-level invite vs branch-level invite)
 ├── roleId          (nullable if inviting as Org Admin/Member rather than a branch role)
 ├── invitedByUserId
 ├── token           (unique, used in the invite link)
 ├── status          (Pending | Accepted | Expired | Revoked)
 └── expiresAt
```

On acceptance: if the invited email doesn't yet have a `User` record, create one (or route through sign-up), then create the corresponding `UserOrganization` and/or `BranchUser` rows and mark the invitation `Accepted`.

---

# Multi-Tenant Data Isolation

Every business record must belong to an organization.

Examples include:

* Products
* Customers
* Orders
* Invoices
* Inventory
* Reports

Each record should contain:

* `organizationId`

Branch-specific records should also include:

* `branchId`

This ensures complete tenant isolation while sharing the same database and schema.

**Enforcing isolation reliably:** Application-layer isolation (filtering by `organizationId`/`branchId` in every query) is the right default for a shared-schema architecture, but it's also the most common source of data leaks in multi-tenant SaaS — a single route handler or query missing a `where: { organizationId }` clause exposes cross-tenant data. To reduce that risk:

* **Preferred:** Build a thin repository/data-access layer (or a wrapped Prisma client) that automatically injects the active `organizationId` (and `branchId` where relevant) into every query, so individual route handlers/Server Actions can't accidentally omit it.
* **Defense in depth:** Consider enabling PostgreSQL **Row-Level Security (RLS)** on tenant-scoped tables as a backstop, using a session variable (e.g. `app.current_org_id`) set per request/connection. Even if the application layer is the primary enforcement mechanism, RLS catches mistakes before they become incidents.

---

# Authentication Flow

### Step 1

User signs up or logs in.

### Step 2

The system loads all organizations associated with the authenticated user.

### Scenario A

The user belongs to no organization.

Redirect to a "Create Organization" flow.

The creator automatically becomes the Organization Admin.

### Scenario B

The user belongs to exactly one organization.

Automatically enter that organization.

### Scenario C

The user belongs to multiple organizations.

Display a workspace selector similar to Slack, Notion, or Linear.

Example:

Select Workspace

* Organization A
* Organization B
* Organization C

The selected organization becomes the active workspace.

---

# Branch Selection

After entering an organization:

If the user has access to one branch:

* Automatically select it.

If the user has access to multiple branches:

* Display a branch switcher.

Example:

Organization A

Current Branch:

Branch A ▼

Switching branches should immediately reload the user's permissions based on their assigned role within that branch.

---

# Session Context (Active Org / Active Branch)

The active `organizationId` and `branchId` need to be tracked between requests. Recommended approach:

* Store `activeOrganizationId` and `activeBranchId` as custom claims in the NextAuth JWT/session (via the `jwt` and `session` callbacks), updated whenever the user switches workspace or branch.
* Keep the underlying **permissions** (role → permission list) resolved fresh from the database on each protected request/Server Action rather than cached long-term in the token, since roles/permissions can change (e.g. an admin edits a role) and stale cached permissions in a JWT would be a security risk until the token expires.
* A short-lived in-memory or edge cache (keyed by `userId + branchId`) can be used to avoid a full DB round-trip on every request without resorting to trusting long-lived JWT claims for authorization decisions.

---

# Authorization Flow

Every protected request should validate access in the following order:

1. Authenticate the user.
2. **Check `isSystemAdmin` — if true, grant access immediately (no org/branch resolution needed).**
3. Resolve the active organization.
4. Verify organization membership.
5. **If the user's `organizationRole` for this org is `Admin`, grant access to organization- and branch-scoped resources within that org (branch membership/role checks below are bypassed).**
6. Resolve the active branch.
7. Verify branch membership.
8. Load the user's assigned role for that branch.
9. Load permissions for that role.
10. Grant or deny access accordingly.

---

# Recommended Database Relationships

```text
User
 ├── isSystemAdmin (boolean)
 ├── UserOrganization
 │      ├── userId
 │      ├── organizationId
 │      └── organizationRole (Admin | Member)
 │
Organization
 ├── archivedAt (nullable — soft delete)
 ├── Branch
 │      ├── archivedAt (nullable — soft delete)
 │      ├── BranchUser
 │      │      ├── branchId
 │      │      ├── userId
 │      │      └── roleId
 │      │
 │      └── Role
 │             ├── organizationId (nullable — null = global/default role)
 │             └── Permission
 │
 └── Invitation
        ├── email
        ├── organizationId
        ├── branchId (nullable)
        ├── roleId (nullable)
        ├── token
        ├── status
        └── expiresAt
```

This architecture supports:

* One user belonging to multiple organizations.
* One user owning multiple organizations.
* One user acting as a member in other organizations.
* Multiple branch memberships per user.
* Different roles for the same user across different branches.
* Org Admins with full access across all branches in their organization without redundant per-branch assignments.
* Organization-specific custom roles alongside global default role templates.
* Email-based invitations for users who don't yet have an account.
* A scalable and flexible Role-Based Access Control (RBAC) system suitable for a production-grade multi-tenant SaaS application using a shared database and shared schema architecture.

---

# Recommended Additions for Production Readiness

* **Audit log:** An `AuditLog` table (actorUserId, organizationId, branchId, action, targetType, targetId, metadata, createdAt) to track sensitive actions like role changes, invitations, and branch archiving — expected in most B2B SaaS products for compliance and debugging.
* **Rate limiting & abuse prevention:** Especially on auth endpoints (login, signup, invitation acceptance).
* **Email delivery:** A transactional email provider/service for invitations and password resets, decoupled behind an interface so the provider can be swapped later.