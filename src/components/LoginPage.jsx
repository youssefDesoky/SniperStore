import {jsxs as _jsxs, jsx as _jsx} from "react/jsx-runtime";import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  Loader2,
  Gamepad2,
  AlertCircle,
} from '@/components/icons';

/**
 * Email/password login. Accounts are created by the admin from the Firebase
 * console (Authentication → Users → Add user) — there is no public sign-up.
 */
export default function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [shake, setShake] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email.trim(), password);
    } catch (e2) {
      setError('Invalid email or password.');
      setShake(true);
      setTimeout(() => setShake(false), 500);
    } finally {
      setBusy(false);
    }
  };

  return (
    _jsxs('div', { className: "relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-8"        , children: [
      /* Gradient background */
      _jsx('div', { className: "pointer-events-none absolute inset-0 bg-gradient-to-br from-background via-background to-primary/10"      ,} )

      /* Decorative grid pattern */
      , _jsx('div', {
        className: "pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.05]"    ,
        style: {
          backgroundImage:
            'linear-gradient(hsl(var(--primary)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--primary)) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        },}
      )

      /* Floating orbs */
      , _jsx('div', { className: "pointer-events-none absolute -left-32 -top-32 h-64 w-64 rounded-full bg-primary/10 blur-3xl"        ,} )
      , _jsx('div', { className: "pointer-events-none absolute -bottom-32 -right-32 h-64 w-64 rounded-full bg-primary/5 blur-3xl"        ,} )

      , _jsxs('div', { className: "relative z-10 w-full max-w-sm"   , children: [
        /* Logo & branding */
        _jsxs('div', { className: "mb-8 flex flex-col items-center gap-4 text-center"     , children: [
          _jsxs('div', { className: "relative", children: [
            _jsx('div', { className: "absolute inset-0 rounded-3xl bg-primary/20 blur-xl"    ,} )
            , _jsx('img', {
              src: "/icon.svg",
              alt: "Sniper PlayStation" ,
              className: "relative h-20 w-20 rounded-3xl shadow-lg shadow-primary/20"     ,}
            )
          ]})
          , _jsxs('div', { children: [
            _jsx('h1', { className: "text-2xl font-bold tracking-tight"  , children: "Sniper PlayStation"

            })
            , _jsx('p', { className: "mt-1 text-sm text-muted-foreground"  , children: "Employee sign in"

            })
          ]})
        ]})

        /* Login card */
        , _jsx(Card, {
          className: `border-border/50 bg-card/80 shadow-xl shadow-black/5 backdrop-blur-sm ${
            shake ? 'animate-shake' : ''
          }`,
 children: 
          _jsxs(CardContent, { className: "pt-6", children: [
            _jsxs('form', { onSubmit: submit, className: "space-y-4", children: [
              /* Email field */
              _jsx('div', { className: "space-y-2", children: 
                _jsx(Label, { htmlFor: "email", className: "text-sm font-medium" , children: "Email"

                })
              })
              , _jsxs('div', { className: "relative", children: [
                _jsx(Mail, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"       ,} )
                , _jsx(Input, {
                  id: "email",
                  type: "email",
                  autoComplete: "email",
                  required: true,
                  value: email,
                  onChange: (e) => setEmail(e.target.value),
                  placeholder: "you@venue.com",
                  className: "h-11 pl-10" ,}
                )
              ]})

              /* Password field */
              , _jsx('div', { className: "space-y-2", children: 
                _jsx(Label, { htmlFor: "password", className: "text-sm font-medium" , children: "Password"

                })
              })
              , _jsxs('div', { className: "relative", children: [
                _jsx(Lock, { className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"       ,} )
                , _jsx(Input, {
                  id: "password",
                  type: showPassword ? 'text' : 'password',
                  autoComplete: "current-password",
                  required: true,
                  value: password,
                  onChange: (e) => setPassword(e.target.value),
                  placeholder: "••••••••",
                  className: "h-11 pr-10 pl-10"  ,}
                )
                , _jsx('button', {
                  type: "button",
                  tabIndex: -1,
                  onClick: () => setShowPassword(!showPassword),
                  className: "absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"      ,
 children: 
                  showPassword ? (
                    _jsx(EyeOff, { className: "h-4 w-4" ,} )
                  ) : (
                    _jsx(Eye, { className: "h-4 w-4" ,} )
                  )
                })
              ]})

              /* Error message */
              , error && (
                _jsxs('div', { className: "flex items-center gap-2 rounded-lg bg-destructive/10 px-3 py-2.5 text-sm text-destructive"        , children: [
                  _jsx(AlertCircle, { className: "h-4 w-4 shrink-0"  ,} )
                  , error
                ]})
              )

              /* Submit button */
              , _jsxs(Button, {
                type: "submit",
                className: "h-11 w-full text-sm font-semibold"   ,
                disabled: busy,
 children: [
                busy ? (
                  _jsx(Loader2, { className: "mr-2 h-4 w-4 animate-spin"   ,} )
                ) : (
                  _jsx(Gamepad2, { className: "mr-2 h-4 w-4"  ,} )
                ), "Sign in"

              ]})
            ]})

            , _jsx(Separator, { className: "my-6",} )

            , _jsxs('p', { className: "text-center text-xs leading-relaxed text-muted-foreground"   , children: ["Accounts are created by the administrator."

              , _jsx('br', {} ), "Contact your manager if you cannot sign in."

            ]})
          ]})
        })

        /* Footer branding */
        , _jsxs('p', { className: "mt-8 text-center text-[11px] text-muted-foreground/60"   , children: ["SniperPlaystation © "
            , new Date().getFullYear()
        ]})
      ]})

      /* Shake animation */
      , _jsx('style', { children: `
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-4px); }
          20%, 40%, 60%, 80% { transform: translateX(4px); }
        }
        .animate-shake {
          animation: shake 0.5s ease-in-out;
        }
      `})
    ]})
  );
}
