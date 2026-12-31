import { beforeEach, describe, expect, it, vi } from "vitest"

const sendToMain = vi.fn()
vi.mock("../IPC/main", () => ({ sendToMain }))

const { portFailed } = await import("./portWarning")

describe("ports that can't be opened", () => {
    beforeEach(() => {
        vi.useFakeTimers()
        sendToMain.mockClear()
        vi.spyOn(console, "error").mockImplementation(() => {})
    })

    it("are told in one message, each once and in order", () => {
        const err = new Error("EADDRINUSE")
        ;[5511, 5506, 5505, 5505].forEach((port) => portFailed(port, err))
        expect(sendToMain).not.toHaveBeenCalled()
        vi.runAllTimers()
        expect(sendToMain).toHaveBeenCalledTimes(1)
        expect(sendToMain).toHaveBeenCalledWith("PORTS_FAILED", [5505, 5506, 5511])
    })

    it("start over for the next message", () => {
        portFailed(5505, new Error("EADDRINUSE"))
        vi.runAllTimers()
        portFailed(5510, new Error("EACCES"))
        vi.runAllTimers()
        expect(sendToMain).toHaveBeenLastCalledWith("PORTS_FAILED", [5510])
    })
})
