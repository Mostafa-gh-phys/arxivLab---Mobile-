import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const versionPath = path.join(rootDir, 'version.json');
const pkgPath = path.join(rootDir, 'package.json');
const gradlePath = path.join(rootDir, 'android', 'app', 'build.gradle');

function parseSemver(version) {
  const cleaned = version.trim().replace(/^v/i, '').split(/[-+]/)[0];
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(cleaned);
  if (!match) {
    throw new Error(`Invalid semantic version: ${version}`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function computeVersionCode(versionName, buildNumber = 0) {
  const [major, minor, patch] = parseSemver(versionName);
  const base = major * 10000 + minor * 100 + patch;
  return base + Math.max(0, Number.isFinite(Number(buildNumber)) ? Math.floor(Number(buildNumber)) : 0);
}

function bumpVersion(versionName, bumpType) {
  const [major, minor, patch] = parseSemver(versionName);
  if (bumpType === 'major') return `${major + 1}.0.0`;
  if (bumpType === 'minor') return `${major}.${minor + 1}.0`;
  if (bumpType === 'patch') return `${major}.${minor}.${patch + 1}`;
  return `${major}.${minor}.${patch}`;
}

const args = process.argv.slice(2);
const setArg = args.find((a) => a.startsWith('--set='))?.split('=')[1];
const bumpArg = args.find((a) => a.startsWith('--bump='))?.split('=')[1];
const buildArg = args.find((a) => a.startsWith('--build='))?.split('=')[1];

const versionData = JSON.parse(fs.readFileSync(versionPath, 'utf8'));
if (setArg) {
  const [maj, min, pat] = parseSemver(setArg);
  versionData.versionName = `${maj}.${min}.${pat}`;
} else if (bumpArg && bumpArg !== 'none') {
  versionData.versionName = bumpVersion(versionData.versionName, bumpArg);
}

const buildOffset = buildArg ? Number(buildArg) : 0;
versionData.versionCode = computeVersionCode(versionData.versionName, buildOffset);

fs.writeFileSync(versionPath, `${JSON.stringify(versionData, null, 2)}\n`);

const pkgData = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkgData.version = versionData.versionName;
fs.writeFileSync(pkgPath, `${JSON.stringify(pkgData, null, 2)}\n`);

if (fs.existsSync(gradlePath)) {
  let gradle = fs.readFileSync(gradlePath, 'utf8');
  if (!/versionCode\s+\d+/.test(gradle) || !/versionName\s+["'][^"']+["']/.test(gradle)) {
    throw new Error(`Could not find versionCode/versionName fields in ${gradlePath}`);
  }
  gradle = gradle
    .replace(/versionCode\s+\d+/, `versionCode ${versionData.versionCode}`)
    .replace(/versionName\s+["'][^"']+["']/, `versionName "${versionData.versionName}"`);
  fs.writeFileSync(gradlePath, gradle);
  console.log(`Synced Android build.gradle -> ${versionData.versionName} (${versionData.versionCode})`);
}

console.log(`Version synced: v${versionData.versionName} (versionCode=${versionData.versionCode})`);
