export type BumpType = 'none' | 'patch' | 'minor' | 'major';

export function parseSemver(version: string): [number, number, number] {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version.trim());
  if (!match) {
    throw new Error(`Invalid semantic version: "${version}"`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

export function computeVersionCode(versionName: string, buildNumber = 0): number {
  const [major, minor, patch] = parseSemver(versionName);
  return major * 10000 + minor * 100 + patch + Math.max(0, Math.floor(buildNumber));
}

export function bumpVersion(versionName: string, bumpType: BumpType): string {
  const [major, minor, patch] = parseSemver(versionName);
  if (bumpType === 'major') return `${major + 1}.0.0`;
  if (bumpType === 'minor') return `${major}.${minor + 1}.0`;
  if (bumpType === 'patch') return `${major}.${minor}.${patch + 1}`;
  return `${major}.${minor}.${patch}`;
}

export function formatApkArtifactName(
  versionName: string,
  versionCode: number,
  variant: 'debug' | 'release-signed' | 'release-unsigned' = 'release-signed'
): string {
  return `arxivLab-v${versionName}-b${versionCode}-${variant}.apk`;
}
