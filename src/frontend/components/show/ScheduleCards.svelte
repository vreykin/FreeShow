<script lang="ts">
    // SGC Songs: services scheduled on sgcsongs.com (projects with a date) as cards,
    // grouped Today / Upcoming / Previous. Projects without a date stay in the normal list.
    import { onDestroy } from "svelte"
    import { activeProject, dictionary, language, special } from "../../stores"
    import { translateText } from "../../utils/language"
    import Icon from "../helpers/Icon.svelte"
    import SelectElem from "../system/SelectElem.svelte"
    import { openProject } from "./project"

    type Scheduled = { id: string; name: string; dateIso: string; time?: string; leader?: string; ownerName?: string; theme?: string; songs: number }

    export let scheduled: Scheduled[] = []
    export let readOnly = false

    const PREVIOUS_SHOWN = 5
    let showAllPrevious = false

    function localIso(date: Date) {
        const pad = (n: number) => String(n).padStart(2, "0")
        return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    }

    // refresh "today" every minute so the groups move on at midnight while the app stays open
    let today = localIso(new Date())
    const todayTimer = setInterval(() => (today = localIso(new Date())), 60_000)
    onDestroy(() => clearInterval(todayTimer))

    const byDateTime = (a: Scheduled, b: Scheduled) => (a.dateIso + (a.time || "")).localeCompare(b.dateIso + (b.time || ""))

    // pinned services (saved in this computer's settings) get their own group at the top
    $: pinnedIds = new Set<string>($special.pinnedSchedules || [])
    $: pinned = scheduled.filter((a) => pinnedIds.has(a.id)).sort(byDateTime)
    $: unpinned = scheduled.filter((a) => !pinnedIds.has(a.id))
    $: todays = unpinned.filter((a) => a.dateIso === today).sort(byDateTime)
    $: upcoming = unpinned.filter((a) => a.dateIso > today).sort(byDateTime)
    $: previous = unpinned.filter((a) => a.dateIso < today).sort((a, b) => byDateTime(b, a))

    function togglePin(id: string) {
        special.update((a) => {
            const existing = new Set(scheduled.map((item) => item.id))
            // drop pins of services that no longer exist while at it
            const current: string[] = (a.pinnedSchedules || []).filter((pinId: string) => existing.has(pinId))
            a.pinnedSchedules = current.includes(id) ? current.filter((pinId) => pinId !== id) : [...current, id]
            return a
        })
    }

    // "19:00" -> "7:00 PM"
    function formatTime(time = "") {
        const match = /^(\d{1,2}):(\d{2})/.exec(time)
        if (!match) return time
        const hours = Number(match[1])
        if (hours > 23) return time
        return `${hours % 12 || 12}:${match[2]} ${hours < 12 ? "AM" : "PM"}`
    }
    $: previousShown = showAllPrevious ? previous : previous.slice(0, PREVIOUS_SHOWN)

    $: groups = [
        { id: "pinned", label: translateText("sgc.pinned", $dictionary), items: pinned },
        { id: "today", label: translateText("sgc.today", $dictionary), items: todays },
        { id: "upcoming", label: translateText("sgc.upcoming", $dictionary), items: upcoming },
        { id: "previous", label: translateText("sgc.previous", $dictionary), items: previousShown }
    ].filter((g) => g.items.length)

    function locale() {
        const lang = ($language || "en").replace("_", "-")
        return lang === "ua" ? "uk" : lang
    }

    function formatDate(iso: string, _lang: string) {
        const [y, m, d] = iso.split("-").map(Number)
        if (!y || !m || !d) return iso
        try {
            const text = new Date(y, m - 1, d).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "long" })
            return text.charAt(0).toUpperCase() + text.slice(1)
        } catch {
            return iso
        }
    }

    function open(e: any, id: string) {
        if (e.detail?.ctrl || e.ctrlKey || e.metaKey) return
        openProject(id, !(e.detail?.alt || e.altKey))
    }
</script>

{#if groups.length}
    <div class="schedules">
        {#each groups as group (group.id)}
            <div class="group {group.id}">
                <div class="label">
                    {group.label}
                    <span class="count">{group.id === "previous" ? previous.length : group.items.length}</span>
                </div>

                {#each group.items as item (item.id)}
                    {@const person = item.leader || item.ownerName || ""}
                    <SelectElem id="project" data={{ type: "project", id: item.id }} draggable={!readOnly} trigger="column" borders="center">
                        <div role="button" tabindex="0" class="card context #project_button{readOnly ? '_readonly' : ''}" class:active={$activeProject === item.id} class:isActive={$activeProject === item.id} on:click={(e) => open(e, item.id)} on:keydown={(e) => (e.key === "Enter" || e.key === " ") && open(e, item.id)}>
                            <div class="date">
                                <Icon id="calendar" size={0.85} white />
                                <span>{formatDate(item.dateIso, $language)}</span>
                                {#if item.time}<span class="time">{formatTime(item.time)}</span>{/if}
                                <button class="pin" class:pinned={pinnedIds.has(item.id)} title={translateText(pinnedIds.has(item.id) ? "sgc.unpin" : "sgc.pin", $dictionary)} on:click|stopPropagation={() => togglePin(item.id)} on:keydown|stopPropagation>
                                    <Icon id="pin" size={0.8} white />
                                </button>
                            </div>

                            <div class="name">{item.name}</div>

                            <div class="meta">
                                {#if person}
                                    <span class="person">
                                        <Icon id="profiles" size={0.75} white />
                                        <span class="faded">{item.leader ? translateText("sgc.coordinator", $dictionary) : translateText("sgc.scheduled_by", $dictionary)}:</span>
                                        {person}
                                    </span>
                                {/if}
                                <span class="songs">{item.songs ? `${item.songs} ${translateText("sgc.songs", $dictionary)}` : translateText("sgc.no_songs", $dictionary)}</span>
                            </div>
                        </div>
                    </SelectElem>
                {/each}

                {#if group.id === "previous" && previous.length > PREVIOUS_SHOWN}
                    <button class="more" on:click={() => (showAllPrevious = !showAllPrevious)}>
                        {showAllPrevious ? translateText("sgc.show_less", $dictionary) : `${translateText("sgc.show_all", $dictionary)} (${previous.length})`}
                    </button>
                {/if}
            </div>
        {/each}
    </div>
{/if}

<style>
    .schedules {
        display: flex;
        flex-direction: column;
        gap: 14px;
        margin: 10px 5px 4px 6px;
    }

    .group {
        display: flex;
        flex-direction: column;
        gap: 6px;
    }

    .label {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 0 4px;
        font-size: 0.72rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        opacity: 0.75;
    }
    .today .label {
        color: var(--secondary);
        opacity: 1;
    }
    .count {
        font-weight: normal;
        opacity: 0.6;
    }

    .card {
        width: 100%;
        display: flex;
        flex-direction: column;
        gap: 4px;
        padding: 10px 12px;
        border-radius: 10px;
        border: 1px solid var(--primary-lighter);
        background: var(--primary-darker);
        color: var(--text);
        font: inherit;
        text-align: start;
        cursor: pointer;
        transition:
            border-color 0.15s,
            background-color 0.15s;
    }
    .card:hover {
        background: var(--hover);
    }
    .today .card {
        border-color: var(--secondary-opacity);
        background: linear-gradient(150deg, rgb(124 156 227 / 0.14), var(--primary-darker));
    }
    .previous .card {
        opacity: 0.7;
    }
    .card.active {
        border-color: var(--secondary);
        opacity: 1;
    }

    .date {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 0.75em;
        opacity: 0.8;
    }
    .pin {
        margin-inline-start: auto;
        display: flex;
        padding: 3px;
        border: none;
        border-radius: 5px;
        background: none;
        cursor: pointer;
        opacity: 0;
        transition: opacity 0.15s;
    }
    .card:hover .pin,
    .pin:focus-visible {
        opacity: 0.5;
    }
    .pin:hover {
        opacity: 1 !important;
        background: var(--hover);
    }
    .pin.pinned {
        opacity: 1;
    }
    .time + .pin {
        margin-inline-start: 2px;
    }
    .card:focus-visible {
        outline: 2px solid var(--secondary);
    }
    .pin.pinned :global(svg) {
        fill: var(--secondary) !important;
    }
    .pinned .label {
        color: var(--secondary);
        opacity: 1;
    }
    .time {
        margin-inline-start: auto;
        font-variant-numeric: tabular-nums;
        opacity: 0.85;
    }

    .name {
        font-weight: 600;
        font-size: 0.95em;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 12px;
        font-size: 0.72em;
    }
    .person {
        display: flex;
        align-items: center;
        gap: 5px;
        min-width: 0;
    }
    .faded,
    .songs {
        opacity: 0.55;
    }

    .more {
        border: none;
        background: none;
        color: var(--text);
        opacity: 0.6;
        font: inherit;
        font-size: 0.75em;
        padding: 4px;
        cursor: pointer;
    }
    .more:hover {
        opacity: 1;
        text-decoration: underline;
    }
</style>
