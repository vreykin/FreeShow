// SGC Songs: a port that can't be opened used to fail without a word. Several usually fail together, so they share one message.

import { ToMain } from "../../types/IPC/ToMain"
import { sendToMain } from "../IPC/main"

const COLLECT_MS = 1500
const failed = new Set<number>()
let timer: NodeJS.Timeout | null = null

export function portFailed(port: number, err: Error) {
    console.error(`Could not open port ${port}:`, err)
    failed.add(port)

    if (timer) return
    timer = setTimeout(() => {
        timer = null
        const ports = [...failed].sort((a, b) => a - b)
        failed.clear()
        sendToMain(ToMain.PORTS_FAILED, ports)
    }, COLLECT_MS)
}
