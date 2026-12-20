// Interactive Cloud Shell (`gcloud`) CLI Emulator
// Executes real queries & mutations directly against the shared live IamStore.
import * as engine from './engine.js';

function tokenize(input) {
  const tokens = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m;
  while ((m = re.exec(input)) !== null) {
    tokens.push(m[1] ?? m[2] ?? m[3]);
  }
  return tokens;
}

function getFlag(args, name) {
  for (let i = 0; i < args.length; i++) {
    if (args[i] === name && args[i + 1] !== undefined) return args[i + 1];
    if (args[i].startsWith(name + '=')) return args[i].slice(name.length + 1);
  }
  return null;
}

export function executeCommand(rawInput, store) {
  const line = (rawInput || '').trim();
  if (!line) return { output: '', clear: false };

  const args = tokenize(line);
  const cmd = args[0];

  if (cmd === 'clear') return { output: '', clear: true };
  if (cmd === 'whoami') return { output: store.state.meta.currentUser };
  if (cmd === 'pwd') return { output: `/home/iam-engineer` };
  if (cmd === 'ls') return { output: 'policies/  terraform/  audit-queries.sql  runbook-incident.md' };

  if (cmd === 'help' || (cmd === 'gcloud' && (args.length === 1 || args[1] === '--help' || args[1] === 'help'))) {
    return {
      output: [
        'Acme Cloud Shell — Interactive gcloud IAM Emulator',
        'Available commands:',
        '  gcloud config list | get-value project | set project <PROJECT_ID>',
        '  gcloud organizations list',
        '  gcloud resource-manager folders list',
        '  gcloud projects list',
        '  gcloud projects get-iam-policy <PROJECT_ID>',
        '  gcloud projects add-iam-policy-binding <PROJECT_ID> --member=<M> --role=<R> [--condition="title=T,expression=E"]',
        '  gcloud projects remove-iam-policy-binding <PROJECT_ID> --member=<M> --role=<R>',
        '  gcloud storage buckets remove-iam-policy-binding gs://<BUCKET> --member=<M> --role=<R>',
        '  gcloud storage buckets add-iam-policy-binding gs://<BUCKET> --member=<M> --role=<R>',
        '  gcloud iam service-accounts list [--project=<P>]',
        '  gcloud iam service-accounts create <ID> --display-name="<NAME>" [--project=<P>]',
        '  gcloud iam service-accounts keys list --iam-account=<EMAIL>',
        '  gcloud iam service-accounts keys create /tmp/key.json --iam-account=<EMAIL>',
        '  gcloud iam service-accounts keys delete <KEY_ID> --iam-account=<EMAIL>',
        '  gcloud iam roles list [--project=<P>] | describe <ROLE>',
        '  gcloud iam policies list [--attachment-point=<NODE>]',
        '  gcloud iam principal-access-boundary-policies list | describe <ID>',
        '  gcloud iam workforce-pools list | describe <POOL>',
        '  gcloud access-context-manager perimeters list | describe <ID> | update <ID> --mode=ENFORCED|DRY_RUN',
        '  gcloud access-context-manager levels list',
        '  gcloud org-policies list [--project=<P>] | enable <CONSTRAINT> [--org] | disable <CONSTRAINT> [--org]',
        '  gcloud policy-troubleshoot iam <RESOURCE> --principal-email=<M> --permission=<PERM> [--source-project=<P> --ip=<IP> --device-trusted]',
        '  gcloud asset search-all-iam-policies [--query=<TERM>]',
        '  gcloud logging read [FILTER] [--limit=N]',
        '  clear | whoami | help'
      ].join('\n')
    };
  }

  if (cmd !== 'gcloud') {
    return { output: `bash: ${cmd}: command not found. Type "help" for available gcloud commands.`, error: true };
  }

  const s = store.state;
  const g1 = args[1];
  const g2 = args[2];
  const g3 = args[3];

  // gcloud config
  if (g1 === 'config') {
    if (g2 === 'list') {
      return { output: `[core]\naccount = ${s.meta.currentUser}\nproject = ${s.meta.currentProjectId}\norganization = ${s.meta.orgId}` };
    }
    if (g2 === 'get-value' && g3 === 'project') {
      return { output: s.meta.currentProjectId };
    }
    if (g2 === 'set' && g3 === 'project' && args[4]) {
      const target = args[4];
      const found = s.resources.find(r => r.type === 'project' && r.projectId === target);
      if (!found) return { output: `ERROR: project [${target}] not found.`, error: true };
      store.setSelectedNode(`projects/${target}`);
      return { output: `Updated property [core/project] to [${target}].` };
    }
  }

  // gcloud organizations list
  if (g1 === 'organizations' && g2 === 'list') {
    const org = s.resources.find(r => r.type === 'organization');
    return { output: `DISPLAY_NAME            ID            DIRECTORY_CUSTOMER_ID\n${org.displayName}  ${s.meta.orgId}  C0acme99` };
  }

  // gcloud resource-manager folders list
  if (g1 === 'resource-manager' && g2 === 'folders' && g3 === 'list') {
    const rows = s.resources.filter(r => r.type === 'folder').map(f => `${f.displayName.padEnd(18)} ${f.id}`);
    return { output: `DISPLAY_NAME       ID\n${rows.join('\n')}` };
  }

  // gcloud projects ...
  if (g1 === 'projects') {
    if (g2 === 'list') {
      const rows = s.resources.filter(r => r.type === 'project')
        .map(p => `${p.projectId.padEnd(24)} ${p.projectNumber.padEnd(14)} ${p.parent}`);
      return { output: `PROJECT_ID               PROJECT_NUMBER PARENT\n${rows.join('\n')}` };
    }
    if (g2 === 'get-iam-policy' && g3) {
      const key = g3.startsWith('projects/') ? g3 : `projects/${g3}`;
      const pol = s.allowPolicies[key];
      if (!pol) return { output: `ERROR: policy for [${key}] not found.`, error: true };
      return { output: JSON.stringify(pol, null, 2) };
    }
    if (g2 === 'add-iam-policy-binding' && g3) {
      const key = g3.startsWith('projects/') ? g3 : `projects/${g3}`;
      const member = getFlag(args, '--member');
      const role = getFlag(args, '--role');
      const condRaw = getFlag(args, '--condition');
      let condition = null;
      if (condRaw) {
        const titleM = condRaw.match(/title=([^,]+)/);
        const exprM = condRaw.match(/expression=(.+)$/);
        if (exprM) condition = { title: titleM ? titleM[1] : 'cli-condition', expression: exprM[1] };
      }
      const res = store.addAllowBinding(key, member, role, condition);
      if (!res.ok) return { output: `ERROR: ${res.error}`, error: true };
      return { output: `Updated IAM policy for project [${g3}].\netag: ${s.allowPolicies[key].etag}` };
    }
    if (g2 === 'remove-iam-policy-binding' && g3) {
      const key = g3.startsWith('projects/') ? g3 : `projects/${g3}`;
      const member = getFlag(args, '--member');
      const role = getFlag(args, '--role');
      const res = store.removeAllowBinding(key, role, member);
      if (!res.ok) return { output: `ERROR: ${res.error}`, error: true };
      return { output: `Updated IAM policy for project [${g3}]. Removed ${member} from ${role}.` };
    }
  }

  // gcloud storage buckets
  if (g1 === 'storage' && g2 === 'buckets') {
    const bucketArg = args[4] || '';
    const bucketId = `buckets/${bucketArg.replace(/^gs:\/\//, '').replace(/\/$/, '')}`;
    if (g3 === 'add-iam-policy-binding') {
      const res = store.addAllowBinding(bucketId, getFlag(args, '--member'), getFlag(args, '--role'));
      return res.ok ? { output: `Updated bucket policy for ${bucketArg}.` } : { output: `ERROR: ${res.error}`, error: true };
    }
    if (g3 === 'remove-iam-policy-binding') {
      const res = store.removeAllowBinding(bucketId, getFlag(args, '--role'), getFlag(args, '--member'));
      return res.ok ? { output: `Removed binding on ${bucketArg}.` } : { output: `ERROR: ${res.error}`, error: true };
    }
  }

  // gcloud iam ...
  if (g1 === 'iam') {
    if (g2 === 'service-accounts') {
      const proj = getFlag(args, '--project') || s.meta.currentProjectId;
      if (g3 === 'list') {
        const list = s.serviceAccounts.filter(sa => !getFlag(args, '--project') || sa.projectId === proj);
        return { output: `DISPLAY_NAME                     EMAIL                                                               DISABLED\n${list.map(sa => `${sa.displayName.slice(0, 31).padEnd(32)} ${sa.email.padEnd(67)} ${sa.disabled}`).join('\n')}` };
      }
      if (g3 === 'create' && args[4]) {
        const disp = getFlag(args, '--display-name') || args[4];
        const res = store.createServiceAccount(proj, args[4], disp);
        return res.ok ? { output: `Created service account [${res.email}].` } : { output: `ERROR: ${res.error}`, error: true };
      }
      if (g3 === 'keys') {
        const sub = args[4];
        const email = getFlag(args, '--iam-account');
        const sa = s.serviceAccounts.find(x => x.email === email);
        if (!sa) return { output: `ERROR: service account [${email}] not found.`, error: true };
        if (sub === 'list') {
          if (!sa.keys.length) return { output: 'Listed 0 items.' };
          return { output: `KEY_ID           TYPE             CREATED_AT            DISABLED\n${sa.keys.map(k => `${k.id.padEnd(16)} ${k.type.padEnd(16)} ${k.createdAt.slice(0, 10).padEnd(21)} ${k.disabled}`).join('\n')}` };
        }
        if (sub === 'create') {
          const res = store.createServiceAccountKey(email);
          return res.ok ? { output: `created key [${res.keyId}] of type [json] as [${args[5] || 'key.json'}] for [${email}]` } : { output: `ERROR: ${res.error}`, error: true };
        }
        if (sub === 'delete' && args[5]) {
          const res = store.deleteServiceAccountKey(email, args[5]);
          return res.ok ? { output: `deleted key [${args[5]}] for service account [${email}]` } : { output: `ERROR: ${res.error}`, error: true };
        }
      }
    }

    if (g2 === 'roles') {
      if (g3 === 'list') {
        const proj = getFlag(args, '--project');
        const roles = s.roles.filter(r => !r.deleted && (!proj || r.scope === `projects/${proj}` || r.type !== 'CUSTOM'));
        return { output: roles.map(r => `${r.name.padEnd(56)} ${r.type.padEnd(11)} ${r.permissions.length} perms`).join('\n') };
      }
      if (g3 === 'describe' && args[4]) {
        const role = engine.getRole(s, args[4]);
        if (!role) return { output: `ERROR: role [${args[4]}] not found.`, error: true };
        return { output: JSON.stringify(role, null, 2) };
      }
    }

    if (g2 === 'policies' && g3 === 'list') {
      const node = getFlag(args, '--attachment-point');
      const list = s.denyPolicies.filter(d => !node || d.attachedTo === node);
      if (!list.length) return { output: 'Listed 0 Deny policies.' };
      return { output: list.map(d => `${d.id.padEnd(28)} ${d.attachedTo.padEnd(16)} ${d.displayName}`).join('\n') };
    }
  }

  // gcloud org-policies ...
  if (g1 === 'org-policies') {
    if (g2 === 'list') {
      const rows = Object.entries(s.orgPolicies).map(([id, p]) => {
        const eff = engine.getEffectiveOrgPolicy(s, id, s.meta.selectedNodeId);
        return `${id.padEnd(52)} ${String(eff.enforced).padEnd(8)} source=${eff.source}`;
      });
      return { output: `CONSTRAINT                                           ENFORCED SOURCE\n${rows.join('\n')}` };
    }
    if ((g2 === 'enable' || g2 === 'disable') && g3) {
      const constraint = g3.startsWith('constraints/') ? g3 : `constraints/${g3}`;
      const nodeId = args.includes('--org') ? `organizations/${s.meta.orgId}` : s.meta.selectedNodeId;
      const res = store.setOrgPolicy(constraint, nodeId, g2 === 'enable');
      return res.ok ? { output: `Set ${constraint} enforced=${g2 === 'enable'} on ${nodeId}.` } : { output: `ERROR: ${res.error}`, error: true };
    }
  }

  // gcloud policy-troubleshoot iam <resource> --principal-email= --permission= [--source-project= --ip= --device-trusted]
  if (g1 === 'policy-troubleshoot' && g2 === 'iam' && g3) {
    const principal = getFlag(args, '--principal-email') || getFlag(args, '--member');
    const perm = getFlag(args, '--permission');
    if (!principal || !perm) return { output: 'ERROR: --principal-email and --permission are required.', error: true };
    const ctx = {
      sourceProject: getFlag(args, '--source-project') || '',
      ip: getFlag(args, '--ip') || '10.20.1.10',
      deviceTrusted: args.includes('--device-trusted')
    };
    const trace = engine.evaluateAccess(s, principal, perm, g3, ctx);
    const lines = [
      `access: ${trace.allowed ? 'GRANTED' : 'NOT_GRANTED'} (${trace.verdict})`,
      `summary: ${trace.summary}`,
      'trace:'
    ];
    for (const st of trace.steps) lines.push(`  [${st.status}] ${st.stage}: ${st.detail}`);
    if (trace.remediation) lines.push(`hint: ${trace.remediation}`);
    return { output: lines.join('\n') };
  }

  // gcloud access-context-manager (VPC Service Controls)
  if (g1 === 'access-context-manager') {
    if (g2 === 'perimeters') {
      if (g3 === 'list') {
        return {
          output: `PERIMETER              MODE      PROJECTS                    INGRESS_RULES\n` +
            s.vpcPerimeters.map(p => `${p.id.padEnd(22)} ${p.enforceMode.padEnd(9)} ${p.projects.map(x => x.replace('projects/', '')).join(',').padEnd(27)} ${p.ingressPolicies.length}`).join('\n')
        };
      }
      if (g3 === 'describe' && args[4]) {
        const p = s.vpcPerimeters.find(x => x.id === args[4]);
        if (!p) return { output: `ERROR: perimeter [${args[4]}] not found.`, error: true };
        return { output: JSON.stringify(p, null, 2) };
      }
      if (g3 === 'update' && args[4]) {
        const mode = getFlag(args, '--mode');
        if (!mode) return { output: 'ERROR: specify --mode=ENFORCED or --mode=DRY_RUN', error: true };
        const res = store.setPerimeterMode(args[4], mode);
        return res.ok ? { output: `Updated perimeter [${args[4]}] mode=${mode}.` } : { output: `ERROR: ${res.error}`, error: true };
      }
    }
    if (g2 === 'levels' && g3 === 'list') {
      return { output: s.accessLevels.map(a => `${a.id.padEnd(22)} ${a.displayName}`).join('\n') };
    }
  }

  // gcloud iam principal-access-boundary-policies / workforce-pools
  if (g1 === 'iam' && g2 === 'principal-access-boundary-policies') {
    if (g3 === 'list') {
      return {
        output: `POLICY_ID                  ENABLED  ALLOWED_RESOURCES\n` +
          s.pabPolicies.map(p => `${p.id.padEnd(26)} ${String(p.enabled).padEnd(8)} ${p.allowedResources.join(', ')}`).join('\n')
      };
    }
    if (g3 === 'describe' && args[4]) {
      const p = s.pabPolicies.find(x => x.id === args[4]);
      return p ? { output: JSON.stringify(p, null, 2) } : { output: `ERROR: PAB policy [${args[4]}] not found.`, error: true };
    }
  }
  if (g1 === 'iam' && g2 === 'workforce-pools') {
    if (g3 === 'list') {
      return { output: s.workforcePools.map(p => `${p.id.padEnd(20)} ${p.parent.padEnd(28)} ${p.providers.length} provider(s)`).join('\n') };
    }
    if (g3 === 'describe' && args[4]) {
      const p = s.workforcePools.find(x => x.id === args[4]);
      return p ? { output: JSON.stringify(p, null, 2) } : { output: `ERROR: workforce pool [${args[4]}] not found.`, error: true };
    }
  }

  // gcloud asset search-all-iam-policies
  if (g1 === 'asset' && g2 === 'search-all-iam-policies') {
    const q = getFlag(args, '--query') || '';
    const rows = engine.queryPolicyAnalyzer(s, { query: q });
    if (!rows.length) return { output: 'Listed 0 matching policy bindings.' };
    return {
      output: rows.slice(0, 25).map(r => `${r.resourceId.padEnd(34)} ${r.role.padEnd(38)} ${r.member}`).join('\n') +
        (rows.length > 25 ? `\n... (${rows.length - 25} more)` : '')
    };
  }

  // gcloud logging read
  if (g1 === 'logging' && g2 === 'read') {
    const limit = Number(getFlag(args, '--limit') || 8);
    const filter = args[3] && !args[3].startsWith('--') ? args[3].toLowerCase() : '';
    const logs = s.auditLogs.filter(l => !filter || JSON.stringify(l).toLowerCase().includes(filter)).slice(0, limit);
    if (!logs.length) return { output: 'Listed 0 log entries.' };
    return {
      output: logs.map(l => `[${l.timestamp.slice(11, 19)}] ${l.severity.padEnd(8)} ${l.methodName.split('.').pop().padEnd(26)} ${l.summary}`).join('\n')
    };
  }

  return { output: `ERROR: Unrecognized command "${line}". Type "help" for supported gcloud commands.`, error: true };
}
