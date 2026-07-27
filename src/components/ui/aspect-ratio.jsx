import {jsx as _jsx} from "react/jsx-runtime";"use client"

import * as AspectRatioPrimitive from "@radix-ui/react-aspect-ratio"

function AspectRatio({
  ...props
}) {
  return _jsx(AspectRatioPrimitive.Root, { 'data-slot': "aspect-ratio", ...props,} )
}

export { AspectRatio }
