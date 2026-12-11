import { describe, expect, it } from "vitest"
import { fileSafeShowName, syncedShowName } from "./showFileName"

describe("fileSafeShowName", () => {
    it("drops characters Windows refuses and turns : into ,", () => {
        expect(fileSafeShowName("Хто як Ти, Боже мій, хто як Ти, Боже мій?!")).toBe("Хто як Ти, Боже мій, хто як Ти, Боже мій!")
        expect(fileSafeShowName("Псалом 23: Господь")).toBe("Псалом 23, Господь")
        expect(fileSafeShowName('a<b>"c"|d*e/f\\g')).toBe("abcdefg")
        expect(fileSafeShowName("CON")).toBe("CON_")
    })
})

describe("syncedShowName", () => {
    const shows = { a: { name: "Чи немає за що мені славити Бога" }, b: { name: "Other" } }

    it("keeps valid names exactly as they are", () => {
        expect(syncedShowName("Он водит меня к водам тихим, ", "x", shows)).toBe("Он водит меня к водам тихим, ")
        expect(syncedShowName("Other", "x", shows)).toBe("Other")
    })

    it("fixes an invalid name", () => {
        expect(syncedShowName("Хто як Ти?", "x", shows)).toBe("Хто як Ти")
    })

    it("numbers a fixed name that another show already uses", () => {
        expect(syncedShowName("Чи немає за що мені славити Бога?", "x", shows)).toBe("Чи немає за що мені славити Бога 2")
        expect(syncedShowName("Чи немає за що мені славити Бога?", "a", shows)).toBe("Чи немає за що мені славити Бога")
    })

    it("falls back to the id for a name with nothing usable", () => {
        expect(syncedShowName("???", "x", shows)).toBe("x")
    })
})
