// SGC Songs: only one copy may run. A second copy can't open the ports the first one holds (Companion, stage, remote),
// so when the first was closed, nothing answered on them anymore.
// Imported right after appDataFolder in index.ts: the lock belongs to the settings folder, and a second copy
// must stop before it touches any settings.

import { app } from "electron"

export function mustStop(isPackaged: boolean, isTest: boolean, getLock: () => boolean): boolean {
    // a development copy may run beside the installed app
    if (!isPackaged || isTest) return false
    return !getLock()
}

// asking for the lock also tells the first copy, which then shows its window ("second-instance" in index.ts)
if (mustStop(app.isPackaged, !!process.env.FS_MOCK_STORE_PATH, () => app.requestSingleInstanceLock())) process.exit(0)
