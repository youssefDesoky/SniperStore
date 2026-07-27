import {jsxs as _jsxs, Fragment as _Fragment, jsx as _jsx} from "react/jsx-runtime";import { useState } from 'react'
import '../App.css'

export default function Home() {
  const [count, setCount] = useState(0)

  return (
    _jsxs(_Fragment, { children: [
      _jsx('h1', { children: "Vite + React"  })
      , _jsxs('div', { className: "card", children: [
        _jsxs('button', { onClick: () => setCount((count) => count + 1), children: ["count is "
            , count
        ]})
        , _jsxs('p', { children: ["Edit "
           , _jsx('code', { children: "src/App.tsx"}), " and save to test HMR"
        ]})
      ]})
    ]})
  )
}
