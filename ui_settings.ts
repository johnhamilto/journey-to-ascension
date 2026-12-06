// Display / input preferences
// Kept in their own localStorage entry rather than in the save, so that saves stay
// interchangeable with the original game and so the preferences survive save imports and resets

export const UI_SETTINGS_LOCATION = "journeyToAscensionUiSettings";
export const TEXT_SCALES = [1, 1.15, 1.3];

export type MessageLevel = "all" | "fewer" | "off";
export const MESSAGE_LEVELS: MessageLevel[] = ["all", "fewer", "off"];

export interface UiSettings {
    messages: MessageLevel;
    keep_awake: boolean;
    resume_automation: boolean;
    last_automation_mode: "all" | "zone";
    auto_reset: boolean;
    // With automatic resets: how many runs to do without Auto Use Items between runs with it. 0 leaves Auto Use Items alone
    auto_reset_prep_runs: number;
    auto_reset_prep_runs_done: number;
    // Start every run with the most of each Item obtained in a single run this Prestige, and always use Items automatically
    item_stockpile: boolean;
    // With touch input, whether tapping an Item uses all of it rather than one
    item_tap_uses_all: boolean;
    high_contrast: boolean;
    text_scale: number;
    reduce_motion: boolean;
    touch_bar: boolean;
}

function mediaMatches(query: string): boolean {
    return typeof window.matchMedia === "function" && window.matchMedia(query).matches;
}

function getDefaultUiSettings(): UiSettings {
    return {
        messages: "all",
        keep_awake: false,
        resume_automation: false,
        last_automation_mode: "all",
        auto_reset: false,
        auto_reset_prep_runs: 0,
        auto_reset_prep_runs_done: 0,
        item_stockpile: true,
        item_tap_uses_all: false,
        high_contrast: false,
        text_scale: 1,
        reduce_motion: mediaMatches("(prefers-reduced-motion: reduce)"),
        touch_bar: mediaMatches("(pointer: coarse)"),
    };
}

function loadUiSettings(): UiSettings {
    const settings = getDefaultUiSettings();

    try {
        const stored = localStorage.getItem(UI_SETTINGS_LOCATION);
        if (stored) {
            const data = JSON.parse(stored) as Partial<UiSettings>;
            // Every field is optional, so settings stored by older versions keep loading
            if (typeof data.high_contrast === "boolean") { settings.high_contrast = data.high_contrast; }
            if (typeof data.text_scale === "number" && TEXT_SCALES.includes(data.text_scale)) { settings.text_scale = data.text_scale; }
            if (typeof data.reduce_motion === "boolean") { settings.reduce_motion = data.reduce_motion; }
            if (typeof data.touch_bar === "boolean") { settings.touch_bar = data.touch_bar; }
            if (typeof data.messages === "string" && MESSAGE_LEVELS.includes(data.messages)) { settings.messages = data.messages; }
            if (typeof data.keep_awake === "boolean") { settings.keep_awake = data.keep_awake; }
            if (typeof data.resume_automation === "boolean") { settings.resume_automation = data.resume_automation; }
            if (data.last_automation_mode === "all" || data.last_automation_mode === "zone") { settings.last_automation_mode = data.last_automation_mode; }
            if (typeof data.auto_reset === "boolean") { settings.auto_reset = data.auto_reset; }
            if (typeof data.auto_reset_prep_runs === "number" && data.auto_reset_prep_runs >= 0) { settings.auto_reset_prep_runs = Math.floor(data.auto_reset_prep_runs); }
            if (typeof data.item_tap_uses_all === "boolean") { settings.item_tap_uses_all = data.item_tap_uses_all; }
            if (typeof data.item_stockpile === "boolean") { settings.item_stockpile = data.item_stockpile; }
            if (typeof data.auto_reset_prep_runs_done === "number" && data.auto_reset_prep_runs_done >= 0) { settings.auto_reset_prep_runs_done = Math.floor(data.auto_reset_prep_runs_done); }
        }
    } catch (e) {
        console.log(e);
    }

    return settings;
}

export const UI_SETTINGS = loadUiSettings();

export function saveUiSettings() {
    try {
        localStorage.setItem(UI_SETTINGS_LOCATION, JSON.stringify(UI_SETTINGS));
    } catch (e) {
        console.log(e);
    }
}

export function applyUiSettings() {
    const root = document.documentElement;
    root.classList.toggle("high-contrast", UI_SETTINGS.high_contrast);
    root.classList.toggle("reduce-motion", UI_SETTINGS.reduce_motion);
    root.classList.toggle("touch-bar-visible", UI_SETTINGS.touch_bar);
    root.style.fontSize = UI_SETTINGS.text_scale == 1 ? "" : `${UI_SETTINGS.text_scale * 100}%`;
}

// Applied on import so the page never renders with the wrong theme
applyUiSettings();
