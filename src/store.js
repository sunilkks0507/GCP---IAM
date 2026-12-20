// Reactive State Store with Audit Logging, Etag Versioning & Persistence
import { createInitialState, TICKETS } from './seed.js';
import * as engine from './engine.js';

const STORAGE_KEY = 'gcp_iam_sim_state_v1';

export class IamStore {
  constructor() {
    this.listeners = new Set();
    this.state = this.load() || createInitialState();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(toast = null) {
    this.save();
    for (const fn of this.listeners) fn(this.state, toast);
  }

  save() {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      }
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }

  load() {
    try {
      if (typeof localStorage === 'undefined') return null;
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.meta && parsed?.resources ? parsed : null;
    } catch {
      return null;
    }
  }

  reset() {
    const theme = this.state.meta.theme;
    this.state = createInitialState();
    this.state.meta.theme = theme;
    this.emit({ type: 'info', text: 'Environment reset to fresh Acme Global baseline.' });
  }

  exportJson() {
    return JSON.stringify(this.state, null, 2);
  }

  importJson(raw) {
    const parsed = JSON.parse(raw);
    if (!parsed?.meta || !parsed?.allowPolicies || !parsed?.resources) {
      throw new Error('Invalid IAM Simulator snapshot JSON.');
    }
    this.state = parsed;
    this.emit({ type: 'success', text: 'Snapshot imported successfully.' });
  }

  nextEtag(prefix = 'BwY') {
    this.state.meta.etagCounter = (this.state.meta.etagCounter || 100) + 1;
    return `${prefix}${this.state.meta.etagCounter}=`;
  }

  appendAudit({ logName = 'ADMIN_ACTIVITY', severity = 'INFO', methodName, resource, status = { code: 0, message: 'OK' }, summary, request = null }) {
    const entry = {
      id: `aud-${1010 + this.state.auditLogs.length}`,
      timestamp: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
      logName,
      severity,
      methodName,
      principal: `user:${this.state.meta.currentUser}`,
      resource,
      status,
      callerIp: '10.20.1.5',
      summary,
      ...(request ? { request } : {})
    };
    this.state.auditLogs.unshift(entry);
    if (this.state.auditLogs.length > 200) this.state.auditLogs.pop();
  }

  setSelectedNode(nodeId) {
    const res = engine.getResource(this.state, nodeId);
    if (!res) return;
    this.state.meta.selectedNodeId = nodeId;
    if (res.type === 'project') {
      this.state.meta.currentProjectId = res.projectId;
    } else if (res.parent?.startsWith('projects/')) {
      this.state.meta.currentProjectId = res.parent.replace('projects/', '');
    }
    this.emit();
  }

  toggleTheme() {
    this.state.meta.theme = this.state.meta.theme === 'dark' ? 'light' : 'dark';
    this.emit();
  }

  // --- Allow Policy Mutations ---
  addAllowBinding(resourceId, rawMember, role, condition = null) {
    const member = engine.normalizePrincipal(rawMember);
    if (!member || !role) return { ok: false, error: 'Principal and role are required.' };

    const roleObj = engine.getRole(this.state, role);
    if (!roleObj || roleObj.deleted) return { ok: false, error: `Role ${role} does not exist or is deleted.` };

    if (condition?.expression) {
      const check = engine.validateCelSyntax(condition.expression);
      if (!check.valid) return { ok: false, error: `Invalid CEL condition: ${check.message}` };
    }

    const violations = engine.checkBindingOrgPolicy(this.state, resourceId, member, role);
    if (violations.length > 0) {
      this.appendAudit({
        severity: 'ERROR',
        methodName: 'SetIamPolicy',
        resource: resourceId,
        status: { code: 9, message: 'FAILED_PRECONDITION: Org Policy Violation' },
        summary: violations[0].message,
        request: { member, role, condition }
      });
      this.emit({ type: 'error', text: violations[0].message });
      return { ok: false, error: violations[0].message, violations };
    }

    if (!this.state.allowPolicies[resourceId]) {
      this.state.allowPolicies[resourceId] = { version: 3, etag: this.nextEtag(), bindings: [] };
    }
    const policy = this.state.allowPolicies[resourceId];
    const condExpr = condition?.expression?.trim() || '';
    const existing = policy.bindings.find(b => b.role === role && (b.condition?.expression?.trim() || '') === condExpr);

    if (existing) {
      if (!existing.members.includes(member)) existing.members.push(member);
    } else {
      const binding = {
        id: `b-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        role,
        members: [member]
      };
      if (condExpr) {
        binding.condition = {
          title: condition.title?.trim() || 'conditional-access',
          description: condition.description?.trim() || '',
          expression: condExpr
        };
      }
      policy.bindings.push(binding);
    }
    policy.etag = this.nextEtag();

    this.appendAudit({
      severity: role === 'roles/owner' || role === 'roles/editor' || member === 'allUsers' ? 'WARNING' : 'INFO',
      methodName: 'SetIamPolicy',
      resource: resourceId,
      summary: `Granted ${role} to ${member} on ${resourceId}${condExpr ? ' (conditional)' : ''}`,
      request: { action: 'ADD', member, role, condition: condExpr ? condition : null }
    });
    this.emit({ type: 'success', text: `Granted ${role} to ${engine.shortPrincipal(member)}.` });
    return { ok: true };
  }

  removeAllowBinding(resourceId, role, rawMember, condExpr = null) {
    const member = engine.normalizePrincipal(rawMember);
    const policy = this.state.allowPolicies[resourceId];
    if (!policy) return { ok: false, error: `No IAM policy found on ${resourceId}.` };

    let removed = false;
    for (const b of policy.bindings) {
      const matchCond = condExpr === null || (b.condition?.expression?.trim() || '') === (condExpr || '').trim();
      if (b.role === role && matchCond && b.members.includes(member)) {
        b.members = b.members.filter(m => m !== member);
        removed = true;
      }
    }
    policy.bindings = policy.bindings.filter(b => b.members.length > 0);
    if (!removed) return { ok: false, error: `Binding ${role} / ${member} not found on ${resourceId}.` };

    policy.etag = this.nextEtag();
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'SetIamPolicy',
      resource: resourceId,
      summary: `Removed ${role} from ${member} on ${resourceId}`,
      request: { action: 'REMOVE', member, role }
    });
    this.emit({ type: 'success', text: `Removed ${role} from ${engine.shortPrincipal(member)}.` });
    return { ok: true };
  }

  replaceAllowBinding(resourceId, oldRole, newRole, rawMember) {
    const member = engine.normalizePrincipal(rawMember);
    const r1 = this.removeAllowBinding(resourceId, oldRole, member);
    if (!r1.ok) return r1;
    return this.addAllowBinding(resourceId, member, newRole);
  }

  // --- Deny Policy Mutations ---
  upsertDenyPolicy(policyData) {
    const idx = this.state.denyPolicies.findIndex(d => d.id === policyData.id);
    const next = { ...policyData, etag: this.nextEtag('BwYdeny') };
    if (idx >= 0) {
      this.state.denyPolicies[idx] = next;
    } else {
      this.state.denyPolicies.push(next);
    }
    this.appendAudit({
      severity: 'NOTICE',
      methodName: idx >= 0 ? 'google.iam.v2.Policies.UpdatePolicy' : 'google.iam.v2.Policies.CreatePolicy',
      resource: policyData.attachedTo,
      summary: `${idx >= 0 ? 'Updated' : 'Created'} IAM Deny v2 policy ${policyData.id}`,
      request: next
    });
    this.emit({ type: 'success', text: `Saved Deny policy "${policyData.id}".` });
    return { ok: true };
  }

  deleteDenyPolicy(id) {
    const target = this.state.denyPolicies.find(d => d.id === id);
    if (!target) return { ok: false, error: 'Deny policy not found.' };
    this.state.denyPolicies = this.state.denyPolicies.filter(d => d.id !== id);
    this.appendAudit({
      severity: 'WARNING',
      methodName: 'google.iam.v2.Policies.DeletePolicy',
      resource: target.attachedTo,
      summary: `Deleted IAM Deny v2 policy ${id}`
    });
    this.emit({ type: 'info', text: `Deleted Deny policy "${id}".` });
    return { ok: true };
  }

  // --- Organization Policies ---
  setOrgPolicy(constraintId, nodeId, enforced, allowedValues = null) {
    const pol = this.state.orgPolicies[constraintId];
    if (!pol) return { ok: false, error: `Unknown constraint ${constraintId}.` };
    if (enforced === null) {
      delete pol.enforcedAt[nodeId];
    } else {
      pol.enforcedAt[nodeId] = {
        enforced: !!enforced,
        ...(allowedValues ? { allowedValues } : {})
      };
    }
    this.appendAudit({
      severity: enforced ? 'NOTICE' : 'WARNING',
      methodName: 'google.cloud.orgpolicy.v2.OrgPolicy.UpdatePolicy',
      resource: nodeId,
      summary: `${enforced === null ? 'Inherited' : enforced ? 'Enforced' : 'Not enforced'} ${constraintId} at ${nodeId}`,
      request: { constraintId, nodeId, enforced, allowedValues }
    });
    this.emit({ type: 'success', text: `Updated ${constraintId.replace('constraints/', '')} on ${nodeId.split('/').pop()}.` });
    return { ok: true };
  }

  // --- Service Accounts & Keys ---
  createServiceAccount(projectId, shortName, displayName, description = '') {
    const clean = shortName.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
    if (!clean) return { ok: false, error: 'Service account ID is required.' };
    const email = `${clean}@${projectId}.iam.gserviceaccount.com`;
    if (this.state.serviceAccounts.some(s => s.email === email)) {
      return { ok: false, error: `Service account ${email} already exists.` };
    }
    this.state.serviceAccounts.unshift({
      email,
      projectId,
      displayName: displayName || clean,
      description,
      disabled: false,
      uniqueId: `${100000000000000000000 + Math.floor(Math.random() * 999999999)}`,
      lastUsed: 'Never',
      keys: []
    });
    this.appendAudit({
      severity: 'INFO',
      methodName: 'google.iam.admin.v1.CreateServiceAccount',
      resource: `projects/${projectId}`,
      summary: `Created service account ${email}`
    });
    this.emit({ type: 'success', text: `Created service account ${clean}.` });
    return { ok: true, email };
  }

  toggleServiceAccountDisabled(email) {
    const sa = this.state.serviceAccounts.find(s => s.email === email);
    if (!sa) return { ok: false, error: 'Service account not found.' };
    sa.disabled = !sa.disabled;
    this.appendAudit({
      severity: sa.disabled ? 'NOTICE' : 'INFO',
      methodName: sa.disabled ? 'DisableServiceAccount' : 'EnableServiceAccount',
      resource: `projects/${sa.projectId}`,
      summary: `${sa.disabled ? 'Disabled' : 'Enabled'} service account ${email}`
    });
    this.emit({ type: 'info', text: `${sa.disabled ? 'Disabled' : 'Enabled'} ${email.split('@')[0]}.` });
    return { ok: true };
  }

  createServiceAccountKey(email) {
    const sa = this.state.serviceAccounts.find(s => s.email === email);
    if (!sa) return { ok: false, error: 'Service account not found.' };

    // Respect Org Policy AND Deny Policy!
    const trace = engine.evaluateAccess(this.state, `user:${this.state.meta.currentUser}`, 'iam.serviceAccountKeys.create', `projects/${sa.projectId}`, {});
    const orgBlock = engine.getEffectiveOrgPolicy(this.state, 'constraints/iam.disableServiceAccountKeyCreation', `projects/${sa.projectId}`);
    if (orgBlock?.enforced) {
      const msg = `Key creation blocked by Org Policy constraints/iam.disableServiceAccountKeyCreation (enforced at ${orgBlock.source}). Use Workload Identity Federation instead!`;
      this.appendAudit({
        severity: 'ERROR',
        methodName: 'google.iam.admin.v1.CreateServiceAccountKey',
        resource: `projects/${sa.projectId}`,
        status: { code: 9, message: msg },
        summary: `Blocked persistent key creation for ${email}`
      });
      this.emit({ type: 'error', text: msg });
      return { ok: false, error: msg };
    }
    if (trace.verdict === 'DENIED_BY_DENY_POLICY') {
      this.emit({ type: 'error', text: trace.summary });
      return { ok: false, error: trace.summary };
    }

    const keyId = `um-${Math.random().toString(16).slice(2, 12)}`;
    sa.keys.unshift({
      id: keyId,
      type: 'USER_MANAGED',
      algorithm: 'KEY_ALG_RSA_2048',
      createdAt: this.state.meta.simTime,
      expiresAt: '9999-12-31T23:59:59Z',
      disabled: false,
      lastUsed: 'Never'
    });
    this.appendAudit({
      severity: 'WARNING',
      methodName: 'google.iam.admin.v1.CreateServiceAccountKey',
      resource: `projects/${sa.projectId}`,
      summary: `Created persistent USER_MANAGED key ${keyId} on ${email} (security risk!)`
    });
    this.emit({ type: 'warning', text: `Created key ${keyId} — remember static keys are a security risk!` });
    return { ok: true, keyId };
  }

  toggleKeyDisabled(email, keyId) {
    const sa = this.state.serviceAccounts.find(s => s.email === email);
    const key = sa?.keys.find(k => k.id === keyId);
    if (!key) return { ok: false, error: 'Key not found.' };
    key.disabled = !key.disabled;
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'google.iam.admin.v1.UpdateServiceAccountKey',
      resource: `projects/${sa.projectId}`,
      summary: `${key.disabled ? 'Disabled' : 'Enabled'} key ${keyId} on ${email}`
    });
    this.emit({ type: 'info', text: `${key.disabled ? 'Disabled' : 'Enabled'} key ${keyId}.` });
    return { ok: true };
  }

  deleteServiceAccountKey(email, keyId) {
    const sa = this.state.serviceAccounts.find(s => s.email === email);
    if (!sa) return { ok: false, error: 'Service account not found.' };
    const before = sa.keys.length;
    sa.keys = sa.keys.filter(k => k.id !== keyId);
    if (sa.keys.length === before) return { ok: false, error: `Key ${keyId} not found.` };
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'google.iam.admin.v1.DeleteServiceAccountKey',
      resource: `projects/${sa.projectId}`,
      summary: `Deleted key ${keyId} from ${email}`
    });
    this.emit({ type: 'success', text: `Deleted SA key ${keyId}.` });
    return { ok: true };
  }

  // --- Custom Roles ---
  createCustomRole({ scope, roleId, title, description, stage = 'GA', permissions }) {
    const cleanId = roleId.trim().replace(/[^a-zA-Z0-9_]/g, '');
    if (!cleanId || !permissions?.length) return { ok: false, error: 'Role ID and at least one permission are required.' };
    const fullName = `${scope}/roles/${cleanId}`;
    if (this.state.roles.some(r => r.name === fullName)) {
      return { ok: false, error: `Role ${fullName} already exists.` };
    }
    const risk = permissions.some(p => this.state.permissionsCatalog.find(c => c.name === p)?.risk === 'CRITICAL')
      ? 'CRITICAL'
      : permissions.some(p => this.state.permissionsCatalog.find(c => c.name === p)?.risk === 'HIGH')
        ? 'HIGH'
        : 'LOW';
    this.state.roles.push({
      name: fullName,
      title: title || cleanId,
      type: 'CUSTOM',
      scope,
      stage,
      risk,
      etag: this.nextEtag('BwYrole'),
      deleted: false,
      description: description || 'Custom IAM role',
      permissions: [...new Set(permissions)]
    });
    this.appendAudit({
      severity: 'INFO',
      methodName: 'google.iam.admin.v1.CreateRole',
      resource: scope,
      summary: `Created custom role ${fullName} (${permissions.length} permissions)`
    });
    this.emit({ type: 'success', text: `Created custom role ${cleanId}.` });
    return { ok: true, fullName };
  }

  updateCustomRole(roleName, patch) {
    const role = this.state.roles.find(r => r.name === roleName && r.type === 'CUSTOM');
    if (!role) return { ok: false, error: 'Custom role not found.' };
    Object.assign(role, patch, { etag: this.nextEtag('BwYrole') });
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'google.iam.admin.v1.UpdateRole',
      resource: role.scope || 'organizations/901234567890',
      summary: `Updated custom role ${roleName}`
    });
    this.emit({ type: 'success', text: `Updated custom role ${role.title}.` });
    return { ok: true };
  }

  deleteCustomRole(roleName) {
    const role = this.state.roles.find(r => r.name === roleName && r.type === 'CUSTOM');
    if (!role) return { ok: false, error: 'Custom role not found.' };
    role.deleted = true;
    role.stage = 'DELETED';
    this.appendAudit({
      severity: 'WARNING',
      methodName: 'google.iam.admin.v1.DeleteRole',
      resource: role.scope || 'organizations/901234567890',
      summary: `Soft-deleted custom role ${roleName} (7-day undelete window)`
    });
    this.emit({ type: 'warning', text: `Soft-deleted ${role.name.split('/').pop()} (can undelete).` });
    return { ok: true };
  }

  undeleteCustomRole(roleName) {
    const role = this.state.roles.find(r => r.name === roleName && r.type === 'CUSTOM');
    if (!role) return { ok: false, error: 'Custom role not found.' };
    role.deleted = false;
    role.stage = 'GA';
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'google.iam.admin.v1.UndeleteRole',
      resource: role.scope || 'organizations/901234567890',
      summary: `Restored custom role ${roleName}`
    });
    this.emit({ type: 'success', text: `Restored custom role ${role.name.split('/').pop()}.` });
    return { ok: true };
  }

  // --- PAM Grants ---
  approvePamGrant(grantId, note = 'Approved by IAM on-call engineer') {
    const g = this.state.pam.grants.find(x => x.id === grantId);
    if (!g) return { ok: false, error: 'PAM grant request not found.' };
    const nowMs = Date.parse(this.state.meta.simTime);
    g.status = 'APPROVED';
    g.approvedAt = this.state.meta.simTime;
    g.expiresAt = new Date(nowMs + g.requestedDurationHours * 3600000).toISOString().replace(/\.\d+Z$/, 'Z');
    g.approverNote = note;
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'google.cloud.privilegedaccessmanager.v1.ApproveGrant',
      resource: g.resource,
      summary: `Approved ${g.requestedDurationHours}h PAM grant ${grantId} (${g.principal} → ${g.role})`
    });
    this.emit({ type: 'success', text: `Approved PAM grant ${grantId} (${g.requestedDurationHours}h JIT).` });
    return { ok: true };
  }

  denyPamGrant(grantId, note = 'Denied — insufficient justification') {
    const g = this.state.pam.grants.find(x => x.id === grantId);
    if (!g) return { ok: false, error: 'PAM grant request not found.' };
    g.status = 'DENIED';
    g.approverNote = note;
    this.appendAudit({
      severity: 'INFO',
      methodName: 'google.cloud.privilegedaccessmanager.v1.DenyGrant',
      resource: g.resource,
      summary: `Denied PAM grant ${grantId} for ${g.principal}`
    });
    this.emit({ type: 'info', text: `Denied PAM request ${grantId}.` });
    return { ok: true };
  }

  revokePamGrant(grantId) {
    const g = this.state.pam.grants.find(x => x.id === grantId);
    if (!g) return { ok: false, error: 'PAM grant not found.' };
    g.status = 'REVOKED';
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'google.cloud.privilegedaccessmanager.v1.RevokeGrant',
      resource: g.resource,
      summary: `Revoked active PAM grant ${grantId} early`
    });
    this.emit({ type: 'warning', text: `Revoked PAM grant ${grantId}.` });
    return { ok: true };
  }

  createPamRequest({ entitlementId, principal, durationHours, justification }) {
    const ent = this.state.pam.entitlements.find(e => e.id === entitlementId);
    if (!ent) return { ok: false, error: 'Entitlement not found.' };
    const hrs = Math.min(Math.max(1, Number(durationHours) || 1), ent.maxDurationHours);
    const id = `pam-req-${Math.floor(500 + Math.random() * 499)}`;
    this.state.pam.grants.unshift({
      id,
      entitlementId,
      principal: engine.normalizePrincipal(principal),
      resource: ent.resource,
      role: ent.role,
      requestedDurationHours: hrs,
      justification: justification || 'Operational maintenance',
      status: 'PENDING_APPROVAL',
      requestedAt: this.state.meta.simTime,
      approvedAt: null,
      expiresAt: null,
      approverNote: ''
    });
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'google.cloud.privilegedaccessmanager.v1.CreateGrant',
      resource: ent.resource,
      summary: `Created PAM request ${id} (${hrs}h ${ent.role})`
    });
    this.emit({ type: 'success', text: `Submitted PAM request ${id}.` });
    return { ok: true, id };
  }

  // --- Ticket Verification ---
  verifyTicket(ticketId) {
    const ticket = TICKETS.find(t => t.id === ticketId);
    if (!ticket) return { passed: false, message: 'Unknown ticket.' };
    const res = ticket.verify(this.state, engine);
    if (res.passed && !this.state.meta.completedTickets.includes(ticketId)) {
      this.state.meta.completedTickets.push(ticketId);
      this.state.meta.xp = (this.state.meta.xp || 0) + ticket.xp;
      this.appendAudit({
        severity: 'INFO',
        methodName: 'iamsim.ticket.Verified',
        resource: ticket.targetNode,
        summary: `Ticket ${ticketId} verified (+${ticket.xp} XP): ${ticket.title}`
      });
      this.emit({ type: 'success', text: `🎉 ${ticketId} Resolved! +${ticket.xp} XP` });
    } else if (!res.passed) {
      this.emit({ type: 'warning', text: `${ticketId}: ${res.message}` });
    }
    return res;
  }

  // --- Policy Simulation ---
  saveSimulation(simResult) {
    this.state.lastSimulation = simResult;
    this.emit();
  }

  // --- VPC Service Controls ---
  setPerimeterMode(perimeterId, mode) {
    const p = this.state.vpcPerimeters?.find(x => x.id === perimeterId);
    if (!p) return { ok: false, error: `Perimeter ${perimeterId} not found.` };
    p.enforceMode = mode === 'DRY_RUN' ? 'DRY_RUN' : 'ENFORCED';
    this.appendAudit({
      severity: p.enforceMode === 'ENFORCED' ? 'NOTICE' : 'WARNING',
      methodName: 'google.identity.accesscontextmanager.v1.UpdateServicePerimeter',
      resource: `accessPolicies/90123/servicePerimeters/${perimeterId}`,
      summary: `Set VPC-SC perimeter ${perimeterId} mode to ${p.enforceMode}`
    });
    this.emit({ type: 'info', text: `Perimeter ${perimeterId} set to ${p.enforceMode}.` });
    return { ok: true };
  }

  addVpcIngressRule(perimeterId, { title, fromIdentity, fromProject, services }) {
    const p = this.state.vpcPerimeters?.find(x => x.id === perimeterId);
    if (!p) return { ok: false, error: `Perimeter ${perimeterId} not found.` };
    const cleanId = (fromIdentity || '').trim();
    if (!cleanId) return { ok: false, error: 'From Identity is required.' };
    const rule = {
      id: `ing-${Date.now().toString(36)}`,
      title: (title || 'Scoped Ingress Rule').trim(),
      fromIdentity: cleanId === 'allIdentities' ? 'allIdentities' : engine.normalizePrincipal(cleanId),
      fromProject: (fromProject || '').trim(),
      services: (services || []).map(s => s.trim()).filter(Boolean)
    };
    p.ingressPolicies.push(rule);
    this.appendAudit({
      severity: cleanId === 'allIdentities' ? 'WARNING' : 'NOTICE',
      methodName: 'google.identity.accesscontextmanager.v1.UpdateServicePerimeter',
      resource: `accessPolicies/90123/servicePerimeters/${perimeterId}`,
      summary: `Added VPC-SC ingress rule "${rule.title}" (${rule.fromIdentity} from ${rule.fromProject || 'any'})`,
      request: rule
    });
    this.emit({ type: 'success', text: `Added ingress rule on ${perimeterId}.` });
    return { ok: true, id: rule.id };
  }

  deleteVpcIngressRule(perimeterId, ruleId) {
    const p = this.state.vpcPerimeters?.find(x => x.id === perimeterId);
    if (!p) return { ok: false, error: 'Perimeter not found.' };
    p.ingressPolicies = p.ingressPolicies.filter(r => r.id !== ruleId);
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'google.identity.accesscontextmanager.v1.UpdateServicePerimeter',
      resource: `accessPolicies/90123/servicePerimeters/${perimeterId}`,
      summary: `Deleted ingress rule ${ruleId} from ${perimeterId}`
    });
    this.emit({ type: 'info', text: `Removed ingress rule from ${perimeterId}.` });
    return { ok: true };
  }

  // --- Principal Access Boundary (PAB v3) ---
  togglePabPolicy(policyId) {
    const pol = this.state.pabPolicies?.find(p => p.id === policyId);
    if (!pol) return { ok: false, error: 'PAB policy not found.' };
    pol.enabled = !pol.enabled;
    this.appendAudit({
      severity: pol.enabled ? 'NOTICE' : 'WARNING',
      methodName: 'google.iam.v3.PrincipalAccessBoundaryPolicies.UpdatePolicy',
      resource: `organizations/${this.state.meta.orgId}`,
      summary: `${pol.enabled ? 'Enabled' : 'Disabled'} PAB policy ${policyId}`
    });
    this.emit({ type: pol.enabled ? 'success' : 'warning', text: `${pol.enabled ? 'Enabled' : 'Disabled'} PAB policy ${policyId}.` });
    return { ok: true };
  }

  upsertPabPolicy({ id, displayName, enabled = true, principalBindings, allowedResources, description = '' }) {
    const cleanId = (id || '').trim().replace(/[^a-zA-Z0-9-]/g, '-');
    if (!cleanId) return { ok: false, error: 'Policy ID is required.' };
    if (!principalBindings?.length || !allowedResources?.length) {
      return { ok: false, error: 'At least one principal binding and one allowed resource are required.' };
    }
    const existingIdx = this.state.pabPolicies.findIndex(p => p.id === cleanId);
    const data = {
      id: cleanId,
      displayName: displayName || cleanId,
      enabled: !!enabled,
      principalBindings: principalBindings.map(p => engine.normalizePrincipal(p)),
      allowedResources,
      description
    };
    if (existingIdx >= 0) this.state.pabPolicies[existingIdx] = data;
    else this.state.pabPolicies.push(data);
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'google.iam.v3.PrincipalAccessBoundaryPolicies.UpsertPolicy',
      resource: `organizations/${this.state.meta.orgId}`,
      summary: `${existingIdx >= 0 ? 'Updated' : 'Created'} PAB policy ${cleanId} (${allowedResources.length} allowed resource(s))`,
      request: data
    });
    this.emit({ type: 'success', text: `Saved PAB policy ${cleanId}.` });
    return { ok: true };
  }

  // --- Workforce Identity Federation ---
  updateWorkforceCondition(poolId, providerId, attributeCondition) {
    const pool = this.state.workforcePools?.find(p => p.id === poolId);
    const prov = pool?.providers?.find(pr => pr.id === providerId);
    if (!prov) return { ok: false, error: 'Workforce provider not found.' };
    prov.attributeCondition = (attributeCondition || '').trim();
    this.appendAudit({
      severity: 'NOTICE',
      methodName: 'google.iam.admin.v1.WorkforcePoolProviders.UpdateProvider',
      resource: `locations/global/workforcePools/${poolId}/providers/${providerId}`,
      summary: `Updated SAML attributeCondition on ${providerId}`,
      request: { attributeCondition: prov.attributeCondition }
    });
    this.emit({ type: 'success', text: `Updated attributeCondition on ${providerId}.` });
    return { ok: true };
  }
}
