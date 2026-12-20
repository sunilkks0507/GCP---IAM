// Pure View Renderers for all 9 GCP IAM Console modules + SVG Topology Graph
import * as engine from './engine.js';
import { TICKETS } from './seed.js';

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function sevChip(sev) {
  const s = (sev || '').toUpperCase();
  const cls =
    s === 'CRITICAL' || s === 'P1' || s === 'ERROR' ? 'chip-red' :
    s === 'HIGH' || s === 'P2' || s === 'WARNING' ? 'chip-amber' :
    s === 'MEDIUM' || s === 'P3' || s === 'NOTICE' ? 'chip-blue' :
    s === 'LOW' || s === 'GA' || s === 'INFO' || s === 'APPROVED' ? 'chip-green' :
    'chip-neutral';
  return `<span class="chip ${cls}">${esc(sev)}</span>`;
}

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview & Shift', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { id: 'iam', label: 'IAM & Deny Policies', icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
  { id: 'serviceAccounts', label: 'Service Accounts & WIF', icon: 'M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 11a4 4 0 100-8 4 4 0 000 8zM20 8v6M23 11h-6' },
  { id: 'roles', label: 'Roles & Custom Studio', icon: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z' },
  { id: 'orgPolicies', label: 'Organization Policies', icon: 'M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1' },
  { id: 'zeroTrust', label: 'Zero-Trust & VPC-SC', icon: 'M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z' },
  { id: 'troubleshooter', label: 'Troubleshooter & Sim', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z' },
  { id: 'analyzer', label: 'Policy Analyzer', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
  { id: 'pam', label: 'Privileged Access (PAM)', icon: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z' },
  { id: 'logs', label: 'Cloud Audit Logs', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' }
];

export function renderActiveTicketBanner(state, ui) {
  if (!ui.activeTicketId) return '';
  const t = TICKETS.find(x => x.id === ui.activeTicketId);
  if (!t) return '';
  const solved = state.meta.completedTickets.includes(t.id);
  return `
    <div class="active-ticket-banner">
      <div style="min-width:0;flex:1">
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
          ${sevChip(t.severity)}
          <strong>${esc(t.id)}: ${esc(t.title)}</strong>
          ${solved ? '<span class="chip chip-green">✓ RESOLVED</span>' : `<span class="chip chip-blue">+${t.xp} XP</span>`}
        </div>
        <div style="font-size:12px;color:var(--fg-secondary);margin-top:3px">${esc(t.brief)}</div>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button class="btn btn-sm" data-action="show-ticket-hints" data-ticket="${t.id}">Hints</button>
        <button class="btn btn-sm btn-primary" data-action="verify-ticket" data-ticket="${t.id}">Verify Fix</button>
        <button class="btn btn-sm btn-ghost" data-action="dismiss-ticket" title="Dismiss banner">✕</button>
      </div>
    </div>
  `;
}

// --- Hierarchy Tree Renderer ---
export function renderHierarchyTree(state) {
  const org = state.resources.find(r => r.type === 'organization');
  const lines = [];
  function walk(node, depth) {
    const active = state.meta.selectedNodeId === node.id ? 'active' : '';
    const dotCls = node.type === 'organization' ? 'org' : node.type === 'folder' ? 'folder' : node.type === 'project' ? 'project' : 'res';
    const hasRisk = (state.allowPolicies[node.id]?.bindings || []).some(b =>
      b.members.includes('allUsers') || (b.role === 'roles/iam.serviceAccountTokenCreator' && b.members.some(m => m.startsWith('user:')))
    );
    lines.push(`
      <button class="tree-node ${active}" style="padding-left:${8 + depth * 12}px" data-action="select-node" data-node="${esc(node.id)}" title="${esc(node.id)}">
        <span class="tree-dot ${dotCls}"></span>
        <span style="overflow:hidden;text-overflow:ellipsis">${esc(node.displayName)}</span>
        ${hasRisk ? '<span style="color:var(--error);margin-left:auto;font-weight:700" title="Security finding">!</span>' : ''}
      </button>
    `);
    const children = engine.getChildren(state, node.id);
    // Keep concrete resources compact: show only when parent project is selected or in ancestry
    if (node.type !== 'project' || state.meta.selectedNodeId === node.id || children.some(c => c.id === state.meta.selectedNodeId)) {
      children.forEach(c => walk(c, depth + 1));
    }
  }
  if (org) walk(org, 0);
  return lines.join('');
}

// --- SVG Interactive Hierarchy & Escalation Topology ---
export function renderTopologySvg(state, posture) {
  const projects = state.resources.filter(r => r.type === 'project');
  const folders = state.resources.filter(r => r.type === 'folder');
  const riskNodes = new Set([
    ...posture.publicExposures.map(x => x.resourceId),
    ...posture.escalationPaths.map(x => x.resourceId)
  ]);

  const nodes = [];
  const edges = [];
  const orgX = 510, orgY = 36;
  nodes.push({ id: `organizations/${state.meta.orgId}`, label: 'acme-global.internal', sub: 'Organization', x: orgX, y: orgY, fill: 'var(--info-soft)', stroke: 'var(--primary)', w: 204 });

  // Place all projects evenly across the bottom row (zero overlap!)
  const projPositions = new Map();
  let slotIdx = 0;
  const totalProjs = Math.max(projects.length, 1);
  const projW = 176;
  const gap = 22;
  const totalSpan = totalProjs * projW + (totalProjs - 1) * gap;
  const startX = (1020 - totalSpan) / 2 + projW / 2;

  folders.forEach(f => {
    const fProjs = projects.filter(p => p.parent === f.id);
    const childXs = [];
    fProjs.forEach(p => {
      const px = startX + slotIdx * (projW + gap);
      slotIdx++;
      childXs.push(px);
      projPositions.set(p.id, px);
    });
    const fx = childXs.length ? childXs.reduce((a, b) => a + b, 0) / childXs.length : 510;
    const fy = 114;
    const denyCount = state.denyPolicies.filter(d => d.attachedTo === f.id).length;
    nodes.push({
      id: f.id,
      label: f.displayName,
      sub: denyCount ? `Folder · ${denyCount} Deny` : 'Folder',
      x: fx, y: fy,
      fill: 'var(--warning-soft)',
      stroke: 'var(--warning)',
      w: 160
    });
    edges.push({ x1: orgX, y1: orgY + 22, x2: fx, y2: fy - 22, alert: false });

    fProjs.forEach(p => {
      const px = projPositions.get(p.id);
      const py = 200;
      const projChildrenRisk = engine.getChildren(state, p.id).some(c => riskNodes.has(c.id));
      const isAlert = riskNodes.has(p.id) || projChildrenRisk;
      const bindingsCount = (state.allowPolicies[p.id]?.bindings || []).length;
      nodes.push({
        id: p.id,
        label: p.projectId,
        sub: isAlert ? 'RISK DETECTED' : `${bindingsCount} bindings`,
        x: px, y: py,
        fill: isAlert ? 'var(--error-soft)' : 'var(--success-soft)',
        stroke: isAlert ? 'var(--error)' : 'var(--success)',
        w: projW,
        alert: isAlert
      });
      edges.push({ x1: fx, y1: fy + 22, x2: px, y2: py - 22, alert: isAlert });
    });
  });

  // Add alert callout nodes for concrete exposed bucket / escalation
  const alertBadges = [];
  posture.publicExposures.forEach(e => {
    alertBadges.push({ text: `PUBLIC: ${e.resourceId.split('/').pop()} ← allUsers`, node: e.resourceId });
  });
  posture.escalationPaths.forEach(e => {
    alertBadges.push({ text: `ESCALATION: ${engine.shortPrincipal(e.principal)} → TokenCreator`, node: e.resourceId });
  });

  return `
    <div class="topology-wrap">
      <svg viewBox="0 0 1020 242" style="width:100%;min-width:740px;height:auto;display:block">
        ${edges.map(e => `
          <path d="M ${e.x1} ${e.y1} C ${e.x1} ${(e.y1 + e.y2) / 2}, ${e.x2} ${(e.y1 + e.y2) / 2}, ${e.x2} ${e.y2}"
            fill="none" stroke="${e.alert ? 'var(--error)' : 'var(--bd-strong)'}" stroke-width="${e.alert ? 2.2 : 1.5}" ${e.alert ? 'stroke-dasharray="5,3"' : ''} />
        `).join('')}
        ${nodes.map(n => `
          <g style="cursor:pointer" data-action="select-and-iam" data-node="${esc(n.id)}">
            <rect x="${n.x - n.w / 2}" y="${n.y - 22}" width="${n.w}" height="44" rx="7"
              fill="${n.fill}" stroke="${n.stroke}" stroke-width="${state.meta.selectedNodeId === n.id ? 2.8 : 1.4}" />
            <text x="${n.x}" y="${n.y - 2}" text-anchor="middle" font-size="12" font-weight="600" fill="var(--fg)">${esc(n.label)}</text>
            <text x="${n.x}" y="${n.y + 13}" text-anchor="middle" font-size="11" fill="${n.alert ? 'var(--error)' : 'var(--fg-muted)'}">${esc(n.sub)}</text>
          </g>
        `).join('')}
      </svg>
      ${alertBadges.length ? `
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;padding-top:8px;border-top:1px solid var(--bd)">
          ${alertBadges.map(b => `<button class="chip chip-red" style="border:none;cursor:pointer" data-action="select-and-iam" data-node="${esc(b.node)}">⚠ ${esc(b.text)}</button>`).join('')}
        </div>
      ` : `<div style="margin-top:6px;font-size:12px;color:var(--success);font-weight:600">✓ Zero public exposures or human impersonation escalation paths detected across hierarchy.</div>`}
    </div>
  `;
}

// --- 1. OVERVIEW & SHIFT QUEUE ---
export function renderOverview(state, ui, posture) {
  const solved = state.meta.completedTickets;
  const openPam = state.pam.grants.filter(g => g.status === 'PENDING_APPROVAL').length;
  const staleKeys = state.serviceAccounts.reduce((acc, sa) =>
    acc + sa.keys.filter(k => k.type === 'USER_MANAGED' && !k.disabled).length, 0);

  const filter = ui.ticketFilter || 'all';
  const list = TICKETS.filter(t => {
    const isSolved = solved.includes(t.id);
    if (filter === 'open') return !isSolved;
    if (filter === 'solved') return isSolved;
    return true;
  });

  return `
    <div class="page-header">
      <div>
        <h1>IAM Engineer Shift Console</h1>
        <p class="page-subtitle">Real-time simulation of <strong>${esc(state.meta.orgDomain)}</strong> (${esc(state.meta.orgId)}) — diagnose incidents, harden least privilege, and run gcloud commands against a live IAM policy engine.</p>
      </div>
      <div class="page-actions">
        <button class="btn" data-action="open-shell">Open Cloud Shell</button>
        <button class="btn btn-primary" data-action="nav" data-tab="troubleshooter">Launch Policy Troubleshooter</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi-card">
        <div class="kpi-label">Security Posture</div>
        <div class="kpi-value" style="color:${posture.score >= 80 ? 'var(--success)' : posture.score >= 55 ? 'var(--warning)' : 'var(--error)'}">${posture.score}<span style="font-size:16px;font-weight:600"> / 100</span></div>
        <div class="kpi-sub">Grade <strong>${posture.grade}</strong> · ${posture.recommendations.length} findings</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Shift Tickets Solved</div>
        <div class="kpi-value">${solved.length}<span style="font-size:16px;color:var(--fg-muted)"> / ${TICKETS.length}</span></div>
        <div class="kpi-sub">${state.meta.xp} XP earned</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Blast Radius Risks</div>
        <div class="kpi-value" style="color:${posture.blastRadiusCount ? 'var(--error)' : 'var(--success)'}">${posture.blastRadiusCount}</div>
        <div class="kpi-sub">${posture.publicExposures.length} public · ${posture.escalationPaths.length} escalation</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Static SA Keys</div>
        <div class="kpi-value" style="color:${staleKeys ? 'var(--warning)' : 'var(--success)'}">${staleKeys}</div>
        <div class="kpi-sub">${openPam} pending PAM request(s)</div>
      </div>
    </div>

    <div class="card" style="margin-bottom:16px">
      <div class="card-header">
        <h2 class="card-title">Resource Hierarchy &amp; Live Risk Topology</h2>
        <span style="font-size:12px;color:var(--fg-muted)">Click any node to inspect its Allow &amp; Deny policies</span>
      </div>
      <div class="card-body">
        ${renderTopologySvg(state, posture)}
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h2 class="card-title">On-Call IAM Ticket Queue (${list.length})</h2>
        <div style="display:flex;gap:6px">
          <button class="btn btn-sm ${filter === 'all' ? 'btn-primary' : ''}" data-action="ticket-filter" data-val="all">All (${TICKETS.length})</button>
          <button class="btn btn-sm ${filter === 'open' ? 'btn-primary' : ''}" data-action="ticket-filter" data-val="open">Open (${TICKETS.length - solved.length})</button>
          <button class="btn btn-sm ${filter === 'solved' ? 'btn-primary' : ''}" data-action="ticket-filter" data-val="solved">Solved (${solved.length})</button>
        </div>
      </div>
      <div class="card-body">
        <div class="ticket-grid">
          ${list.map(t => {
            const done = solved.includes(t.id);
            return `
              <article class="ticket-card ${done ? 'solved' : ''}">
                <div class="ticket-meta">
                  <div style="display:flex;gap:5px;align-items:center">
                    ${sevChip(t.severity)}
                    <span class="mono" style="font-size:11.5px;font-weight:700">${esc(t.id)}</span>
                    <span class="chip chip-neutral">${esc(t.category)}</span>
                  </div>
                  <span style="font-size:11.5px;font-weight:700;color:var(--primary)">${done ? '✓ DONE' : `+${t.xp} XP`}</span>
                </div>
                <h3 class="ticket-title">${esc(t.title)}</h3>
                <p class="ticket-brief">${esc(t.brief)}</p>
                <div class="ticket-footer">
                  <button class="btn btn-sm" data-action="start-ticket" data-ticket="${t.id}">Open Workspace</button>
                  <div style="display:flex;gap:5px">
                    <button class="btn btn-sm btn-ghost" data-action="show-ticket-hints" data-ticket="${t.id}">Hints</button>
                    <button class="btn btn-sm ${done ? 'btn-success' : 'btn-primary'}" data-action="verify-ticket" data-ticket="${t.id}">${done ? 'Re-verify' : 'Verify Fix'}</button>
                  </div>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      </div>
    </div>
  `;
}

// --- 2. IAM ALLOW & DENY POLICIES ---
export function renderIamView(state, ui) {
  const nodeId = state.meta.selectedNodeId;
  const node = engine.getResource(state, nodeId);
  const ancestors = engine.getAncestors(state, nodeId);
  const subTab = ui.iamSubTab || 'allow';
  const showInherited = ui.showInherited !== false;
  const filterQ = (ui.iamFilter || '').toLowerCase();

  // Gather Allow rows
  const rows = [];
  const relevantNodes = showInherited ? ancestors : [node];
  for (const n of relevantNodes) {
    const pol = state.allowPolicies[n.id];
    if (!pol) continue;
    for (const b of pol.bindings) {
      const roleObj = engine.getRole(state, b.role);
      for (const m of b.members) {
        if (filterQ && !`${m} ${b.role} ${b.condition?.expression || ''} ${n.displayName}`.toLowerCase().includes(filterQ)) continue;
        rows.push({
          nodeId: n.id,
          nodeName: n.displayName,
          inherited: n.id !== nodeId,
          role: b.role,
          roleObj,
          member: m,
          condition: b.condition || null
        });
      }
    }
  }

  // Gather Deny policies relevant to hierarchy
  const ancestorSet = new Set(ancestors.map(a => a.id));
  const denyList = state.denyPolicies.filter(d => ancestorSet.has(d.attachedTo));
  const curPolicy = state.allowPolicies[nodeId] || { version: 3, etag: 'BwYnew=', bindings: [] };
  const tfSnippets = curPolicy.bindings.flatMap(b => b.members.map(m => engine.generateTerraformBindingHcl(nodeId, m, b.role, b.condition))).join('\n\n') || '# No direct bindings on this node.';

  return `
    <div class="page-header">
      <div>
        <h1>IAM — ${esc(node?.displayName || nodeId)}</h1>
        <p class="page-subtitle"><span class="mono">${esc(nodeId)}</span> · Manage Allow policies (v3), IAM Conditions (CEL), and Deny policies (v2).</p>
      </div>
      <div class="page-actions">
        <button class="btn" data-action="open-deny-modal" data-node="${esc(nodeId)}">+ New Deny Policy</button>
        <button class="btn btn-primary" data-action="open-grant-modal" data-node="${esc(nodeId)}">+ Grant Access</button>
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn ${subTab === 'allow' ? 'active' : ''}" data-action="iam-subtab" data-val="allow">Allow Policy (${rows.length})</button>
      <button class="tab-btn ${subTab === 'deny' ? 'active' : ''}" data-action="iam-subtab" data-val="deny">Deny Policies v2 (${denyList.length})</button>
      <button class="tab-btn ${subTab === 'json' ? 'active' : ''}" data-action="iam-subtab" data-val="json">Policy JSON &amp; Terraform</button>
    </div>

    ${subTab === 'allow' ? `
      <div class="card">
        <div class="toolbar">
          <input class="input" style="max-width:290px" id="iam-filter-input" placeholder="Filter by principal, role, or condition..." value="${esc(ui.iamFilter || '')}" />
          <label class="switch-row">
            <input type="checkbox" id="toggle-inherited" ${showInherited ? 'checked' : ''} />
            Include inherited grants (Org → Folder → Project)
          </label>
          <span style="margin-left:auto;font-size:11.5px;color:var(--fg-muted)" class="mono">etag: ${esc(curPolicy.etag)}</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Principal</th>
                <th>Role</th>
                <th>Scope / Inheritance</th>
                <th>IAM Condition (CEL)</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              ${rows.length ? rows.map(r => {
                const isPublic = r.member === 'allUsers' || r.member === 'allAuthenticatedUsers';
                const isBasic = r.roleObj?.type === 'BASIC';
                return `
                  <tr>
                    <td>
                      <div class="mono" style="font-size:12px;font-weight:600;color:${isPublic ? 'var(--error)' : 'var(--fg)'}">${esc(r.member)}</div>
                      ${isPublic ? '<span class="chip chip-red" style="margin-top:3px">PUBLIC EXPOSURE</span>' : ''}
                    </td>
                    <td>
                      <div style="font-weight:600">${esc(r.roleObj?.title || r.role)}</div>
                      <div class="mono" style="font-size:11px;color:var(--fg-muted)">${esc(r.role)}</div>
                      <div style="margin-top:3px;display:flex;gap:4px">
                        ${isBasic ? '<span class="chip chip-red">BASIC</span>' : r.roleObj?.type === 'CUSTOM' ? '<span class="chip chip-blue">CUSTOM</span>' : '<span class="chip chip-neutral">PREDEFINED</span>'}
                        ${r.roleObj ? sevChip(r.roleObj.risk) : ''}
                      </div>
                    </td>
                    <td>
                      ${r.inherited
                        ? `<button class="chip chip-amber" style="border:none;cursor:pointer" data-action="select-node" data-node="${esc(r.nodeId)}" title="Jump to parent policy">Inherited: ${esc(r.nodeName)}</button>`
                        : `<span class="chip chip-green">Direct</span>`}
                    </td>
                    <td style="max-width:250px">
                      ${r.condition
                        ? `<div class="chip chip-blue" style="margin-bottom:3px">${esc(r.condition.title || 'Condition')}</div><div class="mono" style="font-size:11px;color:var(--fg-secondary);word-break:break-word">${esc(r.condition.expression)}</div>`
                        : '<span style="color:var(--fg-muted);font-size:12px">Always allow</span>'}
                    </td>
                    <td style="white-space:nowrap">
                      <button class="btn btn-sm btn-ghost" data-action="prefill-troubleshoot" data-member="${esc(r.member)}" data-node="${esc(nodeId)}" data-role="${esc(r.role)}">Test</button>
                      <button class="btn btn-sm btn-ghost" data-action="show-snippet" data-node="${esc(r.nodeId)}" data-member="${esc(r.member)}" data-role="${esc(r.role)}" data-cond="${esc(r.condition?.expression || '')}">CLI/TF</button>
                      ${!r.inherited
                        ? `<button class="btn btn-sm btn-danger" data-action="remove-binding" data-node="${esc(r.nodeId)}" data-role="${esc(r.role)}" data-member="${esc(r.member)}" data-cond="${esc(r.condition?.expression || '')}">Remove</button>`
                        : `<span style="font-size:11px;color:var(--fg-muted)">Edit at parent</span>`}
                    </td>
                  </tr>
                `;
              }).join('') : `<tr><td colspan="5" style="text-align:center;color:var(--fg-muted);padding:24px">No IAM bindings match this filter.</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    ` : subTab === 'deny' ? `
      <div class="alert alert-info"><strong>Evaluation rule:</strong> IAM Deny policies (v2) are evaluated <em>before</em> Allow policies. If a principal and permission match a Deny rule (and aren't in exceptionPrincipals / exceptionPermissions), access is ALWAYS denied.</div>
      ${denyList.length ? denyList.map(dp => `
        <div class="card" style="margin-bottom:12px">
          <div class="card-header">
            <div>
              <h3 class="card-title">${esc(dp.displayName)} <span class="mono" style="font-size:11.5px;color:var(--fg-muted)">(${esc(dp.id)})</span></h3>
              <div style="font-size:12px;color:var(--fg-muted)">Attached to <span class="mono">${esc(dp.attachedTo)}</span> · etag: ${esc(dp.etag)}</div>
            </div>
            <div style="display:flex;gap:6px">
              <button class="btn btn-sm" data-action="edit-deny-modal" data-deny="${esc(dp.id)}">Edit Rule</button>
              <button class="btn btn-sm btn-danger" data-action="delete-deny" data-deny="${esc(dp.id)}">Delete</button>
            </div>
          </div>
          <div class="card-body">
            ${dp.rules.map(rule => `
              <div style="padding:10px;border:1px solid var(--bd);border-radius:6px;background:var(--bg-elevated)">
                <div style="font-weight:600;margin-bottom:6px">${esc(rule.description)}</div>
                <div class="form-grid" style="font-size:12px">
                  <div><strong>Denied Principals:</strong><div class="mono">${rule.deniedPrincipals.map(esc).join('<br>')}</div></div>
                  <div><strong>Exception Principals:</strong><div class="mono" style="color:var(--success)">${rule.exceptionPrincipals?.length ? rule.exceptionPrincipals.map(esc).join('<br>') : 'None'}</div></div>
                  <div><strong>Denied Permissions:</strong><div class="mono" style="color:var(--error)">${rule.deniedPermissions.map(esc).join('<br>')}</div></div>
                  <div><strong>Exception Permissions:</strong><div class="mono">${rule.exceptionPermissions?.length ? rule.exceptionPermissions.map(esc).join('<br>') : 'None'}</div></div>
                </div>
                ${rule.denialCondition ? `<div style="margin-top:6px;font-size:11.5px"><strong>Denial Condition:</strong> <span class="mono">${esc(rule.denialCondition)}</span></div>` : ''}
              </div>
            `).join('')}
          </div>
        </div>
      `).join('') : `<div class="card"><div class="card-body" style="text-align:center;color:var(--fg-muted)">No Deny policies affect ${esc(nodeId)}.</div></div>`}
    ` : `
      <div class="two-col">
        <div class="card">
          <div class="card-header"><h3 class="card-title">Allow Policy JSON (v3)</h3><button class="btn btn-sm" data-action="copy-text" data-copy="${esc(JSON.stringify(curPolicy, null, 2))}">Copy JSON</button></div>
          <div class="card-body"><pre class="code-block">${esc(JSON.stringify(curPolicy, null, 2))}</pre></div>
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Terraform HCL Equivalent</h3><button class="btn btn-sm" data-action="copy-text" data-copy="${esc(tfSnippets)}">Copy HCL</button></div>
          <div class="card-body"><pre class="code-block">${esc(tfSnippets)}</pre></div>
        </div>
      </div>
    `}
  `;
}

// --- 3. SERVICE ACCOUNTS & WIF ---
export function renderServiceAccountsView(state, ui) {
  const sub = ui.saSubTab || 'accounts';
  const simMs = Date.parse(state.meta.simTime);
  const keyPol = engine.getEffectiveOrgPolicy(state, 'constraints/iam.disableServiceAccountKeyCreation', `projects/${state.meta.currentProjectId}`);

  return `
    <div class="page-header">
      <div>
        <h1>Service Accounts &amp; Workload Identity</h1>
        <p class="page-subtitle">Manage non-human identities, rotate/eliminate persistent keys, and federate CI/CD workloads without secrets.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" data-action="open-create-sa-modal">+ Create Service Account</button>
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn ${sub === 'accounts' ? 'active' : ''}" data-action="sa-subtab" data-val="accounts">Service Accounts (${state.serviceAccounts.length})</button>
      <button class="tab-btn ${sub === 'wif' ? 'active' : ''}" data-action="sa-subtab" data-val="wif">Workload Identity (${state.wifPools.length})</button>
      <button class="tab-btn ${sub === 'workforce' ? 'active' : ''}" data-action="sa-subtab" data-val="workforce">Workforce Federation — Okta (${(state.workforcePools || []).length})</button>
    </div>

    ${sub === 'accounts' ? `
      <div class="alert ${keyPol?.enforced ? 'alert-success' : 'alert-warn'}">
        Org Policy <code>constraints/iam.disableServiceAccountKeyCreation</code> for <strong>${esc(state.meta.currentProjectId)}</strong>:
        <strong>${keyPol?.enforced ? `ENFORCED (via ${esc(keyPol.source)})` : 'NOT ENFORCED — static keys allowed!'}</strong>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px">
        ${state.serviceAccounts.map(sa => {
          const boundRoles = [];
          for (const [resId, pol] of Object.entries(state.allowPolicies)) {
            for (const b of pol.bindings) {
              if (b.members.includes(`serviceAccount:${sa.email}`)) boundRoles.push(`${b.role} @ ${resId.split('/').pop()}`);
            }
          }
          const hasUserKey = sa.keys.some(k => k.type === 'USER_MANAGED' && !k.disabled);
          return `
            <div class="card">
              <div class="card-header">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                    <h3 class="card-title">${esc(sa.displayName)}</h3>
                    ${sa.disabled ? '<span class="chip chip-neutral">DISABLED</span>' : '<span class="chip chip-green">ACTIVE</span>'}
                    ${hasUserKey ? '<span class="chip chip-red">STATIC KEY RISK</span>' : '<span class="chip chip-green">KEYLESS</span>'}
                  </div>
                  <div class="mono" style="font-size:11.5px;color:var(--fg-muted);margin-top:2px">${esc(sa.email)} · Last used: ${esc(sa.lastUsed)}</div>
                  <div style="font-size:12px;color:var(--fg-secondary);margin-top:3px">${esc(sa.description)}</div>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap">
                  <button class="btn btn-sm" data-action="create-sa-key" data-email="${esc(sa.email)}">+ Create Key</button>
                  <button class="btn btn-sm" data-action="toggle-sa-disable" data-email="${esc(sa.email)}">${sa.disabled ? 'Enable' : 'Disable'}</button>
                </div>
              </div>
              <div class="card-body">
                <div style="font-size:12px;margin-bottom:10px">
                  <strong>Bound Roles:</strong> ${boundRoles.length ? boundRoles.map(r => `<span class="chip chip-blue" style="margin:2px">${esc(r)}</span>`).join('') : '<span style="color:var(--fg-muted)">No direct bindings</span>'}
                </div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead><tr><th>Key ID</th><th>Type</th><th>Age</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>
                      ${sa.keys.length ? sa.keys.map(k => {
                        const ageDays = Math.floor((simMs - Date.parse(k.createdAt)) / 86400000);
                        const stale = k.type === 'USER_MANAGED' && ageDays > 90;
                        return `
                          <tr>
                            <td class="mono">${esc(k.id)}</td>
                            <td>${k.type === 'USER_MANAGED' ? '<span class="chip chip-amber">USER_MANAGED</span>' : '<span class="chip chip-neutral">SYSTEM_MANAGED</span>'}</td>
                            <td style="color:${stale ? 'var(--error)' : 'inherit'};font-weight:${stale ? 700 : 400}">${ageDays}d ${stale ? '⚠ >90d' : ''}</td>
                            <td>${k.disabled ? '<span class="chip chip-neutral">Disabled</span>' : '<span class="chip chip-green">Active</span>'}</td>
                            <td>
                              ${k.type === 'USER_MANAGED' ? `
                                <button class="btn btn-sm" data-action="toggle-key-disable" data-email="${esc(sa.email)}" data-key="${esc(k.id)}">${k.disabled ? 'Enable' : 'Disable'}</button>
                                <button class="btn btn-sm btn-danger" data-action="delete-sa-key" data-email="${esc(sa.email)}" data-key="${esc(k.id)}">Delete</button>
                              ` : '<span style="color:var(--fg-muted);font-size:11.5px">Google-rotated</span>'}
                            </td>
                          </tr>
                        `;
                      }).join('') : `<tr><td colspan="5" style="color:var(--fg-muted);text-align:center">No keys — keyless best practice!</td></tr>`}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    ` : sub === 'wif' ? `
      <div class="alert alert-info">Workload Identity Federation replaces downloadable JSON keys with short-lived OIDC / AWS token exchanges using IAM <code>principalSet://</code> bindings.</div>
      ${state.wifPools.map(pool => `
        <div class="card" style="margin-bottom:12px">
          <div class="card-header">
            <div>
              <h3 class="card-title">${esc(pool.displayName)} <span class="mono" style="font-size:11.5px;color:var(--fg-muted)">(${esc(pool.id)})</span></h3>
              <div style="font-size:12px;color:var(--fg-muted)">Project: ${esc(pool.projectId)} (#${esc(pool.projectNumber)}) · ${esc(pool.description)}</div>
            </div>
            <button class="btn btn-sm btn-primary" data-action="bind-wif-quick" data-pool="${esc(pool.id)}" data-project="${esc(pool.projectId)}" data-projnum="${esc(pool.projectNumber)}">Bind Repo / Role (WIF User)</button>
          </div>
          <div class="card-body">
            ${pool.providers.map(pr => `
              <div style="padding:10px;border:1px solid var(--bd);border-radius:6px;background:var(--bg-elevated)">
                <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap">
                  <span class="chip chip-blue">${esc(pr.type)}</span>
                  <strong>${esc(pr.id)}</strong>
                  <span class="mono" style="font-size:11.5px;color:var(--fg-muted)">${esc(pr.issuerUri || `AWS Account ${pr.accountId}`)}</span>
                </div>
                <div style="font-size:12px;margin-bottom:4px"><strong>Attribute Condition:</strong> <code style="color:var(--primary)">${esc(pr.attributeCondition)}</code></div>
                <div style="font-size:12px;overflow-wrap:anywhere"><strong>PrincipalSet Template:</strong> <code class="mono" style="font-size:11px">principalSet://iam.googleapis.com/projects/${esc(pool.projectNumber)}/locations/global/workloadIdentityPools/${esc(pool.id)}/attribute.repository/acme/checkout-api</code></div>
              </div>
            `).join('')}
          </div>
        </div>
      `).join('')}
    ` : `
      <div class="alert alert-info">Workforce Identity Federation connects human identities from external IdPs (Okta / Entra ID / Ping via SAML 2.0 or OIDC) directly into Google Cloud IAM without creating Google Workspace accounts.</div>
      ${(state.workforcePools || []).map(pool => {
        const prov = pool.providers[0];
        const testResults = (pool.sampleAssertions || []).map(a => ({
          ...a,
          eval: engine.evaluateWorkforceAssertion(prov, a)
        }));
        const hasMfaCheck = (prov.attributeCondition || '').includes('mfa_verified');
        return `
          <div class="card" style="margin-bottom:14px">
            <div class="card-header">
              <div>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
                  <h3 class="card-title">${esc(pool.displayName)}</h3>
                  <span class="mono chip chip-neutral">${esc(pool.id)}</span>
                  ${hasMfaCheck ? '<span class="chip chip-green">MFA ENFORCED</span>' : '<span class="chip chip-red">MFA NOT ENFORCED</span>'}
                </div>
                <div style="font-size:12px;color:var(--fg-muted)">Scope: <span class="mono">${esc(pool.parent)}</span> · ${esc(pool.description)}</div>
              </div>
              <div style="display:flex;gap:6px;flex-wrap:wrap">
                <button class="btn btn-sm" data-action="edit-workforce-cond" data-pool="${esc(pool.id)}" data-provider="${esc(prov.id)}">Edit Condition</button>
                <button class="btn btn-sm btn-primary" data-action="bind-workforce-quick" data-pool="${esc(pool.id)}">Grant FinOps BQ Access</button>
              </div>
            </div>
            <div class="card-body">
              <div style="padding:10px;border:1px solid var(--bd);border-radius:6px;background:var(--bg-elevated);margin-bottom:12px">
                <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap">
                  <span class="chip chip-blue">SAML 2.0</span>
                  <strong>${esc(prov.displayName)}</strong>
                  <span class="mono" style="font-size:11px;color:var(--fg-muted)">${esc(prov.idpEntityId)}</span>
                </div>
                <div style="font-size:12px;margin-bottom:6px"><strong>Attribute Condition:</strong> <code style="color:var(--primary)">${esc(prov.attributeCondition || '(empty — accepts all logins!)')}</code></div>
                <div style="font-size:11.5px;color:var(--fg-secondary);overflow-wrap:anywhere"><strong>Group PrincipalSet:</strong> <code class="mono">principalSet://iam.googleapis.com/locations/global/workforcePools/${esc(pool.id)}/group/finops-analysts</code></div>
              </div>
              <h4 style="margin:0 0 8px;font-size:12.5px">Live SAML Assertion Simulator</h4>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Simulated Login</th><th>Attributes</th><th>Result</th><th>Evaluation Trace</th></tr></thead>
                  <tbody>
                    ${testResults.map(r => `
                      <tr>
                        <td><strong>${esc(r.label)}</strong><div class="mono" style="font-size:11px;color:var(--fg-muted)">${esc(r.subject)}</div></td>
                        <td class="mono" style="font-size:11px">dept=${esc(r.attributes.dept)}, mfa=${esc(r.attributes.mfa_verified)}, groups=[${esc(r.attributes.groups.join(','))}]</td>
                        <td>${r.eval.allowed ? '<span class="chip chip-green">ALLOW SSO</span>' : '<span class="chip chip-red">REJECTED</span>'}</td>
                        <td style="font-size:11.5px;color:var(--fg-secondary)">${esc(r.eval.clauses.join(' · '))}</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        `;
      }).join('')}
    `}
  `;
}

// --- 4. ROLES & CUSTOM ROLE STUDIO ---
export function renderRolesView(state, ui) {
  const typeFilter = ui.roleTypeFilter || 'ALL';
  const q = (ui.roleFilter || '').toLowerCase();
  const roles = state.roles.filter(r => {
    if (typeFilter !== 'ALL' && r.type !== typeFilter) return false;
    if (q && !`${r.name} ${r.title} ${r.permissions.join(' ')}`.toLowerCase().includes(q)) return false;
    return true;
  });

  return `
    <div class="page-header">
      <div>
        <h1>Roles &amp; Custom Role Studio</h1>
        <p class="page-subtitle">Inspect Basic, Predefined, and Custom roles, compare permission sets side-by-side, and manage custom role lifecycle.</p>
      </div>
      <div class="page-actions">
        <button class="btn" data-action="open-compare-roles">Compare Roles</button>
        <button class="btn btn-primary" data-action="open-create-role-modal">+ Create Custom Role</button>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <input class="input" style="max-width:280px" id="role-filter-input" placeholder="Search role name or permission..." value="${esc(ui.roleFilter || '')}" />
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${['ALL', 'BASIC', 'PREDEFINED', 'CUSTOM'].map(t => `<button class="btn btn-sm ${typeFilter === t ? 'btn-primary' : ''}" data-action="role-type-filter" data-val="${t}">${t}</button>`).join('')}
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Role Title / ID</th><th>Type</th><th>Stage</th><th>Risk</th><th>Permissions</th><th>Actions</th></tr></thead>
          <tbody>
            ${roles.map(r => `
              <tr style="${r.deleted ? 'opacity:0.55' : ''}">
                <td>
                  <div style="font-weight:600">${esc(r.title)}</div>
                  <div class="mono" style="font-size:11px;color:var(--fg-muted)">${esc(r.name)}</div>
                </td>
                <td><span class="chip ${r.type === 'BASIC' ? 'chip-red' : r.type === 'CUSTOM' ? 'chip-blue' : 'chip-neutral'}">${esc(r.type)}</span></td>
                <td>${sevChip(r.deleted ? 'DELETED' : r.stage)}</td>
                <td>${sevChip(r.risk)}</td>
                <td><strong>${r.permissions.length}</strong> perms</td>
                <td style="white-space:nowrap">
                  <button class="btn btn-sm" data-action="inspect-role" data-role="${esc(r.name)}">Inspect</button>
                  ${r.type === 'CUSTOM' && !r.deleted ? `<button class="btn btn-sm btn-danger" data-action="delete-role" data-role="${esc(r.name)}">Delete</button>` : ''}
                  ${r.type === 'CUSTOM' && r.deleted ? `<button class="btn btn-sm btn-success" data-action="undelete-role" data-role="${esc(r.name)}">Undelete</button>` : ''}
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// --- 5. ORGANIZATION POLICIES ---
export function renderOrgPoliciesView(state) {
  const nodeId = state.meta.selectedNodeId;
  const node = engine.getResource(state, nodeId);
  const entries = Object.entries(state.orgPolicies);

  return `
    <div class="page-header">
      <div>
        <h1>Organization Policies — ${esc(node?.displayName || nodeId)}</h1>
        <p class="page-subtitle">Preventive guardrails inherited down Org → Folder → Project. Current target: <span class="mono">${esc(nodeId)}</span></p>
      </div>
    </div>

    <div class="alert alert-info">Tip: Switch your selected node in the left <strong>Resource Hierarchy</strong> tree to override constraints on a specific folder/project or enforce org-wide on <code>organizations/${esc(state.meta.orgId)}</code>.</div>

    <div class="card">
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Constraint</th><th>Category / Severity</th><th>Effective State</th><th>Override at ${esc(node?.displayName)}</th></tr></thead>
          <tbody>
            ${entries.map(([id, p]) => {
              const eff = engine.getEffectiveOrgPolicy(state, id, nodeId);
              const direct = p.enforcedAt?.[nodeId];
              return `
                <tr>
                  <td style="max-width:340px">
                    <div style="font-weight:600">${esc(p.displayName)}</div>
                    <div class="mono" style="font-size:11px;color:var(--fg-muted)">${esc(id)}</div>
                    <div style="font-size:12px;color:var(--fg-secondary);margin-top:3px">${esc(p.description)}</div>
                  </td>
                  <td><span class="chip chip-neutral">${esc(p.category)}</span> ${sevChip(p.severity)}</td>
                  <td>
                    <div class="chip ${eff.enforced ? 'chip-green' : 'chip-red'}">${eff.enforced ? 'ENFORCED' : 'NOT ENFORCED'}</div>
                    <div style="font-size:11px;color:var(--fg-muted);margin-top:3px">Source: <span class="mono">${esc(eff.source)}</span></div>
                  </td>
                  <td style="white-space:nowrap">
                    <button class="btn btn-sm ${direct?.enforced === true ? 'btn-success' : ''}" data-action="set-org-policy" data-constraint="${esc(id)}" data-node="${esc(nodeId)}" data-val="true">Enforce</button>
                    <button class="btn btn-sm ${direct?.enforced === false ? 'btn-danger' : ''}" data-action="set-org-policy" data-constraint="${esc(id)}" data-node="${esc(nodeId)}" data-val="false">Off</button>
                    ${direct !== undefined && node.type !== 'organization' ? `<button class="btn btn-sm btn-ghost" data-action="set-org-policy" data-constraint="${esc(id)}" data-node="${esc(nodeId)}" data-val="inherit">Inherit</button>` : ''}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// --- 6. POLICY TROUBLESHOOTER & SIMULATOR ---
export function renderTroubleshooterView(state, ui) {
  const sub = ui.tsSubTab || 'troubleshoot';
  const ts = ui.tsForm || {
    principal: 'serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com',
    permission: 'secretmanager.versions.access',
    resourceId: 'secrets/secret-stripe-live-key',
    simTime: state.meta.simTime,
    ip: '10.20.4.18',
    resourceName: ''
  };
  const lastTrace = ui.lastTrace;
  const sim = state.lastSimulation;
  const sf = ui.simForm || {
    resourceId: 'projects/prod-payments-core',
    action: 'REPLACE',
    member: 'group:payments-devs@acme-global.internal',
    role: 'roles/storage.admin',
    replaceWithRole: 'roles/storage.objectViewer'
  };

  return `
    <div class="page-header">
      <div>
        <h1>Policy Troubleshooter &amp; Simulator</h1>
        <p class="page-subtitle">Trace live Allow/Deny/CEL/Org Policy evaluation steps, or replay historical logs before removing broad permissions.</p>
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn ${sub === 'troubleshoot' ? 'active' : ''}" data-action="ts-subtab" data-val="troubleshoot">Policy Troubleshooter</button>
      <button class="tab-btn ${sub === 'simulator' ? 'active' : ''}" data-action="ts-subtab" data-val="simulator">Policy Simulator (What-If)</button>
    </div>

    ${sub === 'troubleshoot' ? `
      <div class="card" style="margin-bottom:14px">
        <div class="card-body">
          <div class="form-grid">
            <div class="form-group">
              <label>Principal (email, group, SA, or allUsers)</label>
              <input class="input mono" id="ts-principal" list="dl-principals" value="${esc(ts.principal)}" />
            </div>
            <div class="form-group">
              <label>Permission</label>
              <input class="input mono" id="ts-permission" list="dl-perms" value="${esc(ts.permission)}" />
            </div>
            <div class="form-group">
              <label>Target Resource</label>
              <select class="select mono" id="ts-resource">
                ${state.resources.map(r => `<option value="${esc(r.id)}" ${ts.resourceId === r.id ? 'selected' : ''}>${esc(r.id)} (${esc(r.displayName)})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Simulated Timestamp (CEL request.time)</label>
              <input class="input mono" id="ts-time" value="${esc(ts.simTime)}" />
            </div>
            <div class="form-group">
              <label>Origin IP (CEL origin.ip)</label>
              <input class="input mono" id="ts-ip" value="${esc(ts.ip)}" />
            </div>
            <div class="form-group">
              <label>Override Resource Full Name (optional prefix test)</label>
              <input class="input mono" id="ts-resname" placeholder="e.g. //storage.googleapis.com/.../partner-ro/a.csv" value="${esc(ts.resourceName)}" />
            </div>
            <div class="form-group">
              <label>Source Project (VPC-SC cross-perimeter test)</label>
              <select class="select mono" id="ts-source-proj">
                <option value="" ${!ts.sourceProject ? 'selected' : ''}>External / Unspecified</option>
                ${state.resources.filter(r => r.type === 'project').map(p => `<option value="${esc(p.id)}" ${ts.sourceProject === p.id ? 'selected' : ''}>${esc(p.id)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group" style="justify-content:flex-end">
              <label class="switch-row" style="padding:8px 0">
                <input type="checkbox" id="ts-device-trusted" ${ts.deviceTrusted ? 'checked' : ''} />
                Corp-managed endpoint (BeyondCorp)
              </label>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            <button class="btn btn-primary" data-action="run-troubleshoot">Run Troubleshooter</button>
            <button class="btn btn-sm" data-action="ts-preset" data-preset="inc401">INC-401 (403 Secret)</button>
            <button class="btn btn-sm" data-action="ts-preset" data-preset="inc402">INC-402 (Deny Lockout)</button>
            <button class="btn btn-sm" data-action="ts-preset" data-preset="cond">CEL IP Check</button>
            <button class="btn btn-sm" data-action="ts-preset" data-preset="vpc411">VPC-411 (Perimeter Block)</button>
            <button class="btn btn-sm" data-action="ts-preset" data-preset="pab412">PAB-412 (Ceiling Check)</button>
          </div>
        </div>
      </div>

      ${lastTrace ? `
        <div class="verdict-banner ${lastTrace.allowed ? 'granted' : 'denied'}">
          <div>
            <div style="font-size:15px;font-weight:700;color:${lastTrace.allowed ? 'var(--success)' : 'var(--error)'}">
              ${lastTrace.allowed ? '✓ ACCESS_GRANTED' : `✕ ${esc(lastTrace.verdict)}`}
            </div>
            <div style="font-size:12.5px;margin-top:2px">${esc(lastTrace.summary)}</div>
          </div>
          ${lastTrace.remediation ? `<div style="font-size:12px;max-width:400px"><strong>Hint:</strong> ${esc(lastTrace.remediation)}</div>` : ''}
        </div>
        <div class="card">
          <div class="card-header"><h3 class="card-title">Step-by-Step Evaluation Trace</h3></div>
          <div class="card-body">
            <div class="trace-list">
              ${lastTrace.steps.map(st => `
                <div class="trace-step ${esc(st.status)}">
                  <div style="min-width:92px">${sevChip(st.status)}</div>
                  <div>
                    <div style="font-weight:600;font-size:12.5px">${esc(st.stage)}</div>
                    <div style="font-size:12px;color:var(--fg-secondary);margin-top:2px">${esc(st.detail)}</div>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        </div>
      ` : ''}
    ` : `
      <div class="card" style="margin-bottom:14px">
        <div class="card-header"><h3 class="card-title">Propose Policy Change &amp; Replay Last 90 Days</h3></div>
        <div class="card-body">
          <div class="form-grid">
            <div class="form-group">
              <label>Resource Scope</label>
              <select class="select mono" id="sim-resource">
                ${state.resources.filter(r => r.type === 'project' || r.type === 'folder' || r.type === 'storage.bucket').map(r =>
                  `<option value="${esc(r.id)}" ${sf.resourceId === r.id ? 'selected' : ''}>${esc(r.id)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Action</label>
              <select class="select" id="sim-action">
                <option value="REPLACE" ${sf.action === 'REPLACE' ? 'selected' : ''}>REPLACE role binding</option>
                <option value="REMOVE" ${sf.action === 'REMOVE' ? 'selected' : ''}>REMOVE role binding</option>
                <option value="ADD" ${sf.action === 'ADD' ? 'selected' : ''}>ADD role binding</option>
              </select>
            </div>
            <div class="form-group">
              <label>Principal</label>
              <input class="input mono" id="sim-member" list="dl-principals" value="${esc(sf.member)}" />
            </div>
            <div class="form-group">
              <label>Current Role (for REMOVE/REPLACE)</label>
              <select class="select mono" id="sim-role">
                ${state.roles.filter(r => !r.deleted).map(r => `<option value="${esc(r.name)}" ${sf.role === r.name ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Replacement Role (for REPLACE)</label>
              <select class="select mono" id="sim-replace">
                ${state.roles.filter(r => !r.deleted).map(r => `<option value="${esc(r.name)}" ${sf.replaceWithRole === r.name ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}
              </select>
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button class="btn btn-primary" data-action="run-simulation">Run Replay Simulation</button>
            ${sim ? `<button class="btn ${sim.safeToApply ? 'btn-success' : 'btn-danger'}" data-action="apply-simulation">Apply ${sim.safeToApply ? 'Safe' : 'Risky'} Change</button>` : ''}
          </div>
        </div>
      </div>

      ${sim ? `
        <div class="verdict-banner ${sim.safeToApply ? 'granted' : 'denied'}">
          <div>
            <strong>${sim.safeToApply ? '✓ SAFE TO APPLY — 0 Regressions' : `⚠ ${sim.regressionCount} BREAKING REGRESSION(S) DETECTED`}</strong>
            <div style="font-size:12px">Evaluated ${sim.totalEvaluated} historical access entries · ${sim.newGrantCount} new grant(s)</div>
          </div>
        </div>
        <div class="card">
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Principal</th><th>Permission</th><th>Resource</th><th>90d Calls</th><th>Before → After</th><th>Impact</th></tr></thead>
              <tbody>
                ${sim.results.map(r => `
                  <tr>
                    <td class="mono" style="font-size:11.5px">${esc(engine.shortPrincipal(r.principal))}</td>
                    <td class="mono" style="font-size:11.5px">${esc(r.permission)}</td>
                    <td class="mono" style="font-size:11.5px">${esc(r.resource)}</td>
                    <td>${r.count.toLocaleString()}</td>
                    <td>${r.beforeAllowed ? 'ALLOW' : 'DENY'} → ${r.afterAllowed ? 'ALLOW' : 'DENY'}</td>
                    <td><span class="chip ${r.delta === 'REGRESSION' ? 'chip-red' : r.delta === 'NEW_GRANT' ? 'chip-green' : 'chip-neutral'}">${esc(r.delta)}</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      ` : ''}
    `}

    <datalist id="dl-principals">
      ${state.principals.map(p => `<option value="${esc(p.id)}"></option>`).join('')}
      ${state.serviceAccounts.map(sa => `<option value="serviceAccount:${esc(sa.email)}"></option>`).join('')}
    </datalist>
    <datalist id="dl-perms">
      ${state.permissionsCatalog.map(p => `<option value="${esc(p.name)}"></option>`).join('')}
    </datalist>
  `;
}

// --- 7. POLICY ANALYZER & RECOMMENDER ---
export function renderAnalyzerView(state, ui, posture) {
  const sub = ui.anSubTab || 'recommender';
  const af = ui.analyzerForm || { query: '', permissionFilter: '', externalOnly: false, basicOnly: false };
  const results = engine.queryPolicyAnalyzer(state, af);

  return `
    <div class="page-header">
      <div>
        <h1>Policy Analyzer &amp; IAM Recommender</h1>
        <p class="page-subtitle">Continuously detect unused broad roles, public buckets, stale SA keys, and privilege escalation paths.</p>
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn ${sub === 'recommender' ? 'active' : ''}" data-action="an-subtab" data-val="recommender">IAM Recommender (${posture.recommendations.length})</button>
      <button class="tab-btn ${sub === 'query' ? 'active' : ''}" data-action="an-subtab" data-val="query">Policy Analyzer Query (${results.length})</button>
      <button class="tab-btn ${sub === 'graph' ? 'active' : ''}" data-action="an-subtab" data-val="graph">Risk Topology</button>
    </div>

    ${sub === 'recommender' ? `
      ${posture.recommendations.length ? `
        <div style="display:flex;flex-direction:column;gap:10px">
          ${posture.recommendations.map(rec => `
            <div class="card">
              <div class="card-body" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">
                <div style="flex:1;min-width:240px">
                  <div style="display:flex;gap:6px;align-items:center;margin-bottom:4px">
                    ${sevChip(rec.severity)}
                    <span class="chip chip-neutral">${esc(rec.category)}</span>
                  </div>
                  <div style="font-weight:650;font-size:13.5px">${esc(rec.title)}</div>
                  <div style="font-size:12px;color:var(--fg-secondary);margin-top:2px">${esc(rec.detail)}</div>
                </div>
                <button class="btn btn-sm btn-primary" data-action="apply-rec" data-type="${esc(rec.actionType)}" data-payload="${esc(JSON.stringify(rec.payload))}">
                  ${rec.actionType === 'NAVIGATE_IAM' ? 'Review in IAM' : 'Apply Fix'}
                </button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `<div class="alert alert-success"><strong>Clean posture!</strong> Zero active IAM Recommender findings remain. Score: ${posture.score}/100 (Grade ${posture.grade}).</div>`}
    ` : sub === 'query' ? `
      <div class="card">
        <div class="toolbar">
          <input class="input" style="max-width:240px" id="an-query" placeholder="Principal, resource, role..." value="${esc(af.query)}" />
          <select class="select mono" style="max-width:250px" id="an-perm">
            <option value="">Any permission</option>
            ${state.permissionsCatalog.map(p => `<option value="${esc(p.name)}" ${af.permissionFilter === p.name ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}
          </select>
          <label class="switch-row"><input type="checkbox" id="an-external" ${af.externalOnly ? 'checked' : ''} /> External / Public only</label>
          <label class="switch-row"><input type="checkbox" id="an-basic" ${af.basicOnly ? 'checked' : ''} /> Basic roles only</label>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Resource</th><th>Principal</th><th>Role</th><th>Perms</th><th>Flags</th></tr></thead>
            <tbody>
              ${results.map(r => `
                <tr>
                  <td><button class="crumb-btn mono" data-action="select-and-iam" data-node="${esc(r.resourceId)}">${esc(r.resourceId)}</button></td>
                  <td class="mono" style="font-size:12px">${esc(r.member)}</td>
                  <td class="mono" style="font-size:12px">${esc(r.role)}</td>
                  <td>${r.permCount}</td>
                  <td>
                    ${r.external ? '<span class="chip chip-red">EXTERNAL</span>' : ''}
                    ${r.roleType === 'BASIC' ? '<span class="chip chip-amber">BASIC</span>' : ''}
                    ${r.condition ? '<span class="chip chip-blue">CONDITIONAL</span>' : ''}
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : `
      <div class="card"><div class="card-body">${renderTopologySvg(state, posture)}</div></div>
    `}
  `;
}

// --- 8. PRIVILEGED ACCESS MANAGER (PAM) ---
export function renderPamView(state) {
  const pending = state.pam.grants.filter(g => g.status === 'PENDING_APPROVAL');
  const history = state.pam.grants.filter(g => g.status !== 'PENDING_APPROVAL');

  return `
    <div class="page-header">
      <div>
        <h1>Privileged Access Manager (PAM)</h1>
        <p class="page-subtitle">Replace standing privileged roles with Just-in-Time (JIT), approval-gated, auto-expiring elevations.</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" data-action="open-pam-request-modal">+ Request JIT Access</button>
      </div>
    </div>

    <div class="card" style="margin-bottom:14px">
      <div class="card-header"><h3 class="card-title">Pending Approvals (${pending.length})</h3></div>
      <div class="card-body">
        ${pending.length ? pending.map(g => `
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:12px;border:1px solid var(--warning);border-radius:7px;background:var(--warning-soft);margin-bottom:8px">
            <div style="flex:1;min-width:240px">
              <div style="display:flex;gap:6px;align-items:center;margin-bottom:4px">
                <span class="mono" style="font-weight:700">${esc(g.id)}</span>
                ${sevChip('PENDING')}
                <span class="chip chip-blue">${g.requestedDurationHours}h TTL</span>
              </div>
              <div style="font-weight:600">${esc(g.principal)} → <span class="mono">${esc(g.role)}</span> on <span class="mono">${esc(g.resource)}</span></div>
              <div style="font-size:12px;color:var(--fg-secondary);margin-top:3px">Justification: "${esc(g.justification)}"</div>
            </div>
            <div style="display:flex;gap:6px">
              <button class="btn btn-sm btn-success" data-action="pam-approve" data-grant="${esc(g.id)}">Approve</button>
              <button class="btn btn-sm btn-danger" data-action="pam-deny" data-grant="${esc(g.id)}">Deny</button>
            </div>
          </div>
        `).join('') : '<div style="color:var(--fg-muted);font-size:12.5px">All break-glass requests have been reviewed.</div>'}
      </div>
    </div>

    <div class="two-col">
      <div class="card">
        <div class="card-header"><h3 class="card-title">Entitlements</h3></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Resource / Role</th><th>Eligible</th><th>Max TTL</th></tr></thead>
            <tbody>
              ${state.pam.entitlements.map(e => `
                <tr>
                  <td><div style="font-weight:600" class="mono">${esc(e.role)}</div><div class="mono" style="font-size:11px;color:var(--fg-muted)">${esc(e.resource)}</div></td>
                  <td style="font-size:11.5px" class="mono">${e.eligiblePrincipals.map(esc).join(', ')}</td>
                  <td>${e.maxDurationHours}h</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="card">
        <div class="card-header"><h3 class="card-title">Active &amp; Past Grants</h3></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>ID / Principal</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${history.map(g => `
                <tr>
                  <td><div class="mono" style="font-weight:600">${esc(g.id)}</div><div class="mono" style="font-size:11px;color:var(--fg-muted)">${esc(engine.shortPrincipal(g.principal))}</div></td>
                  <td class="mono" style="font-size:11.5px">${esc(g.role)}</td>
                  <td>${sevChip(g.status)}${g.expiresAt && g.status === 'APPROVED' ? `<div style="font-size:10.5px;color:var(--fg-muted)">exp ${esc(g.expiresAt.slice(11, 16))}Z</div>` : ''}</td>
                  <td>${g.status === 'APPROVED' ? `<button class="btn btn-sm btn-danger" data-action="pam-revoke" data-grant="${esc(g.id)}">Revoke</button>` : '—'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

// --- 9. CLOUD AUDIT LOGS ---
export function renderAuditLogsView(state, ui) {
  const typeF = ui.logType || 'ALL';
  const q = (ui.logFilter || '').toLowerCase();
  const logs = state.auditLogs.filter(l => {
    if (typeF !== 'ALL' && l.logName !== typeF) return false;
    if (q && !JSON.stringify(l).toLowerCase().includes(q)) return false;
    return true;
  });

  return `
    <div class="page-header">
      <div>
        <h1>Cloud Audit Logs</h1>
        <p class="page-subtitle">Immutable Admin Activity &amp; Data Access audit trail updated live by every Console and gcloud action.</p>
      </div>
    </div>

    <div class="card">
      <div class="toolbar">
        <input class="input" style="max-width:300px" id="log-filter-input" placeholder="Search method, IP, principal, resource..." value="${esc(ui.logFilter || '')}" />
        <div style="display:flex;gap:5px">
          ${['ALL', 'ADMIN_ACTIVITY', 'DATA_ACCESS'].map(t => `<button class="btn btn-sm ${typeF === t ? 'btn-primary' : ''}" data-action="log-type-filter" data-val="${t}">${t}</button>`).join('')}
        </div>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Timestamp</th><th>Severity</th><th>Method</th><th>Principal / IP</th><th>Summary</th><th></th></tr></thead>
          <tbody>
            ${logs.map(l => `
              <tr style="cursor:pointer" data-action="inspect-log" data-log="${esc(l.id)}">
                <td class="mono" style="white-space:nowrap;font-size:11.5px">${esc(l.timestamp.replace('T', ' ').slice(0, 19))}</td>
                <td>${sevChip(l.severity)}</td>
                <td class="mono" style="font-size:11.5px">${esc(l.methodName.split('.').pop())}</td>
                <td>
                  <div class="mono" style="font-size:11.5px">${esc(engine.shortPrincipal(l.principal))}</div>
                  <div class="mono" style="font-size:11px;color:${l.callerIp.startsWith('185.') ? 'var(--error)' : 'var(--fg-muted)'}">${esc(l.callerIp)}</div>
                </td>
                <td style="font-size:12px">${esc(l.summary)}</td>
                <td><button class="btn btn-sm btn-ghost">JSON</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// --- 10. ZERO-TRUST: VPC SERVICE CONTROLS, ACCESS LEVELS & PAB ---
export function renderZeroTrustView(state, ui) {
  const sub = ui.ztSubTab || 'perimeters';
  const perims = state.vpcPerimeters || [];
  const levels = state.accessLevels || [];
  const pabs = state.pabPolicies || [];

  return `
    <div class="page-header">
      <div>
        <h1>Zero-Trust: VPC-SC, Access Levels &amp; PAB</h1>
        <p class="page-subtitle">Prevent data exfiltration with VPC Service Controls perimeters, context-aware Access Levels, and IAM v3 Principal Access Boundary ceilings.</p>
      </div>
      <div class="page-actions">
        ${sub === 'pab' ? `<button class="btn btn-primary" data-action="open-pab-modal">+ New PAB Policy</button>` : ''}
      </div>
    </div>

    <div class="tabs">
      <button class="tab-btn ${sub === 'perimeters' ? 'active' : ''}" data-action="zt-subtab" data-val="perimeters">VPC-SC Perimeters (${perims.length})</button>
      <button class="tab-btn ${sub === 'levels' ? 'active' : ''}" data-action="zt-subtab" data-val="levels">Access Levels (${levels.length})</button>
      <button class="tab-btn ${sub === 'pab' ? 'active' : ''}" data-action="zt-subtab" data-val="pab">Principal Access Boundary (${pabs.length})</button>
    </div>

    ${sub === 'perimeters' ? `
      <div class="alert alert-info">VPC Service Controls isolate sensitive APIs (Storage, Secret Manager, BigQuery, KMS) inside service perimeters. Cross-perimeter traffic must satisfy an <strong>Access Level</strong> or a scoped <strong>Ingress Rule</strong>.</div>
      ${perims.map(p => `
        <div class="card" style="margin-bottom:14px">
          <div class="card-header">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <h3 class="card-title">${esc(p.displayName)}</h3>
                <span class="mono chip chip-neutral">${esc(p.id)}</span>
                <span class="chip ${p.enforceMode === 'ENFORCED' ? 'chip-green' : 'chip-amber'}">${esc(p.enforceMode)}</span>
              </div>
              <div style="font-size:12px;color:var(--fg-muted);margin-top:2px">${esc(p.description)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="btn btn-sm" data-action="toggle-perim-mode" data-perim="${esc(p.id)}" data-mode="${p.enforceMode === 'ENFORCED' ? 'DRY_RUN' : 'ENFORCED'}">Switch to ${p.enforceMode === 'ENFORCED' ? 'DRY_RUN' : 'ENFORCED'}</button>
              <button class="btn btn-sm btn-primary" data-action="open-ingress-modal" data-perim="${esc(p.id)}">+ Add Ingress Rule</button>
            </div>
          </div>
          <div class="card-body">
            <div class="form-grid" style="margin-bottom:12px;font-size:12px">
              <div><strong>Protected Projects:</strong><div class="mono" style="margin-top:3px">${p.projects.map(x => `<span class="chip chip-blue" style="margin:1px">${esc(x)}</span>`).join('')}</div></div>
              <div><strong>Restricted Services:</strong><div class="mono" style="margin-top:3px">${p.restrictedServices.map(s => `<span class="chip chip-neutral" style="margin:1px">${esc(s)}</span>`).join('')}</div></div>
              <div><strong>Access Levels:</strong><div class="mono" style="margin-top:3px">${p.accessLevels.map(a => `<span class="chip chip-green" style="margin:1px">${esc(a)}</span>`).join('') || 'None'}</div></div>
            </div>
            <div style="font-size:12px;font-weight:600;margin-bottom:6px">Ingress Rules (${p.ingressPolicies.length})</div>
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>Title</th><th>From Identity</th><th>From Project</th><th>Allowed Services</th><th></th></tr></thead>
                <tbody>
                  ${p.ingressPolicies.length ? p.ingressPolicies.map(r => `
                    <tr>
                      <td><strong>${esc(r.title)}</strong></td>
                      <td class="mono" style="font-size:11.5px">${esc(r.fromIdentity)}</td>
                      <td class="mono" style="font-size:11.5px">${esc(r.fromProject || 'Any')}</td>
                      <td class="mono" style="font-size:11.5px">${esc((r.services || []).join(', ') || '*')}</td>
                      <td><button class="btn btn-sm btn-danger" data-action="delete-ingress-rule" data-perim="${esc(p.id)}" data-rule="${esc(r.id)}">Remove</button></td>
                    </tr>
                  `).join('') : `<tr><td colspan="5" style="color:var(--fg-muted);text-align:center">No ingress rules — external/cross-perimeter calls must match an Access Level.</td></tr>`}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      `).join('')}
    ` : sub === 'levels' ? `
      <div class="card">
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Access Level ID</th><th>Display Name</th><th>IP Subnetworks</th><th>Device Trust</th><th>Description</th></tr></thead>
            <tbody>
              ${levels.map(a => `
                <tr>
                  <td class="mono" style="font-weight:600">${esc(a.id)}</td>
                  <td>${esc(a.displayName)}</td>
                  <td class="mono">${a.ipPrefixes.length ? a.ipPrefixes.map(x => `${esc(x)}*`).join(', ') : 'Any IP'}</td>
                  <td>${a.requireDeviceTrusted ? '<span class="chip chip-blue">Required</span>' : '<span class="chip chip-neutral">Optional</span>'}</td>
                  <td style="font-size:12px;color:var(--fg-secondary)">${esc(a.description)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : `
      <div class="alert alert-info"><strong>Principal Access Boundary (PAB v3)</strong> enforces the <em>maximum</em> set of resources an identity can ever touch. Even if someone mistakenly grants <code>roles/owner</code> on another project, PAB blocks the request with <code>DENIED_BY_PAB</code>.</div>
      ${pabs.map(pol => `
        <div class="card" style="margin-bottom:12px">
          <div class="card-header">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <h3 class="card-title">${esc(pol.displayName)}</h3>
                <span class="mono chip chip-neutral">${esc(pol.id)}</span>
                <span class="chip ${pol.enabled ? 'chip-green' : 'chip-red'}">${pol.enabled ? 'ENFORCED' : 'DISABLED'}</span>
              </div>
              <div style="font-size:12px;color:var(--fg-muted);margin-top:2px">${esc(pol.description)}</div>
            </div>
            <button class="btn btn-sm ${pol.enabled ? 'btn-danger' : 'btn-success'}" data-action="toggle-pab" data-pab="${esc(pol.id)}">${pol.enabled ? 'Disable Ceiling' : 'Enable Ceiling'}</button>
          </div>
          <div class="card-body">
            <div class="form-grid" style="font-size:12px">
              <div><strong>Bound Principals:</strong><div class="mono" style="margin-top:4px">${pol.principalBindings.map(m => `<span class="chip chip-amber" style="margin:1px">${esc(m)}</span>`).join('')}</div></div>
              <div><strong>Allowed Resource Ceiling:</strong><div class="mono" style="margin-top:4px">${pol.allowedResources.map(r => `<span class="chip chip-green" style="margin:1px">${esc(r)}</span>`).join('')}</div></div>
            </div>
          </div>
        </div>
      `).join('')}
    `}
  `;
}
