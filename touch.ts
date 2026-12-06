// Touch input helpers: iOS Safari does not dispatch "contextmenu" on long-press,
// so holding a finger down is detected with pointer events instead.

const LONG_PRESS_MS = 450;
const LONG_PRESS_MOVE_TOLERANCE_PX = 10;
const CLICK_SUPPRESS_WINDOW_MS = 700;

let LAST_POINTER_WAS_MOUSE = true;

/**
 * Binds a primary action (click / tap) and a secondary action (right-click with a mouse) to an element.
 * Touch input has no secondary action; holding shows the tooltip instead (see setupLongPress).
 */
export function setupPressActions(element: HTMLElement, primary_action: () => void, secondary_action: () => void) {
    element.addEventListener("click", () => {
        primary_action();
    });

    element.addEventListener("contextmenu", (event) => {
        event.preventDefault();

        // Some touch browsers (E.G., Chrome on Android) fire contextmenu on long-press
        if (LAST_POINTER_WAS_MOUSE) {
            secondary_action();
        }
    });
}

/**
 * Calls on_long_press when a finger (or pen) is held still on the page.
 * If it returns true, the click that would follow the press is swallowed.
 */
export function setupLongPress(on_long_press: (x: number, y: number, target: Element) => boolean) {
    let timer: number | null = null;
    let start_x = 0;
    let start_y = 0;
    let suppress_click_until = 0;

    function cancelTimer() {
        if (timer !== null) {
            clearTimeout(timer);
            timer = null;
        }
    }

    document.addEventListener("pointerdown", (event) => {
        cancelTimer();
        LAST_POINTER_WAS_MOUSE = event.pointerType === "mouse";
        suppress_click_until = 0;

        if (LAST_POINTER_WAS_MOUSE || !event.isPrimary) {
            return;
        }

        start_x = event.clientX;
        start_y = event.clientY;
        const target = event.target as Element;
        timer = window.setTimeout(() => {
            timer = null;
            if (on_long_press(start_x, start_y, target)) {
                suppress_click_until = Number.POSITIVE_INFINITY; // Until the finger is lifted
                if (typeof navigator.vibrate === "function") {
                    navigator.vibrate(10); // Not supported by iOS Safari, but harmless
                }
            }
        }, LONG_PRESS_MS);
    }, true);

    document.addEventListener("pointermove", (event) => {
        if (timer !== null && Math.hypot(event.clientX - start_x, event.clientY - start_y) > LONG_PRESS_MOVE_TOLERANCE_PX) {
            cancelTimer();
        }
    }, true);

    function onPointerEnd() {
        cancelTimer();
        if (suppress_click_until > 0) {
            // The click normally follows right away; don't let this linger if the browser doesn't send one
            suppress_click_until = performance.now() + CLICK_SUPPRESS_WINDOW_MS;
        }
    }

    document.addEventListener("pointerup", onPointerEnd, true);
    document.addEventListener("pointercancel", onPointerEnd, true);
    // Scrolling cancels the press. iOS doesn't always send pointercancel for it
    document.addEventListener("scroll", cancelTimer, true);

    // Registered before any other click listener, so it gets to stop the click first
    window.addEventListener("click", (event) => {
        if (performance.now() < suppress_click_until) {
            suppress_click_until = 0;
            event.preventDefault();
            event.stopImmediatePropagation();
        }
    }, true);

    // The long-press would otherwise also bring up the browser's own menu where there is one
    document.addEventListener("contextmenu", (event) => {
        if (!LAST_POINTER_WAS_MOUSE) {
            event.preventDefault();
        }
    });
}
