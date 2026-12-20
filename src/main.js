// App Controller, Slide-Over Drawers, Cloud Shell & Event Delegation
import { IamStore } from './store.js';
import { TICKETS } from './seed.js';
import * as engine from './engine.js';
import { executeCommand } from './cli.js';
import * as views from './views.js';

const { esc } = views;

const store = new IamStore();

const ui = {
  tab: 'overview',
  ticketFilter: 'all',
  activeTicketId: null,
  iamSubTab: 'allow',
  iamFilter: '',
  showInherited: true,
  saSubTab: 'accounts',
  roleTypeFilter: 'ALL',
  roleFilter: '',
  tsSubTab: 'troubleshoot',
  tsForm: {
    principal: 'serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com',
    permission: 'secretmanager.versions.access',
    resourceId: 'secrets/secret-stripe-live-key',
    simTime: store.state.meta.simTime,
    ip: '10.20.4.18',
    resourceName: ''
  },
  lastTrace: null,
  simForm: {
    resourceId: 'projects/prod-payments-core',
    action: 'REPLACE',
    member: 'group:payments-devs@acme-global.internal',
    role: 'roles/storage.admin',
    replaceWithRole: 'roles/storage.objectViewer'
  },
  anSubTab: 'recommender',
  analyzerForm: { query: '', permissionFilter: '', externalOnly: false, basicOnly: false },
  logType: 'ALL',
  logFilter: '',
  shellOpen: false,
  shellHistory: [],
  shellHistoryIdx: -1
};

// DOM References
const navList = document.getElementById('nav-list');
const hierarchyTree = document.getElementById('hierarchy-tree');
const breadcrumbBar = document.getElementById('breadcrumb-bar');
const viewRoot = document.getElementById('view-root');
const modalBackdrop = document.getElementById('modal-backdrop');
const modalRoot = document.getElementById('modal-root');
const toastStack = document.getElementById('toast-stack');
const cloudShell = document.getElementById('cloud-shell');
const shellOutput = document.getElementById('shell-output');
const shellInput = document.getElementById('shell-input');
const sidebar = document.getElementById('sidebar');

function showToast(toast) {
  if (!toast) return;
  const el = document.createElement('div');
  el.className = `toast ${toast.type || 'info'}`;
  el.textContent = toast.text;
  toastStack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s';
    setTimeout(() => el.remove(), 260);
  }, 3400);
}

function renderAll(state = store.state, toast = null) {
  document.documentElement.setAttribute('data-theme', state.meta.theme || 'light');
  const posture = engine.analyzePosture(state);
  const pendingPam = state.pam.grants.filter(g => g.status === 'PENDING_APPROVAL').length;
  const solvedCount = state.meta.completedTickets.length;

  // Header indicators
  const node = engine.getResource(state, state.meta.selectedNodeId);
  document.getElementById('picker-label').textContent = node?.displayName || state.meta.currentProjectId;
  document.getElementById('shell-project-badge').textContent = state.meta.currentProjectId;

  const scorePill = document.getElementById('btn-posture-pill');
  scorePill.className = `posture-pill ${posture.score >= 80 ? 'good' : posture.score < 55 ? 'bad' : ''}`;
  document.getElementById('header-score').textContent = `Posture: ${posture.score} (${posture.grade})`;
  document.getElementById('header-tickets').textContent = `${solvedCount}/${TICKETS.length} tickets`;
  document.getElementById('header-xp').textContent = `${state.meta.xp} XP`;

  // Sidebar Nav
  navList.innerHTML = views.NAV_ITEMS.map(item => {
    let badge = '';
    if (item.id === 'overview' && solvedCount < TICKETS.length) {
      badge = `<span class="nav-badge info">${TICKETS.length - solvedCount}</span>`;
    } else if (item.id === 'analyzer' && posture.recommendations.length) {
      badge = `<span class="nav-badge">${posture.recommendations.length}</span>`;
    } else if (item.id === 'pam' && pendingPam) {
      badge = `<span class="nav-badge warn">${pendingPam}</span>`;
    }
    return `
      <button class="nav-item ${ui.tab === item.id ? 'active' : ''}" data-action="nav" data-tab="${item.id}">
        <span class="nav-item-left">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${item.icon}"/></svg>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(item.label)}</span>
        </span>
        ${badge}
      </button>
    `;
  }).join('');

  // Hierarchy Tree
  hierarchyTree.innerHTML = views.renderHierarchyTree(state);

  // Breadcrumb
  const ancestors = engine.getAncestors(state, state.meta.selectedNodeId);
  breadcrumbBar.innerHTML = ancestors.map((a, idx) => `
    ${idx > 0 ? '<span>›</span>' : ''}
    <button class="crumb-btn ${idx === ancestors.length - 1 ? 'current' : ''}" data-action="select-node" data-node="${esc(a.id)}">${esc(a.displayName)}</button>
  `).join('');

  // Main View
  const banner = views.renderActiveTicketBanner(state, ui);
  let body = '';
  switch (ui.tab) {
    case 'overview': body = views.renderOverview(state, ui, posture); break;
    case 'iam': body = views.renderIamView(state, ui); break;
    case 'serviceAccounts': body = views.renderServiceAccountsView(state, ui); break;
    case 'roles': body = views.renderRolesView(state, ui); break;
    case 'orgPolicies': body = views.renderOrgPoliciesView(state); break;
    case 'zeroTrust': body = views.renderZeroTrustView(state, ui); break;
    case 'troubleshooter': body = views.renderTroubleshooterView(state, ui); break;
    case 'analyzer': body = views.renderAnalyzerView(state, ui, posture); break;
    case 'pam': body = views.renderPamView(state); break;
    case 'logs': body = views.renderAuditLogsView(state, ui); break;
    default: body = views.renderOverview(state, ui, posture);
  }
  viewRoot.innerHTML = banner + body;

  // Bind live filter inputs without losing focus on re-render
  bindInlineInputs();
  if (toast) showToast(toast);
}

function bindInlineInputs() {
  const iamFilter = document.getElementById('iam-filter-input');
  if (iamFilter) {
    iamFilter.addEventListener('input', e => {
      ui.iamFilter = e.target.value;
      const pos = e.target.selectionStart;
      renderAll();
      const el = document.getElementById('iam-filter-input');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
  }
  const toggleInh = document.getElementById('toggle-inherited');
  if (toggleInh) {
    toggleInh.addEventListener('change', e => { ui.showInherited = e.target.checked; renderAll(); });
  }
  const roleFilter = document.getElementById('role-filter-input');
  if (roleFilter) {
    roleFilter.addEventListener('input', e => {
      ui.roleFilter = e.target.value;
      const pos = e.target.selectionStart;
      renderAll();
      const el = document.getElementById('role-filter-input');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
  }
  const logFilter = document.getElementById('log-filter-input');
  if (logFilter) {
    logFilter.addEventListener('input', e => {
      ui.logFilter = e.target.value;
      const pos = e.target.selectionStart;
      renderAll();
      const el = document.getElementById('log-filter-input');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
  }
  const anQ = document.getElementById('an-query');
  if (anQ) {
    anQ.addEventListener('input', e => {
      ui.analyzerForm.query = e.target.value;
      const pos = e.target.selectionStart;
      renderAll();
      const el = document.getElementById('an-query');
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    });
  }
  const anPerm = document.getElementById('an-perm');
  if (anPerm) anPerm.addEventListener('change', e => { ui.analyzerForm.permissionFilter = e.target.value; renderAll(); });
  const anExt = document.getElementById('an-external');
  if (anExt) anExt.addEventListener('change', e => { ui.analyzerForm.externalOnly = e.target.checked; renderAll(); });
  const anBasic = document.getElementById('an-basic');
  if (anBasic) anBasic.addEventListener('change', e => { ui.analyzerForm.basicOnly = e.target.checked; renderAll(); });
}

// --- Modal Drawer Helpers ---
function openModal(title, bodyHtml, footerHtml = '') {
  modalRoot.innerHTML = `
    <div class="modal-header">
      <h2>${esc(title)}</h2>
      <button class="icon-btn" data-action="close-modal" aria-label="Close">✕</button>
    </div>
    <div class="modal-body">${bodyHtml}</div>
    ${footerHtml ? `<div class="modal-footer">${footerHtml}</div>` : ''}
  `;
  modalBackdrop.classList.remove('hidden');
  modalRoot.classList.remove('hidden');
}

function closeModal() {
  modalBackdrop.classList.add('hidden');
  modalRoot.classList.add('hidden');
  modalRoot.innerHTML = '';
}

function openGrantModal(nodeId, presetMember = '', presetRole = '') {
  const s = store.state;
  const activeRoles = s.roles.filter(r => !r.deleted);
  openModal(
    `Grant Access on ${engine.getResource(s, nodeId)?.displayName || nodeId}`,
    `
      <div class="alert alert-info">Grant the <strong>minimum role needed</strong>. Check equivalent <code>gcloud</code> preview below before saving.</div>
      <div id="grant-err" class="alert alert-error hidden"></div>
      <div class="form-group">
        <label>Principal (user:, group:, serviceAccount:, principalSet://, allUsers)</label>
        <input class="input mono" id="g-member" list="dl-grant-members" placeholder="e.g. serviceAccount:sa-checkout-runtime@..." value="${esc(presetMember)}" />
        <datalist id="dl-grant-members">
          ${s.principals.map(p => `<option value="${esc(p.id)}"></option>`).join('')}
          ${s.serviceAccounts.map(sa => `<option value="serviceAccount:${esc(sa.email)}"></option>`).join('')}
          <option value="principalSet://iam.googleapis.com/projects/662018273645/locations/global/workloadIdentityPools/github-pool/attribute.repository/acme/checkout-api"></option>
        </datalist>
      </div>
      <div class="form-group">
        <label>Role</label>
        <select class="select mono" id="g-role">
          ${activeRoles.map(r => `<option value="${esc(r.name)}" ${r.name === presetRole ? 'selected' : ''}>${esc(r.name)} — ${esc(r.title)} (${r.permissions.length} perms, ${r.risk})</option>`).join('')}
        </select>
      </div>
      <div style="padding:12px;border:1px solid var(--bd);border-radius:7px;background:var(--bg-elevated);margin-bottom:12px">
        <div style="font-weight:600;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center">
          <span>IAM Condition (Optional CEL)</span>
          <button type="button" class="btn btn-sm" id="btn-cond-template-contractor">Contractor Expiry + Prefix</button>
        </div>
        <div class="form-group">
          <label>Condition Title</label>
          <input class="input" id="g-cond-title" placeholder="e.g. partner-temp-readonly" />
        </div>
        <div class="form-group" style="margin-bottom:6px">
          <label>CEL Expression</label>
          <textarea class="textarea mono" id="g-cond-expr" placeholder='e.g. request.time < timestamp("2027-01-15T00:00:00Z") && resource.name.startsWith("//storage.googleapis.com/projects/_/buckets/acme-datalake-raw")'></textarea>
          <div class="form-hint" id="g-cel-status">Empty = unconditional binding.</div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          <button type="button" class="btn btn-sm btn-ghost" id="btn-cond-ip">Insert Corp IP</button>
          <button type="button" class="btn btn-sm btn-ghost" id="btn-cond-exp">Insert 2027-01-15 Expiry</button>
        </div>
      </div>
      <div class="form-group">
        <label>Live gcloud Equivalent</label>
        <pre class="code-block" id="g-gcloud-preview"></pre>
      </div>
    `,
    `<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" id="btn-save-grant">Save IAM Binding</button>`
  );

  const memberEl = document.getElementById('g-member');
  const roleEl = document.getElementById('g-role');
  const titleEl = document.getElementById('g-cond-title');
  const exprEl = document.getElementById('g-cond-expr');
  const statusEl = document.getElementById('g-cel-status');
  const prevEl = document.getElementById('g-gcloud-preview');
  const errEl = document.getElementById('grant-err');

  function updatePreview() {
    const cond = exprEl.value.trim() ? { title: titleEl.value.trim() || 'cond', expression: exprEl.value.trim() } : null;
    prevEl.textContent = engine.generateGcloudBindingCmd(nodeId, memberEl.value || '<MEMBER>', roleEl.value, cond);
    const v = engine.validateCelSyntax(exprEl.value);
    statusEl.textContent = v.message;
    statusEl.style.color = v.valid ? 'var(--success)' : 'var(--error)';
  }
  [memberEl, roleEl, titleEl, exprEl].forEach(el => el.addEventListener('input', updatePreview));
  updatePreview();

  document.getElementById('btn-cond-template-contractor').addEventListener('click', () => {
    titleEl.value = 'contractor-ro-expiring';
    exprEl.value = 'request.time < timestamp("2027-01-15T00:00:00Z") && resource.name.startsWith("//storage.googleapis.com/projects/_/buckets/acme-datalake-raw/objects/partner-ro/")';
    updatePreview();
  });
  document.getElementById('btn-cond-ip').addEventListener('click', () => {
    exprEl.value = (exprEl.value ? exprEl.value + ' && ' : '') + "origin.ip.startsWith('10.20.')";
    updatePreview();
  });
  document.getElementById('btn-cond-exp').addEventListener('click', () => {
    exprEl.value = (exprEl.value ? exprEl.value + ' && ' : '') + 'request.time < timestamp("2027-01-15T00:00:00Z")';
    updatePreview();
  });

  document.getElementById('btn-save-grant').addEventListener('click', () => {
    const cond = exprEl.value.trim() ? { title: titleEl.value.trim(), expression: exprEl.value.trim() } : null;
    const res = store.addAllowBinding(nodeId, memberEl.value, roleEl.value, cond);
    if (!res.ok) {
      errEl.textContent = res.error;
      errEl.classList.remove('hidden');
      return;
    }
    closeModal();
  });
}

function openDenyModal(nodeId, existing = null) {
  const rule = existing?.rules?.[0] || {
    description: '',
    deniedPrincipals: ['principalSet://goog/public:all'],
    exceptionPrincipals: [],
    deniedPermissions: ['storage.googleapis.com/objects.delete'],
    exceptionPermissions: [],
    denialCondition: ''
  };
  openModal(
    existing ? `Edit Deny Policy: ${existing.id}` : 'Create IAM Deny Policy (v2)',
    `
      <div class="form-group"><label>Policy ID</label><input class="input mono" id="d-id" value="${esc(existing?.id || 'deny-custom-rule')}" ${existing ? 'readonly' : ''} /></div>
      <div class="form-group"><label>Display Name</label><input class="input" id="d-name" value="${esc(existing?.displayName || '')}" placeholder="e.g. Block bucket deletion" /></div>
      <div class="form-group">
        <label>Attached To</label>
        <select class="select mono" id="d-node">
          ${store.state.resources.filter(r => ['organization', 'folder', 'project'].includes(r.type)).map(r =>
            `<option value="${esc(r.id)}" ${(existing?.attachedTo || nodeId) === r.id ? 'selected' : ''}>${esc(r.id)} (${esc(r.displayName)})</option>`).join('')}
        </select>
      </div>
      <div class="form-group"><label>Rule Description</label><input class="input" id="d-desc" value="${esc(rule.description)}" /></div>
      <div class="form-group"><label>Denied Principals (comma-separated)</label><input class="input mono" id="d-dp" value="${esc(rule.deniedPrincipals.join(', '))}" /></div>
      <div class="form-group"><label>Exception Principals (comma-separated)</label><input class="input mono" id="d-ep" value="${esc((rule.exceptionPrincipals || []).join(', '))}" placeholder="e.g. group:platform-sre@acme-global.internal" /></div>
      <div class="form-group"><label>Denied Permissions (comma-separated)</label><input class="input mono" id="d-perms" value="${esc(rule.deniedPermissions.join(', '))}" /></div>
      <div class="form-group"><label>Denial Condition (optional CEL)</label><input class="input mono" id="d-cond" value="${esc(rule.denialCondition || '')}" /></div>
    `,
    `<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" id="btn-save-deny">Save Deny Policy</button>`
  );
  document.getElementById('btn-save-deny').addEventListener('click', () => {
    const split = id => document.getElementById(id).value.split(',').map(s => s.trim()).filter(Boolean);
    store.upsertDenyPolicy({
      id: document.getElementById('d-id').value.trim(),
      displayName: document.getElementById('d-name').value.trim() || 'Custom Deny Policy',
      attachedTo: document.getElementById('d-node').value,
      rules: [{
        description: document.getElementById('d-desc').value.trim(),
        deniedPrincipals: split('d-dp'),
        exceptionPrincipals: split('d-ep'),
        deniedPermissions: split('d-perms'),
        exceptionPermissions: rule.exceptionPermissions || [],
        denialCondition: document.getElementById('d-cond').value.trim()
      }]
    });
    closeModal();
  });
}

function openCreateRoleModal() {
  const s = store.state;
  const projects = s.resources.filter(r => r.type === 'project' || r.type === 'organization');
  openModal(
    'Create Custom IAM Role',
    `
      <div id="cr-err" class="alert alert-error hidden"></div>
      <div class="form-grid">
        <div class="form-group">
          <label>Scope</label>
          <select class="select mono" id="cr-scope">
            ${projects.map(p => `<option value="${esc(p.id)}" ${p.id === `projects/${s.meta.currentProjectId}` ? 'selected' : ''}>${esc(p.id)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Role ID</label><input class="input mono" id="cr-id" placeholder="dataAnalystSafeRead" /></div>
      </div>
      <div class="form-grid">
        <div class="form-group"><label>Title</label><input class="input" id="cr-title" placeholder="Data Analyst Safe Read" /></div>
        <div class="form-group">
          <label>Launch Stage</label>
          <select class="select" id="cr-stage"><option>GA</option><option>BETA</option><option>ALPHA</option></select>
        </div>
      </div>
      <div class="form-group"><label>Description</label><input class="input" id="cr-desc" placeholder="Least-privilege custom role..." /></div>
      <div class="form-group">
        <label>Select Permissions (<span id="cr-count">0</span> selected)</label>
        <input class="input" id="cr-perm-search" placeholder="Filter permissions (e.g. bigquery, storage, secret)..." style="margin-bottom:6px" />
        <div class="perm-grid" id="cr-perm-grid">
          ${s.permissionsCatalog.map(p => `
            <label class="perm-item" data-perm-hay="${esc((p.name + ' ' + p.desc + ' ' + p.service).toLowerCase())}">
              <input type="checkbox" value="${esc(p.name)}" class="cr-perm-cb" />
              <div style="min-width:0">
                <div class="mono" style="font-size:11px;font-weight:600;word-break:break-all">${esc(p.name)}</div>
                <div style="font-size:10.5px;color:var(--fg-muted)">${esc(p.risk)} · ${esc(p.desc)}</div>
              </div>
            </label>
          `).join('')}
        </div>
      </div>
    `,
    `<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" id="btn-save-role">Create Custom Role</button>`
  );
  const grid = document.getElementById('cr-perm-grid');
  document.getElementById('cr-perm-search').addEventListener('input', e => {
    const q = e.target.value.toLowerCase();
    grid.querySelectorAll('.perm-item').forEach(el => {
      el.style.display = !q || el.dataset.permHay.includes(q) ? 'flex' : 'none';
    });
  });
  grid.addEventListener('change', () => {
    document.getElementById('cr-count').textContent = grid.querySelectorAll('.cr-perm-cb:checked').length;
  });
  document.getElementById('btn-save-role').addEventListener('click', () => {
    const perms = [...grid.querySelectorAll('.cr-perm-cb:checked')].map(cb => cb.value);
    const res = store.createCustomRole({
      scope: document.getElementById('cr-scope').value,
      roleId: document.getElementById('cr-id').value,
      title: document.getElementById('cr-title').value,
      stage: document.getElementById('cr-stage').value,
      description: document.getElementById('cr-desc').value,
      permissions: perms
    });
    if (!res.ok) {
      const err = document.getElementById('cr-err');
      err.textContent = res.error;
      err.classList.remove('hidden');
      return;
    }
    closeModal();
  });
}

function openCompareRolesModal() {
  const roles = store.state.roles.filter(r => !r.deleted);
  openModal(
    'Compare IAM Roles Side-by-Side',
    `
      <div class="form-grid">
        <div class="form-group"><label>Role A</label><select class="select mono" id="cmp-a">${roles.map((r, i) => `<option value="${esc(r.name)}" ${i === 1 ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div>
        <div class="form-group"><label>Role B</label><select class="select mono" id="cmp-b">${roles.map((r, i) => `<option value="${esc(r.name)}" ${i === 3 ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select></div>
      </div>
      <div id="cmp-out"></div>
    `,
    `<button class="btn" data-action="close-modal">Close</button>`
  );
  function drawCmp() {
    const a = new Set(engine.getRole(store.state, document.getElementById('cmp-a').value)?.permissions || []);
    const b = new Set(engine.getRole(store.state, document.getElementById('cmp-b').value)?.permissions || []);
    const onlyA = [...a].filter(p => !b.has(p));
    const onlyB = [...b].filter(p => !a.has(p));
    const both = [...a].filter(p => b.has(p));
    document.getElementById('cmp-out').innerHTML = `
      <div class="form-grid" style="font-size:11.5px">
        <div class="card"><div class="card-header"><strong>Only in A (${onlyA.length})</strong></div><div class="card-body mono">${onlyA.map(esc).join('<br>') || 'None'}</div></div>
        <div class="card"><div class="card-header"><strong>Shared (${both.length})</strong></div><div class="card-body mono">${both.map(esc).join('<br>') || 'None'}</div></div>
        <div class="card"><div class="card-header"><strong>Only in B (${onlyB.length})</strong></div><div class="card-body mono">${onlyB.map(esc).join('<br>') || 'None'}</div></div>
      </div>
    `;
  }
  document.getElementById('cmp-a').addEventListener('change', drawCmp);
  document.getElementById('cmp-b').addEventListener('change', drawCmp);
  drawCmp();
}

function openCreateSaModal() {
  const projs = store.state.resources.filter(r => r.type === 'project');
  openModal(
    'Create Service Account',
    `
      <div id="sa-err" class="alert alert-error hidden"></div>
      <div class="form-group"><label>Project</label><select class="select mono" id="sa-proj">${projs.map(p => `<option value="${esc(p.projectId)}" ${p.projectId === store.state.meta.currentProjectId ? 'selected' : ''}>${esc(p.projectId)}</option>`).join('')}</select></div>
      <div class="form-group"><label>Service Account ID</label><input class="input mono" id="sa-id" placeholder="e.g. sa-billing-worker" /></div>
      <div class="form-group"><label>Display Name</label><input class="input" id="sa-name" placeholder="Billing Batch Worker" /></div>
      <div class="form-group"><label>Description</label><input class="input" id="sa-desc" placeholder="Workload identity purpose..." /></div>
    `,
    `<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" id="btn-save-sa">Create</button>`
  );
  document.getElementById('btn-save-sa').addEventListener('click', () => {
    const res = store.createServiceAccount(
      document.getElementById('sa-proj').value,
      document.getElementById('sa-id').value,
      document.getElementById('sa-name').value,
      document.getElementById('sa-desc').value
    );
    if (!res.ok) {
      const err = document.getElementById('sa-err');
      err.textContent = res.error;
      err.classList.remove('hidden');
      return;
    }
    closeModal();
  });
}

function openPamRequestModal() {
  const ents = store.state.pam.entitlements;
  openModal(
    'Simulate JIT PAM Access Request',
    `
      <div class="form-group"><label>Entitlement</label><select class="select mono" id="pam-ent">${ents.map(e => `<option value="${esc(e.id)}">${esc(e.role)} @ ${esc(e.resource)} (max ${e.maxDurationHours}h)</option>`).join('')}</select></div>
      <div class="form-group"><label>Requesting Principal</label><input class="input mono" id="pam-p" value="user:alice.chen@acme-global.internal" /></div>
      <div class="form-group"><label>Duration (hours)</label><input class="input" type="number" min="1" max="8" id="pam-hrs" value="2" /></div>
      <div class="form-group"><label>Justification / Change Ticket</label><textarea class="textarea" id="pam-just" placeholder="INC-9921: investigate live latency"></textarea></div>
    `,
    `<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" id="btn-submit-pam">Submit Request</button>`
  );
  document.getElementById('btn-submit-pam').addEventListener('click', () => {
    store.createPamRequest({
      entitlementId: document.getElementById('pam-ent').value,
      principal: document.getElementById('pam-p').value,
      durationHours: document.getElementById('pam-hrs').value,
      justification: document.getElementById('pam-just').value
    });
    closeModal();
  });
}

function openResourcePickerModal() {
  openModal(
    'Select Resource Scope',
    `<div style="display:flex;flex-direction:column;gap:5px">
      ${store.state.resources.map(r => `
        <button class="btn" style="justify-content:space-between;text-align:left" data-action="pick-node-close" data-node="${esc(r.id)}">
          <span><strong>${esc(r.displayName)}</strong><br><span class="mono" style="font-size:11px;color:var(--fg-muted)">${esc(r.id)}</span></span>
          <span class="chip chip-neutral">${esc(r.type)}</span>
        </button>
      `).join('')}
    </div>`
  );
}

function openExportModal() {
  const json = store.exportJson();
  openModal(
    'Export / Import Environment Snapshot',
    `
      <div class="form-group"><label>Current Snapshot JSON</label><textarea class="textarea mono" style="min-height:220px" id="snap-json">${esc(json)}</textarea></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <button class="btn" data-action="copy-text" data-copy="${esc(json)}">Copy Snapshot</button>
        <button class="btn btn-primary" id="btn-import-snap">Import JSON</button>
      </div>
    `
  );
  document.getElementById('btn-import-snap').addEventListener('click', () => {
    try {
      store.importJson(document.getElementById('snap-json').value);
      closeModal();
    } catch (e) {
      showToast({ type: 'error', text: e.message });
    }
  });
}

// --- Cloud Shell Controls ---
function toggleShell(forceState = null) {
  ui.shellOpen = forceState !== null ? forceState : !ui.shellOpen;
  cloudShell.classList.toggle('hidden', !ui.shellOpen);
  document.getElementById('btn-shell-toggle').classList.toggle('active', ui.shellOpen);
  if (ui.shellOpen) {
    if (!shellOutput.dataset.init) {
      shellOutput.dataset.init = '1';
      printShell('Welcome to Acme Cloud Shell! Connected to acme-global.internal (live IAM store).\nType "help" for available gcloud commands.', false);
    }
    shellInput.focus();
  }
}

function printShell(text, isErr = false, isCmd = false) {
  const div = document.createElement('div');
  if (isCmd) div.className = 'shell-line-cmd';
  else if (isErr) div.className = 'shell-line-err';
  div.textContent = text;
  shellOutput.appendChild(div);
  shellOutput.scrollTop = shellOutput.scrollHeight;
}

function runShellCmd(cmd) {
  if (!cmd.trim()) return;
  ui.shellHistory.push(cmd);
  ui.shellHistoryIdx = ui.shellHistory.length;
  printShell(`iam-engineer@cloudshell:~$ ${cmd}`, false, true);
  const res = executeCommand(cmd, store);
  if (res.clear) shellOutput.innerHTML = '';
  else if (res.output) printShell(res.output, !!res.error);
}

// --- Global Click Delegation ---
document.addEventListener('click', e => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const a = el.dataset.action;

  if (a === 'close-modal') { closeModal(); return; }
  if (a === 'nav') {
    ui.tab = el.dataset.tab;
    sidebar.classList.remove('open');
    renderAll();
    return;
  }
  if (a === 'select-node') {
    store.setSelectedNode(el.dataset.node);
    sidebar.classList.remove('open');
    return;
  }
  if (a === 'select-and-iam') {
    store.setSelectedNode(el.dataset.node);
    ui.tab = 'iam';
    renderAll();
    return;
  }
  if (a === 'pick-node-close') {
    store.setSelectedNode(el.dataset.node);
    closeModal();
    return;
  }
  if (a === 'open-shell') { toggleShell(true); return; }
  if (a === 'ticket-filter') { ui.ticketFilter = el.dataset.val; renderAll(); return; }
  if (a === 'start-ticket') {
    const t = TICKETS.find(x => x.id === el.dataset.ticket);
    if (!t) return;
    ui.activeTicketId = t.id;
    ui.tab = t.targetTab;
    store.setSelectedNode(t.targetNode);
    renderAll();
    return;
  }
  if (a === 'dismiss-ticket') { ui.activeTicketId = null; renderAll(); return; }
  if (a === 'show-ticket-hints') {
    const t = TICKETS.find(x => x.id === el.dataset.ticket);
    if (!t) return;
    openModal(`Hints for ${t.id}`, `<ol style="line-height:1.7;padding-left:18px">${t.hints.map(h => `<li>${esc(h)}</li>`).join('')}</ol>`, `<button class="btn btn-primary" data-action="close-modal">Got it</button>`);
    return;
  }
  if (a === 'verify-ticket') {
    const res = store.verifyTicket(el.dataset.ticket);
    openModal(
      res.passed ? `✓ ${el.dataset.ticket} Verified!` : `Verification Incomplete — ${el.dataset.ticket}`,
      `<div class="alert ${res.passed ? 'alert-success' : 'alert-warn'}">${esc(res.message)}</div>`,
      `<button class="btn btn-primary" data-action="close-modal">Close</button>`
    );
    return;
  }
  if (a === 'iam-subtab') { ui.iamSubTab = el.dataset.val; renderAll(); return; }
  if (a === 'sa-subtab') { ui.saSubTab = el.dataset.val; renderAll(); return; }
  if (a === 'ts-subtab') { ui.tsSubTab = el.dataset.val; renderAll(); return; }
  if (a === 'an-subtab') { ui.anSubTab = el.dataset.val; renderAll(); return; }
  if (a === 'role-type-filter') { ui.roleTypeFilter = el.dataset.val; renderAll(); return; }
  if (a === 'log-type-filter') { ui.logType = el.dataset.val; renderAll(); return; }
  if (a === 'open-grant-modal') { openGrantModal(el.dataset.node); return; }
  if (a === 'open-deny-modal') { openDenyModal(el.dataset.node); return; }
  if (a === 'edit-deny-modal') {
    const dp = store.state.denyPolicies.find(d => d.id === el.dataset.deny);
    if (dp) openDenyModal(dp.attachedTo, dp);
    return;
  }
  if (a === 'delete-deny') { store.deleteDenyPolicy(el.dataset.deny); return; }
  if (a === 'remove-binding') {
    store.removeAllowBinding(el.dataset.node, el.dataset.role, el.dataset.member, el.dataset.cond || '');
    return;
  }
  if (a === 'show-snippet') {
    const cond = el.dataset.cond ? { title: 'cond', expression: el.dataset.cond } : null;
    const cli = engine.generateGcloudBindingCmd(el.dataset.node, el.dataset.member, el.dataset.role, cond);
    const tf = engine.generateTerraformBindingHcl(el.dataset.node, el.dataset.member, el.dataset.role, cond);
    openModal(
      'CLI & Terraform Equivalent',
      `<div class="form-group"><label>gcloud CLI</label><pre class="code-block">${esc(cli)}</pre></div>
       <div class="form-group"><label>Terraform HCL</label><pre class="code-block">${esc(tf)}</pre></div>`,
      `<button class="btn" data-action="copy-text" data-copy="${esc(cli)}">Copy gcloud</button><button class="btn btn-primary" data-action="close-modal">Done</button>`
    );
    return;
  }
  if (a === 'prefill-troubleshoot') {
    const role = engine.getRole(store.state, el.dataset.role);
    ui.tsForm = {
      principal: el.dataset.member,
      permission: role?.permissions?.[0] || 'storage.objects.get',
      resourceId: el.dataset.node,
      simTime: store.state.meta.simTime,
      ip: '10.20.4.18',
      resourceName: ''
    };
    ui.lastTrace = engine.evaluateAccess(store.state, ui.tsForm.principal, ui.tsForm.permission, ui.tsForm.resourceId, ui.tsForm);
    ui.tab = 'troubleshooter';
    ui.tsSubTab = 'troubleshoot';
    renderAll();
    return;
  }
  if (a === 'open-create-sa-modal') { openCreateSaModal(); return; }
  if (a === 'create-sa-key') { store.createServiceAccountKey(el.dataset.email); return; }
  if (a === 'toggle-sa-disable') { store.toggleServiceAccountDisabled(el.dataset.email); return; }
  if (a === 'toggle-key-disable') { store.toggleKeyDisabled(el.dataset.email, el.dataset.key); return; }
  if (a === 'delete-sa-key') { store.deleteServiceAccountKey(el.dataset.email, el.dataset.key); return; }
  if (a === 'bind-wif-quick') {
    const ps = `principalSet://iam.googleapis.com/projects/${el.dataset.projnum}/locations/global/workloadIdentityPools/${el.dataset.pool}/attribute.repository/acme/checkout-api`;
    openGrantModal(`projects/${el.dataset.project}`, ps, 'roles/iam.workloadIdentityUser');
    return;
  }
  if (a === 'open-create-role-modal') { openCreateRoleModal(); return; }
  if (a === 'open-compare-roles') { openCompareRolesModal(); return; }
  if (a === 'inspect-role') {
    const r = engine.getRole(store.state, el.dataset.role);
    if (!r) return;
    openModal(r.title, `<div class="mono" style="font-size:12px;margin-bottom:8px;color:var(--fg-muted)">${esc(r.name)}</div><p>${esc(r.description)}</p><div style="display:flex;flex-wrap:wrap;gap:5px">${r.permissions.map(p => `<span class="chip chip-neutral mono">${esc(p)}</span>`).join('')}</div>`, `<button class="btn btn-primary" data-action="close-modal">Close</button>`);
    return;
  }
  if (a === 'delete-role') { store.deleteCustomRole(el.dataset.role); return; }
  if (a === 'undelete-role') { store.undeleteCustomRole(el.dataset.role); return; }
  if (a === 'set-org-policy') {
    const val = el.dataset.val === 'inherit' ? null : el.dataset.val === 'true';
    store.setOrgPolicy(el.dataset.constraint, el.dataset.node, val);
    return;
  }
  if (a === 'run-troubleshoot') {
    ui.tsForm = {
      principal: document.getElementById('ts-principal').value.trim(),
      permission: document.getElementById('ts-permission').value.trim(),
      resourceId: document.getElementById('ts-resource').value,
      simTime: document.getElementById('ts-time').value.trim(),
      ip: document.getElementById('ts-ip').value.trim(),
      resourceName: document.getElementById('ts-resname').value.trim(),
      sourceProject: document.getElementById('ts-source-proj').value,
      deviceTrusted: document.getElementById('ts-device-trusted').checked
    };
    ui.lastTrace = engine.evaluateAccess(store.state, ui.tsForm.principal, ui.tsForm.permission, ui.tsForm.resourceId, ui.tsForm);
    renderAll();
    return;
  }
  if (a === 'ts-preset') {
    if (el.dataset.preset === 'inc401') {
      ui.tsForm = { principal: 'serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com', permission: 'secretmanager.versions.access', resourceId: 'secrets/secret-stripe-live-key', simTime: store.state.meta.simTime, ip: '10.20.4.18', resourceName: '', sourceProject: 'projects/prod-payments-core', deviceTrusted: false };
    } else if (el.dataset.preset === 'inc402') {
      ui.tsForm = { principal: 'user:alice.chen@acme-global.internal', permission: 'storage.objects.delete', resourceId: 'buckets/acme-dev-artifacts', simTime: store.state.meta.simTime, ip: '10.20.3.11', resourceName: '', sourceProject: '', deviceTrusted: false };
    } else if (el.dataset.preset === 'vpc411') {
      ui.tsForm = { principal: 'serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com', permission: 'storage.objects.get', resourceId: 'buckets/acme-pci-settlements', simTime: store.state.meta.simTime, ip: '35.200.14.9', resourceName: '', sourceProject: 'projects/prod-analytics-lake', deviceTrusted: false };
    } else if (el.dataset.preset === 'pab412') {
      ui.tsForm = { principal: 'user:contractor.leo@partner-vendor.io', permission: 'storage.objects.get', resourceId: 'buckets/acme-pci-settlements', simTime: store.state.meta.simTime, ip: '10.20.1.10', resourceName: '', sourceProject: '', deviceTrusted: false };
    } else {
      ui.tsForm = { principal: 'user:alice.chen@acme-global.internal', permission: 'compute.instances.start', resourceId: 'compute/vm-payment-gw-01', simTime: store.state.meta.simTime, ip: '203.0.113.55', resourceName: '', sourceProject: '', deviceTrusted: false };
    }
    ui.lastTrace = engine.evaluateAccess(store.state, ui.tsForm.principal, ui.tsForm.permission, ui.tsForm.resourceId, ui.tsForm);
    renderAll();
    return;
  }
  if (a === 'zt-subtab') { ui.ztSubTab = el.dataset.val; renderAll(); return; }
  if (a === 'toggle-perim-mode') { store.setPerimeterMode(el.dataset.perim, el.dataset.mode); return; }
  if (a === 'delete-ingress-rule') { store.deleteVpcIngressRule(el.dataset.perim, el.dataset.rule); return; }
  if (a === 'open-ingress-modal') {
    const pid = el.dataset.perim;
    openModal(
      `Add VPC-SC Ingress Rule on ${pid}`,
      `
        <div class="form-group"><label>Rule Title</label><input class="input" id="ing-title" value="ETL Analytics Cross-Perimeter Read" /></div>
        <div class="form-group"><label>From Identity</label><input class="input mono" id="ing-id" value="serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com" /></div>
        <div class="form-group">
          <label>From Project</label>
          <select class="select mono" id="ing-proj">
            ${store.state.resources.filter(r => r.type === 'project').map(p => `<option value="${esc(p.id)}" ${p.id === 'projects/prod-analytics-lake' ? 'selected' : ''}>${esc(p.id)}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Allowed Services (comma-separated)</label><input class="input mono" id="ing-svcs" value="storage.googleapis.com" /></div>
      `,
      `<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" id="btn-save-ing">Save Ingress Rule</button>`
    );
    document.getElementById('btn-save-ing').addEventListener('click', () => {
      const res = store.addVpcIngressRule(pid, {
        title: document.getElementById('ing-title').value,
        fromIdentity: document.getElementById('ing-id').value,
        fromProject: document.getElementById('ing-proj').value,
        services: document.getElementById('ing-svcs').value.split(',')
      });
      if (!res.ok) { showToast({ type: 'error', text: res.error }); return; }
      closeModal();
    });
    return;
  }
  if (a === 'toggle-pab') { store.togglePabPolicy(el.dataset.pab); return; }
  if (a === 'open-pab-modal') {
    const projs = store.state.resources.filter(r => r.type === 'project' || r.type === 'folder');
    openModal(
      'Create Principal Access Boundary (PAB v3)',
      `
        <div class="form-group"><label>Policy ID</label><input class="input mono" id="pab-id" placeholder="pab-vendor-ceiling" /></div>
        <div class="form-group"><label>Display Name</label><input class="input" id="pab-name" placeholder="Vendor Max Resource Scope" /></div>
        <div class="form-group"><label>Bound Principals (comma-separated)</label><input class="input mono" id="pab-principals" placeholder="user:contractor.leo@partner-vendor.io" /></div>
        <div class="form-group">
          <label>Allowed Resources (ceiling)</label>
          <div class="perm-grid" style="max-height:160px">
            ${projs.map(p => `<label class="perm-item"><input type="checkbox" class="pab-res-cb" value="${esc(p.id)}" /><span class="mono">${esc(p.id)}</span></label>`).join('')}
          </div>
        </div>
      `,
      `<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" id="btn-save-pab">Create PAB Policy</button>`
    );
    document.getElementById('btn-save-pab').addEventListener('click', () => {
      const allowed = [...document.querySelectorAll('.pab-res-cb:checked')].map(c => c.value);
      const res = store.upsertPabPolicy({
        id: document.getElementById('pab-id').value,
        displayName: document.getElementById('pab-name').value,
        enabled: true,
        principalBindings: document.getElementById('pab-principals').value.split(',').map(s => s.trim()).filter(Boolean),
        allowedResources: allowed
      });
      if (!res.ok) { showToast({ type: 'error', text: res.error }); return; }
      closeModal();
    });
    return;
  }
  if (a === 'edit-workforce-cond') {
    const pool = store.state.workforcePools.find(p => p.id === el.dataset.pool);
    const prov = pool?.providers?.find(p => p.id === el.dataset.provider);
    if (!prov) return;
    openModal(
      `Edit SAML Condition — ${prov.id}`,
      `
        <div class="alert alert-info">Tip: Append <code>&amp;&amp; assertion.attributes.mfa_verified == 'true'</code> so non-MFA Okta logins are rejected.</div>
        <div class="form-group"><label>Attribute Condition</label><textarea class="textarea mono" id="wf-cond">${esc(prov.attributeCondition)}</textarea></div>
        <button type="button" class="btn btn-sm" id="btn-wf-mfa-preset">Apply MFA Hardening Preset</button>
      `,
      `<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-primary" id="btn-save-wf">Save Condition</button>`
    );
    document.getElementById('btn-wf-mfa-preset').addEventListener('click', () => {
      document.getElementById('wf-cond').value = "(assertion.attributes.dept == 'Finance' || assertion.attributes.dept == 'Security') && assertion.attributes.mfa_verified == 'true'";
    });
    document.getElementById('btn-save-wf').addEventListener('click', () => {
      store.updateWorkforceCondition(pool.id, prov.id, document.getElementById('wf-cond').value);
      closeModal();
    });
    return;
  }
  if (a === 'bind-workforce-quick') {
    const ps = `principalSet://iam.googleapis.com/locations/global/workforcePools/${el.dataset.pool}/group/finops-analysts`;
    openGrantModal('projects/prod-analytics-lake', ps, 'roles/bigquery.dataViewer');
    return;
  }
  if (a === 'run-simulation') {
    ui.simForm = {
      resourceId: document.getElementById('sim-resource').value,
      action: document.getElementById('sim-action').value,
      member: document.getElementById('sim-member').value.trim(),
      role: document.getElementById('sim-role').value,
      replaceWithRole: document.getElementById('sim-replace').value
    };
    const res = engine.runPolicySimulation(store.state, ui.simForm);
    store.saveSimulation(res);
    return;
  }
  if (a === 'apply-simulation') {
    const m = store.state.lastSimulation?.mutation;
    if (!m) return;
    if (m.action === 'REMOVE') store.removeAllowBinding(m.resourceId, m.role, m.member);
    else if (m.action === 'ADD') store.addAllowBinding(m.resourceId, m.member, m.role);
    else store.replaceAllowBinding(m.resourceId, m.role, m.replaceWithRole, m.member);
    store.saveSimulation(null);
    return;
  }
  if (a === 'apply-rec') {
    const type = el.dataset.type;
    const p = JSON.parse(el.dataset.payload);
    if (type === 'ENFORCE_ORG_POLICY') store.setOrgPolicy(p.constraintId, p.nodeId, true);
    else if (type === 'REMOVE_BINDING') store.removeAllowBinding(p.resourceId, p.role, p.member);
    else if (type === 'REPLACE_BINDING') store.replaceAllowBinding(p.resourceId, p.oldRole, p.newRole, p.member);
    else if (type === 'DELETE_KEY') store.deleteServiceAccountKey(p.email, p.keyId);
    else if (type === 'NAVIGATE_IAM') { store.setSelectedNode(p.resourceId); ui.tab = 'iam'; renderAll(); }
    return;
  }
  if (a === 'open-pam-request-modal') { openPamRequestModal(); return; }
  if (a === 'pam-approve') { store.approvePamGrant(el.dataset.grant); return; }
  if (a === 'pam-deny') { store.denyPamGrant(el.dataset.grant); return; }
  if (a === 'pam-revoke') { store.revokePamGrant(el.dataset.grant); return; }
  if (a === 'inspect-log') {
    const log = store.state.auditLogs.find(l => l.id === el.dataset.log);
    if (!log) return;
    const payload = {
      insertId: log.id,
      timestamp: log.timestamp,
      severity: log.severity,
      logName: `projects/${store.state.meta.currentProjectId}/logs/cloudaudit.googleapis.com%2F${log.logName.toLowerCase()}`,
      protoPayload: {
        '@type': 'type.googleapis.com/google.cloud.audit.AuditLog',
        methodName: log.methodName,
        resourceName: log.resource,
        authenticationInfo: { principalEmail: log.principal },
        requestMetadata: { callerIp: log.callerIp },
        status: log.status,
        request: log.request || {}
      }
    };
    openModal(`Audit Log: ${log.id}`, `<p style="font-size:12.5px;margin-top:0">${esc(log.summary)}</p><pre class="code-block">${esc(JSON.stringify(payload, null, 2))}</pre>`, `<button class="btn" data-action="copy-text" data-copy="${esc(JSON.stringify(payload, null, 2))}">Copy JSON</button><button class="btn btn-primary" data-action="close-modal">Close</button>`);
    return;
  }
  if (a === 'copy-text') {
    navigator.clipboard?.writeText(el.dataset.copy).then(
      () => showToast({ type: 'success', text: 'Copied to clipboard.' }),
      () => showToast({ type: 'info', text: 'Select text manually to copy.' })
    );
  }
});

// Header Controls
document.getElementById('brand-home').addEventListener('click', () => { ui.tab = 'overview'; renderAll(); });
document.getElementById('btn-resource-picker').addEventListener('click', openResourcePickerModal);
document.getElementById('btn-posture-pill').addEventListener('click', () => { ui.tab = 'analyzer'; ui.anSubTab = 'recommender'; renderAll(); });
document.getElementById('btn-tickets-pill').addEventListener('click', () => { ui.tab = 'overview'; renderAll(); });
document.getElementById('btn-shell-toggle').addEventListener('click', () => toggleShell());
document.getElementById('btn-shell-close').addEventListener('click', () => toggleShell(false));
document.getElementById('btn-theme-toggle').addEventListener('click', () => store.toggleTheme());
document.getElementById('btn-export').addEventListener('click', openExportModal);
document.getElementById('btn-reset').addEventListener('click', () => {
  openModal(
    'Reset Simulator Environment?',
    '<p>This restores all policies, service accounts, custom roles, PAM requests, audit logs, and tickets back to the initial Acme Global incident baseline.</p>',
    `<button class="btn" data-action="close-modal">Cancel</button><button class="btn btn-danger" id="btn-confirm-reset">Reset Everything</button>`
  );
  document.getElementById('btn-confirm-reset').addEventListener('click', () => {
    ui.activeTicketId = null;
    ui.lastTrace = null;
    store.reset();
    closeModal();
  });
});
document.getElementById('btn-menu-toggle').addEventListener('click', () => sidebar.classList.toggle('open'));
modalBackdrop.addEventListener('click', closeModal);

// Global Search jumps into Policy Analyzer query
document.getElementById('global-search').addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    ui.analyzerForm.query = e.target.value;
    ui.tab = 'analyzer';
    ui.anSubTab = 'query';
    renderAll();
  }
});

// Cloud Shell Form & History
document.getElementById('shell-form').addEventListener('submit', e => {
  e.preventDefault();
  const val = shellInput.value;
  shellInput.value = '';
  runShellCmd(val);
});
shellInput.addEventListener('keydown', e => {
  if (e.key === 'ArrowUp' && ui.shellHistory.length) {
    ui.shellHistoryIdx = Math.max(0, ui.shellHistoryIdx - 1);
    shellInput.value = ui.shellHistory[ui.shellHistoryIdx];
    e.preventDefault();
  } else if (e.key === 'ArrowDown' && ui.shellHistory.length) {
    ui.shellHistoryIdx = Math.min(ui.shellHistory.length, ui.shellHistoryIdx + 1);
    shellInput.value = ui.shellHistory[ui.shellHistoryIdx] || '';
    e.preventDefault();
  }
});
document.querySelectorAll('.shell-quick').forEach(btn => {
  btn.addEventListener('click', () => runShellCmd(btn.dataset.cmd));
});

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === '/' && document.activeElement.tagName !== 'INPUT' && document.activeElement.tagName !== 'TEXTAREA') {
    e.preventDefault();
    document.getElementById('global-search')?.focus();
  }
  if (e.ctrlKey && e.key === '`') {
    e.preventDefault();
    toggleShell();
  }
});

store.subscribe(renderAll);
renderAll();
