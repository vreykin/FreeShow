import type { Outputs } from "../../../types/Output"
import { customActionActivation } from "./actions"

// SGC Songs: "Activate when overlay is starting / ending" actions.
// Overlays are shown and cleared from many places (clicks, clear buttons, overlay timers, actions,
// the API), so instead of hooking each one this compares which overlays are visible on any enabled
// output before and after every outputs update. The first update only records what is already
// showing (e.g. locked overlays restored at startup), it doesn't fire anything.
let visible: Set<string> | null = null

export function checkOverlayActivations(data: Outputs) {
    const now = new Set<string>()
    Object.values(data || {}).forEach((output) => {
        if (!output?.enabled || output.stageOutput) return
        ;(output.out?.overlays || []).forEach((id) => {
            if (typeof id === "string" && id) now.add(id)
        })
    })

    const previous = visible
    visible = now
    if (!previous) return

    now.forEach((id) => {
        if (!previous.has(id)) customActionActivation("overlay_start", id)
    })
    previous.forEach((id) => {
        if (!now.has(id)) customActionActivation("overlay_end", id)
    })
}
