import { execFileSync } from 'node:child_process';
import { basename } from 'node:path';

const git = (args, options = {}) =>
  execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...options });

const ASSIGNMENT = /^\s*(?:export\s+)?(SUPABASE_SERVICE_ROLE_KEY|SUPABASE_DB_PASSWORD)\s*=\s*(.+)$/;
const PLACEHOLDER = /^(?:your[-_]|<|example|changeme|placeholder|\.\.\.)/i;
const JWT = /\beyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*/g;

const violations = new Map();
const flag = (file, reason) => {
  if (!violations.has(file)) violations.set(file, new Set());
  violations.get(file).add(reason);
};

const isSensitiveName = (path) => {
  const name = basename(path);
  if (name === '.env' || (name.startsWith('.env.') && name !== '.env.example')) return true;
  return name.endsWith('.pem') || name.endsWith('.key');
};

const staged = git(['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']).split('\0').filter(Boolean);
for (const file of staged) {
  if (isSensitiveName(file)) flag(file, 'secret env/key file must not be committed');
}

const isServiceRoleJwt = (token) => {
  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    return payload?.role === 'service_role';
  } catch {
    return false;
  }
};

const diff = git(['diff', '--cached', '--unified=0', '--no-color', '--diff-filter=ACMR']);
let current = null;
for (const line of diff.split(/\r?\n/)) {
  if (line.startsWith('+++ b/')) {
    current = line.slice(6);
    continue;
  }
  if (!current || !line.startsWith('+') || line.startsWith('+++')) continue;
  const added = line.slice(1);
  const assignment = added.match(ASSIGNMENT);
  if (assignment && !PLACEHOLDER.test(assignment[2].trim().replace(/^['"]|['"]$/g, ''))) {
    flag(current, `${assignment[1]} assigned a non-placeholder value`);
  }
  for (const token of added.match(JWT) ?? []) {
    if (isServiceRoleJwt(token)) flag(current, 'contains a Supabase service_role JWT');
  }
}

if (violations.size > 0) {
  console.error('pre-commit: blocked potential secret(s) in staged changes:');
  for (const [file, reasons] of violations) {
    console.error(`  ${file} — ${[...reasons].join('; ')}`);
  }
  console.error('Unstage with `git restore --staged <file>`. Use `git commit --no-verify` only if certain.');
  process.exit(1);
}
