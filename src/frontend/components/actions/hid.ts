import { get } from "svelte/store"
import { Main } from "../../../types/IPC/Main"
import type { Action } from "../../../types/Show"
import { sendMain } from "../../IPC/main"
import { actions } from "../../stores"
import { runAction } from "./actions"

const activePaths = new Set<string>()

// SGC Songs: a clicker should behave like the arrow keys, so a live scripture moves
// verse by verse and a song steps slides. Clicker buttons made before this used
// the slide-only triggers, so those run as the universal ones.
const UNIVERSAL_TRIGGERS: Record<string, string> = { next_slide: "universal_next", previous_slide: "universal_previous" }
export function toUniversalTriggers(triggers: string[] = []) {
    return triggers.map((id) => UNIVERSAL_TRIGGERS[id] || id)
}

export function hidInListen() {
    const required = new Set(
        Object.values(get(actions))
            .filter((a) => a.customActivation === "hid_input" && a.enabled !== false && a.hid?.device && a.hid?.data?.length)
            .map((a) => a.hid!.device!)
    )

    // Close unused devices
    activePaths.forEach((path) => {
        if (!required.has(path)) {
            sendMain(Main.CLOSE_HID, { path })
            activePaths.delete(path)
        }
    })

    // Listen to new devices
    required.forEach((path) => {
        if (!activePaths.has(path)) {
            sendMain(Main.RECEIVE_HID, { path })
            activePaths.add(path)
        }
    })
}

export function receivedHid(msg: { path?: string; data: number[] } | number[]) {
    const path = (msg as any)?.path?.toLowerCase()
    const data: number[] = Array.isArray(msg) ? msg : (msg as any)?.data || []
    if (!data.length) return

    // two clicker buttons saved for the same press (e.g. an older "Next slide" one and the new "Next" one) run once
    const ran = new Set<string>()
    Object.entries(get(actions)).forEach(([actionId, action]: [string, Action]) => {
        if (action.customActivation !== "hid_input" || action.enabled === false) return
        if (!action.hid?.device || !action.hid?.data?.length) return
        if (path && action.hid.device.toLowerCase() !== path) return

        const matches = action.hid.data.length === data.length && action.hid.data.every((v, i) => v === data[i])
        if (!matches) return

        const triggers = toUniversalTriggers(action.triggers)
        const signature = JSON.stringify([triggers, action.actionValues || {}])
        if (ran.has(signature)) return
        ran.add(signature)

        runAction({ ...action, id: actionId, triggers }, { source: "hid" })
    })
}
