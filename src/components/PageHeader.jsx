import {jsxs as _jsxs, jsx as _jsx} from "react/jsx-runtime";

export default function PageHeader({
  title,
  subtitle,
  action,
}



) {
  return (
    _jsxs('div', { className: "mb-4 flex items-start justify-between gap-3"    , children: [
      _jsxs('div', { children: [
        _jsx('h1', { className: "text-xl font-bold tracking-tight"  , children: title})
        , subtitle && (
          _jsx('p', { className: "text-sm text-muted-foreground" , children: subtitle})
        )
      ]})
      , action
    ]})
  );
}
