import { UI_SETTINGS } from "./ui_settings.js";

// Keeps the screen from dimming and locking while the game is visible, if the player asked for that
// Browsers release the lock whenever the page gets hidden, so it has to be re-requested when it's shown again

let wake_lock: WakeLockSentinel | null = null;

export function isWakeLockSupported(): boolean {
    return "wakeLock" in navigator;
}

export async function updateWakeLock() {
    if (!isWakeLockSupported()) {
        return;
    }

    const wanted = UI_SETTINGS.keep_awake && document.visibilityState == "visible";

    try {
        if (wanted && !wake_lock) {
            const lock = await navigator.wakeLock.request("screen");
            lock.addEventListener("release", () => {
                if (wake_lock == lock) {
                    wake_lock = null;
                }
            });
            wake_lock = lock;
        } else if (!wanted && wake_lock) {
            const lock = wake_lock;
            wake_lock = null;
            await lock.release();
        }
    } catch (e) {
        // Can be refused, E.G., in Low Power Mode; the game works fine without it
        console.log(e);
    }
}

document.addEventListener("visibilitychange", () => { void updateWakeLock(); });
