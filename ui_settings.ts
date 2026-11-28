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
