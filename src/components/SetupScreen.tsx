import { AlertTriangle } from '@/components/icons';

/** Shown when the Firebase env vars are missing, so the built app fails gracefully. */
export default function SetupScreen() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-6">
      <div className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-6 w-6 text-amber-500" />
          <h1 className="text-lg font-semibold">Firebase not configured</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Create a Firebase project, enable <b>Email/Password Authentication</b>,
          <b> Cloud Firestore</b> and <b>Storage</b>, then add a <code>.env</code>{' '}
          file at the project root based on <code>.env.example</code> and rebuild:
        </p>
        <pre className="overflow-x-auto rounded-md bg-muted p-3 text-xs">
{`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...`}
        </pre>
      </div>
    </div>
  );
}
