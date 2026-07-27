import {jsx as _jsx, jsxs as _jsxs} from "react/jsx-runtime";import { AlertTriangle } from '@/components/icons';

/** Shown when the Firebase env vars are missing, so the built app fails gracefully. */
export default function SetupScreen() {
  return (
    _jsx('div', { className: "flex min-h-dvh items-center justify-center bg-background px-6"     , children: 
      _jsxs('div', { className: "w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6"       , children: [
        _jsxs('div', { className: "flex items-center gap-3"  , children: [
          _jsx(AlertTriangle, { className: "h-6 w-6 text-amber-500"  ,} )
          , _jsx('h1', { className: "text-lg font-semibold" , children: "Firebase not configured"  })
        ]})
        , _jsxs('p', { className: "text-sm text-muted-foreground" , children: ["Create a Firebase project, enable "
               , _jsx('b', { children: "Email/Password Authentication" }), ","
          , _jsx('b', { children: " Cloud Firestore"  }), " and "  , _jsx('b', { children: "Storage"}), ", then add a "    , _jsx('code', { children: ".env"}), ' ', "file at the project root based on "
                 , _jsx('code', { children: ".env.example"}), " and rebuild:"
        ]})
        , _jsx('pre', { className: "overflow-x-auto rounded-md bg-muted p-3 text-xs"    , children: 
`VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...`
        })
      ]})
    })
  );
}
