// Zero-dependency bundler that builds a single self-contained HTML file
// (dist/gcp_iam_simulator.html) from the modular ES source files.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

function stripModules(code) {
  return code
    .replace(/^\s*import\s+[\s\S]*?from\s+['"][^'"]+['"];\s*$/gm, '')
    .replace(/^\s*export\s+/gm, '');
}

const css = read('styles.css');
const seed = stripModules(read('src/seed.js'));
const engineCode = stripModules(read('src/engine.js'));
const storeCode = stripModules(read('src/store.js'));
const cliCode = stripModules(read('src/cli.js'));
const viewsCode = stripModules(read('src/views.js'));
const mainCode = stripModules(read('src/main.js'));

const bundleJs = `(() => {
  const __seed = (() => {
    ${seed}
    return { SIM_BASE_DATE, createInitialState, TICKETS };
  })();
  const { SIM_BASE_DATE, createInitialState, TICKETS } = __seed;

  const engine = (() => {
    ${engineCode}
    return {
      getResource, getAncestors, getChildren, getRole, normalizePrincipal,
      expandPrincipalIdentities, normalizePerm, permissionMatches,
      evaluateCelCondition, validateCelSyntax, getEffectiveOrgPolicy,
      checkBindingOrgPolicy, evaluateAccess, suggestLeastPrivilegeRole,
      runPolicySimulation, analyzePosture, shortPrincipal,
      queryPolicyAnalyzer, generateGcloudBindingCmd, generateTerraformBindingHcl,
      evaluateVpcSc, evaluatePab, evaluateWorkforceAssertion
    };
  })();

  const { IamStore } = (() => {
    ${storeCode}
    return { IamStore };
  })();

  const { executeCommand } = (() => {
    ${cliCode}
    return { executeCommand };
  })();

  const views = (() => {
    ${viewsCode}
    return {
      esc, sevChip, NAV_ITEMS, renderActiveTicketBanner, renderHierarchyTree,
      renderTopologySvg, renderOverview, renderIamView, renderServiceAccountsView,
      renderRolesView, renderOrgPoliciesView, renderTroubleshooterView,
      renderAnalyzerView, renderPamView, renderAuditLogsView, renderZeroTrustView
    };
  })();

  ${mainCode}
})();`;

const htmlTemplate = read('index.html')
  .replace('<link rel="stylesheet" href="./styles.css" />', () => `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="./src/main.js"></script>', () => `<script>\n${bundleJs}\n</script>`);

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
const outPath = path.join(root, 'dist/gcp_iam_simulator.html');
fs.writeFileSync(outPath, htmlTemplate, 'utf8');
console.log(`Built self-contained bundle: ${outPath} (${(Buffer.byteLength(htmlTemplate) / 1024).toFixed(1)} KB)`);
