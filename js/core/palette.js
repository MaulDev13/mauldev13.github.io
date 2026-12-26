// js/core/palette.js
//
// Remembers the color palette chosen in the navbar.
// shared-ui applies it (click on [data-palette-set] sets <html data-palette>)
// but does not save it, so this file saves it and re-syncs the swatches
// after HTMX swaps the navbar in. The early apply (no flash on load) is the
// inline script in index.html's <head>.

(function () {

    const KEY = "palette";
    const VALID = ["teal", "ocean", "rose"];

    function save(name) {
        try {
            localStorage.setItem(KEY, name);
        } catch (_) { /* storage unavailable; the choice just won't persist */ }
    }

    // Save on click. shared-ui's own handler applies the palette.
    document.addEventListener("click", function (event) {
        const swatch = event.target.closest("[data-palette-set]");
        if (!swatch) return;

        const name = swatch.getAttribute("data-palette-set");
        if (VALID.includes(name)) save(name);
    });

    // The navbar is injected by HTMX, so mark the active swatch after each swap.
    // setPalette(current) only refreshes aria-pressed; it does not change the palette.
    document.body.addEventListener("htmx:afterSwap", function () {
        if (!window.SharedUI || !window.SharedUI.setPalette) return;
        window.SharedUI.setPalette(document.documentElement.getAttribute("data-palette") || "teal");
    });

})();
