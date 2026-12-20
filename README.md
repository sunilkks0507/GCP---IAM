# GCP IAM Console Simulator (`acme-global.internal`)

An interactive, single-page **Google Cloud IAM Platform Simulation** built with pure HTML, CSS, and JavaScript (zero external dependencies) covering the real day-to-day workflows of a Google Cloud IAM Engineer.

## Features & Day-to-Day Workflows

1. **Shift Queue & Live Incident Missions (`Overview`)**
   - 13 realistic enterprise tickets (`INC-401` through `WKF-413`) verified directly against the live IAM evaluation engine.
   - Real-time **Security Posture Score (0–100, Grade A–F)**, **Blast Radius**, XP progress, and interactive SVG **Resource Hierarchy & Risk Topology Map**.
2. **IAM Allow Policies (v3), CEL Conditions & Deny Policies (v2)**
   - Full Org → Folder → Project → Resource hierarchy inheritance view with `etag` versioning.
   - Slide-over **Grant Access** panel with visual **IAM Condition (CEL)** templates, live syntax validation, and equivalent `gcloud` / Terraform HCL snippets.
   - Full **IAM Deny v2** editor supporting `deniedPrincipals`, `exceptionPrincipals`, `deniedPermissions`, `exceptionPermissions`, and denial conditions.
3. **Service Accounts, Workload Identity & Workforce Federation (Okta SAML)**
   - Create, disable, and inspect attached roles for service accounts.
   - Manage `SYSTEM_MANAGED` vs `USER_MANAGED` keys with >90-day staleness flags; key creation respects live Org Policy & Deny Policy blocks.
   - Inspect OIDC/AWS **Workload Identity Pools** and bind federated `principalSet://` identities with `roles/iam.workloadIdentityUser`.
   - Manage **Workforce Identity Pools (SAML 2.0 / Okta)**, harden `attributeCondition` (e.g. MFA enforcement), and run the **Live SAML Assertion Simulator**.
4. **Roles & Custom Role Studio**
   - Browse Basic, Predefined, and Custom roles with permission counts and risk levels.
   - Side-by-side **Compare Roles** permission diff view.
   - Create, soft-delete, and undelete Custom IAM Roles with a searchable permission picker.
5. **Organization Policies**
   - Enforce, disable, or inherit preventive constraints (`iam.allowedPolicyMemberDomains`, `iam.disableServiceAccountKeyCreation`, `storage.publicAccessPrevention`, `compute.requireOsLogin`, etc.) across Org, Folder, and Project scopes.
6. **Zero-Trust: VPC Service Controls, Access Levels & Principal Access Boundary (PAB v3)**
   - Enforce `ENFORCED` / `DRY_RUN` **VPC-SC service perimeters**, manage **Ingress Rules**, and evaluate **Access Levels** (`corp_trusted_ip`, `managed_device_os`).
   - Enforce **Principal Access Boundary (PAB)** hard resource ceilings that block access with `DENIED_BY_PAB` even if an identity holds `roles/owner`.
7. **Policy Troubleshooter & Policy Simulator (What-If)**
   - **Troubleshooter**: Deterministic step-by-step evaluation trace (`Org Policy` → `VPC-SC` → `PAB` → `Deny v2` → `Allow Inheritance` → `CEL Conditions` → `PAM JIT`). Customize `request.time`, `origin.ip`, `sourceProject`, BeyondCorp device trust, and resource full name!
   - **Policy Simulator**: Replay 90-day historical access logs against proposed `ADD`, `REMOVE`, or `REPLACE` mutations to spot `REGRESSION` breaks before applying changes.
8. **Policy Analyzer & IAM Recommender**
   - Dynamically computed remediation cards (public buckets, unused `roles/editor`, self-escalation bindings, stale SA keys, unhardened org policies) with one-click fixes.
   - Cross-hierarchy Policy Analyzer search with permission, external/public, and basic-role filters.
9. **Privileged Access Manager (PAM)**
   - Entitlements catalog, pending break-glass approvals (`Approve` / `Deny`), active JIT grants (`Revoke` / live expiry evaluation), and request simulation.
10. **Cloud Audit Logs**
    - Append-only Admin Activity & Data Access log feed updated live by every Console action and `gcloud` command, with full GCP `protoPayload` JSON inspector.
11. **Interactive Cloud Shell (`gcloud` Terminal)**
    - Toggle with the terminal icon or `` Ctrl+` ``. Supports command history (`↑`/`↓`), `gcloud projects`, `gcloud storage buckets`, `gcloud iam service-accounts`, `gcloud iam roles`, `gcloud iam principal-access-boundary-policies`, `gcloud iam workforce-pools`, `gcloud access-context-manager`, `gcloud org-policies`, `gcloud policy-troubleshoot`, `gcloud asset search-all-iam-policies`, and `gcloud logging read`.

## Quick Start

### Run from modular source
Serve the directory with any static HTTP server (needed for ES modules):
```bash
python3 -m http.server 8080
```
Open `http://localhost:8080` in your browser.

### Or open the single-file bundle
```bash
node scripts/build-artifact.mjs
```
Then open `dist/gcp_iam_simulator.html` directly in any browser.

## Run Tests
```bash
node tests/engine.test.mjs
```
Verifies all 10 tickets, inheritance & transitive groups, Deny v2 precedence, CEL conditions, Org Policy blocks, PAM JIT grants, Custom Role lifecycle, Policy Simulator regression detection, and `gcloud` CLI mutations.

## Keyboard Shortcuts
- `/` — Focus global search (Enter jumps to Policy Analyzer query)
- `` Ctrl+` `` — Toggle Cloud Shell terminal
- `Esc` — Close open drawer / modal
