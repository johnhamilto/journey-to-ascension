// Touch input helpers: iOS Safari does not dispatch "contextmenu" on long-press,
// so anything bound to right-click needs a pointer-event based equivalent.

const LONG_PRESS_MS = 475;
const LONG_PRESS_MOVE_TOLERANCE_PX = 10;
const CLICK_SUPPRESS_WINDOW_MS = 700;
const LONG_PRESS_FEEDBACK_MS = 200;

/**
 * Binds a primary action (click / tap) and a secondary action (right-click, or long-press on touch / pen) to an element.
 * The click that follows a long-press is swallowed, so a long-press never also triggers the primary action.
 */
export function setupPressActions(element: HTMLElement, primary_action: () => void, secondary_action: () => void) {
    let timer: number | null = null;
    let suppress_timeout: number | null = null;
    let start_x = 0;
    let start_y = 0;
    let secondary_fired_this_press = false;
    let suppress_click = false;

    function cancelTimer() {
        if (timer !== null) {
            clearTimeout(timer);
            timer = null;
        }
    }

    function clearSuppressTimeout() {
        if (suppress_timeout !== null) {
            clearTimeout(suppress_timeout);
            suppress_timeout = null;
        }
    }

    function showFeedback() {
        element.classList.add("long-press-fired");
        window.setTimeout(() => { element.classList.remove("long-press-fired"); }, LONG_PRESS_FEEDBACK_MS);
        if (typeof navigator.vibrate === "function") {
            navigator.vibrate(10); // Not supported by iOS Safari, but harmless
        }
    }

    element.addEventListener("click", (event) => {
        if (suppress_click) {
            suppress_click = false;
            clearSuppressTimeout();
            event.preventDefault();
            event.stopPropagation();
            return;
        }

        primary_action();
    });

    element.addEventListener("contextmenu", (event) => {
        event.preventDefault();

        // Some touch browsers (E.G., Chrome on Android) do fire contextmenu on long-press
        // Make sure the action only happens once regardless of which fires first
        if (secondary_fired_this_press) {
            return;
        }

        if (timer !== null) {
            cancelTimer();
            secondary_fired_this_press = true;
            suppress_click = true;
        }

        secondary_action();
    });

    element.addEventListener("pointerdown", (event) => {
        cancelTimer();
        clearSuppressTimeout();
        secondary_fired_this_press = false;
        suppress_click = false;

        // Mouse users have right-click
        if (event.pointerType === "mouse" || !event.isPrimary) {
            return;
        }

        start_x = event.clientX;
        start_y = event.clientY;
        timer = window.setTimeout(() => {
            timer = null;
            secondary_fired_this_press = true;
            suppress_click = true;
            showFeedback();
            secondary_action();
        }, LONG_PRESS_MS);
    });

    element.addEventListener("pointermove", (event) => {
        if (timer === null) {
            return;
        }

        const distance = Math.hypot(event.clientX - start_x, event.clientY - start_y);
        if (distance > LONG_PRESS_MOVE_TOLERANCE_PX) {
            cancelTimer();
        }
    });

    element.addEventListener("pointerup", () => {
        cancelTimer();
        if (suppress_click) {
            // The click normally follows right away; don't let the flag linger if the browser doesn't send one
            clearSuppressTimeout();
            suppress_timeout = window.setTimeout(() => { suppress_click = false; }, CLICK_SUPPRESS_WINDOW_MS);
        }
    });

    element.addEventListener("pointercancel", cancelTimer);
    element.addEventListener("pointerleave", cancelTimer);
}
