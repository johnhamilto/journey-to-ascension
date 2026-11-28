import { handleHotkeyPressed, handleHotkeyReleased, Rendering, showInfoMessage, updateRendering } from "./rendering.js";
import "./viewport_fix.js";
import { Gamestate, saveGame, updateGamestate, resetTasks, calcTickRate } from "./simulation.js";

// Browsers slow down or outright suspend timers while the page is in the background or the screen is off
// So when the loop notices it's been asleep, it runs the ticks it missed
const CATCH_UP_THRESHOLD_TICKS = 3; // Timers are never exact; small hiccups aren't worth correcting
const MAX_CATCH_UP_MS = 30 * 60 * 1000;
const CATCH_UP_MESSAGE_THRESHOLD_MS = 5000;
let LAST_TICK_TIME = Date.now(); // Wall clock, as it keeps going while the device sleeps

function catchUpMissedTicks() {
    const now = Date.now();
    const elapsed = Math.min(now - LAST_TICK_TIME, MAX_CATCH_UP_MS);
    LAST_TICK_TIME = now;

    const missed_ticks = Math.floor(elapsed / calcTickRate()) - 1; // The regular tick covers one
    if (missed_ticks < CATCH_UP_THRESHOLD_TICKS) {
        return;
    }

    let ticks_done = 0;
    let idle_ticks = 0;
    // Stops at the end of a run, or when there's nothing left to do; decisions are left for the player
    while (ticks_done < missed_ticks && !GAMESTATE.is_in_energy_reset && !GAMESTATE.is_at_end_of_content) {
        updateGamestate();

        // Automation picks the next Task on the tick after one finishes, so a single idle tick doesn't mean we're done
        idle_ticks = GAMESTATE.active_task ? 0 : idle_ticks + 1;
        if (idle_ticks >= 2) {
            break;
        }

        ++ticks_done;
    }

    const caught_up_ms = ticks_done * calcTickRate();
    if (caught_up_ms >= CATCH_UP_MESSAGE_THRESHOLD_MS) {
        const seconds = Math.round(caught_up_ms / 1000);
        const time_text = seconds >= 120 ? `${Math.round(seconds / 60)} minutes` : `${seconds} seconds`;
        showInfoMessage(`Caught up on ${time_text} of progress made while away`);
    }
}

function gameLoop() {
    catchUpMissedTicks();
    updateGamestate();
    updateRendering();
}

export function setTickRate() {
    if (GAME_LOOP_INTERVAL > 0) {
        clearInterval(GAME_LOOP_INTERVAL);
    }

    GAME_LOOP_INTERVAL = setInterval(gameLoop, calcTickRate());
}

export let GAMESTATE = new Gamestate();
export let RENDERING = new Rendering();
let GAME_LOOP_INTERVAL = 0;

document.addEventListener("DOMContentLoaded", () => {
    GAMESTATE.start();
    RENDERING.initialize();
    RENDERING.start();

    setTickRate();
});

document.addEventListener("keyup", handleHotkeyReleased);
document.addEventListener("keydown", handleHotkeyPressed);

export function resetSave() {
    GAMESTATE = new Gamestate();
    GAMESTATE.initialize();
    saveGame();
    location.reload();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).getGamestate = GAMESTATE;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).resetSave = resetSave;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
(window as any).resetZone = () => {
    resetTasks();
    RENDERING = new Rendering();
    RENDERING.initialize();
    RENDERING.start();
}
