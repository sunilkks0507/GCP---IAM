import assert from 'node:assert/strict';
import { IamStore } from '../src/store.js';
import { TICKETS } from '../src/seed.js';
import * as engine from '../src/engine.js';
import { executeCommand } from '../src/cli.js';

function freshStore() {
  return new IamStore();
}

// 1. All 13 tickets must initially FAIL (real unresolved tasks!)
{
  const store = freshStore();
  for (const t of TICKETS) {
    const res = t.verify(store.state, engine);
    assert.equal(res.passed, false, `Expected ticket ${t.id} to fail initially, but got passed=true`);
  }
  console.log(`✓ All ${TICKETS.length} tickets start unresolved`);
}

// 2. INC-401: Secret access denied initially, granted via least privilege, rejects Editor
{
  const store = freshStore();
  const sa = 'serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com';
  const before = engine.evaluateAccess(store.state, sa, 'secretmanager.versions.access', 'secrets/secret-stripe-live-key');
  assert.equal(before.allowed, false);

  // Broad role rejected by ticket verifier
  store.addAllowBinding('projects/prod-payments-core', sa, 'roles/editor');
  assert.equal(TICKETS.find(t => t.id === 'INC-401').verify(store.state, engine).passed, false);

  store.removeAllowBinding('projects/prod-payments-core', 'roles/editor', sa);
  store.addAllowBinding('secrets/secret-stripe-live-key', sa, 'roles/secretmanager.secretAccessor');
  assert.equal(store.verifyTicket('INC-401').passed, true);
  console.log('✓ INC-401 least-privilege secret access verified');
}

// 3. INC-402: Deny Policy v2 overrides inherited Allow, exceptionPrincipals resolves for SRE only
{
  const store = freshStore();
  const aliceBefore = engine.evaluateAccess(store.state, 'user:alice.chen@acme-global.internal', 'storage.objects.delete', 'buckets/acme-dev-artifacts');
  assert.equal(aliceBefore.allowed, false);
  assert.equal(aliceBefore.verdict, 'DENIED_BY_DENY_POLICY');

  const dp = store.state.denyPolicies.find(d => d.id === 'deny-nonprod-bucket-delete');
  dp.rules[0].exceptionPrincipals.push('group:platform-sre@acme-global.internal');
  store.upsertDenyPolicy(dp);

  const aliceAfter = engine.evaluateAccess(store.state, 'user:alice.chen@acme-global.internal', 'storage.objects.delete', 'buckets/acme-dev-artifacts');
  assert.equal(aliceAfter.allowed, true);
  assert.equal(store.verifyTicket('INC-402').passed, true);
  console.log('✓ INC-402 Deny v2 override & transitive group exception verified');
}

// 4. REQ-403: CEL Condition time expiry + resource.name.startsWith
{
  const store = freshStore();
  const cond = {
    title: 'partner-ro',
    expression: 'request.time < timestamp("2027-01-15T00:00:00Z") && resource.name.startsWith("//storage.googleapis.com/projects/_/buckets/acme-datalake-raw/objects/partner-ro/")'
  };
  assert.equal(store.addAllowBinding('buckets/acme-datalake-raw', 'user:contractor.leo@partner-vendor.io', 'roles/storage.objectViewer', cond).ok, true);
  assert.equal(store.verifyTicket('REQ-403').passed, true);

  // Wrong prefix must be denied
  const badPrefix = engine.evaluateAccess(store.state, 'user:contractor.leo@partner-vendor.io', 'storage.objects.get', 'buckets/acme-datalake-raw', {
    simTime: '2026-12-25T12:00:00Z',
    resourceName: '//storage.googleapis.com/projects/_/buckets/acme-datalake-raw/objects/private/secrets.csv'
  });
  assert.equal(badPrefix.allowed, false);
  console.log('✓ REQ-403 CEL time & prefix scoping verified');
}

// 5. CEL origin.ip check on alice.chen compute.instanceAdmin.v1
{
  const store = freshStore();
  const corpOk = engine.evaluateAccess(store.state, 'user:alice.chen@acme-global.internal', 'compute.instances.start', 'compute/vm-payment-gw-01', { ip: '10.20.99.5' });
  const extDenied = engine.evaluateAccess(store.state, 'user:alice.chen@acme-global.internal', 'compute.instances.start', 'compute/vm-payment-gw-01', { ip: '203.0.113.5' });
  assert.equal(corpOk.allowed, true);
  assert.equal(extDenied.allowed, false);
  assert.equal(extDenied.verdict, 'CONDITION_NOT_MET');
  console.log('✓ CEL origin.ip evaluation verified');
}

// 6. SEC-404: Public access removal + Org Policy enforcement blocks future allUsers
{
  const store = freshStore();
  store.removeAllowBinding('buckets/acme-pci-settlements', 'roles/storage.objectViewer', 'allUsers');
  store.setOrgPolicy('constraints/storage.publicAccessPrevention', 'organizations/901234567890', true);
  store.setOrgPolicy('constraints/iam.allowedPolicyMemberDomains', 'organizations/901234567890', true);
  assert.equal(store.verifyTicket('SEC-404').passed, true);

  const blocked = store.addAllowBinding('buckets/acme-dev-artifacts', 'allUsers', 'roles/storage.objectViewer');
  assert.equal(blocked.ok, false);
  const blockedExt = store.addAllowBinding('projects/dev-app-sandbox', 'user:outsider@evil.example', 'roles/viewer');
  assert.equal(blockedExt.ok, false);
  console.log('✓ SEC-404 Org Policy preventive enforcement verified');
}

// 7. IAM-405: Custom Role lifecycle & soft-delete/undelete
{
  const store = freshStore();
  const created = store.createCustomRole({
    scope: 'projects/prod-analytics-lake',
    roleId: 'dataAnalystSafeRead',
    title: 'Data Analyst Safe Read',
    permissions: ['bigquery.datasets.get', 'bigquery.tables.get', 'bigquery.tables.list', 'bigquery.tables.getData', 'bigquery.jobs.create']
  });
  assert.equal(created.ok, true);
  store.addAllowBinding('projects/prod-analytics-lake', 'group:data-engineers@acme-global.internal', created.fullName);
  assert.equal(store.verifyTicket('IAM-405').passed, true);

  store.deleteCustomRole(created.fullName);
  assert.equal(store.state.roles.find(r => r.name === created.fullName).deleted, true);
  store.undeleteCustomRole(created.fullName);
  assert.equal(store.state.roles.find(r => r.name === created.fullName).deleted, false);
  console.log('✓ IAM-405 custom role create/bind/delete/undelete verified');
}

// 8. SEC-406: SA Key deletion + Org Policy blocks creation + WIF binding
{
  const store = freshStore();
  store.deleteServiceAccountKey('sa-ci-deployer@dev-app-sandbox.iam.gserviceaccount.com', 'um-f7e1c92a0b');
  store.setOrgPolicy('constraints/iam.disableServiceAccountKeyCreation', 'organizations/901234567890', true);
  assert.equal(store.createServiceAccountKey('sa-ci-deployer@dev-app-sandbox.iam.gserviceaccount.com').ok, false);
  store.addAllowBinding(
    'projects/dev-app-sandbox',
    'principalSet://iam.googleapis.com/projects/662018273645/locations/global/workloadIdentityPools/github-pool/attribute.repository/acme/checkout-api',
    'roles/iam.workloadIdentityUser'
  );
  assert.equal(store.verifyTicket('SEC-406').passed, true);
  console.log('✓ SEC-406 SA key elimination & WIF verified');
}

// 9. PAM-407, IAM-408, AUD-409, IAM-410 & Policy Simulator replay
{
  const store = freshStore();
  // PAM
  const marcusBefore = engine.evaluateAccess(store.state, 'user:marcus.vance@acme-global.internal', 'compute.instances.stop', 'compute/vm-payment-gw-01');
  assert.equal(marcusBefore.allowed, false);
  store.approvePamGrant('pam-req-407', 'Approved for CHG-88412');
  const marcusAfter = engine.evaluateAccess(store.state, 'user:marcus.vance@acme-global.internal', 'compute.instances.stop', 'compute/vm-payment-gw-01');
  assert.equal(marcusAfter.allowed, true);
  assert.equal(store.verifyTicket('PAM-407').passed, true);

  // IAM-408
  store.removeAllowBinding('projects/prod-payments-core', 'roles/editor', 'serviceAccount:sa-legacy-unused@prod-payments-core.iam.gserviceaccount.com');
  assert.equal(store.verifyTicket('IAM-408').passed, true);

  // AUD-409
  store.removeAllowBinding('projects/prod-payments-core', 'roles/iam.serviceAccountTokenCreator', 'user:david.kim@acme-global.internal');
  assert.equal(store.verifyTicket('AUD-409').passed, true);

  // IAM-410 Policy Simulator must show 0 regressions replacing storage.admin -> storage.objectViewer
  const simSafe = engine.runPolicySimulation(store.state, {
    resourceId: 'projects/prod-payments-core',
    action: 'REPLACE',
    member: 'group:payments-devs@acme-global.internal',
    role: 'roles/storage.admin',
    replaceWithRole: 'roles/storage.objectViewer'
  });
  assert.equal(simSafe.safeToApply, true);
  assert.equal(simSafe.regressionCount, 0);

  // Once SEC-404 removes allUsers, removing storage.admin entirely MUST detect regressions!
  store.removeAllowBinding('buckets/acme-pci-settlements', 'roles/storage.objectViewer', 'allUsers');
  const simSafeAfterPub = engine.runPolicySimulation(store.state, {
    resourceId: 'projects/prod-payments-core',
    action: 'REPLACE',
    member: 'group:payments-devs@acme-global.internal',
    role: 'roles/storage.admin',
    replaceWithRole: 'roles/storage.objectViewer'
  });
  assert.equal(simSafeAfterPub.safeToApply, true);
  assert.equal(simSafeAfterPub.regressionCount, 0);

  const simBreak = engine.runPolicySimulation(store.state, {
    resourceId: 'projects/prod-payments-core',
    action: 'REMOVE',
    member: 'group:payments-devs@acme-global.internal',
    role: 'roles/storage.admin'
  });
  assert.equal(simBreak.safeToApply, false);
  assert.ok(simBreak.regressionCount > 0);

  store.replaceAllowBinding('projects/prod-payments-core', 'roles/storage.admin', 'roles/storage.objectViewer', 'group:payments-devs@acme-global.internal');
  assert.equal(store.verifyTicket('IAM-410').passed, true);
  console.log('✓ PAM-407, IAM-408, AUD-409, IAM-410 & Policy Simulator verified');
}

// 10. gcloud Cloud Shell CLI commands work end-to-end
{
  const store = freshStore();
  assert.ok(executeCommand('gcloud projects list', store).output.includes('prod-payments-core'));
  const tro = executeCommand('gcloud policy-troubleshoot iam secrets/secret-stripe-live-key --principal-email=serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com --permission=secretmanager.versions.access', store);
  assert.ok(tro.output.includes('NOT_GRANTED'));
  const add = executeCommand('gcloud projects add-iam-policy-binding prod-payments-core --member=serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com --role=roles/secretmanager.secretAccessor', store);
  assert.ok(add.output.includes('Updated IAM policy'));
  const tro2 = executeCommand('gcloud policy-troubleshoot iam secrets/secret-stripe-live-key --principal-email=serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com --permission=secretmanager.versions.access', store);
  assert.ok(tro2.output.includes('GRANTED'));
  const orgCmd = executeCommand('gcloud org-policies enable constraints/storage.publicAccessPrevention --org', store);
  assert.ok(orgCmd.output.includes('enforced=true'));
  console.log('✓ gcloud Cloud Shell CLI integration verified');
}

// 11. VPC-411: VPC Service Controls (DRY_RUN vs ENFORCED, Access Levels, Ingress Rules)
{
  const store = freshStore();
  const blocked = engine.evaluateAccess(store.state, 'serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com', 'storage.objects.get', 'buckets/acme-pci-settlements', {
    ip: '35.200.14.9',
    sourceProject: 'projects/prod-analytics-lake'
  });
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.verdict, 'DENIED_BY_VPC_SC');

  // Dry-run warns without blocking
  store.setPerimeterMode('perimeter-pci-prod', 'DRY_RUN');
  assert.equal(store.verifyTicket('VPC-411').passed, false);
  store.setPerimeterMode('perimeter-pci-prod', 'ENFORCED');

  // Add scoped ingress rule
  store.addVpcIngressRule('perimeter-pci-prod', {
    title: 'ETL Read Settlement Bucket',
    fromIdentity: 'serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com',
    fromProject: 'projects/prod-analytics-lake',
    services: ['storage.googleapis.com']
  });
  assert.equal(store.verifyTicket('VPC-411').passed, true);

  // Verify gcloud CLI access-context-manager
  assert.ok(executeCommand('gcloud access-context-manager perimeters list', store).output.includes('perimeter-pci-prod'));
  assert.ok(executeCommand('gcloud access-context-manager levels list', store).output.includes('corp_trusted_ip'));
  console.log('✓ VPC-411 VPC Service Controls & DRY_RUN verified');
}

// 12. PAB-412: Principal Access Boundary overrides even roles/owner!
{
  const store = freshStore();
  store.addAllowBinding('projects/prod-payments-core', 'user:contractor.leo@partner-vendor.io', 'roles/owner');
  const beforePab = engine.evaluateAccess(store.state, 'user:contractor.leo@partner-vendor.io', 'storage.objects.get', 'buckets/acme-pci-settlements', { ip: '10.20.1.10' });
  assert.equal(beforePab.allowed, true);

  store.togglePabPolicy('pab-contractors-max-scope');
  const afterPab = engine.evaluateAccess(store.state, 'user:contractor.leo@partner-vendor.io', 'storage.objects.get', 'buckets/acme-pci-settlements', { ip: '10.20.1.10' });
  assert.equal(afterPab.allowed, false);
  assert.equal(afterPab.verdict, 'DENIED_BY_PAB');
  assert.equal(store.verifyTicket('PAB-412').passed, true);

  assert.ok(executeCommand('gcloud iam principal-access-boundary-policies list', store).output.includes('pab-contractors-max-scope'));
  console.log('✓ PAB-412 Principal Access Boundary ceiling verified (blocks even roles/owner!)');
}

// 13. WKF-413: Workforce Identity Federation (Okta SAML MFA hardening & BQ binding)
{
  const store = freshStore();
  store.updateWorkforceCondition('acme-okta-pool', 'okta-saml-prod', "(assertion.attributes.dept == 'Finance' || assertion.attributes.dept == 'Security') && assertion.attributes.mfa_verified == 'true'");
  const ps = 'principalSet://iam.googleapis.com/locations/global/workforcePools/acme-okta-pool/group/finops-analysts';
  store.addAllowBinding('projects/prod-analytics-lake', ps, 'roles/bigquery.dataViewer');
  assert.equal(store.verifyTicket('WKF-413').passed, true);

  assert.ok(executeCommand('gcloud iam workforce-pools list', store).output.includes('acme-okta-pool'));
  console.log('✓ WKF-413 Workforce Identity Federation SAML MFA verified');
}

console.log('\nALL IAM SIMULATOR TESTS PASSED ✓');
