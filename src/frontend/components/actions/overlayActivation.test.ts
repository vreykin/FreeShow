import { beforeEach, describe, expect, it, vi } from "vitest"

const fired: [string, string][] = []
vi.mock("./actions", () => ({ customActionActivation: (id: string, specific: string) => fired.push([id, specific]) }))

const out = (overlays: string[], extra: any = {}) => ({ enabled: true, out: { overlays }, ...extra })

describe("checkOverlayActivations", () => {
    let check: (data: any) => void
    beforeEach(async () => {
        fired.length = 0
        vi.resetModules()
        check = (await import("./overlayActivation")).checkOverlayActivations
    })

    it("only records what is showing on the first update", () => {
        check({ a: out(["locked"]) })
        expect(fired).toEqual([])
    })

    it("fires start and end once per overlay across outputs", () => {
        check({ a: out([]) })
        check({ a: out(["x"]), b: out(["x", "y"]) })
        expect(fired).toEqual([
            ["overlay_start", "x"],
            ["overlay_start", "y"]
        ])
        fired.length = 0
        check({ a: out([]), b: out(["x"]) })
        expect(fired).toEqual([["overlay_end", "y"]])
        fired.length = 0
        check({ a: out([]), b: out([]) })
        expect(fired).toEqual([["overlay_end", "x"]])
    })

    it("ignores disabled and stage outputs and unchanged updates", () => {
        check({ a: out(["x"]) })
        check({ a: out(["x"]), off: out(["z"], { enabled: false }), stage: out(["s"], { stageOutput: "st" }) })
        expect(fired).toEqual([])
    })
})
