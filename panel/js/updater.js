/* AniMulator In-Panel Auto-Updater (AE 2020 - 2026+ / CEP 9 / Node 8.6 compatible) */
window.AniMulatorUpdater = (function () {
  'use strict';

  const VERSION_URL = 'https://gitlab.com/aniscripts/animulator/-/raw/main/version.json';
  const RELEASES_API_URL = 'https://gitlab.com/api/v4/projects/aniscripts%2Fanimulator/releases';
  const MAX_REDIRECTS = 8;

  let fs = null;
  let npath = null;
  let os = null;
  let http = null;
  let https = null;
  let urlMod = null;
  let cp = null;
  let nodeAvailable = false;

  try {
    if (typeof require === 'function') {
      fs = require('fs');
      npath = require('path');
      os = require('os');
      http = require('http');
      https = require('https');
      urlMod = require('url');
      cp = require('child_process');
      nodeAvailable = !!(fs && npath && os && http && https && urlMod && cp);
    }
  } catch (_) {
    nodeAvailable = false;
  }

  function mkdirp(dir) {
    if (!fs || !npath || !dir || fs.existsSync(dir)) return;
    const parent = npath.dirname(dir);
    if (parent && parent !== dir) mkdirp(parent);
    try {
      fs.mkdirSync(dir);
    } catch (e) {
      if (e && e.code !== 'EEXIST') throw e;
    }
  }

  function rimraf(target) {
    if (!fs || !npath || !target) return;
    try {
      if (!fs.existsSync(target)) return;
      const stat = fs.lstatSync(target);
      if (stat.isDirectory()) {
        const entries = fs.readdirSync(target);
        for (let i = 0; i < entries.length; i++) {
          rimraf(npath.join(target, entries[i]));
        }
        fs.rmdirSync(target);
      } else {
        fs.unlinkSync(target);
      }
    } catch (_) {}
  }

  function copyRecursive(src, dst) {
    const stat = fs.statSync(src);
    if (stat.isDirectory()) {
      mkdirp(dst);
      const entries = fs.readdirSync(src);
      for (let i = 0; i < entries.length; i++) {
        copyRecursive(npath.join(src, entries[i]), npath.join(dst, entries[i]));
      }
    } else {
      mkdirp(npath.dirname(dst));
      fs.writeFileSync(dst, fs.readFileSync(src));
    }
  }

  function parseSemver(v) {
    const clean = String(v || '').trim().replace(/^v/i, '');
    const parts = clean.split('-');
    const nums = parts[0].split('.').map(function (n) {
      const parsed = parseInt(n, 10);
      return isNaN(parsed) ? 0 : parsed;
    });
    while (nums.length < 3) nums.push(0);
    return {
      major: nums[0],
      minor: nums[1],
      patch: nums[2],
      pre: parts.length > 1 ? parts.slice(1).join('-') : ''
    };
  }

  function isNewerVersion(remoteVer, currentVer) {
    if (!remoteVer || !currentVer) return false;
    if (String(remoteVer).trim() === String(currentVer).trim()) return false;
    const r = parseSemver(remoteVer);
    const c = parseSemver(currentVer);
    if (r.major !== c.major) return r.major > c.major;
    if (r.minor !== c.minor) return r.minor > c.minor;
    if (r.patch !== c.patch) return r.patch > c.patch;
    // Release (no pre) is newer than prerelease (e.g. 1.0.0 > 1.0.0-beta.2)
    if (!r.pre && c.pre) return true;
    if (r.pre && !c.pre) return false;
    if (r.pre === c.pre) return false;
    // Compare dotted prerelease identifiers
    const rp = r.pre.split('.');
    const cpParts = c.pre.split('.');
    const len = Math.max(rp.length, cpParts.length);
    for (let i = 0; i < len; i++) {
      const a = rp[i];
      const b = cpParts[i];
      if (a === undefined) return false;
      if (b === undefined) return true;
      const an = parseInt(a, 10);
      const bn = parseInt(b, 10);
      if (!isNaN(an) && !isNaN(bn) && String(an) === a && String(bn) === b) {
        if (an !== bn) return an > bn;
      } else if (a !== b) {
        return a > b;
      }
    }
    return false;
  }

  function requestWithRedirects(targetUrl, currentVersion, redirectCount, onResponse, onError) {
    if (redirectCount > MAX_REDIRECTS) {
      onError(new Error('Too many redirects'));
      return;
    }
    let parsed;
    try {
      parsed = urlMod.parse(targetUrl);
    } catch (e) {
      onError(e);
      return;
    }
    const client = parsed.protocol === 'http:' ? http : https;
    const opts = {
      protocol: parsed.protocol,
      hostname: parsed.hostname,
      port: parsed.port || undefined,
      path: parsed.path,
      headers: {
        'User-Agent': 'animulator-Updater/' + (currentVersion || '1.0.0'),
        Accept: '*/*'
      }
    };
    const req = client.get(opts, function (res) {
      const code = res.statusCode || 0;
      if ((code === 301 || code === 302 || code === 303 || code === 307 || code === 308) && res.headers && res.headers.location) {
        res.resume();
        const nextUrl = urlMod.resolve(targetUrl, res.headers.location);
        requestWithRedirects(nextUrl, currentVersion, redirectCount + 1, onResponse, onError);
        return;
      }
      if (code < 200 || code >= 300) {
        res.resume();
        onError(new Error('HTTP ' + code));
        return;
      }
      onResponse(res);
    });
    req.setTimeout(30000, function () {
      req.abort();
      onError(new Error('Request timed out'));
    });
    req.on('error', onError);
  }

  function fetchJson(targetUrl, currentVersion) {
    return new Promise(function (resolve, reject) {
      if (!nodeAvailable) {
        if (typeof fetch === 'function') {
          fetch(targetUrl)
            .then(function (r) {
              return r.ok ? r.json() : null;
            })
            .then(resolve, reject);
          return;
        }
        reject(new Error('Network unavailable'));
        return;
      }
      requestWithRedirects(
        targetUrl,
        currentVersion,
        0,
        function (res) {
          let body = '';
          res.setEncoding('utf8');
          res.on('data', function (chunk) {
            body += chunk;
          });
          res.on('end', function () {
            try {
              resolve(JSON.parse(body));
            } catch (e) {
              reject(e);
            }
          });
        },
        reject
      );
    });
  }

  function downloadFile(targetUrl, destPath, currentVersion, onProgress) {
    return new Promise(function (resolve, reject) {
      requestWithRedirects(
        targetUrl,
        currentVersion,
        0,
        function (res) {
          const total = parseInt(res.headers && res.headers['content-length'], 10) || 0;
          let received = 0;
          const out = fs.createWriteStream(destPath);
          let settled = false;

          function fail(err) {
            if (settled) return;
            settled = true;
            try { out.close(); } catch (_) {}
            rimraf(destPath);
            reject(err);
          }

          res.on('data', function (chunk) {
            received += chunk.length;
            if (typeof onProgress === 'function') {
              const pct = total > 0 ? Math.min(100, Math.round((received / total) * 100)) : -1;
              onProgress(pct, received, total);
            }
          });
          res.on('error', fail);
          out.on('error', fail);
          out.on('finish', function () {
            out.close(function () {
              if (!settled) {
                settled = true;
                resolve(destPath);
              }
            });
          });
          res.pipe(out);
        },
        reject
      );
    });
  }

  function getExtensionDir(cs) {
    if (!nodeAvailable) return '';
    let raw = '';
    try {
      if (cs && typeof cs.getSystemPath === 'function' && typeof SystemPath !== 'undefined') {
        raw = cs.getSystemPath(SystemPath.EXTENSION);
      } else if (window.__adobe_cep__ && typeof window.__adobe_cep__.getSystemPath === 'function') {
        raw = window.__adobe_cep__.getSystemPath('extension');
      }
    } catch (_) {}
    if (!raw) return '';
    try {
      raw = decodeURI(raw);
    } catch (_) {}
    raw = raw.replace(/^file:\/\/\/([a-zA-Z]:)/i, '$1').replace(/^file:\/\//i, '');
    if (process.platform === 'win32') {
      raw = raw.replace(/\//g, '\\');
    }
    return npath.resolve(raw);
  }

  function isDirWritable(dir) {
    if (!fs || !npath || !dir) return false;
    const probe = npath.join(dir, '.animulator-write-probe-' + Date.now());
    try {
      fs.writeFileSync(probe, '1', 'utf8');
      fs.unlinkSync(probe);
      return true;
    } catch (_) {
      return false;
    }
  }

  function findZipUrlInRelease(rel) {
    if (!rel || !rel.assets || !Array.isArray(rel.assets.links)) return '';
    const links = rel.assets.links;
    let fallbackZip = '';
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      const u = (link && (link.direct_asset_url || link.url)) || '';
      const name = (link && link.name) || '';
      if (/\.zip(\?|$)/i.test(u) || /\.zip\b/i.test(name)) {
        if (/manual/i.test(u) || /manual/i.test(name)) {
          return u;
        }
        if (!fallbackZip) fallbackZip = u;
      }
    }
    return fallbackZip;
  }

  function resolveZipUrl(info, currentVersion) {
    if (info && info.zipUrl) return Promise.resolve(info.zipUrl);
    if (info && info.downloadUrl && /\.zip(\?|$)/i.test(info.downloadUrl)) {
      return Promise.resolve(info.downloadUrl);
    }
    const tag = 'v' + String(info.version || '').replace(/^v/i, '');
    return fetchJson(RELEASES_API_URL + '/' + encodeURIComponent(tag), currentVersion)
      .then(function (rel) {
        const found = findZipUrlInRelease(rel);
        if (found) return found;
        return null;
      })
      .catch(function () {
        return null;
      })
      .then(function (found) {
        if (found) return found;
        return fetchJson(RELEASES_API_URL, currentVersion)
          .then(function (list) {
            if (!Array.isArray(list)) return '';
            for (let i = 0; i < list.length; i++) {
              const u = findZipUrlInRelease(list[i]);
              if (u) return u;
            }
            return '';
          })
          .catch(function () {
            return '';
          });
      });
  }

  function extractZip(zipPath, stageDir) {
    return new Promise(function (resolve, reject) {
      mkdirp(stageDir);
      if (process.platform === 'win32') {
        const psZip = zipPath.replace(/'/g, "''");
        const psDst = stageDir.replace(/'/g, "''");
        const cmd = "Expand-Archive -LiteralPath '" + psZip + "' -DestinationPath '" + psDst + "' -Force";
        cp.execFile(
          'powershell.exe',
          ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', cmd],
          { windowsHide: true },
          function (err, _stdout, stderr) {
            if (err) {
              reject(new Error((stderr && stderr.trim()) || err.message || 'Extract failed'));
              return;
            }
            resolve(stageDir);
          }
        );
      } else {
        cp.execFile('unzip', ['-o', '-q', zipPath, '-d', stageDir], function (err, _stdout, stderr) {
          if (err) {
            reject(new Error((stderr && stderr.trim()) || err.message || 'Extract failed'));
            return;
          }
          resolve(stageDir);
        });
      }
    });
  }

  function findExtractedRoot(stageDir) {
    if (fs.existsSync(npath.join(stageDir, 'CSXS', 'manifest.xml'))) {
      return stageDir;
    }
    const entries = fs.readdirSync(stageDir);
    for (let i = 0; i < entries.length; i++) {
      const sub = npath.join(stageDir, entries[i]);
      try {
        if (fs.statSync(sub).isDirectory() && fs.existsSync(npath.join(sub, 'CSXS', 'manifest.xml'))) {
          return sub;
        }
      } catch (_) {}
    }
    return '';
  }

  function ensurePlayerDebugModeWindows() {
    try {
      const cmd =
        "9..16 | ForEach-Object { $k = \"HKCU:\\Software\\Adobe\\CSXS.$_\"; " +
        "if (-not (Test-Path $k)) { New-Item -Path $k -Force | Out-Null }; " +
        "Set-ItemProperty -Path $k -Name 'PlayerDebugMode' -Value '1' -Type String }";
      cp.execFile('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', cmd], { windowsHide: true }, function () {});
    } catch (_) {}
  }

  function applyWindowsElevated(srcDir, extDir, zipPath, stageDir) {
    return new Promise(function (resolve, reject) {
      const stamp = Date.now();
      const scriptPath = npath.join(os.tmpdir(), 'animulator-apply-' + stamp + '.ps1');
      const statusPath = npath.join(os.tmpdir(), 'animulator-status-' + stamp + '.txt');

      const esc = function (s) {
        return String(s).replace(/'/g, "''");
      };

      const psLines = [
        "$ErrorActionPreference = 'Stop'",
        "$src = '" + esc(srcDir) + "'",
        "$dst = '" + esc(extDir) + "'",
        "$zip = '" + esc(zipPath) + "'",
        "$stage = '" + esc(stageDir) + "'",
        "$status = '" + esc(statusPath) + "'",
        'try {',
        '  & robocopy $src $dst /MIR /R:3 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null',
        '  $rc = $LASTEXITCODE',
        '  if ($rc -ge 8) { throw ("robocopy failed with exit code " + $rc) }',
        '  9..16 | ForEach-Object {',
        '    $k = "HKCU:\\Software\\Adobe\\CSXS.$_"',
        '    if (-not (Test-Path $k)) { New-Item -Path $k -Force -ErrorAction SilentlyContinue | Out-Null }',
        '    Set-ItemProperty -Path $k -Name "PlayerDebugMode" -Value "1" -Type String -ErrorAction SilentlyContinue',
        '  }',
        '  Remove-Item -LiteralPath $zip -Force -ErrorAction SilentlyContinue',
        '  Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue',
        '  Set-Content -LiteralPath $status -Value "OK" -Encoding UTF8',
        '} catch {',
        '  Set-Content -LiteralPath $status -Value ("ERR: " + $_.Exception.Message) -Encoding UTF8',
        '  exit 1',
        '}'
      ];

      fs.writeFileSync(scriptPath, psLines.join('\r\n'), 'utf8');

      // Also set PlayerDebugMode for current non-elevated user hive
      ensurePlayerDebugModeWindows();

      const launchCmd =
        "Start-Process -FilePath 'powershell.exe' -Verb RunAs -Wait -WindowStyle Hidden " +
        "-ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File','" + esc(scriptPath) + "')";

      cp.execFile(
        'powershell.exe',
        ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', launchCmd],
        { windowsHide: true },
        function (err) {
          let status = '';
          try {
            if (fs.existsSync(statusPath)) {
              status = fs.readFileSync(statusPath, 'utf8').trim();
            }
          } catch (_) {}
          rimraf(scriptPath);
          rimraf(statusPath);

          if (status === 'OK') {
            resolve();
            return;
          }
          if (status && status.indexOf('ERR:') === 0) {
            reject(new Error(status.slice(4).trim()));
            return;
          }
          if (err) {
            reject(new Error('Admin permission cancelled or failed'));
            return;
          }
          reject(new Error('Installer did not report completion'));
        }
      );
    });
  }

  function applyMacElevated(srcDir, extDir, zipPath, stageDir) {
    return new Promise(function (resolve, reject) {
      const stamp = Date.now();
      const scriptPath = npath.join(os.tmpdir(), 'animulator-apply-' + stamp + '.sh');
      const statusPath = npath.join(os.tmpdir(), 'animulator-status-' + stamp + '.txt');

      const shEsc = function (s) {
        return "'" + String(s).replace(/'/g, "'\\''") + "'";
      };

      const shLines = [
        '#!/bin/sh',
        'set -e',
        'SRC=' + shEsc(srcDir),
        'DST=' + shEsc(extDir),
        'ZIP=' + shEsc(zipPath),
        'STAGE=' + shEsc(stageDir),
        'STATUS=' + shEsc(statusPath),
        'if command -v rsync >/dev/null 2>&1; then',
        '  rsync -a --delete "$SRC/" "$DST/"',
        'else',
        '  rm -rf "$DST"',
        '  mkdir -p "$DST"',
        '  cp -R "$SRC/." "$DST/"',
        'fi',
        'rm -f "$ZIP"',
        'rm -rf "$STAGE"',
        'printf "OK" > "$STATUS"'
      ];

      fs.writeFileSync(scriptPath, shLines.join('\n') + '\n', { encoding: 'utf8', mode: 0o755 });

      const osaCmd = 'do shell script "sh ' + scriptPath.replace(/"/g, '\\"') + '" with administrator privileges';
      cp.execFile('osascript', ['-e', osaCmd], function (err) {
        let status = '';
        try {
          if (fs.existsSync(statusPath)) {
            status = fs.readFileSync(statusPath, 'utf8').trim();
          }
        } catch (_) {}
        rimraf(scriptPath);
        rimraf(statusPath);

        if (status === 'OK') {
          resolve();
          return;
        }
        if (err) {
          reject(new Error('Admin permission cancelled or failed'));
          return;
        }
        reject(new Error('Installer did not report completion'));
      });
    });
  }

  function installUpdate(cs, info, currentVersion, onStatus) {
    const notify = function (phase, detail) {
      if (typeof onStatus === 'function') onStatus(phase, detail);
    };

    if (!nodeAvailable) {
      return Promise.reject(new Error('NO_NODE'));
    }

    const extDir = getExtensionDir(cs);
    if (!extDir || !fs.existsSync(npath.join(extDir, 'CSXS', 'manifest.xml'))) {
      return Promise.reject(new Error('Extension folder not found'));
    }

    const safeVer = String(info.version || 'latest').replace(/[^a-zA-Z0-9._-]/g, '_');
    const zipPath = npath.join(os.tmpdir(), 'animulator-update-' + safeVer + '.zip');
    const stageDir = npath.join(os.tmpdir(), 'animulator-update-stage-' + Date.now());

    notify('checking', 'Checking release...');

    return resolveZipUrl(info, currentVersion)
      .then(function (zipUrl) {
        if (!zipUrl) {
          const err = new Error('NO_ZIP_ASSET');
          err.code = 'NO_ZIP_ASSET';
          throw err;
        }
        notify('downloading', 'Downloading...');
        rimraf(zipPath);
        return downloadFile(zipUrl, zipPath, currentVersion, function (pct) {
          if (pct >= 0) {
            notify('downloading', 'Downloading ' + pct + '%...');
          }
        });
      })
      .then(function () {
        notify('extracting', 'Extracting...');
        return extractZip(zipPath, stageDir);
      })
      .then(function () {
        const extractedRoot = findExtractedRoot(stageDir);
        if (!extractedRoot) {
          throw new Error('Invalid update package');
        }
        notify('installing', 'Installing...');
        if (isDirWritable(extDir)) {
          copyRecursive(extractedRoot, extDir);
          if (process.platform === 'win32') {
            ensurePlayerDebugModeWindows();
          }
          rimraf(zipPath);
          rimraf(stageDir);
          return;
        }
        if (process.platform === 'win32') {
          return applyWindowsElevated(extractedRoot, extDir, zipPath, stageDir);
        }
        if (process.platform === 'darwin') {
          return applyMacElevated(extractedRoot, extDir, zipPath, stageDir);
        }
        throw new Error('Extension folder is not writable');
      })
      .catch(function (err) {
        rimraf(zipPath);
        rimraf(stageDir);
        throw err;
      });
  }

  function init(cs, currentVersion) {
    const banner = document.getElementById('updateBanner');
    const iconEl = document.getElementById('updateIcon');
    const textEl = document.getElementById('updateText');
    const btnInstall = document.getElementById('btn_updateInstall');
    const btnOpen = document.getElementById('btn_updateOpen');
    const btnDismiss = document.getElementById('btn_updateDismiss');

    if (!banner || !textEl || !btnInstall || !btnDismiss) return;

    fetchJson(VERSION_URL, currentVersion)
      .then(function (info) {
        if (!info || !info.version || !isNewerVersion(info.version, currentVersion)) return;

        const ver = String(info.version);
        const releaseUrl = info.releaseUrl || 'https://gitlab.com/aniscripts/animulator/-/releases';
        let busy = false;

        function openBrowser() {
          if (cs && typeof cs.openURLInDefaultBrowser === 'function') {
            cs.openURLInDefaultBrowser(releaseUrl);
          }
        }

        function setIdle() {
          busy = false;
          banner.classList.remove('update-error', 'update-success');
          if (iconEl) iconEl.className = 'ti ti-arrow-up-circle';
          textEl.textContent = 'animulator v' + ver + ' available';
          btnInstall.disabled = false;
          btnInstall.classList.remove('hidden');
          btnInstall.innerHTML = nodeAvailable
            ? '<i class="ti ti-download"></i> Install Update'
            : '<i class="ti ti-download"></i> Download';
          if (btnOpen) btnOpen.classList.add('hidden');
          btnDismiss.disabled = false;
        }

        setIdle();
        banner.classList.remove('hidden');

        if (btnOpen) {
          btnOpen.onclick = openBrowser;
        }

        btnDismiss.onclick = function () {
          if (!busy) banner.classList.add('hidden');
        };

        btnInstall.onclick = function () {
          if (busy) return;
          if (!nodeAvailable) {
            openBrowser();
            return;
          }
          busy = true;
          banner.classList.remove('update-error', 'update-success');
          if (iconEl) iconEl.className = 'ti ti-loader-2';
          btnInstall.disabled = true;
          btnDismiss.disabled = true;
          if (btnOpen) btnOpen.classList.add('hidden');

          installUpdate(cs, info, currentVersion, function (_phase, label) {
            textEl.textContent = label;
          })
            .then(function () {
              busy = false;
              banner.classList.remove('update-error');
              banner.classList.add('update-success');
              if (iconEl) iconEl.className = 'ti ti-circle-check';
              textEl.textContent = 'Updated to v' + ver + '! Restart AE';
              btnInstall.classList.add('hidden');
              if (btnOpen) btnOpen.classList.add('hidden');
              btnDismiss.disabled = false;
            })
            .catch(function (err) {
              busy = false;
              if (err && (err.code === 'NO_ZIP_ASSET' || err.message === 'NO_NODE')) {
                openBrowser();
                setIdle();
                return;
              }
              banner.classList.add('update-error');
              if (iconEl) iconEl.className = 'ti ti-alert-circle';
              const msg = (err && err.message) ? err.message : 'Update failed';
              textEl.textContent = msg;
              btnInstall.disabled = false;
              btnInstall.classList.remove('hidden');
              btnInstall.innerHTML = '<i class="ti ti-refresh"></i> Retry';
              if (btnOpen) btnOpen.classList.remove('hidden');
              btnDismiss.disabled = false;
            });
        };
      })
      .catch(function () {});
  }

  return {
    init: init,
    isNewerVersion: isNewerVersion
  };
})();

