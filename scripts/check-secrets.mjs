import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, extname, join, relative } from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const ignoredDirectories = new Set([
  '.git', '.runtime', '.expo', '.eas', 'node_modules', 'target', 'build', '.cxx', 'dist', 'coverage',
]);
const forbiddenNames = new Set([
  'credentials.json', 'google-services.json', 'GoogleService-Info.plist',
]);
const forbiddenExtensions = new Set(['.jks', '.p12', '.pfx', '.pem', '.key', '.mobileprovision']);

const trackedFiles = gitTrackedFiles() ?? walk(root);
const findings = [];

for (const file of trackedFiles) {
  const normalized = file.replaceAll('\\', '/');
  const name = basename(normalized);
  if (isForbiddenEnvironmentFile(name) || forbiddenNames.has(name) || forbiddenExtensions.has(extname(name))) {
    findings.push(`${normalized}: fichier sensible suivi`);
    continue;
  }

  const absolute = join(root, file);
  if (!existsSync(absolute) || statSync(absolute).size > 2_000_000 || isBinaryExtension(extname(name))) {
    continue;
  }
  const content = readFileSync(absolute, 'utf8');
  if (/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/.test(content)) {
    findings.push(`${normalized}: clé privée détectée`);
  }
  if (/\bAKIA[0-9A-Z]{16}\b/.test(content)) {
    findings.push(`${normalized}: identifiant AWS détecté`);
  }
  for (const match of content.matchAll(/\b(JWT_SECRET|DB_PASSWORD|POSTGRES_PASSWORD|MINIO_SECRET_KEY)[ \t]*=[ \t]*([^\s#]+)/g)) {
    const value = match[2];
    if (!isPlaceholder(value)) {
      findings.push(`${normalized}: valeur potentiellement réelle pour ${match[1]}`);
    }
  }
}

if (findings.length > 0) {
  console.error(`Contrôle des secrets échoué :\n${findings.map((item) => `- ${item}`).join('\n')}`);
  process.exit(1);
}

console.log(`${trackedFiles.length} fichiers contrôlés, aucun secret évident détecté.`);

function gitTrackedFiles() {
  try {
    const output = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const files = output.split('\0').filter(Boolean);
    return files.length > 0 ? files : null;
  } catch {
    console.warn('Index Git indisponible : contrôle du contenu local hors fichiers .env.');
    return null;
  }
}

function walk(directory) {
  const files = [];
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (entry.isDirectory() && ignoredDirectories.has(entry.name)) continue;
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(absolute));
    else if (!isForbiddenEnvironmentFile(entry.name)) files.push(relative(root, absolute));
  }
  return files;
}

function isForbiddenEnvironmentFile(name) {
  return (name === '.env' || name.startsWith('.env.')) && name !== '.env.example';
}

function isPlaceholder(value) {
  const normalized = value.replace(/^['"]|['"]$/g, '');
  return normalized.startsWith('${')
    || /^(?:replace-|change-me|example|fitia-local-only|local-only|<)/i.test(normalized)
    || normalized.length === 0;
}

function isBinaryExtension(extension) {
  return new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.ico', '.jar', '.zip', '.apk', '.aab', '.db']).has(extension.toLowerCase());
}
