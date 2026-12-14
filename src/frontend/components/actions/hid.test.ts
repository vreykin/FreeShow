import { beforeEach, describe, expect, it, vi } from "vitest";

const runAction = vi.fn();
vi.mock("./actions", () => ({
  runAction: (...args: any[]) => runAction(...args),
}));
vi.mock("../../IPC/main", () => ({ sendMain: vi.fn() }));

import { actions } from "../../stores";
import { receivedHid, toUniversalTriggers } from "./hid";

describe("HID clicker triggers", () => {
  beforeEach(() => runAction.mockReset());

  it("maps slide-only triggers to universal next/previous", () => {
    expect(
      toUniversalTriggers(["next_slide", "previous_slide", "clear_all"]),
    ).toEqual(["universal_next", "universal_previous", "clear_all"]);
  });

  it("runs an old next_slide clicker as universal_next", () => {
    actions.set({
      a: {
        name: "Clicker",
        triggers: ["next_slide"],
        customActivation: "hid_input",
        hid: { device: "dev", data: [1, 2] },
      },
    } as any);
    receivedHid({ path: "DEV", data: [1, 2] });
    expect(runAction).toHaveBeenCalledTimes(1);
    expect(runAction.mock.calls[0][0].triggers).toEqual(["universal_next"]);
    expect(runAction.mock.calls[0][1]).toEqual({ source: "hid" });
  });

  it("ignores other data and other devices", () => {
    actions.set({
      a: {
        name: "Clicker",
        triggers: ["next_slide"],
        customActivation: "hid_input",
        hid: { device: "dev", data: [1, 2] },
      },
    } as any);
    receivedHid({ path: "dev", data: [1, 3] });
    receivedHid({ path: "other", data: [1, 2] });
    expect(runAction).not.toHaveBeenCalled();
  });
  it("runs one press once when an old and a new clicker button match it", () => {
    actions.set({
      old: { name: "Clicker", triggers: ["next_slide"], customActivation: "hid_input", hid: { device: "dev", data: [1, 2] } },
      new: { name: "Clicker: Next", triggers: ["universal_next"], customActivation: "hid_input", hid: { device: "dev", data: [1, 2] } },
    } as any);
    receivedHid({ path: "dev", data: [1, 2] });
    expect(runAction).toHaveBeenCalledTimes(1);
  });

  it("still runs different buttons on the same press", () => {
    actions.set({
      a: { name: "Next", triggers: ["universal_next"], customActivation: "hid_input", hid: { device: "dev", data: [1, 2] } },
      b: { name: "Clear", triggers: ["clear_all"], customActivation: "hid_input", hid: { device: "dev", data: [1, 2] } },
    } as any);
    receivedHid({ path: "dev", data: [1, 2] });
    expect(runAction).toHaveBeenCalledTimes(2);
  });
});
