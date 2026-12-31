import { storage } from '../core/storage.js';

/**
 * Cơ chế kiểm tra & tải bản cập nhật qua GitHub Releases API (OTA / APK).
 * Trên Android WebView sẽ giao tiếp qua cầu nối window.NeonNative để áp dụng gói OTA hoặc cài đè APK.
 */
export class UpdateClient {
  constructor() {
    this.currentMeta = {
      versionCode: 1,
      versionName: '1.0.0',
      otaVersion: 1,
      githubRepo: storage.data.githubRepo || 'TQUOC-dev/NeonStriker',
    };
    this.latestRelease = null;
  }

  async init() {
    try {
      const res = await fetch('data/version.json', { cache: 'no-store' });
      if (res.ok) {
        const meta = await res.json();
        this.currentMeta = { ...this.currentMeta, ...meta };
      }
    } catch (_) {}

    if (window.NeonNative && typeof window.NeonNative.getVersionInfo === 'function') {
      try {
        const nativeInfo = JSON.parse(window.NeonNative.getVersionInfo());
        this.currentMeta.versionCode = nativeInfo.apkVersionCode || this.currentMeta.versionCode;
        this.currentMeta.versionName = nativeInfo.apkVersionName || this.currentMeta.versionName;
        this.currentMeta.otaVersion = nativeInfo.activeOta || this.currentMeta.otaVersion;
      } catch (_) {}
    }
    return this.currentMeta;
  }

  async checkGithubRelease(repoSlug) {
    const repo = (repoSlug || storage.data.githubRepo || 'TQUOC-dev/NeonStriker').trim();
    storage.setGithubRepo(repo);

    const apiUrl = `https://api.github.com/repos/${repo}/releases/latest`;
    const res = await fetch(apiUrl, {
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    });

    if (res.status === 404) {
      return {
        hasUpdate: false,
        status: 'no_release',
        message: `Repo "${repo}" chưa có bản phát hành (GitHub Release) nào.`,
      };
    }
    if (!res.ok) {
      throw new Error(`GitHub API trả về mã ${res.status}`);
    }

    const release = await res.json();
    this.latestRelease = release;

    const remoteTag = String(release.tag_name || '').replace(/^v/i, '');
    const assets = Array.isArray(release.assets) ? release.assets : [];
    const apkAsset = assets.find((a) => a.name.toLowerCase().endsWith('.apk'));
    const otaAsset = assets.find((a) => a.name.toLowerCase().endsWith('.zip'));

    const hasUpdate = remoteTag && this._compareSemver(remoteTag, this.currentMeta.versionName) > 0;
    return {
      hasUpdate,
      status: hasUpdate ? 'update_available' : 'up_to_date',
      remoteVersion: remoteTag || release.name,
      notes: release.body || '',
      apkUrl: apkAsset ? apkAsset.browser_download_url : null,
      otaUrl: otaAsset ? otaAsset.browser_download_url : null,
      releaseUrl: release.html_url,
      message: hasUpdate
        ? `Có bản mới v${remoteTag}! (Hiện tại: v${this.currentMeta.versionName})`
        : `Bạn đang dùng bản mới nhất (v${this.currentMeta.versionName}).`,
    };
  }

  installLatest(releaseInfo) {
    if (!releaseInfo) return;
    if (window.NeonNative && releaseInfo.apkUrl && typeof window.NeonNative.downloadAndInstallApk === 'function') {
      window.NeonNative.downloadAndInstallApk(releaseInfo.apkUrl);
      return;
    }
    const target = releaseInfo.apkUrl || releaseInfo.releaseUrl;
    if (target) {
      window.open(target, '_blank', 'noopener');
    }
  }

  _compareSemver(a, b) {
    const pa = String(a).split('.').map((n) => parseInt(n, 10) || 0);
    const pb = String(b).split('.').map((n) => parseInt(n, 10) || 0);
    const len = Math.max(pa.length, pb.length);
    for (let i = 0; i < len; i++) {
      const va = pa[i] || 0;
      const vb = pb[i] || 0;
      if (va > vb) return 1;
      if (va < vb) return -1;
    }
    return 0;
  }
}
