"""Đóng gói bản hoàn chỉnh Neon Striker (Android APK Release + gói OTA zip + manifest.json).
Chạy: python scripts/build-apk.py [--offline]
"""
import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import zipfile
from datetime import datetime, timedelta, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WWW = ROOT / "www"
ANDROID = ROOT / "android-app"
ASSETS_GAME = ANDROID / "app" / "src" / "main" / "assets" / "game"
RELEASES = ROOT / "releases"
VERSION_PROPS = ANDROID / "version.properties"
MANIFEST = RELEASES / "manifest.json"

JDK = r"D:\dev\jdk-21"
SDK = r"D:\dev\Android\Sdk"
APKSIGNER = SDK + r"\build-tools\36.0.0\apksigner.bat"


def setup_utf8():
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


def read_props():
    props = {}
    for line in VERSION_PROPS.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        props[k.strip()] = v.strip()
    return props


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def sync_assets():
    if ASSETS_GAME.exists():
        shutil.rmtree(ASSETS_GAME)
    ASSETS_GAME.mkdir(parents=True, exist_ok=True)
    for item in WWW.iterdir():
        dst = ASSETS_GAME / item.name
        if item.is_dir():
            shutil.copytree(item, dst)
        else:
            shutil.copy2(item, dst)
    print("[build-apk] Synced www/ -> android-app/app/src/main/assets/game/", flush=True)


def pack_ota(version_name: str) -> Path:
    RELEASES.mkdir(parents=True, exist_ok=True)
    ota_zip = RELEASES / f"NeonStriker-ota-v{version_name}.zip"
    with zipfile.ZipFile(ota_zip, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        for f in sorted(WWW.rglob("*")):
            if f.is_file():
                arc = f.relative_to(WWW).as_posix()
                zf.write(f, arc)
    print(f"[build-apk] Packed OTA -> {ota_zip} ({ota_zip.stat().st_size // 1024} KB)", flush=True)
    return ota_zip


def main(offline=False):
    setup_utf8()
    props = read_props()
    code = props["VERSION_CODE"]
    name = props["VERSION_NAME"]
    print(f"[build-apk] Building Neon Striker v{name} (versionCode={code})", flush=True)

    sync_assets()
    ota_zip = pack_ota(name)

    env = dict(os.environ, JAVA_HOME=JDK, ANDROID_HOME=SDK, ANDROID_SDK_ROOT=SDK)
    env["PATH"] = JDK + r"\bin;" + env.get("PATH", "")

    cmd = ["cmd", "/c", "gradlew.bat", "assembleRelease", "--no-daemon", "--console=plain"]
    if offline:
        cmd.append("--offline")

    proc = subprocess.Popen(
        cmd,
        cwd=str(ANDROID),
        env=env,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    for line in proc.stdout:
        print(line.rstrip(), flush=True)
    if proc.wait() != 0:
        print("[build-apk] BUILD FAILED", flush=True)
        return 1

    src_apk = ANDROID / "app" / "build" / "outputs" / "apk" / "release" / "app-release.apk"
    if not src_apk.exists():
        print(f"[build-apk] Missing APK: {src_apk}", flush=True)
        return 1

    versioned_apk = RELEASES / f"NeonStriker-v{name}.apk"
    latest_apk = RELEASES / "NeonStriker-latest.apk"
    shutil.copyfile(src_apk, versioned_apk)
    shutil.copyfile(src_apk, latest_apk)

    verify = subprocess.run(
        ["cmd", "/c", APKSIGNER, "verify", "--verbose", "--print-certs", str(versioned_apk)],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    print(verify.stdout.strip(), flush=True)
    if verify.returncode != 0:
        print("[build-apk] SIGNATURE VERIFICATION FAILED: " + verify.stderr, flush=True)
        return 1

    manifest = {
        "appName": "Neon Striker",
        "applicationId": "com.tquocdev.neonstriker",
        "versionCode": int(code),
        "versionName": name,
        "otaVersion": int(code),
        "builtAt": datetime.now(timezone(timedelta(hours=7))).isoformat(timespec="seconds"),
        "apkFile": versioned_apk.name,
        "apkSize": versioned_apk.stat().st_size,
        "apkSha256": sha256_file(versioned_apk),
        "otaFile": ota_zip.name,
        "otaSize": ota_zip.stat().st_size,
        "otaSha256": sha256_file(ota_zip),
    }
    MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[build-apk] DONE -> {versioned_apk} ({versioned_apk.stat().st_size // 1024} KB)", flush=True)
    print(f"[build-apk] Manifest -> {MANIFEST}", flush=True)
    return 0


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--offline", action="store_true")
    sys.exit(main(ap.parse_args().offline))
