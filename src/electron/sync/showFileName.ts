// A show's name is also its file name, and FreeShow keys shows by that name:
// a file whose name differs from the show name inside it gets a new id on the
// next load (a duplicate song). So a name Windows can't use as a file name
// ("Хто як Ти?") is fixed in the show itself, before it is written - same rule
// as the SGC Songs web app's fileSafeName and FreeShow's formatToFileName:
// ":" becomes ",", the other characters Windows refuses are dropped.
const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i

// A name that is already valid is returned untouched (spaces included).
export function fileSafeShowName(name: string) {
    const original = String(name || "")
    let safe = original.replace(/:/g, ",").replace(/[<>"/\\|?*\x00-\x1F]/g, "")
    if (safe !== original) safe = safe.replace(/\s+/g, " ").trim()
    if (WINDOWS_RESERVED.test(safe.trim())) safe = safe.trim() + "_"
    if (safe.length > 240) safe = safe.slice(0, 240).trim()
    return safe
}

// Only a name that needed fixing can collide with another show (Windows file
// names ignore case), so only then is a number added, like FreeShow does.
// Valid names are returned exactly as they are.
export function syncedShowName(name: string, id: string, shows: { [id: string]: { name?: string } | undefined }) {
    const original = String(name || "")
    const safe = fileSafeShowName(original) || id
    if (safe === original) return original

    const taken = new Set(
        Object.entries(shows || {})
            .filter(([showId, show]) => showId !== id && show?.name)
            .map(([, show]) => show!.name!.toLowerCase())
    )
    if (!taken.has(safe.toLowerCase())) return safe
    for (let n = 2; ; n++) {
        const candidate = `${safe} ${n}`
        if (!taken.has(candidate.toLowerCase())) return candidate
    }
}
