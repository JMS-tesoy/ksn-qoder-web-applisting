import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync } from 'node:fs';

try {
  execFileSync('git', ['rev-parse', '--git-dir'], { stdio: 'ignore' });
  execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { stdio: 'ignore' });
  if (existsSync('.githooks/pre-commit')) chmodSync('.githooks/pre-commit', 0o755);
} catch {
  // Not a git checkout (e.g. Vercel build): no hooks to install.
}
