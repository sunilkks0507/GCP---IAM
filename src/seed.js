// Realistic Enterprise Dataset for Acme Global (acme-global.internal)
// Pure ES module compatible with both browser and Node.js.

export const SIM_BASE_DATE = '2026-12-20T15:50:00Z';

export function createInitialState() {
  return {
    meta: {
      orgDomain: 'acme-global.internal',
      orgName: 'Acme Global Corp',
      orgId: '901234567890',
      currentProjectId: 'prod-payments-core',
      selectedNodeId: 'projects/prod-payments-core',
      currentUser: 'iam-engineer@acme-global.internal',
      simTime: SIM_BASE_DATE,
      theme: 'light',
      etagCounter: 104,
      completedTickets: [],
      xp: 0,
      version: 1
    },

    // Full Resource Hierarchy: Org -> Folders -> Projects -> Concrete Resources
    resources: [
      {
        id: 'organizations/901234567890',
        type: 'organization',
        displayName: 'acme-global.internal',
        parent: null,
        tags: ['org-root', 'enterprise'],
        description: 'Top-level Organization node for Acme Global Corp'
      },
      // Folders
      {
        id: 'folders/1001',
        type: 'folder',
        displayName: 'Production',
        parent: 'organizations/901234567890',
        tags: ['env:prod', 'sox-scope'],
        description: 'Mission-critical production workloads'
      },
      {
        id: 'folders/1002',
        type: 'folder',
        displayName: 'Non-Production',
        parent: 'organizations/901234567890',
        tags: ['env:non-prod'],
        description: 'Development, QA, and staging sandboxes'
      },
      {
        id: 'folders/1003',
        type: 'folder',
        displayName: 'Shared Services',
        parent: 'organizations/901234567890',
        tags: ['env:shared', 'security-core'],
        description: 'Centralized KMS, audit logging, and SIEM hub'
      },
      // Projects
      {
        id: 'projects/prod-payments-core',
        projectId: 'prod-payments-core',
        projectNumber: '442019283741',
        type: 'project',
        displayName: 'prod-payments-core',
        parent: 'folders/1001',
        tags: ['env:prod', 'compliance:pci-dss', 'tier:1'],
        vpcPerimeter: 'perimeter-pci-prod',
        description: 'Card processing, checkout API, and settlement ledger'
      },
      {
        id: 'projects/prod-analytics-lake',
        projectId: 'prod-analytics-lake',
        projectNumber: '551928374612',
        type: 'project',
        displayName: 'prod-analytics-lake',
        parent: 'folders/1001',
        tags: ['env:prod', 'data:lakehouse'],
        vpcPerimeter: 'perimeter-data-prod',
        description: 'Enterprise BigQuery lakehouse and raw ingestion buckets'
      },
      {
        id: 'projects/dev-app-sandbox',
        projectId: 'dev-app-sandbox',
        projectNumber: '662018273645',
        type: 'project',
        displayName: 'dev-app-sandbox',
        parent: 'folders/1002',
        tags: ['env:dev', 'sandbox'],
        vpcPerimeter: null,
        description: 'Developer experimentation and integration testing'
      },
      {
        id: 'projects/staging-api-platform',
        projectId: 'staging-api-platform',
        projectNumber: '771928374650',
        type: 'project',
        displayName: 'staging-api-platform',
        parent: 'folders/1002',
        tags: ['env:staging'],
        vpcPerimeter: null,
        description: 'Pre-production API gateway and GKE staging cluster'
      },
      {
        id: 'projects/shared-security-hub',
        projectId: 'shared-security-hub',
        projectNumber: '881234567899',
        type: 'project',
        displayName: 'shared-security-hub',
        parent: 'folders/1003',
        tags: ['env:shared', 'security:kms', 'audit:sink'],
        vpcPerimeter: 'perimeter-sec-core',
        description: 'Central Cloud KMS keys, audit log sinks, and SIEM pipelines'
      },
      // Concrete Resources
      {
        id: 'buckets/acme-pci-settlements',
        fullName: '//storage.googleapis.com/projects/_/buckets/acme-pci-settlements',
        type: 'storage.bucket',
        service: 'storage.googleapis.com',
        displayName: 'gs://acme-pci-settlements',
        parent: 'projects/prod-payments-core',
        tags: ['pci', 'sensitive:high'],
        description: 'Encrypted nightly settlement CSV batches'
      },
      {
        id: 'secrets/secret-stripe-live-key',
        fullName: '//secretmanager.googleapis.com/projects/prod-payments-core/secrets/secret-stripe-live-key',
        type: 'secretmanager.secret',
        service: 'secretmanager.googleapis.com',
        displayName: 'secret-stripe-live-key',
        parent: 'projects/prod-payments-core',
        tags: ['pci', 'secret:live'],
        description: 'Live payment processor API credential'
      },
      {
        id: 'compute/vm-payment-gw-01',
        fullName: '//compute.googleapis.com/projects/prod-payments-core/zones/asia-south1-a/instances/vm-payment-gw-01',
        type: 'compute.instance',
        service: 'compute.googleapis.com',
        displayName: 'vm-payment-gw-01',
        parent: 'projects/prod-payments-core',
        attachedServiceAccount: 'sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com',
        tags: ['tier:1', 'edge'],
        description: 'Primary payment gateway Compute Engine VM'
      },
      {
        id: 'gke/gke-payments-prod',
        fullName: '//container.googleapis.com/projects/prod-payments-core/locations/asia-south1/clusters/gke-payments-prod',
        type: 'container.cluster',
        service: 'container.googleapis.com',
        displayName: 'gke-payments-prod',
        parent: 'projects/prod-payments-core',
        tags: ['k8s', 'workload-identity'],
        description: 'Production Autopilot cluster running checkout microservices'
      },
      {
        id: 'run/run-checkout-api',
        fullName: '//run.googleapis.com/projects/prod-payments-core/locations/asia-south1/services/run-checkout-api',
        type: 'run.service',
        service: 'run.googleapis.com',
        displayName: 'run-checkout-api',
        parent: 'projects/prod-payments-core',
        attachedServiceAccount: 'sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com',
        tags: ['serverless', 'payments'],
        description: 'Cloud Run checkout orchestration service'
      },
      {
        id: 'buckets/acme-datalake-raw',
        fullName: '//storage.googleapis.com/projects/_/buckets/acme-datalake-raw',
        type: 'storage.bucket',
        service: 'storage.googleapis.com',
        displayName: 'gs://acme-datalake-raw',
        parent: 'projects/prod-analytics-lake',
        tags: ['data-lake', 'pii-masked'],
        description: 'Raw analytics bucket (prefix: /partner-ro/* for external analytics)'
      },
      {
        id: 'bigquery/acme_finance_ledger',
        fullName: '//bigquery.googleapis.com/projects/prod-analytics-lake/datasets/acme_finance_ledger',
        type: 'bigquery.dataset',
        service: 'bigquery.googleapis.com',
        displayName: 'bq://acme_finance_ledger',
        parent: 'projects/prod-analytics-lake',
        tags: ['finance', 'restricted'],
        description: 'Revenue and reconciliation tables'
      },
      {
        id: 'bigquery/acme_clickstream',
        fullName: '//bigquery.googleapis.com/projects/prod-analytics-lake/datasets/acme_clickstream',
        type: 'bigquery.dataset',
        service: 'bigquery.googleapis.com',
        displayName: 'bq://acme_clickstream',
        parent: 'projects/prod-analytics-lake',
        tags: ['telemetry'],
        description: 'Web and mobile telemetry events'
      },
      {
        id: 'buckets/acme-dev-artifacts',
        fullName: '//storage.googleapis.com/projects/_/buckets/acme-dev-artifacts',
        type: 'storage.bucket',
        service: 'storage.googleapis.com',
        displayName: 'gs://acme-dev-artifacts',
        parent: 'projects/dev-app-sandbox',
        tags: ['temp', 'ci'],
        description: 'Temporary build artifacts and debug logs'
      },
      {
        id: 'compute/vm-dev-bastion',
        fullName: '//compute.googleapis.com/projects/dev-app-sandbox/zones/asia-south1-b/instances/vm-dev-bastion',
        type: 'compute.instance',
        service: 'compute.googleapis.com',
        displayName: 'vm-dev-bastion',
        parent: 'projects/dev-app-sandbox',
        attachedServiceAccount: 'sa-ci-deployer@dev-app-sandbox.iam.gserviceaccount.com',
        tags: ['bastion', 'os-login'],
        description: 'Developer bastion instance'
      },
      {
        id: 'secrets/secret-db-password-staging',
        fullName: '//secretmanager.googleapis.com/projects/staging-api-platform/secrets/secret-db-password-staging',
        type: 'secretmanager.secret',
        service: 'secretmanager.googleapis.com',
        displayName: 'secret-db-password-staging',
        parent: 'projects/staging-api-platform',
        tags: ['staging'],
        description: 'Staging PostgreSQL password'
      },
      {
        id: 'buckets/acme-audit-logs',
        fullName: '//storage.googleapis.com/projects/_/buckets/acme-audit-logs',
        type: 'storage.bucket',
        service: 'storage.googleapis.com',
        displayName: 'gs://acme-audit-logs',
        parent: 'projects/shared-security-hub',
        tags: ['immutable', 'siem'],
        description: 'Centralized Cloud Audit Log archival sink'
      },
      {
        id: 'kms/kms-pci-dek-key',
        fullName: '//cloudkms.googleapis.com/projects/shared-security-hub/locations/global/keyRings/pci-ring/cryptoKeys/kms-pci-dek-key',
        type: 'cloudkms.cryptoKey',
        service: 'cloudkms.googleapis.com',
        displayName: 'kms-pci-dek-key',
        parent: 'projects/shared-security-hub',
        tags: ['kms', 'pci'],
        description: 'CMEK key protecting PCI buckets and secrets'
      }
    ],

    // Principals: users, groups, serviceAccounts, domains, external/special
    principals: [
      { id: 'user:iam-engineer@acme-global.internal', type: 'user', name: 'You (IAM Engineer)', title: 'Principal IAM Engineer', department: 'Cloud Security' },
      { id: 'user:alice.chen@acme-global.internal', type: 'user', name: 'Alice Chen', title: 'Staff SRE', department: 'Platform' },
      { id: 'user:marcus.vance@acme-global.internal', type: 'user', name: 'Marcus Vance', title: 'Senior Cloud Engineer', department: 'Payments' },
      { id: 'user:priya.patel@acme-global.internal', type: 'user', name: 'Priya Patel', title: 'Analytics Lead', department: 'Data' },
      { id: 'user:david.kim@acme-global.internal', type: 'user', name: 'David Kim', title: 'Backend Engineer', department: 'Payments' },
      { id: 'user:elena.rostova@acme-global.internal', type: 'user', name: 'Elena Rostova', title: 'SecOps Lead', department: 'Cloud Security' },
      { id: 'user:contractor.leo@partner-vendor.io', type: 'user', name: 'Leo Martinez (Vendor)', title: 'External BI Contractor', department: 'External Partner', external: true },
      { id: 'group:platform-sre@acme-global.internal', type: 'group', name: 'platform-sre', title: 'Platform SRE Group', members: ['user:alice.chen@acme-global.internal', 'user:marcus.vance@acme-global.internal'] },
      { id: 'group:payments-devs@acme-global.internal', type: 'group', name: 'payments-devs', title: 'Payments Engineering', members: ['user:david.kim@acme-global.internal', 'user:marcus.vance@acme-global.internal'] },
      { id: 'group:data-engineers@acme-global.internal', type: 'group', name: 'data-engineers', title: 'Data Engineering Team', members: ['user:priya.patel@acme-global.internal'] },
      { id: 'group:secops-auditors@acme-global.internal', type: 'group', name: 'secops-auditors', title: 'SecOps & Compliance', members: ['user:elena.rostova@acme-global.internal', 'user:iam-engineer@acme-global.internal'] },
      { id: 'group:all-eng@acme-global.internal', type: 'group', name: 'all-eng', title: 'All Engineering (Nested)', members: ['group:platform-sre@acme-global.internal', 'group:payments-devs@acme-global.internal', 'group:data-engineers@acme-global.internal'] },
      { id: 'domain:acme-global.internal', type: 'domain', name: 'acme-global.internal', title: 'All Acme Global Workspace Users' },
      { id: 'allUsers', type: 'special', name: 'allUsers', title: 'Anyone on the public Internet', external: true },
      { id: 'allAuthenticatedUsers', type: 'special', name: 'allAuthenticatedUsers', title: 'Any signed-in Google account', external: true }
    ],

    // Service Accounts & Keys
    serviceAccounts: [
      {
        email: 'sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com',
        projectId: 'prod-payments-core',
        displayName: 'Checkout Runtime Identity',
        description: 'Attached to run-checkout-api and vm-payment-gw-01',
        disabled: false,
        uniqueId: '104928374650192837465',
        lastUsed: '2026-12-20T15:48:00Z',
        keys: [
          { id: 'gm-9a8b7c6d', type: 'SYSTEM_MANAGED', algorithm: 'KEY_ALG_RSA_2048', createdAt: '2026-12-01T00:00:00Z', expiresAt: '2026-12-15T00:00:00Z', disabled: false, lastUsed: '2026-12-20T15:48:00Z' }
        ]
      },
      {
        email: 'sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com',
        projectId: 'prod-analytics-lake',
        displayName: 'Nightly ETL Pipeline SA',
        description: 'Loads raw objects into BigQuery datasets',
        disabled: false,
        uniqueId: '109283746519283746501',
        lastUsed: '2026-12-20T04:12:00Z',
        keys: [
          { id: 'gm-3d4e5f6a', type: 'SYSTEM_MANAGED', algorithm: 'KEY_ALG_RSA_2048', createdAt: '2026-12-02T00:00:00Z', expiresAt: '2026-12-16T00:00:00Z', disabled: false, lastUsed: '2026-12-20T04:12:00Z' }
        ]
      },
      {
        email: 'sa-ci-deployer@dev-app-sandbox.iam.gserviceaccount.com',
        projectId: 'dev-app-sandbox',
        displayName: 'GitHub Actions CI Deployer',
        description: 'Deploys builds from github.com/acme/checkout-api (legacy long-lived key still present!)',
        disabled: false,
        uniqueId: '102938475610293847561',
        lastUsed: '2026-12-20T12:05:00Z',
        keys: [
          { id: 'um-f7e1c92a0b', type: 'USER_MANAGED', algorithm: 'KEY_ALG_RSA_2048', createdAt: '2026-04-24T09:15:00Z', expiresAt: '9999-12-31T23:59:59Z', disabled: false, lastUsed: '2026-12-20T12:05:00Z' },
          { id: 'gm-11aa22bb', type: 'SYSTEM_MANAGED', algorithm: 'KEY_ALG_RSA_2048', createdAt: '2026-12-05T00:00:00Z', expiresAt: '2026-12-19T00:00:00Z', disabled: false, lastUsed: '2026-12-19T14:00:00Z' }
        ]
      },
      {
        email: 'sa-terraform-admin@shared-security-hub.iam.gserviceaccount.com',
        projectId: 'shared-security-hub',
        displayName: 'Terraform Foundation Automation',
        description: 'Manages org IAM and project factory via WIF',
        disabled: false,
        uniqueId: '108877665544332211009',
        lastUsed: '2026-12-20T14:30:00Z',
        keys: [
          { id: 'gm-55cc66dd', type: 'SYSTEM_MANAGED', algorithm: 'KEY_ALG_RSA_2048', createdAt: '2026-12-06T00:00:00Z', expiresAt: '2026-12-20T00:00:00Z', disabled: false, lastUsed: '2026-12-20T14:30:00Z' }
        ]
      },
      {
        email: 'sa-legacy-unused@prod-payments-core.iam.gserviceaccount.com',
        projectId: 'prod-payments-core',
        displayName: 'Legacy Reporting Worker (Unused)',
        description: 'Migrated off in Q2 2026; retained broad permissions',
        disabled: false,
        uniqueId: '101122334455667788990',
        lastUsed: '2026-06-14T11:20:00Z',
        keys: [
          { id: 'um-00deadbeef', type: 'USER_MANAGED', algorithm: 'KEY_ALG_RSA_2048', createdAt: '2025-11-02T08:00:00Z', expiresAt: '9999-12-31T23:59:59Z', disabled: false, lastUsed: '2026-06-14T11:20:00Z' }
        ]
      },
      {
        email: 'sa-staging-api@staging-api-platform.iam.gserviceaccount.com',
        projectId: 'staging-api-platform',
        displayName: 'Staging API Service',
        description: 'Pre-production microservice runner',
        disabled: false,
        uniqueId: '105566778899001122334',
        lastUsed: '2026-12-20T15:10:00Z',
        keys: []
      }
    ],

    // Workload Identity Federation Pools
    wifPools: [
      {
        id: 'github-pool',
        projectId: 'dev-app-sandbox',
        projectNumber: '662018273645',
        displayName: 'GitHub Actions OIDC Pool',
        description: 'Federates CI/CD workflows from github.com/acme/*',
        disabled: false,
        providers: [
          {
            id: 'github-oidc',
            type: 'OIDC',
            issuerUri: 'https://token.actions.githubusercontent.com',
            attributeMapping: {
              'google.subject': 'assertion.sub',
              'attribute.actor': 'assertion.actor',
              'attribute.repository': 'assertion.repository'
            },
            attributeCondition: "assertion.repository_owner == 'acme'"
          }
        ]
      },
      {
        id: 'aws-prod-pool',
        projectId: 'prod-analytics-lake',
        projectNumber: '551928374612',
        displayName: 'AWS Cross-Cloud Ingestion',
        description: 'Allows AWS Glue jobs to read BigQuery without static keys',
        disabled: false,
        providers: [
          {
            id: 'aws-glue-provider',
            type: 'AWS',
            accountId: '334455667788',
            attributeMapping: {
              'google.subject': 'assertion.arn',
              'attribute.aws_role': 'assertion.arn.extract("assumed-role/{role}/")'
            },
            attributeCondition: "attribute.aws_role == 'acme-glue-ingest'"
          }
        ]
      }
    ],

    // All Permissions Catalog (for Custom Role studio & Troubleshooter)
    permissionsCatalog: [
      { name: 'storage.buckets.get', service: 'storage', risk: 'LOW', stage: 'GA', desc: 'Get bucket metadata' },
      { name: 'storage.buckets.list', service: 'storage', risk: 'LOW', stage: 'GA', desc: 'List buckets in a project' },
      { name: 'storage.buckets.setIamPolicy', service: 'storage', risk: 'CRITICAL', stage: 'GA', desc: 'Modify IAM policy on Cloud Storage bucket' },
      { name: 'storage.objects.get', service: 'storage', risk: 'LOW', stage: 'GA', desc: 'Read objects in Cloud Storage' },
      { name: 'storage.objects.list', service: 'storage', risk: 'LOW', stage: 'GA', desc: 'List objects in Cloud Storage' },
      { name: 'storage.objects.create', service: 'storage', risk: 'MEDIUM', stage: 'GA', desc: 'Upload/create objects in Cloud Storage' },
      { name: 'storage.objects.delete', service: 'storage', risk: 'HIGH', stage: 'GA', desc: 'Delete objects from Cloud Storage' },
      { name: 'bigquery.datasets.get', service: 'bigquery', risk: 'LOW', stage: 'GA', desc: 'Read BigQuery dataset metadata' },
      { name: 'bigquery.tables.get', service: 'bigquery', risk: 'LOW', stage: 'GA', desc: 'Read BigQuery table schema' },
      { name: 'bigquery.tables.list', service: 'bigquery', risk: 'LOW', stage: 'GA', desc: 'List BigQuery tables' },
      { name: 'bigquery.tables.getData', service: 'bigquery', risk: 'MEDIUM', stage: 'GA', desc: 'Read rows inside BigQuery tables' },
      { name: 'bigquery.tables.export', service: 'bigquery', risk: 'HIGH', stage: 'GA', desc: 'Export BigQuery table data externally' },
      { name: 'bigquery.tables.delete', service: 'bigquery', risk: 'HIGH', stage: 'GA', desc: 'Delete BigQuery tables' },
      { name: 'bigquery.tables.updateData', service: 'bigquery', risk: 'MEDIUM', stage: 'GA', desc: 'Insert/update rows in BigQuery' },
      { name: 'bigquery.jobs.create', service: 'bigquery', risk: 'LOW', stage: 'GA', desc: 'Run BigQuery query jobs' },
      { name: 'bigquery.datasets.setIamPolicy', service: 'bigquery', risk: 'CRITICAL', stage: 'GA', desc: 'Modify dataset IAM policy' },
      { name: 'secretmanager.secrets.get', service: 'secretmanager', risk: 'LOW', stage: 'GA', desc: 'Read secret metadata' },
      { name: 'secretmanager.secrets.list', service: 'secretmanager', risk: 'LOW', stage: 'GA', desc: 'List secrets in project' },
      { name: 'secretmanager.versions.access', service: 'secretmanager', risk: 'HIGH', stage: 'GA', desc: 'Access plaintext secret payload' },
      { name: 'secretmanager.versions.add', service: 'secretmanager', risk: 'MEDIUM', stage: 'GA', desc: 'Add a new secret version' },
      { name: 'secretmanager.secrets.setIamPolicy', service: 'secretmanager', risk: 'CRITICAL', stage: 'GA', desc: 'Modify secret IAM policy' },
      { name: 'compute.instances.get', service: 'compute', risk: 'LOW', stage: 'GA', desc: 'Get VM metadata' },
      { name: 'compute.instances.list', service: 'compute', risk: 'LOW', stage: 'GA', desc: 'List VMs in project' },
      { name: 'compute.instances.start', service: 'compute', risk: 'MEDIUM', stage: 'GA', desc: 'Start stopped VM instances' },
      { name: 'compute.instances.stop', service: 'compute', risk: 'MEDIUM', stage: 'GA', desc: 'Stop running VM instances' },
      { name: 'compute.instances.create', service: 'compute', risk: 'HIGH', stage: 'GA', desc: 'Create new VM instances' },
      { name: 'compute.instances.delete', service: 'compute', risk: 'HIGH', stage: 'GA', desc: 'Delete VM instances' },
      { name: 'compute.instances.setServiceAccount', service: 'compute', risk: 'CRITICAL', stage: 'GA', desc: 'Attach/swap service account on a VM' },
      { name: 'compute.instances.osLogin', service: 'compute', risk: 'MEDIUM', stage: 'GA', desc: 'SSH into VM via OS Login' },
      { name: 'container.clusters.get', service: 'container', risk: 'LOW', stage: 'GA', desc: 'Get GKE cluster metadata' },
      { name: 'container.clusters.list', service: 'container', risk: 'LOW', stage: 'GA', desc: 'List GKE clusters' },
      { name: 'container.pods.list', service: 'container', risk: 'LOW', stage: 'GA', desc: 'List Kubernetes pods' },
      { name: 'container.deployments.update', service: 'container', risk: 'HIGH', stage: 'GA', desc: 'Deploy/update workloads in GKE' },
      { name: 'run.services.get', service: 'run', risk: 'LOW', stage: 'GA', desc: 'View Cloud Run service config' },
      { name: 'run.services.invoke', service: 'run', risk: 'MEDIUM', stage: 'GA', desc: 'Invoke authenticated Cloud Run service' },
      { name: 'run.services.update', service: 'run', risk: 'HIGH', stage: 'GA', desc: 'Update Cloud Run revision/image' },
      { name: 'cloudkms.cryptoKeyVersions.useToEncrypt', service: 'cloudkms', risk: 'MEDIUM', stage: 'GA', desc: 'Encrypt data using KMS key' },
      { name: 'cloudkms.cryptoKeyVersions.useToDecrypt', service: 'cloudkms', risk: 'HIGH', stage: 'GA', desc: 'Decrypt data using KMS key' },
      { name: 'iam.serviceAccounts.get', service: 'iam', risk: 'LOW', stage: 'GA', desc: 'Get service account metadata' },
      { name: 'iam.serviceAccounts.list', service: 'iam', risk: 'LOW', stage: 'GA', desc: 'List service accounts' },
      { name: 'iam.serviceAccounts.actAs', service: 'iam', risk: 'CRITICAL', stage: 'GA', desc: 'Impersonate / attach service account to resources' },
      { name: 'iam.serviceAccounts.getAccessToken', service: 'iam', risk: 'CRITICAL', stage: 'GA', desc: 'Mint short-lived OAuth2 token as service account' },
      { name: 'iam.serviceAccounts.signJwt', service: 'iam', risk: 'CRITICAL', stage: 'GA', desc: 'Sign arbitrary JWTs as service account' },
      { name: 'iam.serviceAccountKeys.create', service: 'iam', risk: 'CRITICAL', stage: 'GA', desc: 'Create persistent downloadable JSON key' },
      { name: 'iam.serviceAccountKeys.delete', service: 'iam', risk: 'HIGH', stage: 'GA', desc: 'Delete service account keys' },
      { name: 'iam.serviceAccounts.setIamPolicy', service: 'iam', risk: 'CRITICAL', stage: 'GA', desc: 'Modify IAM policy on a service account' },
      { name: 'iam.roles.get', service: 'iam', risk: 'LOW', stage: 'GA', desc: 'Inspect role definitions' },
      { name: 'iam.roles.list', service: 'iam', risk: 'LOW', stage: 'GA', desc: 'List IAM roles' },
      { name: 'iam.roles.create', service: 'iam', risk: 'HIGH', stage: 'GA', desc: 'Create custom IAM roles' },
      { name: 'iam.roles.update', service: 'iam', risk: 'CRITICAL', stage: 'GA', desc: 'Modify custom IAM role permissions' },
      { name: 'resourcemanager.projects.get', service: 'resourcemanager', risk: 'LOW', stage: 'GA', desc: 'View project metadata' },
      { name: 'resourcemanager.projects.getIamPolicy', service: 'resourcemanager', risk: 'MEDIUM', stage: 'GA', desc: 'Read project IAM policy' },
      { name: 'resourcemanager.projects.setIamPolicy', service: 'resourcemanager', risk: 'CRITICAL', stage: 'GA', desc: 'Modify project IAM Allow policy' },
      { name: 'orgpolicy.policy.get', service: 'orgpolicy', risk: 'LOW', stage: 'GA', desc: 'Read Organization Policy constraints' },
      { name: 'orgpolicy.policy.set', service: 'orgpolicy', risk: 'CRITICAL', stage: 'GA', desc: 'Modify Organization Policy constraints' },
      { name: 'logging.logEntries.list', service: 'logging', risk: 'LOW', stage: 'GA', desc: 'Read Cloud Logging entries' },
      { name: 'logging.privateLogEntries.list', service: 'logging', risk: 'MEDIUM', stage: 'GA', desc: 'Read Data Access audit logs' },
      { name: 'policyanalyzer.activityActivities.query', service: 'policyanalyzer', risk: 'LOW', stage: 'TESTING', desc: 'Query policy activity insights (beta)' }
    ],

    // Roles: Basic, Predefined, and Custom
    roles: [
      {
        name: 'roles/owner',
        title: 'Owner (Basic)',
        type: 'BASIC',
        stage: 'GA',
        risk: 'CRITICAL',
        description: 'Full access to all resources, billing, and IAM policies. Avoid in production.',
        permissions: [
          'storage.buckets.get', 'storage.buckets.list', 'storage.buckets.setIamPolicy', 'storage.objects.get', 'storage.objects.list', 'storage.objects.create', 'storage.objects.delete',
          'bigquery.datasets.get', 'bigquery.tables.get', 'bigquery.tables.list', 'bigquery.tables.getData', 'bigquery.tables.export', 'bigquery.tables.delete', 'bigquery.tables.updateData', 'bigquery.jobs.create', 'bigquery.datasets.setIamPolicy',
          'secretmanager.secrets.get', 'secretmanager.secrets.list', 'secretmanager.versions.access', 'secretmanager.versions.add', 'secretmanager.secrets.setIamPolicy',
          'compute.instances.get', 'compute.instances.list', 'compute.instances.start', 'compute.instances.stop', 'compute.instances.create', 'compute.instances.delete', 'compute.instances.setServiceAccount', 'compute.instances.osLogin',
          'container.clusters.get', 'container.clusters.list', 'container.pods.list', 'container.deployments.update',
          'run.services.get', 'run.services.invoke', 'run.services.update',
          'cloudkms.cryptoKeyVersions.useToEncrypt', 'cloudkms.cryptoKeyVersions.useToDecrypt',
          'iam.serviceAccounts.get', 'iam.serviceAccounts.list', 'iam.serviceAccounts.actAs', 'iam.serviceAccounts.getAccessToken', 'iam.serviceAccounts.signJwt', 'iam.serviceAccountKeys.create', 'iam.serviceAccountKeys.delete', 'iam.serviceAccounts.setIamPolicy',
          'iam.roles.get', 'iam.roles.list', 'iam.roles.create', 'iam.roles.update',
          'resourcemanager.projects.get', 'resourcemanager.projects.getIamPolicy', 'resourcemanager.projects.setIamPolicy',
          'logging.logEntries.list', 'logging.privateLogEntries.list'
        ]
      },
      {
        name: 'roles/editor',
        title: 'Editor (Basic)',
        type: 'BASIC',
        stage: 'GA',
        risk: 'CRITICAL',
        description: 'Broad create/modify/delete permissions across almost all services. Violates least privilege.',
        permissions: [
          'storage.buckets.get', 'storage.buckets.list', 'storage.objects.get', 'storage.objects.list', 'storage.objects.create', 'storage.objects.delete',
          'bigquery.datasets.get', 'bigquery.tables.get', 'bigquery.tables.list', 'bigquery.tables.getData', 'bigquery.tables.export', 'bigquery.tables.delete', 'bigquery.tables.updateData', 'bigquery.jobs.create',
          'secretmanager.secrets.get', 'secretmanager.secrets.list', 'secretmanager.versions.add',
          'compute.instances.get', 'compute.instances.list', 'compute.instances.start', 'compute.instances.stop', 'compute.instances.create', 'compute.instances.delete', 'compute.instances.setServiceAccount', 'compute.instances.osLogin',
          'container.clusters.get', 'container.clusters.list', 'container.pods.list', 'container.deployments.update',
          'run.services.get', 'run.services.invoke', 'run.services.update',
          'iam.serviceAccounts.get', 'iam.serviceAccounts.list', 'iam.serviceAccounts.actAs',
          'resourcemanager.projects.get', 'resourcemanager.projects.getIamPolicy',
          'logging.logEntries.list'
        ]
      },
      {
        name: 'roles/viewer',
        title: 'Viewer (Basic)',
        type: 'BASIC',
        stage: 'GA',
        risk: 'MEDIUM',
        description: 'Broad read-only metadata across all services (does not read secret payloads or GCS objects).',
        permissions: [
          'storage.buckets.get', 'storage.buckets.list', 'bigquery.datasets.get', 'bigquery.tables.get', 'bigquery.tables.list',
          'secretmanager.secrets.get', 'secretmanager.secrets.list', 'compute.instances.get', 'compute.instances.list',
          'container.clusters.get', 'container.clusters.list', 'container.pods.list', 'run.services.get',
          'iam.serviceAccounts.get', 'iam.serviceAccounts.list', 'iam.roles.get', 'iam.roles.list',
          'resourcemanager.projects.get', 'resourcemanager.projects.getIamPolicy', 'logging.logEntries.list'
        ]
      },
      {
        name: 'roles/storage.objectViewer',
        title: 'Storage Object Viewer',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'LOW',
        description: 'Read-only access to Cloud Storage objects.',
        permissions: ['storage.objects.get', 'storage.objects.list']
      },
      {
        name: 'roles/storage.objectAdmin',
        title: 'Storage Object Admin',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'HIGH',
        description: 'Full control over GCS objects (read, create, delete) without bucket IAM control.',
        permissions: ['storage.objects.get', 'storage.objects.list', 'storage.objects.create', 'storage.objects.delete']
      },
      {
        name: 'roles/storage.admin',
        title: 'Storage Admin',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'CRITICAL',
        description: 'Full control over GCS buckets, objects, and bucket IAM policies.',
        permissions: ['storage.buckets.get', 'storage.buckets.list', 'storage.buckets.setIamPolicy', 'storage.objects.get', 'storage.objects.list', 'storage.objects.create', 'storage.objects.delete']
      },
      {
        name: 'roles/secretmanager.secretAccessor',
        title: 'Secret Manager Secret Accessor',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'HIGH',
        description: 'Allows accessing the payload of secrets.',
        permissions: ['secretmanager.versions.access']
      },
      {
        name: 'roles/secretmanager.viewer',
        title: 'Secret Manager Viewer',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'LOW',
        description: 'Allows viewing secret metadata without reading payloads.',
        permissions: ['secretmanager.secrets.get', 'secretmanager.secrets.list']
      },
      {
        name: 'roles/bigquery.dataViewer',
        title: 'BigQuery Data Viewer',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'MEDIUM',
        description: 'Read BigQuery dataset/table metadata and data.',
        permissions: ['bigquery.datasets.get', 'bigquery.tables.get', 'bigquery.tables.list', 'bigquery.tables.getData']
      },
      {
        name: 'roles/bigquery.jobUser',
        title: 'BigQuery Job User',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'LOW',
        description: 'Run BigQuery jobs (including queries) within the project.',
        permissions: ['bigquery.jobs.create']
      },
      {
        name: 'roles/bigquery.dataEditor',
        title: 'BigQuery Data Editor',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'HIGH',
        description: 'Read, update, delete, and export BigQuery tables.',
        permissions: ['bigquery.datasets.get', 'bigquery.tables.get', 'bigquery.tables.list', 'bigquery.tables.getData', 'bigquery.tables.updateData', 'bigquery.tables.delete', 'bigquery.tables.export']
      },
      {
        name: 'roles/compute.viewer',
        title: 'Compute Viewer',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'LOW',
        description: 'Read-only access to Compute Engine resources.',
        permissions: ['compute.instances.get', 'compute.instances.list']
      },
      {
        name: 'roles/compute.instanceAdmin.v1',
        title: 'Compute Instance Admin (v1)',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'HIGH',
        description: 'Full control over Compute Engine VM instances.',
        permissions: ['compute.instances.get', 'compute.instances.list', 'compute.instances.start', 'compute.instances.stop', 'compute.instances.create', 'compute.instances.delete', 'compute.instances.setServiceAccount']
      },
      {
        name: 'roles/compute.osLogin',
        title: 'Compute OS Login',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'MEDIUM',
        description: 'Log in to Compute Engine instances as standard non-root user.',
        permissions: ['compute.instances.osLogin', 'compute.instances.get']
      },
      {
        name: 'roles/container.developer',
        title: 'Kubernetes Engine Developer',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'MEDIUM',
        description: 'Deploy and view workloads inside GKE clusters.',
        permissions: ['container.clusters.get', 'container.clusters.list', 'container.pods.list', 'container.deployments.update']
      },
      {
        name: 'roles/run.invoker',
        title: 'Cloud Run Invoker',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'LOW',
        description: 'Invoke authenticated Cloud Run services.',
        permissions: ['run.services.invoke']
      },
      {
        name: 'roles/run.developer',
        title: 'Cloud Run Developer',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'MEDIUM',
        description: 'Deploy and inspect Cloud Run services.',
        permissions: ['run.services.get', 'run.services.invoke', 'run.services.update']
      },
      {
        name: 'roles/cloudkms.cryptoKeyEncrypterDecrypter',
        title: 'Cloud KMS CryptoKey Encrypter/Decrypter',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'HIGH',
        description: 'Encrypt and decrypt data with Cloud KMS keys.',
        permissions: ['cloudkms.cryptoKeyVersions.useToEncrypt', 'cloudkms.cryptoKeyVersions.useToDecrypt']
      },
      {
        name: 'roles/iam.serviceAccountUser',
        title: 'Service Account User',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'HIGH',
        description: 'Act as / attach a service account to Compute Engine, Cloud Run, etc.',
        permissions: ['iam.serviceAccounts.actAs', 'iam.serviceAccounts.get', 'iam.serviceAccounts.list']
      },
      {
        name: 'roles/iam.serviceAccountTokenCreator',
        title: 'Service Account Token Creator',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'CRITICAL',
        description: 'Impersonate service accounts by minting OAuth2 access tokens or signing JWTs.',
        permissions: ['iam.serviceAccounts.getAccessToken', 'iam.serviceAccounts.signJwt', 'iam.serviceAccounts.get']
      },
      {
        name: 'roles/iam.serviceAccountKeyAdmin',
        title: 'Service Account Key Admin',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'CRITICAL',
        description: 'Create and delete persistent service account JSON keys.',
        permissions: ['iam.serviceAccountKeys.create', 'iam.serviceAccountKeys.delete', 'iam.serviceAccounts.get', 'iam.serviceAccounts.list']
      },
      {
        name: 'roles/iam.workloadIdentityUser',
        title: 'Workload Identity User',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'MEDIUM',
        description: 'Allows federated external identities or GKE Pods to impersonate a Service Account.',
        permissions: ['iam.serviceAccounts.getAccessToken', 'iam.serviceAccounts.get']
      },
      {
        name: 'roles/iam.securityAdmin',
        title: 'Security Admin',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'CRITICAL',
        description: 'Full IAM policy read/write access on projects and resources.',
        permissions: ['resourcemanager.projects.get', 'resourcemanager.projects.getIamPolicy', 'resourcemanager.projects.setIamPolicy', 'iam.roles.get', 'iam.roles.list', 'iam.serviceAccounts.get', 'iam.serviceAccounts.list', 'logging.logEntries.list']
      },
      {
        name: 'roles/iam.securityReviewer',
        title: 'Security Reviewer',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'LOW',
        description: 'Read-only access to IAM policies, roles, and audit configurations.',
        permissions: ['resourcemanager.projects.get', 'resourcemanager.projects.getIamPolicy', 'iam.roles.get', 'iam.roles.list', 'iam.serviceAccounts.get', 'iam.serviceAccounts.list', 'orgpolicy.policy.get']
      },
      {
        name: 'roles/iam.roleAdmin',
        title: 'Role Administrator',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'CRITICAL',
        description: 'Create, update, delete, and undelete custom IAM roles.',
        permissions: ['iam.roles.get', 'iam.roles.list', 'iam.roles.create', 'iam.roles.update']
      },
      {
        name: 'roles/logging.viewer',
        title: 'Logs Viewer',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'LOW',
        description: 'View Admin Activity and standard logs.',
        permissions: ['logging.logEntries.list']
      },
      {
        name: 'roles/logging.privateLogViewer',
        title: 'Private Logs Viewer',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'MEDIUM',
        description: 'View Data Access audit logs and sensitive logs.',
        permissions: ['logging.logEntries.list', 'logging.privateLogEntries.list']
      },
      {
        name: 'roles/orgpolicy.policyAdmin',
        title: 'Organization Policy Administrator',
        type: 'PREDEFINED',
        stage: 'GA',
        risk: 'CRITICAL',
        description: 'Modify Organization Policy constraints across the hierarchy.',
        permissions: ['orgpolicy.policy.get', 'orgpolicy.policy.set']
      },
      // Sample Pre-existing Custom Role
      {
        name: 'organizations/901234567890/roles/acmeBreakGlassAuditor',
        title: 'Acme Break-Glass Auditor',
        type: 'CUSTOM',
        scope: 'organizations/901234567890',
        stage: 'GA',
        risk: 'LOW',
        etag: 'BwYabc123=',
        deleted: false,
        description: 'Org custom role for read-only incident triage across audit logs and IAM.',
        permissions: ['resourcemanager.projects.getIamPolicy', 'logging.logEntries.list', 'logging.privateLogEntries.list', 'orgpolicy.policy.get', 'iam.serviceAccounts.list']
      }
    ],

    // IAM Allow Policies (v3) keyed by resource id
    allowPolicies: {
      'organizations/901234567890': {
        version: 3,
        etag: 'BwY1000org=',
        bindings: [
          { id: 'b-org-1', role: 'roles/iam.securityAdmin', members: ['user:iam-engineer@acme-global.internal'] },
          { id: 'b-org-2', role: 'roles/orgpolicy.policyAdmin', members: ['user:iam-engineer@acme-global.internal', 'group:secops-auditors@acme-global.internal'] },
          { id: 'b-org-3', role: 'roles/iam.roleAdmin', members: ['user:iam-engineer@acme-global.internal'] },
          { id: 'b-org-4', role: 'organizations/901234567890/roles/acmeBreakGlassAuditor', members: ['group:secops-auditors@acme-global.internal'] },
          { id: 'b-org-5', role: 'roles/iam.securityReviewer', members: ['group:platform-sre@acme-global.internal'] },
          { id: 'b-org-6', role: 'roles/viewer', members: ['serviceAccount:sa-terraform-admin@shared-security-hub.iam.gserviceaccount.com'] }
        ]
      },
      'folders/1001': {
        version: 3,
        etag: 'BwY1001prod=',
        bindings: [
          { id: 'b-fprod-1', role: 'roles/logging.viewer', members: ['group:platform-sre@acme-global.internal'] },
          { id: 'b-fprod-2', role: 'roles/compute.viewer', members: ['group:platform-sre@acme-global.internal'] }
        ]
      },
      'folders/1002': {
        version: 3,
        etag: 'BwY1002nonprod=',
        bindings: [
          { id: 'b-fnon-1', role: 'roles/storage.objectAdmin', members: ['group:platform-sre@acme-global.internal'] },
          { id: 'b-fnon-2', role: 'roles/compute.osLogin', members: ['group:all-eng@acme-global.internal'] }
        ]
      },
      'folders/1003': {
        version: 3,
        etag: 'BwY1003shared=',
        bindings: [
          { id: 'b-fsh-1', role: 'roles/logging.privateLogViewer', members: ['group:secops-auditors@acme-global.internal'] }
        ]
      },
      'projects/prod-payments-core': {
        version: 3,
        etag: 'BwY1004pay=',
        bindings: [
          // INC-401: sa-checkout-runtime lacks secretmanager.secretAccessor on secret-stripe-live-key!
          { id: 'b-pay-1', role: 'roles/run.invoker', members: ['serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com'] },
          { id: 'b-pay-2', role: 'roles/secretmanager.viewer', members: ['serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com'] },
          // IAM-408 & IAM-410: overly broad grants to clean up
          { id: 'b-pay-3', role: 'roles/editor', members: ['serviceAccount:sa-legacy-unused@prod-payments-core.iam.gserviceaccount.com'] },
          { id: 'b-pay-4', role: 'roles/storage.admin', members: ['group:payments-devs@acme-global.internal'] },
          // AUD-409: suspicious privilege escalation left behind by compromised or rogue action!
          { id: 'b-pay-5', role: 'roles/iam.serviceAccountTokenCreator', members: ['user:david.kim@acme-global.internal'] },
          { id: 'b-pay-6', role: 'roles/container.developer', members: ['group:payments-devs@acme-global.internal'] },
          {
            id: 'b-pay-7',
            role: 'roles/compute.instanceAdmin.v1',
            members: ['user:alice.chen@acme-global.internal'],
            condition: {
              title: 'corp-ip-only',
              description: 'Allow VM admin actions only from Acme corporate VPN CIDR',
              expression: "origin.ip.startsWith('10.20.')"
            }
          }
        ]
      },
      'buckets/acme-pci-settlements': {
        version: 3,
        etag: 'BwY1005pci=',
        bindings: [
          // SEC-404: CRITICAL public bucket exposure!
          { id: 'b-pci-1', role: 'roles/storage.objectViewer', members: ['allUsers'] },
          { id: 'b-pci-2', role: 'roles/storage.objectViewer', members: ['group:secops-auditors@acme-global.internal'] }
        ]
      },
      'projects/prod-analytics-lake': {
        version: 3,
        etag: 'BwY1006lake=',
        bindings: [
          { id: 'b-lake-1', role: 'roles/bigquery.jobUser', members: ['serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com'] },
          { id: 'b-lake-2', role: 'roles/bigquery.dataEditor', members: ['serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com'] },
          { id: 'b-lake-3', role: 'roles/bigquery.dataEditor', members: ['group:data-engineers@acme-global.internal'] },
          { id: 'b-lake-4', role: 'roles/storage.objectViewer', members: ['serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com'] }
        ]
      },
      'projects/dev-app-sandbox': {
        version: 3,
        etag: 'BwY1007dev=',
        bindings: [
          { id: 'b-dev-1', role: 'roles/editor', members: ['group:payments-devs@acme-global.internal'] },
          { id: 'b-dev-2', role: 'roles/run.developer', members: ['serviceAccount:sa-ci-deployer@dev-app-sandbox.iam.gserviceaccount.com'] },
          { id: 'b-dev-3', role: 'roles/iam.serviceAccountKeyAdmin', members: ['user:marcus.vance@acme-global.internal'] }
        ]
      },
      'projects/staging-api-platform': {
        version: 3,
        etag: 'BwY1008stg=',
        bindings: [
          { id: 'b-stg-1', role: 'roles/run.developer', members: ['group:payments-devs@acme-global.internal'] },
          { id: 'b-stg-2', role: 'roles/secretmanager.secretAccessor', members: ['serviceAccount:sa-staging-api@staging-api-platform.iam.gserviceaccount.com'] }
        ]
      },
      'projects/shared-security-hub': {
        version: 3,
        etag: 'BwY1009sec=',
        bindings: [
          { id: 'b-sec-1', role: 'roles/cloudkms.cryptoKeyEncrypterDecrypter', members: ['serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com'] },
          { id: 'b-sec-2', role: 'roles/iam.securityReviewer', members: ['group:secops-auditors@acme-global.internal'] }
        ]
      }
    },

    // IAM Deny Policies (v2) - Deny ALWAYS overrides Allow!
    denyPolicies: [
      {
        id: 'deny-prod-key-creation',
        displayName: 'Prevent SA Key Creation in Production',
        attachedTo: 'folders/1001',
        etag: 'BwYdeny01=',
        rules: [
          {
            description: 'Block creating downloadable service account keys across prod projects',
            deniedPrincipals: ['principalSet://goog/public:all'],
            exceptionPrincipals: ['group:secops-auditors@acme-global.internal'],
            deniedPermissions: ['iam.googleapis.com/serviceAccountKeys.create'],
            exceptionPermissions: [],
            denialCondition: ''
          }
        ]
      },
      {
        id: 'deny-nonprod-bucket-delete',
        displayName: 'Freeze Debug Artifact Deletion (Incident Hold)',
        attachedTo: 'folders/1002',
        etag: 'BwYdeny02=',
        rules: [
          {
            // INC-402: SRE team cannot delete temp objects in gs://acme-dev-artifacts!
            description: 'Temporary hold blocking storage object deletion across Non-Production',
            deniedPrincipals: ['principalSet://goog/public:all'],
            exceptionPrincipals: [],
            deniedPermissions: ['storage.googleapis.com/objects.delete'],
            exceptionPermissions: [],
            denialCondition: ''
          }
        ]
      }
    ],

    // Organization Policies (constraints)
    orgPolicies: {
      'constraints/iam.allowedPolicyMemberDomains': {
        displayName: 'Domain Restricted Sharing',
        description: 'Restricts new IAM allow bindings to principals belonging to approved Workspace customer domains.',
        category: 'IAM',
        severity: 'CRITICAL',
        enforcedAt: {
          'organizations/901234567890': { enforced: false, allowedValues: ['acme-global.internal'] }
        }
      },
      'constraints/iam.disableServiceAccountKeyCreation': {
        displayName: 'Disable Service Account Key Creation',
        description: 'Prevents creation of long-lived downloadable user-managed service account JSON keys.',
        category: 'Service Accounts',
        severity: 'HIGH',
        enforcedAt: {
          'organizations/901234567890': { enforced: false },
          'folders/1001': { enforced: true }
        }
      },
      'constraints/storage.publicAccessPrevention': {
        displayName: 'Enforce Public Access Prevention on GCS',
        description: 'Blocks allUsers and allAuthenticatedUsers from accessing Cloud Storage buckets.',
        category: 'Storage',
        severity: 'CRITICAL',
        enforcedAt: {
          'organizations/901234567890': { enforced: false }
        }
      },
      'constraints/compute.requireOsLogin': {
        displayName: 'Require OS Login on Compute Engine',
        description: 'Enforces IAM-backed SSH authentication instead of project-wide SSH keys.',
        category: 'Compute',
        severity: 'MEDIUM',
        enforcedAt: {
          'organizations/901234567890': { enforced: true }
        }
      },
      'constraints/iam.automaticIamGrantsForDefaultServiceAccounts': {
        displayName: 'Disable Automatic Editor Grant on Default SAs',
        description: 'Prevents default Compute/App Engine service accounts from receiving roles/editor automatically.',
        category: 'IAM',
        severity: 'HIGH',
        enforcedAt: {
          'organizations/901234567890': { enforced: true }
        }
      },
      'constraints/iam.restrictCrossProjectServiceAccountUsage': {
        displayName: 'Disable Cross-Project Service Account Attachment',
        description: 'Restricts attaching service accounts across different GCP projects unless exempted.',
        category: 'Service Accounts',
        severity: 'MEDIUM',
        enforcedAt: {
          'organizations/901234567890': { enforced: false }
        }
      }
    },

    // Privileged Access Manager (PAM)
    pam: {
      entitlements: [
        {
          id: 'ent-prod-vm-breakglass',
          resource: 'projects/prod-payments-core',
          role: 'roles/compute.instanceAdmin.v1',
          eligiblePrincipals: ['group:platform-sre@acme-global.internal'],
          approvers: ['group:secops-auditors@acme-global.internal', 'user:iam-engineer@acme-global.internal'],
          maxDurationHours: 4,
          requireJustification: true
        },
        {
          id: 'ent-prod-secret-breakglass',
          resource: 'projects/prod-payments-core',
          role: 'roles/secretmanager.secretAccessor',
          eligiblePrincipals: ['group:platform-sre@acme-global.internal'],
          approvers: ['user:elena.rostova@acme-global.internal', 'user:iam-engineer@acme-global.internal'],
          maxDurationHours: 2,
          requireJustification: true
        },
        {
          id: 'ent-lake-export-jit',
          resource: 'projects/prod-analytics-lake',
          role: 'roles/bigquery.dataEditor',
          eligiblePrincipals: ['group:data-engineers@acme-global.internal'],
          approvers: ['user:iam-engineer@acme-global.internal'],
          maxDurationHours: 8,
          requireJustification: true
        }
      ],
      grants: [
        {
          id: 'pam-req-407',
          entitlementId: 'ent-prod-vm-breakglass',
          principal: 'user:marcus.vance@acme-global.internal',
          resource: 'projects/prod-payments-core',
          role: 'roles/compute.instanceAdmin.v1',
          requestedDurationHours: 2,
          justification: 'Emergency kernel restart on vm-payment-gw-01 for ticket CHG-88412 (payment latency spike).',
          status: 'PENDING_APPROVAL',
          requestedAt: '2026-12-20T15:35:00Z',
          approvedAt: null,
          expiresAt: null,
          approverNote: ''
        },
        {
          id: 'pam-req-399',
          entitlementId: 'ent-lake-export-jit',
          principal: 'user:priya.patel@acme-global.internal',
          resource: 'projects/prod-analytics-lake',
          role: 'roles/bigquery.dataEditor',
          requestedDurationHours: 4,
          justification: 'Quarterly board reconciliation table backfill',
          status: 'APPROVED',
          requestedAt: '2026-12-20T13:00:00Z',
          approvedAt: '2026-12-20T13:06:00Z',
          expiresAt: '2026-12-20T17:06:00Z',
          approverNote: 'Verified against Jira DATA-912'
        }
      ]
    },

    // Historical access logs (last 90 days) for Policy Simulator replay & Recommender
    historicalAccessLogs: [
      { id: 'hl-1', principal: 'user:david.kim@acme-global.internal', permission: 'storage.objects.get', resource: 'buckets/acme-pci-settlements', count: 42, lastSeen: '2026-12-19' },
      { id: 'hl-2', principal: 'user:david.kim@acme-global.internal', permission: 'storage.objects.list', resource: 'buckets/acme-pci-settlements', count: 18, lastSeen: '2026-12-18' },
      { id: 'hl-3', principal: 'user:marcus.vance@acme-global.internal', permission: 'storage.objects.get', resource: 'buckets/acme-pci-settlements', count: 95, lastSeen: '2026-12-20' },
      { id: 'hl-4', principal: 'user:marcus.vance@acme-global.internal', permission: 'storage.objects.list', resource: 'buckets/acme-pci-settlements', count: 60, lastSeen: '2026-12-20' },
      { id: 'hl-5', principal: 'user:priya.patel@acme-global.internal', permission: 'bigquery.tables.getData', resource: 'bigquery/acme_clickstream', count: 1200, lastSeen: '2026-12-20' },
      { id: 'hl-6', principal: 'user:priya.patel@acme-global.internal', permission: 'bigquery.jobs.create', resource: 'projects/prod-analytics-lake', count: 410, lastSeen: '2026-12-20' },
      { id: 'hl-7', principal: 'serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com', permission: 'run.services.invoke', resource: 'run/run-checkout-api', count: 84200, lastSeen: '2026-12-20' },
      { id: 'hl-8', principal: 'serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com', permission: 'secretmanager.versions.access', resource: 'secrets/secret-stripe-live-key', count: 0, lastSeen: '2026-12-20 (FAILING 403)' },
      { id: 'hl-9', principal: 'serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com', permission: 'bigquery.tables.updateData', resource: 'bigquery/acme_finance_ledger', count: 185, lastSeen: '2026-12-20' },
      { id: 'hl-10', principal: 'serviceAccount:sa-ci-deployer@dev-app-sandbox.iam.gserviceaccount.com', permission: 'run.services.update', resource: 'projects/dev-app-sandbox', count: 64, lastSeen: '2026-12-20' },
      { id: 'hl-11', principal: 'user:alice.chen@acme-global.internal', permission: 'compute.instances.start', resource: 'compute/vm-payment-gw-01', count: 7, lastSeen: '2026-12-15' }
    ],

    // Cloud Audit Logs (newest first)
    auditLogs: [
      {
        id: 'aud-1009',
        timestamp: '2026-12-20T15:46:12Z',
        logName: 'DATA_ACCESS',
        severity: 'ERROR',
        methodName: 'google.cloud.secretmanager.v1.SecretManagerService.AccessSecretVersion',
        principal: 'serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com',
        resource: 'secrets/secret-stripe-live-key',
        status: { code: 7, message: 'PERMISSION_DENIED: missing secretmanager.versions.access' },
        callerIp: '10.20.4.18',
        summary: 'Checkout API failed reading live Stripe secret key (403)'
      },
      {
        id: 'aud-1008',
        timestamp: '2026-12-20T15:35:04Z',
        logName: 'ADMIN_ACTIVITY',
        severity: 'NOTICE',
        methodName: 'google.cloud.privilegedaccessmanager.v1.CreateGrant',
        principal: 'user:marcus.vance@acme-global.internal',
        resource: 'projects/prod-payments-core',
        status: { code: 0, message: 'OK' },
        callerIp: '10.20.8.42',
        summary: 'Requested 2h PAM grant for roles/compute.instanceAdmin.v1'
      },
      {
        id: 'aud-1007',
        timestamp: '2026-12-20T14:52:41Z',
        logName: 'DATA_ACCESS',
        severity: 'ERROR',
        methodName: 'google.storage.objects.delete',
        principal: 'user:alice.chen@acme-global.internal',
        resource: 'buckets/acme-dev-artifacts',
        status: { code: 7, message: 'PERMISSION_DENIED: Denied by IAM Deny policy deny-nonprod-bucket-delete' },
        callerIp: '10.20.3.11',
        summary: 'SRE blocked from deleting debug artifact by folder Deny policy'
      },
      {
        id: 'aud-1006',
        timestamp: '2026-12-20T11:18:29Z',
        logName: 'ADMIN_ACTIVITY',
        severity: 'WARNING',
        methodName: 'SetIamPolicy',
        principal: 'user:david.kim@acme-global.internal',
        resource: 'projects/prod-payments-core',
        status: { code: 0, message: 'OK' },
        callerIp: '185.220.101.44',
        request: {
          addedBinding: { role: 'roles/iam.serviceAccountTokenCreator', member: 'user:david.kim@acme-global.internal' },
          reason: 'SUSPICIOUS: external IP minted self-impersonation binding!'
        },
        summary: 'ALERT: david.kim added roles/iam.serviceAccountTokenCreator to himself from anomalous IP 185.220.101.44'
      },
      {
        id: 'aud-1005',
        timestamp: '2026-12-19T22:04:10Z',
        logName: 'ADMIN_ACTIVITY',
        severity: 'CRITICAL',
        methodName: 'google.storage.buckets.setIamPolicy',
        principal: 'user:david.kim@acme-global.internal',
        resource: 'buckets/acme-pci-settlements',
        status: { code: 0, message: 'OK' },
        callerIp: '10.20.9.10',
        request: {
          addedBinding: { role: 'roles/storage.objectViewer', member: 'allUsers' }
        },
        summary: 'CRITICAL: Bucket acme-pci-settlements made readable by allUsers'
      },
      {
        id: 'aud-1004',
        timestamp: '2026-12-19T09:15:00Z',
        logName: 'ADMIN_ACTIVITY',
        severity: 'INFO',
        methodName: 'google.iam.admin.v1.CreateRole',
        principal: 'user:iam-engineer@acme-global.internal',
        resource: 'organizations/901234567890',
        status: { code: 0, message: 'OK' },
        callerIp: '10.20.1.5',
        summary: 'Created custom role acmeBreakGlassAuditor'
      }
    ],

    // Access Context Manager: Access Levels for VPC Service Controls
    accessLevels: [
      {
        id: 'corp_trusted_ip',
        displayName: 'Corporate VPN IP Subnetworks',
        description: 'Matches traffic originating from Acme corporate office or VPN (10.20.0.0/16).',
        ipPrefixes: ['10.20.'],
        requireDeviceTrusted: false
      },
      {
        id: 'managed_device_os',
        displayName: 'Corp-Managed Endpoint',
        description: 'Requires endpoint verification signal (Chrome Enterprise / BeyondCorp).',
        ipPrefixes: [],
        requireDeviceTrusted: true
      }
    ],

    // VPC Service Controls Perimeters
    vpcPerimeters: [
      {
        id: 'perimeter-pci-prod',
        displayName: 'PCI Production Perimeter',
        enforceMode: 'ENFORCED',
        projects: ['projects/prod-payments-core'],
        restrictedServices: [
          'storage.googleapis.com',
          'secretmanager.googleapis.com',
          'bigquery.googleapis.com',
          'cloudkms.googleapis.com'
        ],
        accessLevels: ['corp_trusted_ip'],
        ingressPolicies: [],
        egressPolicies: [],
        description: 'Protects PCI card settlement buckets and live secrets from data exfiltration.'
      },
      {
        id: 'perimeter-data-prod',
        displayName: 'Analytics Lakehouse Perimeter',
        enforceMode: 'ENFORCED',
        projects: ['projects/prod-analytics-lake'],
        restrictedServices: [
          'storage.googleapis.com',
          'bigquery.googleapis.com'
        ],
        accessLevels: ['corp_trusted_ip'],
        ingressPolicies: [],
        egressPolicies: [],
        description: 'Isolates BigQuery lakehouse and raw ingestion storage buckets.'
      },
      {
        id: 'perimeter-sec-core',
        displayName: 'Security Core KMS Perimeter',
        enforceMode: 'ENFORCED',
        projects: ['projects/shared-security-hub'],
        restrictedServices: [
          'cloudkms.googleapis.com',
          'storage.googleapis.com'
        ],
        accessLevels: ['corp_trusted_ip'],
        ingressPolicies: [
          {
            id: 'ing-checkout-kms',
            title: 'Allow Checkout SA CMEK Access',
            fromIdentity: 'serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com',
            fromProject: 'projects/prod-payments-core',
            services: ['cloudkms.googleapis.com']
          }
        ],
        egressPolicies: [],
        description: 'Central CMEK & immutable audit sink boundary.'
      }
    ],

    // Principal Access Boundary (PAB v3) Policies
    pabPolicies: [
      {
        id: 'pab-contractors-max-scope',
        displayName: 'External Contractor Resource Ceiling',
        enabled: false,
        principalBindings: ['user:contractor.leo@partner-vendor.io'],
        allowedResources: ['projects/prod-analytics-lake'],
        description: 'Hard ceiling ensuring external contractors can ONLY ever access approved analytics resources, even if accidentally granted Owner on PCI projects.'
      },
      {
        id: 'pab-ci-nonprod-only',
        displayName: 'CI Deployer Non-Prod Guardrail',
        enabled: true,
        principalBindings: ['serviceAccount:sa-ci-deployer@dev-app-sandbox.iam.gserviceaccount.com'],
        allowedResources: ['folders/1002', 'projects/dev-app-sandbox', 'projects/staging-api-platform'],
        description: 'Prevents sandbox CI/CD identity from touching Production regardless of Allow bindings.'
      }
    ],

    // Workforce Identity Federation (Human SSO via SAML 2.0 / Okta)
    workforcePools: [
      {
        id: 'acme-okta-pool',
        displayName: 'Acme Okta Enterprise Workforce Pool',
        parent: 'organizations/901234567890',
        disabled: false,
        description: 'Federates employees & FinOps analysts via Okta SAML 2.0 without Google Workspace licenses.',
        providers: [
          {
            id: 'okta-saml-prod',
            displayName: 'Okta SAML 2.0 (Prod)',
            type: 'SAML',
            idpEntityId: 'http://www.okta.com/exk9acme12345',
            acsUrl: 'https://auth.cloud.google/signin-callback/locations/global/workforcePools/acme-okta-pool/providers/okta-saml-prod',
            attributeMapping: {
              'google.subject': 'assertion.subject',
              'google.groups': 'assertion.attributes.groups',
              'attribute.department': 'assertion.attributes.dept',
              'attribute.mfa_verified': 'assertion.attributes.mfa_verified'
            },
            attributeCondition: "assertion.attributes.dept == 'Finance' || assertion.attributes.dept == 'Security'"
          }
        ],
        sampleAssertions: [
          {
            id: 'sara-no-mfa',
            label: 'Sara Nair (FinOps, MFA OFF)',
            subject: 'sara.nair@acme-corp.okta',
            attributes: { dept: 'Finance', groups: ['finops-analysts'], mfa_verified: 'false' }
          },
          {
            id: 'sara-with-mfa',
            label: 'Sara Nair (FinOps, MFA ON)',
            subject: 'sara.nair@acme-corp.okta',
            attributes: { dept: 'Finance', groups: ['finops-analysts'], mfa_verified: 'true' }
          },
          {
            id: 'rohan-marketing',
            label: 'Rohan Rao (Marketing, MFA ON)',
            subject: 'rohan.rao@acme-corp.okta',
            attributes: { dept: 'Marketing', groups: ['marketing-ops'], mfa_verified: 'true' }
          }
        ]
      }
    ],

    // Cached simulation replay results
    lastSimulation: null
  };
}

// 10 Real-World Daily IAM Engineer Shift Tickets / Scenarios
export const TICKETS = [
  {
    id: 'INC-401',
    severity: 'P1',
    xp: 150,
    category: 'Production Outage',
    targetTab: 'iam',
    targetNode: 'secrets/secret-stripe-live-key',
    title: 'Checkout API 403 on live Stripe secret',
    brief: 'checkout-api (running as sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com) is throwing PERMISSION_DENIED accessing secret-stripe-live-key. Grant the minimum required predefined role without giving roles/editor or roles/owner.',
    hints: [
      'Check Policy Troubleshooter or Audit Log aud-1009 to confirm the missing permission (secretmanager.versions.access).',
      'Bind roles/secretmanager.secretAccessor to sa-checkout-runtime directly on secrets/secret-stripe-live-key (best) or projects/prod-payments-core.',
      'Do NOT grant roles/owner, roles/editor, or roles/secretmanager.admin.'
    ],
    verify(state, engine) {
      const sa = 'serviceAccount:sa-checkout-runtime@prod-payments-core.iam.gserviceaccount.com';
      const trace = engine.evaluateAccess(state, sa, 'secretmanager.versions.access', 'secrets/secret-stripe-live-key', { ip: '10.20.4.18' });
      const broadProj = (state.allowPolicies['projects/prod-payments-core']?.bindings || [])
        .some(b => (b.role === 'roles/owner' || b.role === 'roles/editor') && b.members.includes(sa));
      const broadSecret = (state.allowPolicies['secrets/secret-stripe-live-key']?.bindings || [])
        .some(b => (b.role === 'roles/owner' || b.role === 'roles/editor') && b.members.includes(sa));
      const ok = trace.allowed && !broadProj && !broadSecret;
      return {
        passed: ok,
        message: ok
          ? 'Verified! sa-checkout-runtime now has least-privilege secretmanager.versions.access with no basic roles.'
          : broadProj || broadSecret
            ? 'Blocked: you granted a broad basic role (Owner/Editor). Use roles/secretmanager.secretAccessor instead.'
            : `Still failing: ${trace.summary}`
      };
    }
  },
  {
    id: 'INC-402',
    severity: 'P2',
    xp: 175,
    category: 'IAM Deny v2',
    targetTab: 'iam',
    targetNode: 'folders/1002',
    title: 'SRE locked out of deleting dev debug artifacts',
    brief: 'Alice Chen (group:platform-sre@acme-global.internal) has roles/storage.objectAdmin on Non-Production, yet gets DENIED deleting objects in gs://acme-dev-artifacts. Diagnose the Deny policy and grant SRE an exception without deleting the guardrail.',
    hints: [
      'Open Policy Troubleshooter for user:alice.chen@acme-global.internal, storage.objects.delete, buckets/acme-dev-artifacts.',
      'Navigate to IAM → Deny Policies on folders/1002 and edit deny-nonprod-bucket-delete.',
      'Add group:platform-sre@acme-global.internal (or user:alice.chen@acme-global.internal) to exceptionPrincipals.'
    ],
    verify(state, engine) {
      const trace = engine.evaluateAccess(state, 'user:alice.chen@acme-global.internal', 'storage.objects.delete', 'buckets/acme-dev-artifacts', {});
      const otherTrace = engine.evaluateAccess(state, 'user:david.kim@acme-global.internal', 'storage.objects.delete', 'buckets/acme-dev-artifacts', {});
      const policyExists = state.denyPolicies.some(d => d.id === 'deny-nonprod-bucket-delete');
      const ok = trace.allowed && policyExists && !otherTrace.allowed;
      return {
        passed: ok,
        message: ok
          ? 'Clean fix! Alice/SRE can delete dev artifacts via exceptionPrincipals while the deny guardrail stays enforced for everyone else.'
          : !policyExists
            ? 'Do not delete the Deny policy completely — keep deny-nonprod-bucket-delete and use exceptionPrincipals!'
            : !trace.allowed
              ? `Alice is still denied: ${trace.summary}`
              : 'David Kim was also allowed — scope exceptionPrincipals strictly to platform-sre or alice.chen.'
      };
    }
  },
  {
    id: 'REQ-403',
    severity: 'P2',
    xp: 200,
    category: 'IAM Conditions (CEL)',
    targetTab: 'iam',
    targetNode: 'buckets/acme-datalake-raw',
    title: 'Conditional time-bound contractor access',
    brief: 'External contractor user:contractor.leo@partner-vendor.io needs read-only access to gs://acme-datalake-raw ONLY until 2027-01-15 AND scoped via a resource.name.startsWith condition for partner-ro prefix.',
    hints: [
      'Go to IAM on buckets/acme-datalake-raw and click Grant Access.',
      'Select user:contractor.leo@partner-vendor.io and role roles/storage.objectViewer.',
      'Add a CEL Condition combining request.time < timestamp("2027-01-15T00:00:00Z") and resource.name.startsWith("//storage.googleapis.com/projects/_/buckets/acme-datalake-raw") or include both request.time and resource.name.startsWith.'
    ],
    verify(state, engine) {
      const member = 'user:contractor.leo@partner-vendor.io';
      const bindings = (state.allowPolicies['buckets/acme-datalake-raw']?.bindings || [])
        .concat(state.allowPolicies['projects/prod-analytics-lake']?.bindings || [])
        .filter(b => b.members.includes(member) && (b.role === 'roles/storage.objectViewer'));
      const hasCond = bindings.some(b => {
        const expr = b.condition?.expression || '';
        return expr.includes('request.time') && expr.includes('resource.name.startsWith');
      });
      const activeNow = engine.evaluateAccess(state, member, 'storage.objects.get', 'buckets/acme-datalake-raw', {
        simTime: '2026-12-25T12:00:00Z',
        resourceName: '//storage.googleapis.com/projects/_/buckets/acme-datalake-raw/objects/partner-ro/report.csv'
      });
      const expiredLater = engine.evaluateAccess(state, member, 'storage.objects.get', 'buckets/acme-datalake-raw', {
        simTime: '2027-02-01T12:00:00Z',
        resourceName: '//storage.googleapis.com/projects/_/buckets/acme-datalake-raw/objects/partner-ro/report.csv'
      });
      const ok = hasCond && activeNow.allowed && !expiredLater.allowed;
      return {
        passed: ok,
        message: ok
          ? 'Awesome! Leo has prefix-scoped, auto-expiring access (granted in Dec 2026, auto-revoked Feb 2027).'
          : !hasCond
            ? 'Binding must include roles/storage.objectViewer with a CEL condition checking both request.time and resource.name.startsWith(...).'
            : !activeNow.allowed
              ? `Condition denies valid Dec 2026 partner-ro access: ${activeNow.summary}`
              : 'Condition did not expire access by Feb 2027! Check your request.time < timestamp("2027-01-15T00:00:00Z") clause.'
      };
    }
  },
  {
    id: 'SEC-404',
    severity: 'P1',
    xp: 200,
    category: 'Public Exposure & Org Policy',
    targetTab: 'iam',
    targetNode: 'buckets/acme-pci-settlements',
    title: 'Remediate public PCI bucket & lock Org Policy',
    brief: 'gs://acme-pci-settlements is publicly readable by allUsers! Remove allUsers, enforce constraints/storage.publicAccessPrevention AND constraints/iam.allowedPolicyMemberDomains at the Organization level.',
    hints: [
      'Remove the allUsers binding from buckets/acme-pci-settlements in the IAM tab.',
      'Open Organization Policies and enforce both constraints/storage.publicAccessPrevention and constraints/iam.allowedPolicyMemberDomains on organizations/901234567890.'
    ],
    verify(state, engine) {
      const pub = engine.evaluateAccess(state, 'allUsers', 'storage.objects.get', 'buckets/acme-pci-settlements', {});
      const pap = state.orgPolicies['constraints/storage.publicAccessPrevention']?.enforcedAt?.['organizations/901234567890']?.enforced;
      const drs = state.orgPolicies['constraints/iam.allowedPolicyMemberDomains']?.enforcedAt?.['organizations/901234567890']?.enforced;
      const ok = !pub.allowed && !!pap && !!drs;
      return {
        passed: ok,
        message: ok
          ? 'Hardened! Public access removed and both Org Policy preventive guardrails are enforced at root.'
          : pub.allowed
            ? 'allUsers can still read gs://acme-pci-settlements!'
            : 'Enable both constraints/storage.publicAccessPrevention and constraints/iam.allowedPolicyMemberDomains at the org level.'
      };
    }
  },
  {
    id: 'IAM-405',
    severity: 'P2',
    xp: 225,
    category: 'Custom Role Engineering',
    targetTab: 'roles',
    targetNode: 'projects/prod-analytics-lake',
    title: 'Build least-privilege Custom Role for analysts',
    brief: 'Create a custom role named dataAnalystSafeRead in prod-analytics-lake with bigquery.datasets.get, bigquery.tables.get, bigquery.tables.list, bigquery.tables.getData, and bigquery.jobs.create — explicitly excluding delete, export, and setIamPolicy. Bind it to group:data-engineers@acme-global.internal.',
    hints: [
      'Open Roles & Custom Role Studio → Create Custom Role (Scope: projects/prod-analytics-lake, ID: dataAnalystSafeRead).',
      'Select only safe read/query permissions (no bigquery.tables.delete, export, updateData, or setIamPolicy).',
      'Bind the new custom role to group:data-engineers@acme-global.internal on projects/prod-analytics-lake.'
    ],
    verify(state) {
      const roleId = 'projects/prod-analytics-lake/roles/dataAnalystSafeRead';
      const role = state.roles.find(r => r.name === roleId && !r.deleted);
      if (!role) return { passed: false, message: `Custom role ${roleId} not found.` };
      const required = ['bigquery.datasets.get', 'bigquery.tables.get', 'bigquery.tables.list', 'bigquery.tables.getData', 'bigquery.jobs.create'];
      const forbidden = ['bigquery.tables.delete', 'bigquery.tables.export', 'bigquery.tables.updateData', 'bigquery.datasets.setIamPolicy'];
      const missing = required.filter(p => !role.permissions.includes(p));
      const extraBad = forbidden.filter(p => role.permissions.includes(p));
      const bound = (state.allowPolicies['projects/prod-analytics-lake']?.bindings || [])
        .some(b => b.role === roleId && b.members.includes('group:data-engineers@acme-global.internal'));
      const ok = missing.length === 0 && extraBad.length === 0 && bound;
      return {
        passed: ok,
        message: ok
          ? 'Custom role engineered cleanly and bound to group:data-engineers!'
          : missing.length ? `Missing permissions: ${missing.join(', ')}`
            : extraBad.length ? `Remove excessive permissions: ${extraBad.join(', ')}`
              : 'Bind the custom role to group:data-engineers@acme-global.internal on prod-analytics-lake.'
      };
    }
  },
  {
    id: 'SEC-406',
    severity: 'P1',
    xp: 250,
    category: 'Service Accounts & WIF',
    targetTab: 'serviceAccounts',
    targetNode: 'projects/dev-app-sandbox',
    title: 'Eliminate 240-day SA key & adopt Workload Identity',
    brief: 'Audit flagged active user-managed key um-f7e1c92a0b on sa-ci-deployer@dev-app-sandbox.iam.gserviceaccount.com. Delete it, enforce constraints/iam.disableServiceAccountKeyCreation at the Org level, and bind roles/iam.workloadIdentityUser to GitHub Actions principalSet for acme/checkout-api.',
    hints: [
      'Service Accounts → sa-ci-deployer → Keys → Delete um-f7e1c92a0b.',
      'Org Policies → Enforce constraints/iam.disableServiceAccountKeyCreation on organizations/901234567890.',
      'Use WIF tab or IAM Grant Access to bind roles/iam.workloadIdentityUser with principalSet://iam.googleapis.com/projects/662018273645/locations/global/workloadIdentityPools/github-pool/attribute.repository/acme/checkout-api on projects/dev-app-sandbox.'
    ],
    verify(state) {
      const sa = state.serviceAccounts.find(s => s.email === 'sa-ci-deployer@dev-app-sandbox.iam.gserviceaccount.com');
      const keyGone = !sa?.keys.some(k => k.id === 'um-f7e1c92a0b' && !k.disabled);
      const orgLocked = !!state.orgPolicies['constraints/iam.disableServiceAccountKeyCreation']?.enforcedAt?.['organizations/901234567890']?.enforced;
      const wifBound = (state.allowPolicies['projects/dev-app-sandbox']?.bindings || [])
        .some(b => b.role === 'roles/iam.workloadIdentityUser' && b.members.some(m => m.includes('github-pool') && m.includes('acme/checkout-api')));
      const ok = keyGone && orgLocked && wifBound;
      return {
        passed: ok,
        message: ok
          ? 'Zero static keys! Key deleted, org guardrail enforced, and GitHub Actions federated via WIF.'
          : !keyGone ? 'User-managed key um-f7e1c92a0b is still active on sa-ci-deployer.'
            : !orgLocked ? 'Enforce constraints/iam.disableServiceAccountKeyCreation on organizations/901234567890.'
              : 'Bind roles/iam.workloadIdentityUser to the github-pool principalSet for acme/checkout-api on dev-app-sandbox.'
      };
    }
  },
  {
    id: 'PAM-407',
    severity: 'P2',
    xp: 125,
    category: 'Privileged Access (JIT)',
    targetTab: 'pam',
    targetNode: 'projects/prod-payments-core',
    title: 'Approve break-glass PAM request (CHG-88412)',
    brief: 'Marcus Vance requested 2-hour JIT elevation to roles/compute.instanceAdmin.v1 on prod-payments-core for CHG-88412. Review and approve pam-req-407 in Privileged Access Manager so he gains temporary access without permanent binding.',
    hints: [
      'Navigate to Privileged Access Manager (PAM).',
      'Inspect pending request pam-req-407 (justification CHG-88412, duration 2h ≤ 4h max).',
      'Click Approve with an audit note.'
    ],
    verify(state) {
      const grant = state.pam.grants.find(g => g.id === 'pam-req-407');
      const ok = grant?.status === 'APPROVED';
      return {
        passed: ok,
        message: ok
          ? 'PAM grant approved! Marcus now has time-limited access that automatically expires.'
          : 'Request pam-req-407 is still awaiting review in Privileged Access Manager.'
      };
    }
  },
  {
    id: 'IAM-408',
    severity: 'P2',
    xp: 175,
    category: 'IAM Recommender',
    targetTab: 'analyzer',
    targetNode: 'projects/prod-payments-core',
    title: 'Right-size unused Basic Editor grant',
    brief: 'sa-legacy-unused@prod-payments-core.iam.gserviceaccount.com still holds roles/editor on prod-payments-core despite 0 activity in 180+ days. Remove the binding via IAM or Policy Analyzer & Recommender.',
    hints: [
      'Open Policy Analyzer & Recommender to view flagged over-privileged bindings.',
      'Click Apply on the sa-legacy-unused recommendation (or remove it manually in IAM on prod-payments-core).'
    ],
    verify(state) {
      const stillHas = (state.allowPolicies['projects/prod-payments-core']?.bindings || [])
        .some(b => b.role === 'roles/editor' && b.members.includes('serviceAccount:sa-legacy-unused@prod-payments-core.iam.gserviceaccount.com'));
      const ok = !stillHas;
      return {
        passed: ok,
        message: ok
          ? 'Blast radius reduced! Removed stale roles/editor binding from sa-legacy-unused.'
          : 'sa-legacy-unused still holds roles/editor on prod-payments-core.'
      };
    }
  },
  {
    id: 'AUD-409',
    severity: 'P1',
    xp: 225,
    category: 'Incident Forensics',
    targetTab: 'logs',
    targetNode: 'projects/prod-payments-core',
    title: 'Investigate & revoke self-escalation in Audit Logs',
    brief: 'SIEM fired on an anomalous SetIamPolicy event in prod-payments-core from IP 185.220.101.44. Inspect Cloud Audit Logs, identify the principal and role added, and revoke that binding immediately.',
    hints: [
      'Open Cloud Audit Logs and filter for SetIamPolicy / WARNING.',
      'Inspect aud-1006: user:david.kim@acme-global.internal granted himself roles/iam.serviceAccountTokenCreator.',
      'Remove that binding on projects/prod-payments-core.'
    ],
    verify(state) {
      const stillHas = (state.allowPolicies['projects/prod-payments-core']?.bindings || [])
        .some(b => b.role === 'roles/iam.serviceAccountTokenCreator' && b.members.includes('user:david.kim@acme-global.internal'));
      const ok = !stillHas;
      return {
        passed: ok,
        message: ok
          ? 'Threat neutralized! Suspicious roles/iam.serviceAccountTokenCreator escalation revoked.'
          : 'Suspicious self-escalation binding (david.kim → roles/iam.serviceAccountTokenCreator) is still active on prod-payments-core!'
      };
    }
  },
  {
    id: 'IAM-410',
    severity: 'P3',
    xp: 200,
    category: 'Policy Simulator',
    targetTab: 'troubleshooter',
    targetNode: 'projects/prod-payments-core',
    title: 'Simulate & safely downgrade group Storage Admin',
    brief: 'group:payments-devs@acme-global.internal holds roles/storage.admin on prod-payments-core (which grants setIamPolicy!). First run Policy Simulator replacing it with roles/storage.objectViewer to verify 0 regressions against historical logs, then apply the downgrade.',
    hints: [
      'Open Troubleshooter & Simulator → Policy Simulator tab.',
      'Select project prod-payments-core, binding group:payments-devs / roles/storage.admin → replace with roles/storage.objectViewer.',
      'Click Run Replay Simulation (verify 0 regressions!), then click Apply Safe Change.'
    ],
    verify(state) {
      const bindings = state.allowPolicies['projects/prod-payments-core']?.bindings || [];
      const hasAdmin = bindings.some(b => b.role === 'roles/storage.admin' && b.members.includes('group:payments-devs@acme-global.internal'));
      const hasViewer = bindings.some(b => b.role === 'roles/storage.objectViewer' && b.members.includes('group:payments-devs@acme-global.internal'));
      const ok = !hasAdmin && hasViewer;
      return {
        passed: ok,
        message: ok
          ? 'Zero-downtime downgrade complete! group:payments-devs moved from storage.admin to storage.objectViewer.'
          : hasAdmin ? 'group:payments-devs still holds roles/storage.admin on prod-payments-core.'
            : 'Make sure to replace with roles/storage.objectViewer so active reads keep working!'
      };
    }
  },
  {
    id: 'VPC-411',
    severity: 'P1',
    xp: 250,
    category: 'VPC Service Controls',
    targetTab: 'zeroTrust',
    targetNode: 'projects/prod-payments-core',
    title: 'Fix cross-perimeter VPC-SC exfiltration block',
    brief: 'sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com (calling from projects/prod-analytics-lake, IP 35.200.14.9) is blocked by perimeter-pci-prod accessing storage.googleapis.com. Add a scoped Ingress Rule allowing only that SA from prod-analytics-lake for storage.googleapis.com — keep perimeter-pci-prod ENFORCED!',
    hints: [
      'Open Zero-Trust (VPC-SC & PAB) → VPC-SC Perimeters.',
      'On perimeter-pci-prod, click + Add Ingress Rule.',
      'Set From Identity: serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com, From Project: projects/prod-analytics-lake, Service: storage.googleapis.com.'
    ],
    verify(state, engine) {
      const p = state.vpcPerimeters.find(x => x.id === 'perimeter-pci-prod');
      if (!p || p.enforceMode !== 'ENFORCED') {
        return { passed: false, message: 'Keep perimeter-pci-prod in ENFORCED mode (do not weaken to DRY_RUN).' };
      }
      const etl = engine.evaluateVpcSc(state, {
        principal: 'serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com',
        effectiveIdentities: engine.expandPrincipalIdentities(state, 'serviceAccount:sa-etl-pipeline@prod-analytics-lake.iam.gserviceaccount.com'),
        ancestorIds: new Set(['organizations/901234567890', 'folders/1001', 'projects/prod-payments-core', 'buckets/acme-pci-settlements']),
        targetService: 'storage.googleapis.com',
        originIp: '35.200.14.9',
        sourceProject: 'projects/prod-analytics-lake',
        deviceTrusted: false
      });
      const rogue = engine.evaluateVpcSc(state, {
        principal: 'user:david.kim@acme-global.internal',
        effectiveIdentities: engine.expandPrincipalIdentities(state, 'user:david.kim@acme-global.internal'),
        ancestorIds: new Set(['organizations/901234567890', 'folders/1001', 'projects/prod-payments-core', 'buckets/acme-pci-settlements']),
        targetService: 'storage.googleapis.com',
        originIp: '203.0.113.99',
        sourceProject: 'projects/dev-app-sandbox',
        deviceTrusted: false
      });
      const ok = etl.verdict === 'ALLOW' && rogue.verdict === 'BLOCKED';
      return {
        passed: ok,
        message: ok
          ? 'Clean perimeter ingress! sa-etl-pipeline crosses cleanly from prod-analytics-lake while unauthorized traffic stays blocked.'
          : etl.verdict !== 'ALLOW'
            ? `sa-etl-pipeline is still blocked: ${etl.message}`
            : 'Ingress rule is too broad — unauthorized user from dev-app-sandbox was also allowed!'
      };
    }
  },
  {
    id: 'PAB-412',
    severity: 'P2',
    xp: 225,
    category: 'Principal Access Boundary',
    targetTab: 'zeroTrust',
    targetNode: 'organizations/901234567890',
    title: 'Enforce PAB ceiling on external contractor',
    brief: 'Even with conditional IAM grants, external contractor user:contractor.leo@partner-vendor.io has no Principal Access Boundary preventing accidental access to PCI projects. Enable pab-contractors-max-scope scoped strictly to prod-analytics-lake (and NOT prod-payments-core).',
    hints: [
      'Open Zero-Trust (VPC-SC & PAB) → Principal Access Boundary tab.',
      'Enable pab-contractors-max-scope (confirm Allowed Resources includes projects/prod-analytics-lake and NOT prod-payments-core).'
    ],
    verify(state, engine) {
      const leoIds = engine.expandPrincipalIdentities(state, 'user:contractor.leo@partner-vendor.io');
      const allowLake = engine.evaluatePab(state, leoIds, new Set(['organizations/901234567890', 'folders/1001', 'projects/prod-analytics-lake', 'buckets/acme-datalake-raw']));
      const blockPci = engine.evaluatePab(state, leoIds, new Set(['organizations/901234567890', 'folders/1001', 'projects/prod-payments-core', 'buckets/acme-pci-settlements']));
      const ok = allowLake.matchedPolicies.length > 0 && allowLake.allowed && !blockPci.allowed;
      return {
        passed: ok,
        message: ok
          ? 'Hard ceiling enforced! Even if granted Owner on prod-payments-core, Leo is blocked by PAB while analytics remains reachable.'
          : allowLake.matchedPolicies.length === 0
            ? 'Enable pab-contractors-max-scope (or create an active PAB policy binding user:contractor.leo@partner-vendor.io).'
            : !allowLake.allowed
              ? 'PAB accidentally blocked prod-analytics-lake! Keep projects/prod-analytics-lake in allowedResources.'
              : 'PAB still allows access to prod-payments-core! Remove prod-payments-core / org root from allowedResources.'
      };
    }
  },
  {
    id: 'WKF-413',
    severity: 'P2',
    xp: 250,
    category: 'Workforce Federation',
    targetTab: 'serviceAccounts',
    targetNode: 'projects/prod-analytics-lake',
    title: 'Harden Okta SAML MFA & onboard FinOps group',
    brief: 'Okta workforce pool acme-okta-pool currently allows SAML logins without enforcing MFA! Update okta-saml-prod attributeCondition to require assertion.attributes.mfa_verified == "true", and grant roles/bigquery.dataViewer on prod-analytics-lake to principalSet://iam.googleapis.com/locations/global/workforcePools/acme-okta-pool/group/finops-analysts.',
    hints: [
      'Service Accounts & WIF → Workforce Federation (Okta) tab → Edit okta-saml-prod Condition.',
      'Add && assertion.attributes.mfa_verified == "true" (or single quotes) and verify with the SAML Assertion Tester!',
      'Click Grant FinOps BQ Access (or bind roles/bigquery.dataViewer on projects/prod-analytics-lake).'
    ],
    verify(state, engine) {
      const pool = state.workforcePools.find(p => p.id === 'acme-okta-pool');
      const prov = pool?.providers?.find(p => p.id === 'okta-saml-prod');
      if (!prov) return { passed: false, message: 'Provider okta-saml-prod not found.' };
      const noMfa = engine.evaluateWorkforceAssertion(prov, { subject: 'sara.nair@acme-corp.okta', attributes: { dept: 'Finance', groups: ['finops-analysts'], mfa_verified: 'false' } });
      const withMfa = engine.evaluateWorkforceAssertion(prov, { subject: 'sara.nair@acme-corp.okta', attributes: { dept: 'Finance', groups: ['finops-analysts'], mfa_verified: 'true' } });
      const ps = 'principalSet://iam.googleapis.com/locations/global/workforcePools/acme-okta-pool/group/finops-analysts';
      const bound = (state.allowPolicies['projects/prod-analytics-lake']?.bindings || [])
        .some(b => b.role === 'roles/bigquery.dataViewer' && b.members.includes(ps));
      const ok = !noMfa.allowed && withMfa.allowed && bound;
      return {
        passed: ok,
        message: ok
          ? 'Enterprise SSO hardened! Unverified MFA assertions rejected and FinOps analysts granted least-privilege BigQuery read.'
          : noMfa.allowed
            ? 'okta-saml-prod still allows SAML login with mfa_verified == "false"! Require MFA in attributeCondition.'
            : !withMfa.allowed
              ? 'Valid Finance analyst with mfa_verified == "true" was rejected — check attributeCondition syntax!'
              : 'Bind roles/bigquery.dataViewer on projects/prod-analytics-lake to the finops-analysts workforce principalSet.'
      };
    }
  }
];
