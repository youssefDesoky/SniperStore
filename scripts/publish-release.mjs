import { readFileSync, existsSync } from "fs";
import { homedir } from "os";
import { join } from "path";

const REPO = "youssefDesoky/SniperStore";
const ASSET_NAME = "sniper-playstation.apk";
const APK_PATH = process.argv.find((a, i) => process.argv[i - 1] === "--apk") || "android/app/build/outputs/apk/release/app-release.apk";
const tagArg = process.argv.find((a) => a.startsWith("--tag="));
const TAG = tagArg ? tagArg.slice("--tag=".length) : `v${new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "").slice(0, 12)}`;

function token() {
  const credsPath = join(homedir(), ".git-credentials");
  const line = readFileSync(credsPath, "utf8").split("\n").find((l) => l.includes("github.com"));
  if (!line) {
    console.error("No GitHub credential found in ~/.git-credentials");
    process.exit(1);
  }
  return line.match(/https:\/\/[^:]+:(.+)@github\.com/)[1];
}

const TOKEN = token();
const headers = { authorization: `Bearer ${TOKEN}`, accept: "application/vnd.github+json" };

if (!existsSync(APK_PATH)) {
  console.error(`APK not found at ${APK_PATH}`);
  process.exit(1);
}

const res = await fetch(`https://api.github.com/repos/${REPO}/releases`, {
  method: "POST",
  headers: { ...headers, "content-type": "application/json" },
  body: JSON.stringify({
    tag_name: TAG,
    name: `Sniper PlayStation ${TAG}`,
    body: "Sniper PlayStation app for Android.",
    draft: false,
    prerelease: false
  })
});
const release = await res.json();
if (!res.ok) {
  console.error("Failed to create release:", release.message || res.status);
  process.exit(1);
}

console.log(`Release ${TAG} created.`);
const upload = await fetch(
  `https://uploads.github.com/repos/${REPO}/releases/${release.id}/assets?name=${ASSET_NAME}`,
  {
    method: "POST",
    headers: { ...headers, "content-type": "application/vnd.android.package-archive" },
    body: new Uint8Array(readFileSync(APK_PATH))
  }
);
const asset = await upload.json();
if (!upload.ok) {
  console.error("Failed to upload asset:", asset.message || upload.status);
  process.exit(1);
}
console.log(`APK uploaded (${asset.size} bytes).`);
console.log(`Download URL: https://github.com/${REPO}/releases/latest/download/${ASSET_NAME}`);
