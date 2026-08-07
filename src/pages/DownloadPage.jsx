import { useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Gamepad2, Loader2 } from "@/components/icons";

const REPO = "youssefDesoky/SniperStore";
const DOWNLOAD_URL = `https://github.com/${REPO}/releases/latest/download/sniper-playstation.apk`;

export default function DownloadPage() {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`https://api.github.com/repos/${REPO}/releases/latest`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("not-found"))))
      .then((rel) => {
        const asset = rel.assets.find((a) => a.name === "sniper-playstation.apk");
        setInfo({
          version: rel.tag_name,
          date: new Date(rel.published_at).toLocaleDateString(),
          size: asset ? (asset.size / 1024 / 1024).toFixed(1) : null
        });
      })
      .catch(() => setError("Could not fetch the latest version."));
  }, []);

  return (
    <div>
      <PageHeader title="Install App" subtitle="Android" />

      <div className="rounded-xl border border-border bg-card p-4 text-center">
        <Gamepad2 className="mx-auto h-12 w-12 text-primary" />
        <h2 className="mt-3 text-lg font-bold">Sniper PlayStation</h2>
        {info ? (
          <p className="mt-1 text-sm text-muted-foreground">
            Version {info.version} - {info.date}
            {info.size ? ` - ${info.size} MB` : ""}
          </p>
        ) : error ? (
          <p className="mt-1 text-xs text-muted-foreground">{error}</p>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            <Loader2 className="inline h-3 w-3 animate-spin" /> Checking for updates...
          </p>
        )}

        <Button asChild className="mt-4 w-full">
          <a href={DOWNLOAD_URL} download="sniper-playstation.apk">
            Download APK
          </a>
        </Button>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-card p-4">
        <h3 className="text-sm font-semibold">How to install</h3>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
          <li>Download the APK file.</li>
          <li>
            Open it from your Downloads folder. If asked to allow installs from
            unknown sources, tap "Allow".
          </li>
          <li>Open the app and sign in with your account.</li>
        </ol>
      </div>

      {info && (
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Already installed? Download again to update to version {info.version}.
        </p>
      )}
    </div>
  );
}
