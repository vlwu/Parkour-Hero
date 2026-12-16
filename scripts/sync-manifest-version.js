import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const projectDir = new URL('../', import.meta.url);
const { version } = JSON.parse(readFileSync(new URL('package.json', projectDir), 'utf8'));
const manifestFile = new URL('public/manifest.json', projectDir);
const original = readFileSync(manifestFile, 'utf8');
const manifest = JSON.parse(original);
manifest.version = version;

const lineEnding = original.includes('\r\n') ? '\r\n' : '\n';
writeFileSync(manifestFile, JSON.stringify(manifest, null, 2).replaceAll('\n', lineEnding) + lineEnding);

// Include the manifest in npm's version commit when Git tagging is enabled.
if (process.env.npm_config_git_tag_version !== 'false') {
    const git = spawnSync('git', ['rev-parse', '--is-inside-work-tree'], {
        cwd: projectDir,
        encoding: 'utf8',
    });
    if (git.stdout?.trim() === 'true') {
        execFileSync('git', ['add', '--', 'public/manifest.json'], { cwd: projectDir, stdio: 'inherit' });
    }
}
