<script lang="ts">
    // SGC Songs: presentation clickers (HID input) in Settings > Connection.
    // A clicker button is a normal action activated on HID input, so everything here is
    // the same data as in the Actions drawer, just easier to find and set up.
    import { onMount } from "svelte"
    import { Main } from "../../../../types/IPC/Main"
    import { requestMain } from "../../../IPC/main"
    import { actions, activePopup, popupData } from "../../../stores"
    import { hidInListen, toUniversalTriggers } from "../../actions/hid"
    import { uid } from "uid"
    import Icon from "../../helpers/Icon.svelte"
    import MaterialButton from "../../inputs/MaterialButton.svelte"
    import MaterialToggleSwitch from "../../inputs/MaterialToggleSwitch.svelte"

    type Device = { path: string; product?: string; manufacturer?: string; permission?: string }

    let devices: Device[] = []
    let loadingDevices = true
    async function loadDevices() {
        loadingDevices = true
        devices = (await requestMain(Main.GET_HID_DEVICES)) || []
        loadingDevices = false
    }
    onMount(() => {
        loadDevices()
        upgradeOldButtons()
    })

    // older clicker buttons used "Next slide"/"Previous slide"; switch them to the universal triggers so the editor shows what runs
    function upgradeOldButtons() {
        const old = Object.entries($actions).filter(([, a]) => a.customActivation === "hid_input" && (a.triggers || []).some((t) => toUniversalTriggers([t])[0] !== t))
        if (!old.length) return
        actions.update((a) => {
            old.forEach(([id]) => {
                a[id].triggers = toUniversalTriggers(a[id].triggers)
                if (a[id].name === "Clicker: Next slide") a[id].name = "Clicker: Next"
                if (a[id].name === "Clicker: Previous slide") a[id].name = "Clicker: Previous"
            })
            return a
        })
    }

    $: clickerActions = Object.entries($actions)
        .filter(([, a]) => a.customActivation === "hid_input")
        .map(([id, a]) => ({ id, ...a }))
        .sort((a, b) => (a.name || "").localeCompare(b.name || ""))

    $: ready = clickerActions.filter((a) => a.enabled !== false && a.hid?.device && a.hid?.data?.length)
    $: connectedPaths = new Set(devices.map((d) => d.path.toLowerCase()))
    $: listeningDevices = new Set(ready.filter((a) => connectedPaths.has(a.hid!.device!.toLowerCase())).map((a) => a.hid!.device!.toLowerCase()))
    $: needsPermission = devices.some((d) => d.permission)

    $: status = loadingDevices ? { tone: "", text: "Looking for devices..." } : listeningDevices.size ? { tone: "ok", text: `Listening to ${listeningDevices.size} ${listeningDevices.size === 1 ? "clicker" : "clickers"}` } : ready.length ? { tone: "warn", text: "Clicker not connected" } : { tone: "", text: "No clicker buttons set up yet" }

    function addClickerButton(name: string, trigger = "") {
        const id = uid()
        actions.update((a) => {
            a[id] = { name, triggers: trigger ? [trigger] : [], customActivation: "hid_input", hid: {} } as any
            return a
        })
        editAction(id)
    }

    function editAction(id: string) {
        popupData.set({ id })
        activePopup.set("action")
    }

    function setEnabled(id: string, enabled: boolean) {
        actions.update((a) => {
            if (a[id]) a[id].enabled = enabled
            return a
        })
        hidInListen()
    }

    function deviceLabel(path = "", fallback = "") {
        const d = devices.find((dev) => dev.path.toLowerCase() === path.toLowerCase())
        if (!d) return fallback || "No device chosen"
        return d.product || d.manufacturer || fallback || "HID device"
    }
</script>

<section class="clickers">
    <div class="head">
        <div class="icon"><Icon id="keyboard" size={1.4} white /></div>
        <div class="titles">
            <h3>Presentation clickers</h3>
            <p>Use a clicker or any USB or Bluetooth button to change slides or run actions.</p>
        </div>
        <span class="status {status.tone}"><span class="dot" />{status.text}</span>
    </div>

    {#if clickerActions.length}
        <div class="list">
            {#each clickerActions as action (action.id)}
                {@const connected = !!action.hid?.device && connectedPaths.has(action.hid.device.toLowerCase())}
                <div class="row" class:off={action.enabled === false}>
                    <button class="info" on:click={() => editAction(action.id)} title="Edit">
                        <span class="name">{action.name || "Clicker button"}</span>
                        <span class="meta">
                            {deviceLabel(action.hid?.device, action.hid?.deviceName)}
                            {#if action.hid?.data?.length}
                                · button [{action.hid.data.join(", ")}]
                            {:else}
                                · press the button while editing to learn it
                            {/if}
                            {#if action.hid?.device && !connected && !loadingDevices}
                                · not connected
                            {/if}
                        </span>
                    </button>
                    <MaterialButton icon="edit" title="actions.edit" on:click={() => editAction(action.id)} />
                    <MaterialToggleSwitch label="" checked={action.enabled !== false} on:change={(e) => setEnabled(action.id, e.detail)} />
                </div>
            {/each}
        </div>
    {/if}

    <div class="buttons">
        {#if !clickerActions.some((a) => toUniversalTriggers(a.triggers)[0] === "universal_next")}
            <MaterialButton variant="outlined" icon="next" on:click={() => addClickerButton("Clicker: Next", "universal_next")}>Next button</MaterialButton>
        {/if}
        {#if !clickerActions.some((a) => toUniversalTriggers(a.triggers)[0] === "universal_previous")}
            <MaterialButton variant="outlined" icon="previous" on:click={() => addClickerButton("Clicker: Previous", "universal_previous")}>Previous button</MaterialButton>
        {/if}
        <MaterialButton variant="outlined" icon="add" on:click={() => addClickerButton("Clicker button")}>Other action</MaterialButton>
        <MaterialButton icon="refresh" title="Refresh devices" on:click={loadDevices} />
    </div>

    {#if needsPermission}
        <p class="hint">Some devices need permission before they can be read. Open a clicker button to see how.</p>
    {/if}
</section>

<style>
    .clickers {
        margin: 6px 0 18px;
        padding: 16px;
        border-radius: 12px;
        border: 1px solid var(--secondary-opacity);
        background: linear-gradient(150deg, rgb(124 156 227 / 0.12), rgb(124 156 227 / 0.03));
    }

    .head {
        display: flex;
        align-items: center;
        gap: 14px;
    }
    .icon {
        width: 44px;
        height: 44px;
        flex-shrink: 0;
        border-radius: 10px;
        background: var(--secondary);
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .icon :global(svg) {
        fill: var(--secondary-text) !important;
    }
    .titles {
        flex: 1;
        min-width: 0;
    }
    h3 {
        margin: 0;
        font-size: 1.05em;
        color: var(--text);
    }
    .titles p {
        margin: 3px 0 0;
        white-space: normal;
        overflow: visible;
        font-size: 0.8em;
        opacity: 0.65;
    }

    .status {
        display: flex;
        align-items: center;
        gap: 7px;
        padding: 5px 11px;
        border-radius: 20px;
        font-size: 0.75em;
        white-space: nowrap;
        background: var(--primary-darker);
    }
    .dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: rgb(239 235 231 / 0.35);
    }
    .status.ok .dot {
        background: #5dd39e;
        box-shadow: 0 0 6px #5dd39e;
    }
    .status.warn .dot {
        background: #f0b45b;
    }

    .list {
        margin-top: 14px;
        display: flex;
        flex-direction: column;
        gap: 6px;
    }
    .row {
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 4px 6px 4px 4px;
        border-radius: 8px;
        background: var(--primary-darker);
    }
    .row.off .info {
        opacity: 0.5;
    }
    .info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 2px;
        padding: 6px 8px;
        border: none;
        border-radius: 6px;
        background: none;
        color: var(--text);
        font: inherit;
        text-align: start;
        cursor: pointer;
    }
    .info:hover {
        background: var(--hover);
    }
    .name {
        font-weight: 600;
        font-size: 0.9em;
    }
    .meta {
        font-size: 0.75em;
        opacity: 0.6;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        max-width: 100%;
    }

    .buttons {
        margin-top: 14px;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }

    .hint {
        margin: 10px 0 0;
        font-size: 0.75em;
        opacity: 0.65;
    }
</style>
