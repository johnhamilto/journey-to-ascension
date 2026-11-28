// Workaround for iOS home screen web apps: after the app has been suspended (or the screen changed size while it
// was), "position: fixed; bottom: 0" can end up anchored to an outdated viewport height, leaving bottom bars
// floating in the middle of the screen.
// A hidden fixed element measures where the bottom actually lands, and the difference to the real height is
// exposed as --fixed-bottom-gap, which everything anchored to the bottom takes into account (see style.css)

const RECHECK_INTERVAL_MS = 2000;
const RESUME_RECHECK_DELAYS_MS = [0, 300, 1000];
const MIN_GAP_PX = 2;

function isStandalone(): boolean {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return (navigator as any).standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}

function setupFixedBottomGap() {
    // In a regular browser tab the toolbars come and go, and the browser handles that itself
    if (!isStandalone()) {
        return;
    }

    const probe = document.createElement("div");
    probe.style.cssText = "position: fixed; left: 0; bottom: 0; width: 0; height: 0; visibility: hidden; pointer-events: none;";
    document.body.appendChild(probe);

    let current_gap = 0;

    function update() {
        const real_height = Math.max(window.innerHeight, window.visualViewport?.height ?? 0, document.documentElement.clientHeight);
        let gap = real_height - probe.getBoundingClientRect().bottom;
        if (gap < MIN_GAP_PX) {
            gap = 0;
        }

        if (gap != current_gap) {
            current_gap = gap;
            document.documentElement.style.setProperty("--fixed-bottom-gap", `${gap}px`);
        }
    }

    function updateSoon() {
        for (const delay of RESUME_RECHECK_DELAYS_MS) {
            window.setTimeout(update, delay);
        }
    }

    document.addEventListener("visibilitychange", updateSoon);
    window.addEventListener("pageshow", updateSoon);
    window.addEventListener("resize", updateSoon);
    window.addEventListener("orientationchange", updateSoon);
    window.visualViewport?.addEventListener("resize", updateSoon);
    // The viewport can also go stale without any event being sent
    window.setInterval(update, RECHECK_INTERVAL_MS);
    update();
}

if (document.body) {
    setupFixedBottomGap();
} else {
    document.addEventListener("DOMContentLoaded", setupFixedBottomGap);
}
