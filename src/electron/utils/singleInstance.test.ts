import { describe, expect, it, vi } from "vitest"

vi.mock("electron", () => ({ app: { isPackaged: false, requestSingleInstanceLock: vi.fn(() => true) } }))

const { mustStop } = await import("./singleInstance")

describe("only one copy of the app", () => {
    it("the first copy keeps running", () => {
        expect(mustStop(true, false, () => true)).toBe(false)
    })

    it("a second copy stops", () => {
        expect(mustStop(true, false, () => false)).toBe(true)
    })

    it("development and test copies never ask for the lock", () => {
        const getLock = vi.fn(() => false)
        expect(mustStop(false, false, getLock)).toBe(false)
        expect(mustStop(true, true, getLock)).toBe(false)
        expect(getLock).not.toHaveBeenCalled()
    })
})
