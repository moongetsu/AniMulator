import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const stage = path.join(dist, 'AniMulator');

const versionInfo = JSON.parse(fs.readFileSync(path.join(root, 'version.json'), 'utf8'));
const version = versionInfo.version || '1.0.0';
const baseVersion = version.split('-')[0];

// 1. Verify manifest.xml matches numeric base version
const manifest = fs.readFileSync(path.join(root, 'CSXS', 'manifest.xml'), 'utf8');
if (!manifest.includes(`ExtensionBundleVersion="${baseVersion}"`)) {
  throw new Error(`CSXS/manifest.xml ExtensionBundleVersion does not match version.json base (${baseVersion})`);
}

// 2. Clean & stage runtime files only
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
for (const entry of ['CSXS', 'jsx', 'panel', 'assets', 'version.json']) {
  const src = path.join(root, entry);
  if (fs.existsSync(src)) {
    fs.cpSync(src, path.join(stage, entry), { recursive: true });
  }
}

// 3. Sign .zxp via zxp-sign-cmd (uses wine64 + Windows ZXPSignCmd.exe on Linux)
const zxpOut = path.join(dist, `AniMulator-v${version}.zxp`);
const certPath = path.join(dist, 'cert.p12');
const certPass = process.env.ZXP_CERT_PASSWORD || 'AniMulator-release';

if (process.platform === 'linux') {
  const preferredExe = path.join(root, 'node_modules', 'zxp-provider', 'bin', '4.1.1', 'win64', 'ZXPSignCmd.exe');
  const findWin64Exe = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        const found = findWin64Exe(full);
        if (found) return found;
      } else if (entry.name.toLowerCase() === 'zxpsigncmd.exe' && full.includes('win64')) {
        return full;
      }
    }
    return null;
  };
  const winExe = fs.existsSync(preferredExe)
    ? preferredExe
    : findWin64Exe(path.join(root, 'node_modules', 'zxp-provider', 'bin'));
  if (!winExe) throw new Error('Could not locate Windows win64 ZXPSignCmd.exe in zxp-provider');

  const relCert = path.relative(root, certPath);
  const relStage = path.relative(root, stage);
  const relZxp = path.relative(root, zxpOut);

  if (process.env.ZXP_CERT_P12_BASE64) {
    fs.writeFileSync(certPath, Buffer.from(process.env.ZXP_CERT_P12_BASE64, 'base64'));
  } else {
    execSync(`wine "${winExe}" -selfSignedCert "US" "CA" "Moongetsu" "AniMulator" "${certPass}" "${relCert}"`, {
      cwd: root,
      stdio: 'inherit',
    });
  }

  execSync(`wine "${winExe}" -sign "${relStage}" "${relZxp}" "${relCert}" "${certPass}"`, {
    cwd: root,
    stdio: 'inherit',
  });
} else {
  const zxpMod = await import('zxp-sign-cmd');
  const zxpSign = zxpMod.default || zxpMod;

  if (process.env.ZXP_CERT_P12_BASE64) {
    fs.writeFileSync(certPath, Buffer.from(process.env.ZXP_CERT_P12_BASE64, 'base64'));
  } else {
    await new Promise((resolve, reject) => {
      zxpSign.selfSignedCert(
        { country: 'US', province: 'CA', org: 'Moongetsu', name: 'AniMulator', password: certPass, output: certPath },
        (err) => (err ? reject(err) : resolve())
      );
    });
  }

  await new Promise((resolve, reject) => {
    zxpSign.sign(
      {
        input: stage,
        output: zxpOut,
        cert: certPath,
        password: certPass,
        timestamp: 'http://timestamp.digicert.com',
      },
      (err) => (err ? reject(err) : resolve())
    );
  });
}
fs.rmSync(certPath, { force: true });
console.log('Signed ZXP:', zxpOut);

// 4. Build manual ZIP fallback with Windows + macOS installers
const manualDir = path.join(dist, 'manual');
fs.mkdirSync(manualDir, { recursive: true });
fs.cpSync(stage, path.join(manualDir, 'AniMulator'), { recursive: true });
fs.cpSync(path.join(root, 'scripts', 'install.ps1'), path.join(manualDir, 'Install-Windows.ps1'));
fs.cpSync(path.join(root, 'scripts', 'Install-macOS.command'), path.join(manualDir, 'Install-macOS.command'));

const zipOut = path.join(dist, `AniMulator-v${version}-manual.zip`);
if (process.platform === 'win32') {
  execSync(`powershell -Command "Compress-Archive -Path '${manualDir}\\*' -DestinationPath '${zipOut}' -Force"`);
} else {
  execSync(`cd "${manualDir}" && zip -r "${zipOut}" .`);
}
console.log('Manual ZIP:', zipOut);

