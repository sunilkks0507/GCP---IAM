// Pure deterministic GCP IAM Policy Evaluation Engine
// Runs identically in both Browser and Node.js (zero DOM dependencies).

export function getResource(state, resourceId) {
  return state.resources.find(r => r.id === resourceId) || null;
}

export function getAncestors(state, resourceId) {
  const chain = [];
  let cur = getResource(state, resourceId);
  const guard = new Set();
  while (cur && !guard.has(cur.id)) {
    guard.add(cur.id);
    chain.push(cur);
    cur = cur.parent ? getResource(state, cur.parent) : null;
  }
  // Return root -> leaf order (Org -> Folder -> Project -> Resource)
  return chain.reverse();
}

export function getChildren(state, parentId) {
  return state.resources.filter(r => r.parent === parentId);
}

export function getRole(state, roleName) {
  return state.roles.find(r => r.name === roleName) || null;
}

export function normalizePrincipal(raw) {
  if (!raw) return '';
  const p = raw.trim();
  if (p === 'allUsers' || p === 'allAuthenticatedUsers') return p;
  if (p.startsWith('user:') || p.startsWith('group:') || p.startsWith('serviceAccount:') || p.startsWith('domain:') || p.startsWith('principalSet://') || p.startsWith('principal://')) {
    return p;
  }
  if (p.endsWith('.iam.gserviceaccount.com')) return `serviceAccount:${p}`;
  if (p.includes('@')) return `user:${p}`;
  return p;
}

// Expands a principal into itself + all transitive parent groups + domain + special sets
export function expandPrincipalIdentities(state, principal) {
  const norm = normalizePrincipal(principal);
  const identities = new Set([norm]);

  if (norm === 'allUsers') {
    return identities;
  }

  // Everyone except allUsers matches allAuthenticatedUsers
  identities.add('allAuthenticatedUsers');
  identities.add('allUsers');

  // Domain match for user/group emails
  const emailMatch = norm.match(/^(?:user|group):([^@]+@(.+))$/);
  if (emailMatch) {
    identities.add(`domain:${emailMatch[2]}`);
  }

  // BFS transitive group expansion
  const queue = [norm];
  const visited = new Set([norm]);
  while (queue.length > 0) {
    const current = queue.shift();
    for (const p of state.principals) {
      if (p.type === 'group' && Array.isArray(p.members) && p.members.includes(current)) {
        if (!visited.has(p.id)) {
          visited.add(p.id);
          identities.add(p.id);
          queue.push(p.id);
        }
      }
    }
  }
  return identities;
}

// Normalizes permission strings so Deny v2 format matches Allow format
// e.g. 'storage.googleapis.com/objects.delete' <-> 'storage.objects.delete'
export function normalizePerm(perm) {
  if (!perm) return '';
  const s = perm.trim();
  if (s.includes('.googleapis.com/')) {
    const [svc, rest] = s.split('.googleapis.com/');
    return `${svc}.${rest}`;
  }
  return s;
}

export function permissionMatches(pattern, targetPerm) {
  const p = normalizePerm(pattern);
  const t = normalizePerm(targetPerm);
  if (p === '*' || p === t) return true;
  if (p.endsWith('.*')) {
    return t.startsWith(p.slice(0, -1));
  }
  return false;
}

// Lightweight safe CEL Condition Evaluator (zero eval / zero Function constructor!)
export function evaluateCelCondition(expression, ctx = {}) {
  const expr = (expression || '').trim();
  if (!expr) return { result: true, clauses: ['No condition attached (always matches)'] };

  const simMs = Date.parse(ctx.simTime || '2026-12-20T15:50:00Z');
  const resourceName = ctx.resourceName || ctx.resourceFullName || '';
  const resourceType = ctx.resourceType || '';
  const resourceService = ctx.resourceService || '';
  const originIp = ctx.ip || '10.20.1.10';

  const clauses = [];

  function evalAtomic(rawAtom) {
    let atom = rawAtom.trim();
    // Strip wrapping parens
    while (atom.startsWith('(') && atom.endsWith(')') && balancedParens(atom.slice(1, -1))) {
      atom = atom.slice(1, -1).trim();
    }
    if (atom.startsWith('!')) {
      const inner = evalAtomic(atom.slice(1));
      return !inner;
    }
    if (atom === 'true') return true;
    if (atom === 'false') return false;

    // request.time < / <= / > / >= timestamp("...")
    let m = atom.match(/^request\.time\s*(<=|>=|<|>)\s*timestamp\(\s*['"]([^'"]+)['"]\s*\)$/);
    if (m) {
      const targetMs = Date.parse(m[2]);
      if (Number.isNaN(targetMs)) {
        clauses.push(`INVALID timestamp "${m[2]}" -> FALSE`);
        return false;
      }
      const res =
        m[1] === '<' ? simMs < targetMs :
        m[1] === '<=' ? simMs <= targetMs :
        m[1] === '>' ? simMs > targetMs : simMs >= targetMs;
      clauses.push(`request.time (${new Date(simMs).toISOString().slice(0, 16)}Z) ${m[1]} ${m[2]} -> ${res ? 'TRUE' : 'FALSE'}`);
      return res;
    }

    // resource.name.startsWith("...")
    m = atom.match(/^resource\.name\.startsWith\(\s*['"]([^'"]+)['"]\s*\)$/);
    if (m) {
      const res = resourceName.startsWith(m[1]);
      clauses.push(`resource.name ("${resourceName}") startsWith "${m[1]}" -> ${res ? 'TRUE' : 'FALSE'}`);
      return res;
    }

    // resource.name == "..."
    m = atom.match(/^resource\.name\s*==\s*['"]([^'"]+)['"]$/);
    if (m) {
      const res = resourceName === m[1];
      clauses.push(`resource.name == "${m[1]}" -> ${res ? 'TRUE' : 'FALSE'}`);
      return res;
    }

    // resource.type == "..."
    m = atom.match(/^resource\.type\s*==\s*['"]([^'"]+)['"]$/);
    if (m) {
      const res = resourceType === m[1];
      clauses.push(`resource.type ("${resourceType}") == "${m[1]}" -> ${res ? 'TRUE' : 'FALSE'}`);
      return res;
    }

    // resource.service == "..."
    m = atom.match(/^resource\.service\s*==\s*['"]([^'"]+)['"]$/);
    if (m) {
      const res = resourceService === m[1];
      clauses.push(`resource.service ("${resourceService}") == "${m[1]}" -> ${res ? 'TRUE' : 'FALSE'}`);
      return res;
    }

    // origin.ip.startsWith("...")
    m = atom.match(/^origin\.ip\.startsWith\(\s*['"]([^'"]+)['"]\s*\)$/);
    if (m) {
      const res = originIp.startsWith(m[1]);
      clauses.push(`origin.ip ("${originIp}") startsWith "${m[1]}" -> ${res ? 'TRUE' : 'FALSE'}`);
      return res;
    }

    // origin.ip == "..."
    m = atom.match(/^origin\.ip\s*==\s*['"]([^'"]+)['"]$/);
    if (m) {
      const res = originIp === m[1];
      clauses.push(`origin.ip ("${originIp}") == "${m[1]}" -> ${res ? 'TRUE' : 'FALSE'}`);
      return res;
    }

    clauses.push(`Unrecognized CEL clause "${atom}" -> FALSE`);
    return false;
  }

  function balancedParens(s) {
    let depth = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '(') depth++;
      else if (s[i] === ')') depth--;
      if (depth < 0) return false;
    }
    return depth === 0;
  }

  function splitTopLevel(s, op) {
    const parts = [];
    let depth = 0;
    let inQuote = null;
    let start = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if ((ch === '"' || ch === "'") && s[i - 1] !== '\\') {
        inQuote = inQuote === ch ? null : (inQuote || ch);
      } else if (!inQuote) {
        if (ch === '(') depth++;
        else if (ch === ')') depth--;
        else if (depth === 0 && s.slice(i, i + op.length) === op) {
          parts.push(s.slice(start, i));
          i += op.length - 1;
          start = i + 1;
        }
      }
    }
    parts.push(s.slice(start));
    return parts;
  }

  function evalOr(s) {
    const cleaned = stripOuter(s);
    const orParts = splitTopLevel(cleaned, '||');
    if (orParts.length > 1) return orParts.some(p => evalAnd(p));
    return evalAnd(cleaned);
  }

  function evalAnd(s) {
    const cleaned = stripOuter(s);
    const andParts = splitTopLevel(cleaned, '&&');
    if (andParts.length > 1) return andParts.every(p => evalOr(p));
    return evalAtomic(cleaned);
  }

  function stripOuter(s) {
    let t = s.trim();
    while (t.startsWith('(') && t.endsWith(')') && balancedParens(t.slice(1, -1))) {
      t = t.slice(1, -1).trim();
    }
    return t;
  }

  const result = evalOr(expr);
  return { result, clauses };
}

export function validateCelSyntax(expression) {
  const expr = (expression || '').trim();
  if (!expr) return { valid: true, message: 'Optional — empty means unconditional binding.' };
  let depth = 0;
  for (const ch of expr) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (depth < 0) return { valid: false, message: 'Unmatched closing parenthesis.' };
  }
  if (depth !== 0) return { valid: false, message: 'Unclosed parenthesis in expression.' };
  const supported = ['request.time', 'resource.name', 'resource.type', 'resource.service', 'origin.ip'];
  const hasSupported = supported.some(k => expr.includes(k));
  if (!hasSupported) {
    return { valid: false, message: `Use at least one supported attribute: ${supported.join(', ')}` };
  }
  return { valid: true, message: 'Valid CEL expression syntax.' };
}

// Effective Org Policy state walking root -> leaf
export function getEffectiveOrgPolicy(state, constraintId, resourceId) {
  const policy = state.orgPolicies[constraintId];
  if (!policy) return null;
  const ancestors = getAncestors(state, resourceId);
  let effective = { enforced: false, source: 'Default (Not enforced)', allowedValues: [] };
  for (const node of ancestors) {
    const entry = policy.enforcedAt?.[node.id];
    if (entry !== undefined) {
      effective = {
        enforced: !!entry.enforced,
        source: node.id,
        allowedValues: entry.allowedValues || effective.allowedValues
      };
    }
  }
  return effective;
}

// Check if a binding violates Org Policies before allowing creation
export function checkBindingOrgPolicy(state, resourceId, member, roleName) {
  const norm = normalizePrincipal(member);
  const violations = [];

  // Public Access Prevention on storage buckets / projects
  const pap = getEffectiveOrgPolicy(state, 'constraints/storage.publicAccessPrevention', resourceId);
  const res = getResource(state, resourceId);
  if (pap?.enforced && (norm === 'allUsers' || norm === 'allAuthenticatedUsers') &&
      (res?.type === 'storage.bucket' || roleName.includes('storage'))) {
    violations.push({
      constraint: 'constraints/storage.publicAccessPrevention',
      message: `Blocked by Public Access Prevention (enforced at ${pap.source}): ${norm} cannot be granted Storage access.`
    });
  }

  // Domain Restricted Sharing
  const drs = getEffectiveOrgPolicy(state, 'constraints/iam.allowedPolicyMemberDomains', resourceId);
  if (drs?.enforced) {
    const allowedDomains = drs.allowedValues?.length ? drs.allowedValues : [state.meta.orgDomain];
    const isInternal =
      norm.startsWith('serviceAccount:') ||
      norm.startsWith('principalSet://') ||
      allowedDomains.some(d => norm.endsWith(`@${d}`) || norm === `domain:${d}`);
    if (!isInternal) {
      violations.push({
        constraint: 'constraints/iam.allowedPolicyMemberDomains',
        message: `Blocked by Domain Restricted Sharing (enforced at ${drs.source}): ${norm} is outside allowed domain(s) [${allowedDomains.join(', ')}].`
      });
    }
  }

  return violations;
}

// Core Policy Troubleshooter / IAM Evaluation Algorithm
export function evaluateAccess(state, rawPrincipal, rawPermission, resourceId, ctx = {}) {
  const principal = normalizePrincipal(rawPrincipal);
  const permission = normalizePerm(rawPermission);
  const resource = getResource(state, resourceId);
  const steps = [];

  if (!resource) {
    return {
      allowed: false,
      verdict: 'ERROR',
      principal,
      permission,
      resourceId,
      summary: `Resource ${resourceId} not found.`,
      steps
    };
  }

  const ancestors = getAncestors(state, resourceId);
  const effectiveIdentities = expandPrincipalIdentities(state, principal);
  const evalCtx = {
    simTime: ctx.simTime || state.meta.simTime,
    ip: ctx.ip || '10.20.1.10',
    resourceName: ctx.resourceName || resource.fullName || resource.id,
    resourceFullName: resource.fullName || resource.id,
    resourceType: resource.type || '',
    resourceService: resource.service || permission.split('.')[0] + '.googleapis.com'
  };

  steps.push({
    stage: 'Hierarchy & Identity Expansion',
    status: 'INFO',
    detail: `Ancestry: ${ancestors.map(a => a.displayName).join(' → ')} | Effective identities (${effectiveIdentities.size}): ${[...effectiveIdentities].join(', ')}`
  });

  // 1. Organization Policy Preventive Check
  if (permission === 'iam.serviceAccountKeys.create') {
    const keyPol = getEffectiveOrgPolicy(state, 'constraints/iam.disableServiceAccountKeyCreation', resourceId);
    if (keyPol?.enforced) {
      steps.push({
        stage: 'Organization Policy',
        status: 'DENY',
        detail: `constraints/iam.disableServiceAccountKeyCreation is enforced at ${keyPol.source}. Persistent key creation is blocked.`
      });
      return {
        allowed: false,
        verdict: 'DENIED_BY_ORG_POLICY',
        principal,
        permission,
        resourceId,
        summary: `Blocked by Org Policy constraints/iam.disableServiceAccountKeyCreation (${keyPol.source}).`,
        steps
      };
    }
  }

  const pap = getEffectiveOrgPolicy(state, 'constraints/storage.publicAccessPrevention', resourceId);
  if (pap?.enforced && (principal === 'allUsers' || principal === 'allAuthenticatedUsers') && permission.startsWith('storage.')) {
    steps.push({
      stage: 'Organization Policy',
      status: 'DENY',
      detail: `constraints/storage.publicAccessPrevention is enforced at ${pap.source}. Public GCS access is blocked regardless of Allow bindings.`
    });
    return {
      allowed: false,
      verdict: 'DENIED_BY_ORG_POLICY',
      principal,
      permission,
      resourceId,
      summary: `Blocked by Public Access Prevention (${pap.source}).`,
      steps
    };
  }
  steps.push({
    stage: 'Organization Policy',
    status: 'PASS',
    detail: 'No blocking preventive Organization Policy constraint triggered for this request.'
  });

  // 1b. VPC Service Controls (Perimeter & Access Levels)
  const ancestorIds = new Set(ancestors.map(a => a.id));
  const targetService = evalCtx.resourceService;
  const sourceProject = ctx.sourceProject || '';
  const deviceTrusted = !!ctx.deviceTrusted;
  const vpcCheck = evaluateVpcSc(state, {
    principal,
    effectiveIdentities,
    ancestorIds,
    targetService,
    originIp: evalCtx.ip,
    sourceProject,
    deviceTrusted
  });
  if (vpcCheck.verdict === 'BLOCKED') {
    steps.push({
      stage: `VPC Service Controls (${vpcCheck.perimeterId})`,
      status: 'DENY',
      detail: `${vpcCheck.message} [vpcServiceControlsUniqueIdentifier: ${vpcCheck.uid}]`
    });
    return {
      allowed: false,
      verdict: 'DENIED_BY_VPC_SC',
      perimeterId: vpcCheck.perimeterId,
      principal,
      permission,
      resourceId,
      summary: `Blocked by VPC-SC perimeter "${vpcCheck.perimeterId}" (${targetService}).`,
      remediation: `Add a scoped Ingress Rule on ${vpcCheck.perimeterId} for ${principal} (fromProject: ${sourceProject || 'external'}) or satisfy Access Level (${vpcCheck.requiredAccessLevels.join(', ')}).`,
      steps
    };
  }
  steps.push({
    stage: 'VPC Service Controls',
    status: vpcCheck.verdict === 'DRY_RUN_DENY' ? 'COND_FALSE' : 'PASS',
    detail: vpcCheck.message
  });

  // 1c. Principal Access Boundary (PAB v3) Resource Ceiling
  const pabCheck = evaluatePab(state, effectiveIdentities, ancestorIds);
  if (!pabCheck.allowed) {
    steps.push({
      stage: `Principal Access Boundary (${pabCheck.policyId})`,
      status: 'DENY',
      detail: pabCheck.message
    });
    return {
      allowed: false,
      verdict: 'DENIED_BY_PAB',
      pabPolicyId: pabCheck.policyId,
      principal,
      permission,
      resourceId,
      summary: `Blocked by Principal Access Boundary "${pabCheck.policyId}" (even if Allow role exists!).`,
      remediation: `PAB defines the maximum resources this identity can ever access. Update ${pabCheck.policyId} only if business-justified.`,
      steps
    };
  }
  if (pabCheck.matchedPolicies.length > 0) {
    steps.push({
      stage: 'Principal Access Boundary (PAB)',
      status: 'PASS',
      detail: pabCheck.message
    });
  }

  // 2. IAM Deny Policies (v2) — Deny ALWAYS overrides Allow!
  for (const dp of state.denyPolicies) {
    if (!ancestorIds.has(dp.attachedTo)) continue;
    for (const rule of dp.rules) {
      const permDenied = rule.deniedPermissions.some(p => permissionMatches(p, permission));
      const permExempt = (rule.exceptionPermissions || []).some(p => permissionMatches(p, permission));
      if (!permDenied || permExempt) continue;

      const principalMatchesDeny = rule.deniedPrincipals.some(p =>
        p === 'principalSet://goog/public:all' || effectiveIdentities.has(normalizePrincipal(p))
      );
      if (!principalMatchesDeny) continue;

      const principalExempt = (rule.exceptionPrincipals || []).some(p =>
        effectiveIdentities.has(normalizePrincipal(p))
      );
      if (principalExempt) {
        steps.push({
          stage: `IAM Deny v2 (${dp.id})`,
          status: 'EXEMPT',
          detail: `Rule "${rule.description}" matched permission ${permission}, but principal is exempted via exceptionPrincipals.`
        });
        continue;
      }

      if (rule.denialCondition) {
        const condRes = evaluateCelCondition(rule.denialCondition, evalCtx);
        if (!condRes.result) {
          steps.push({
            stage: `IAM Deny v2 (${dp.id})`,
            status: 'PASS',
            detail: `Denial condition evaluated FALSE: ${condRes.clauses.join('; ')}`
          });
          continue;
        }
      }

      steps.push({
        stage: `IAM Deny v2 (${dp.id})`,
        status: 'DENY',
        detail: `EXPLICIT DENY attached at ${dp.attachedTo}: "${rule.description}" blocks ${permission}. Deny always overrides Allow!`
      });
      return {
        allowed: false,
        verdict: 'DENIED_BY_DENY_POLICY',
        denyPolicyId: dp.id,
        attachedTo: dp.attachedTo,
        principal,
        permission,
        resourceId,
        summary: `Explicitly denied by IAM Deny policy "${dp.id}" (${dp.attachedTo}).`,
        steps,
        remediation: `Inspect Deny Policy "${dp.id}" on ${dp.attachedTo} and add an exceptionPrincipal or narrow deniedPermissions if access is legitimately required.`
      };
    }
  }
  steps.push({
    stage: 'IAM Deny Policies (v2)',
    status: 'PASS',
    detail: 'No matching IAM Deny v2 rules blocked this request.'
  });

  // 3. IAM Allow Policies (v3) — Inherited Org -> Folder -> Project -> Resource
  const matchingAllows = [];
  const failedConditionAllows = [];

  for (const node of ancestors) {
    const policy = state.allowPolicies[node.id];
    if (!policy) continue;
    for (const binding of policy.bindings) {
      const role = getRole(state, binding.role);
      if (!role || role.deleted) continue;
      if (!role.permissions.includes(permission)) continue;
      const memberHit = binding.members.find(m => effectiveIdentities.has(normalizePrincipal(m)));
      if (!memberHit) continue;

      if (binding.condition?.expression) {
        const cond = evaluateCelCondition(binding.condition.expression, evalCtx);
        if (!cond.result) {
          failedConditionAllows.push({ node: node.id, role: binding.role, member: memberHit, condition: binding.condition, clauses: cond.clauses });
          steps.push({
            stage: `Allow Binding (${node.displayName})`,
            status: 'COND_FALSE',
            detail: `${memberHit} → ${binding.role} grants ${permission}, BUT condition "${binding.condition.title || 'unnamed'}" evaluated FALSE (${cond.clauses.join('; ')}).`
          });
          continue;
        }
        matchingAllows.push({ node: node.id, role: binding.role, member: memberHit, condition: binding.condition, clauses: cond.clauses });
        steps.push({
          stage: `Allow Binding (${node.displayName})`,
          status: 'ALLOW',
          detail: `${memberHit} → ${binding.role} grants ${permission} (Condition TRUE: ${cond.clauses.join('; ')}).`
        });
      } else {
        matchingAllows.push({ node: node.id, role: binding.role, member: memberHit, condition: null });
        steps.push({
          stage: `Allow Binding (${node.displayName})`,
          status: 'ALLOW',
          detail: `${memberHit} → ${binding.role} unconditionally grants ${permission}.`
        });
      }
    }
  }

  // 4. Privileged Access Manager (PAM) Active JIT Grants
  const simMs = Date.parse(evalCtx.simTime);
  for (const grant of (state.pam?.grants || [])) {
    if (grant.status !== 'APPROVED') continue;
    if (!ancestorIds.has(grant.resource)) continue;
    if (!effectiveIdentities.has(normalizePrincipal(grant.principal))) continue;
    if (grant.expiresAt && simMs > Date.parse(grant.expiresAt)) continue;
    const role = getRole(state, grant.role);
    if (!role || role.deleted || !role.permissions.includes(permission)) continue;
    matchingAllows.push({ node: grant.resource, role: grant.role, member: grant.principal, pamGrantId: grant.id });
    steps.push({
      stage: `PAM JIT Grant (${grant.id})`,
      status: 'ALLOW',
      detail: `Active temporary PAM grant on ${grant.resource} grants ${grant.role} (expires ${grant.expiresAt}).`
    });
  }

  if (matchingAllows.length > 0) {
    const primary = matchingAllows[0];
    return {
      allowed: true,
      verdict: 'ACCESS_GRANTED',
      principal,
      permission,
      resourceId,
      matchedBindings: matchingAllows,
      summary: `GRANTED via ${primary.role} (${primary.member}) at ${primary.pamGrantId ? `PAM:${primary.pamGrantId}` : primary.node}.`,
      steps
    };
  }

  const recRole = suggestLeastPrivilegeRole(state, permission);
  return {
    allowed: false,
    verdict: failedConditionAllows.length > 0 ? 'CONDITION_NOT_MET' : 'NO_ALLOW_BINDING',
    principal,
    permission,
    resourceId,
    failedConditionAllows,
    summary: failedConditionAllows.length > 0
      ? `DENIED: Matching binding found, but IAM Condition evaluated FALSE.`
      : `DENIED (Default): No Allow binding grants ${permission} on ${resource.displayName} or its ancestors.`,
    remediation: recRole
      ? `Grant least-privilege role "${recRole.name}" to ${principal} on ${resource.id}.`
      : `Create a custom role containing "${permission}" and bind it at the narrowest resource scope.`,
    steps
  };
}

export function suggestLeastPrivilegeRole(state, permission) {
  const candidates = state.roles.filter(r =>
    !r.deleted && r.type !== 'BASIC' && r.permissions.includes(permission)
  );
  candidates.sort((a, b) => a.permissions.length - b.permissions.length);
  return candidates[0] || null;
}

// Policy Simulator: replay historical access logs comparing current vs proposed mutation
export function runPolicySimulation(state, mutation) {
  // Deep clone state
  const proposed = JSON.parse(JSON.stringify(state));
  const { resourceId, action, role, member, replaceWithRole } = mutation;
  const pol = proposed.allowPolicies[resourceId] || { version: 3, etag: 'sim=', bindings: [] };
  proposed.allowPolicies[resourceId] = pol;

  if (action === 'REMOVE' || action === 'REPLACE') {
    for (const b of pol.bindings) {
      if (b.role === role) {
        b.members = b.members.filter(m => m !== member);
      }
    }
    pol.bindings = pol.bindings.filter(b => b.members.length > 0);
  }
  if ((action === 'ADD' && role) || (action === 'REPLACE' && replaceWithRole)) {
    const newRole = action === 'REPLACE' ? replaceWithRole : role;
    const existing = pol.bindings.find(b => b.role === newRole && !b.condition);
    if (existing) {
      if (!existing.members.includes(member)) existing.members.push(member);
    } else {
      pol.bindings.push({ id: 'sim-bind', role: newRole, members: [member] });
    }
  }

  const results = state.historicalAccessLogs.map(entry => {
    const before = evaluateAccess(state, entry.principal, entry.permission, entry.resource, {});
    const after = evaluateAccess(proposed, entry.principal, entry.permission, entry.resource, {});
    let delta = 'UNCHANGED';
    if (before.allowed && !after.allowed) delta = 'REGRESSION';
    else if (!before.allowed && after.allowed) delta = 'NEW_GRANT';
    return {
      ...entry,
      beforeAllowed: before.allowed,
      afterAllowed: after.allowed,
      delta
    };
  });

  const regressions = results.filter(r => r.delta === 'REGRESSION');
  const newGrants = results.filter(r => r.delta === 'NEW_GRANT');
  return {
    mutation,
    totalEvaluated: results.length,
    regressionCount: regressions.length,
    newGrantCount: newGrants.length,
    safeToApply: regressions.length === 0,
    results
  };
}

// Compute Security Posture Score (0-100), Recommendations & Escalation Paths
export function analyzePosture(state) {
  let score = 100;
  const recommendations = [];
  const escalationPaths = [];
  const publicExposures = [];

  // 1. Check Org Policies
  const keyPol = state.orgPolicies['constraints/iam.disableServiceAccountKeyCreation']?.enforcedAt?.['organizations/901234567890']?.enforced;
  if (!keyPol) {
    score -= 10;
    recommendations.push({
      id: 'rec-org-keys',
      severity: 'HIGH',
      category: 'Org Policy',
      title: 'Enforce disableServiceAccountKeyCreation at Organization root',
      detail: 'Non-production projects can still mint persistent downloadable JSON keys.',
      actionType: 'ENFORCE_ORG_POLICY',
      payload: { constraintId: 'constraints/iam.disableServiceAccountKeyCreation', nodeId: 'organizations/901234567890' }
    });
  }
  const papPol = state.orgPolicies['constraints/storage.publicAccessPrevention']?.enforcedAt?.['organizations/901234567890']?.enforced;
  if (!papPol) {
    score -= 10;
    recommendations.push({
      id: 'rec-org-pap',
      severity: 'CRITICAL',
      category: 'Org Policy',
      title: 'Enforce Storage Public Access Prevention at Org level',
      detail: 'Buckets can currently be exposed to allUsers / allAuthenticatedUsers.',
      actionType: 'ENFORCE_ORG_POLICY',
      payload: { constraintId: 'constraints/storage.publicAccessPrevention', nodeId: 'organizations/901234567890' }
    });
  }
  const drsPol = state.orgPolicies['constraints/iam.allowedPolicyMemberDomains']?.enforcedAt?.['organizations/901234567890']?.enforced;
  if (!drsPol) {
    score -= 8;
    recommendations.push({
      id: 'rec-org-drs',
      severity: 'HIGH',
      category: 'Org Policy',
      title: 'Enable Domain Restricted Sharing (DRS)',
      detail: 'External accounts outside acme-global.internal can be granted project roles freely.',
      actionType: 'ENFORCE_ORG_POLICY',
      payload: { constraintId: 'constraints/iam.allowedPolicyMemberDomains', nodeId: 'organizations/901234567890' }
    });
  }

  // 2. Scan Allow Policies for Public Access, Basic Roles, Over-Privileged & Escalation Paths
  for (const [resId, policy] of Object.entries(state.allowPolicies)) {
    for (const b of policy.bindings) {
      for (const m of b.members) {
        if (m === 'allUsers' || m === 'allAuthenticatedUsers') {
          score -= 18;
          publicExposures.push({ resourceId: resId, member: m, role: b.role });
          recommendations.push({
            id: `rec-pub-${resId}-${b.role}`,
            severity: 'CRITICAL',
            category: 'Public Exposure',
            title: `Remove ${m} from ${resId}`,
            detail: `Public Internet principal holds ${b.role} on ${resId}.`,
            actionType: 'REMOVE_BINDING',
            payload: { resourceId: resId, role: b.role, member: m }
          });
        }
        if ((b.role === 'roles/editor' || b.role === 'roles/owner') && m.includes('sa-legacy-unused')) {
          score -= 12;
          recommendations.push({
            id: `rec-stale-${resId}-${m}`,
            severity: 'HIGH',
            category: 'Unused Permissions',
            title: `Remove unused ${b.role} from sa-legacy-unused`,
            detail: `Zero API activity recorded in 180+ days on ${resId}. Eliminates 38+ risky permissions.`,
            actionType: 'REMOVE_BINDING',
            payload: { resourceId: resId, role: b.role, member: m }
          });
        } else if (b.role === 'roles/editor' || b.role === 'roles/owner') {
          score -= 5;
          recommendations.push({
            id: `rec-basic-${resId}-${m}-${b.role}`,
            severity: 'MEDIUM',
            category: 'Least Privilege',
            title: `Replace basic role ${b.role} for ${shortPrincipal(m)}`,
            detail: `Basic roles on ${resId} grant excessive cross-service permissions. Consider predefined roles.`,
            actionType: 'NAVIGATE_IAM',
            payload: { resourceId: resId }
          });
        }
        if (b.role === 'roles/storage.admin' && resId === 'projects/prod-payments-core') {
          score -= 7;
          recommendations.push({
            id: `rec-downgrade-stor-${resId}-${m}`,
            severity: 'HIGH',
            category: 'IAM Recommender',
            title: `Downgrade ${shortPrincipal(m)} from storage.admin → storage.objectViewer`,
            detail: `Historical logs show 100% read-only usage (get/list) over last 90 days.`,
            actionType: 'REPLACE_BINDING',
            payload: { resourceId: resId, oldRole: b.role, newRole: 'roles/storage.objectViewer', member: m }
          });
        }
        if (b.role === 'roles/iam.serviceAccountTokenCreator' && m.startsWith('user:')) {
          score -= 14;
          escalationPaths.push({
            resourceId: resId,
            principal: m,
            vector: `${m} → ${b.role} → Mint token as higher-privileged SAs`,
            risk: 'CRITICAL'
          });
          recommendations.push({
            id: `rec-esc-${resId}-${m}`,
            severity: 'CRITICAL',
            category: 'Privilege Escalation',
            title: `Revoke ${b.role} from ${shortPrincipal(m)}`,
            detail: `Human user can impersonate service accounts on ${resId}. Flagged in Audit Log aud-1006.`,
            actionType: 'REMOVE_BINDING',
            payload: { resourceId: resId, role: b.role, member: m }
          });
        }
      }
    }
  }

  // 3. Scan Service Account User-Managed Keys
  const simMs = Date.parse(state.meta.simTime);
  for (const sa of state.serviceAccounts) {
    for (const k of sa.keys) {
      if (k.type === 'USER_MANAGED' && !k.disabled) {
        const ageDays = Math.floor((simMs - Date.parse(k.createdAt)) / 86400000);
        if (ageDays > 90) {
          score -= 6;
          recommendations.push({
            id: `rec-key-${sa.email}-${k.id}`,
            severity: 'HIGH',
            category: 'SA Key Hygiene',
            title: `Delete ${ageDays}-day-old key ${k.id} on ${sa.email.split('@')[0]}`,
            detail: 'Long-lived downloadable JSON keys pose severe exfiltration risk. Adopt Workload Identity Federation.',
            actionType: 'DELETE_KEY',
            payload: { email: sa.email, keyId: k.id }
          });
        }
      }
    }
  }

  score = Math.max(0, Math.min(100, score));
  const grade = score >= 90 ? 'A' : score >= 78 ? 'B' : score >= 62 ? 'C' : score >= 45 ? 'D' : 'F';

  return {
    score,
    grade,
    recommendations: recommendations.sort((a, b) => sevRank(b.severity) - sevRank(a.severity)),
    escalationPaths,
    publicExposures,
    blastRadiusCount: publicExposures.length + escalationPaths.length
  };
}

function sevRank(s) {
  return s === 'CRITICAL' ? 4 : s === 'HIGH' ? 3 : s === 'MEDIUM' ? 2 : 1;
}

export function shortPrincipal(p) {
  return p.replace(/^(user|group|serviceAccount|domain):/, '').replace('.iam.gserviceaccount.com', '');
}

// Policy Analyzer query helper
export function queryPolicyAnalyzer(state, { query = '', roleFilter = '', permissionFilter = '', externalOnly = false, basicOnly = false }) {
  const rows = [];
  const q = query.trim().toLowerCase();
  for (const [resId, policy] of Object.entries(state.allowPolicies)) {
    const res = getResource(state, resId);
    for (const b of policy.bindings) {
      const role = getRole(state, b.role);
      if (!role) continue;
      if (roleFilter && b.role !== roleFilter) continue;
      if (basicOnly && role.type !== 'BASIC') continue;
      if (permissionFilter && !role.permissions.includes(permissionFilter)) continue;

      for (const m of b.members) {
        const isExt = m === 'allUsers' || m === 'allAuthenticatedUsers' ||
          ((m.startsWith('user:') || m.startsWith('group:')) && !m.endsWith(`@${state.meta.orgDomain}`));
        if (externalOnly && !isExt) continue;
        if (q) {
          const hay = `${resId} ${res?.displayName || ''} ${b.role} ${m} ${b.condition?.expression || ''}`.toLowerCase();
          if (!hay.includes(q)) continue;
        }
        rows.push({
          resourceId: resId,
          resourceName: res?.displayName || resId,
          resourceType: res?.type || 'resource',
          member: m,
          role: b.role,
          roleType: role.type,
          roleRisk: role.risk,
          condition: b.condition || null,
          external: isExt,
          permCount: role.permissions.length
        });
      }
    }
  }
  return rows;
}

// Code Generators: gcloud CLI & Terraform HCL snippets
export function generateGcloudBindingCmd(resourceId, member, role, condition = null, action = 'add') {
  const verb = action === 'remove' ? 'remove-iam-policy-binding' : 'add-iam-policy-binding';
  let scope = `projects ${verb}`;
  let target = resourceId.replace(/^projects\//, '');
  if (resourceId.startsWith('organizations/')) {
    scope = `organizations ${verb}`;
    target = resourceId.replace(/^organizations\//, '');
  } else if (resourceId.startsWith('folders/')) {
    scope = `resource-manager folders ${verb}`;
    target = resourceId.replace(/^folders\//, '');
  } else if (resourceId.startsWith('buckets/')) {
    return `gcloud storage buckets ${verb} gs://${resourceId.replace('buckets/', '')} \\\n  --member="${member}" \\\n  --role="${role}"`;
  }
  let cmd = `gcloud ${scope} ${target} \\\n  --member="${member}" \\\n  --role="${role}"`;
  if (condition?.expression) {
    cmd += ` \\\n  --condition="title=${condition.title || 'custom-cond'},expression=${condition.expression.replace(/"/g, '\\"')}"`;
  }
  return cmd;
}

export function generateTerraformBindingHcl(resourceId, member, role, condition = null) {
  const cleanName = `${resourceId.split('/').pop()}_${role.split('/').pop()}`.replace(/[^a-zA-Z0-9_]/g, '_');
  let resType = 'google_project_iam_member';
  let attr = `project = "${resourceId.replace(/^projects\//, '')}"`;
  if (resourceId.startsWith('organizations/')) {
    resType = 'google_organization_iam_member';
    attr = `org_id  = "${resourceId.replace(/^organizations\//, '')}"`;
  } else if (resourceId.startsWith('folders/')) {
    resType = 'google_folder_iam_member';
    attr = `folder  = "${resourceId}"`;
  } else if (resourceId.startsWith('buckets/')) {
    resType = 'google_storage_bucket_iam_member';
    attr = `bucket  = "${resourceId.replace(/^buckets\//, '')}"`;
  } else if (resourceId.startsWith('secrets/')) {
    resType = 'google_secret_manager_secret_iam_member';
    attr = `secret_id = "${resourceId.replace(/^secrets\//, '')}"`;
  }
  let hcl = `resource "${resType}" "${cleanName}" {\n  ${attr}\n  role    = "${role}"\n  member  = "${member}"\n`;
  if (condition?.expression) {
    hcl += `\n  condition {\n    title       = "${condition.title || 'conditional_access'}"\n    description = "${condition.description || 'Managed by IAM Simulator'}"\n    expression  = "${condition.expression.replace(/"/g, '\\"')}"\n  }\n`;
  }
  hcl += `}`;
  return hcl;
}

// --- VPC Service Controls Evaluation ---
export function evaluateVpcSc(state, { principal, effectiveIdentities, ancestorIds, targetService, originIp = '10.20.1.10', sourceProject = '', deviceTrusted = false }) {
  const perimeters = state.vpcPerimeters || [];
  const targetPerim = perimeters.find(p => p.projects.some(pid => ancestorIds.has(pid)));
  if (!targetPerim) {
    return { verdict: 'ALLOW', perimeterId: null, message: 'Target project is outside any VPC-SC service perimeter.' };
  }
  if (!targetPerim.restrictedServices.includes(targetService)) {
    return { verdict: 'ALLOW', perimeterId: targetPerim.id, message: `Service ${targetService} is not restricted inside ${targetPerim.id}.` };
  }

  // Same-perimeter call allowed
  if (sourceProject && targetPerim.projects.includes(sourceProject)) {
    return { verdict: 'ALLOW', perimeterId: targetPerim.id, message: `Intra-perimeter call allowed within ${targetPerim.id} (from ${sourceProject}).` };
  }

  // Access Levels check (Access Context Manager)
  const accessLevels = state.accessLevels || [];
  for (const alId of (targetPerim.accessLevels || [])) {
    const al = accessLevels.find(a => a.id === alId);
    if (!al) continue;
    const ipOk = !al.ipPrefixes?.length || al.ipPrefixes.some(pref => originIp.startsWith(pref));
    const devOk = !al.requireDeviceTrusted || deviceTrusted;
    if (ipOk && devOk) {
      return { verdict: 'ALLOW', perimeterId: targetPerim.id, message: `Satisfied Access Level "${al.id}" (origin.ip=${originIp}${deviceTrusted ? ', managed device' : ''}) for ${targetPerim.id}.` };
    }
  }

  // Ingress Policies check
  for (const rule of (targetPerim.ingressPolicies || [])) {
    const idOk = rule.fromIdentity === 'allIdentities' ||
      effectiveIdentities?.has(normalizePrincipal(rule.fromIdentity)) ||
      normalizePrincipal(rule.fromIdentity) === normalizePrincipal(principal);
    const projOk = !rule.fromProject || rule.fromProject === '*' || rule.fromProject === sourceProject;
    const svcOk = !rule.services?.length || rule.services.includes('*') || rule.services.includes(targetService);
    if (idOk && projOk && svcOk) {
      return { verdict: 'ALLOW', perimeterId: targetPerim.id, message: `Allowed by Ingress Rule "${rule.title || rule.id}" on ${targetPerim.id}.` };
    }
  }

  const uid = `vpc-${Math.abs(hashStr(targetPerim.id + principal + targetService)).toString(16).slice(0, 8)}`;
  const msg = `Request to ${targetService} violates VPC-SC perimeter "${targetPerim.id}" (source=${sourceProject || 'external'}, ip=${originIp}).`;
  if (targetPerim.enforceMode === 'DRY_RUN') {
    return {
      verdict: 'DRY_RUN_DENY',
      perimeterId: targetPerim.id,
      uid,
      requiredAccessLevels: targetPerim.accessLevels || [],
      message: `[DRY_RUN WOULD DENY] ${msg}`
    };
  }
  return {
    verdict: 'BLOCKED',
    perimeterId: targetPerim.id,
    uid,
    requiredAccessLevels: targetPerim.accessLevels || [],
    message: msg
  };
}

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h;
}

// --- Principal Access Boundary (PAB v3) Evaluation ---
export function evaluatePab(state, effectiveIdentities, ancestorIds) {
  const policies = state.pabPolicies || [];
  const matchedPolicies = [];
  for (const pol of policies) {
    if (!pol.enabled) continue;
    const applies = (pol.principalBindings || []).some(pb => effectiveIdentities.has(normalizePrincipal(pb)));
    if (!applies) continue;
    matchedPolicies.push(pol.id);
    const inAllowed = (pol.allowedResources || []).some(ar => ancestorIds.has(ar));
    if (!inAllowed) {
      return {
        allowed: false,
        policyId: pol.id,
        matchedPolicies,
        message: `Hard ceiling enforced by PAB "${pol.id}": identity may only access [${pol.allowedResources.join(', ')}].`
      };
    }
  }
  return {
    allowed: true,
    policyId: null,
    matchedPolicies,
    message: matchedPolicies.length
      ? `Target resource lies within active PAB ceiling(s): ${matchedPolicies.join(', ')}.`
      : 'No active PAB ceiling binds this principal.'
  };
}

// --- Workforce Identity Federation SAML Assertion Evaluator (safe parser) ---
export function evaluateWorkforceAssertion(provider, assertion) {
  const expr = (provider?.attributeCondition || '').trim();
  if (!expr) {
    return {
      allowed: true,
      mappedSubject: assertion.subject,
      mappedGroups: assertion.attributes?.groups || [],
      clauses: ['No attributeCondition configured (accepts all IdP assertions!)']
    };
  }
  const attrs = assertion.attributes || {};
  const clauses = [];

  function evalAtom(raw) {
    let a = raw.trim();
    while (a.startsWith('(') && a.endsWith(')')) a = a.slice(1, -1).trim();
    const m = a.match(/^assertion\.attributes\.([a-zA-Z0-9_]+)\s*(==|!=)\s*['"]([^'"]*)['"]$/);
    if (m) {
      const actual = String(attrs[m[1]] ?? '');
      const res = m[2] === '==' ? actual === m[3] : actual !== m[3];
      clauses.push(`${m[1]} ("${actual}") ${m[2]} "${m[3]}" -> ${res ? 'TRUE' : 'FALSE'}`);
      return res;
    }
    clauses.push(`Unsupported assertion clause "${a}" -> FALSE`);
    return false;
  }

  function splitOp(s, op) {
    const out = [];
    let d = 0, q = null, st = 0;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if ((ch === '"' || ch === "'") && s[i - 1] !== '\\') q = q === ch ? null : (q || ch);
      else if (!q) {
        if (ch === '(') d++;
        else if (ch === ')') d--;
        else if (d === 0 && s.slice(i, i + op.length) === op) {
          out.push(s.slice(st, i));
          i += op.length - 1;
          st = i + 1;
        }
      }
    }
    out.push(s.slice(st));
    return out;
  }

  function evalOr(s) {
    let t = s.trim();
    while (t.startsWith('(') && t.endsWith(')')) t = t.slice(1, -1).trim();
    const parts = splitOp(t, '||');
    if (parts.length > 1) return parts.some(p => evalAnd(p));
    return evalAnd(t);
  }
  function evalAnd(s) {
    let t = s.trim();
    while (t.startsWith('(') && t.endsWith(')')) t = t.slice(1, -1).trim();
    const parts = splitOp(t, '&&');
    if (parts.length > 1) return parts.every(p => evalOr(p));
    return evalAtom(t);
  }

  const allowed = evalOr(expr);
  return {
    allowed,
    mappedSubject: assertion.subject,
    mappedGroups: attrs.groups || [],
    clauses
  };
}
