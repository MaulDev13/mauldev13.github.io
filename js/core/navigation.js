// js/core/navigation.js

(function () {

    /* =========================================================
       Active Navigation State
    ========================================================= */

    function clearActive() {

        document
            .querySelectorAll(".nav-btn")
            .forEach(btn => btn.classList.remove("is-active"));
    }

    function setActive(button) {

        if (!button) return;

        clearActive();

        button.classList.add("is-active");
    }

    /* =========================================================
       Click Delegation
    ========================================================= */

    document.body.addEventListener("click", function (event) {

        const button = event.target.closest(".nav-btn");

        if (!button) return;

        // Some .nav-btn elements aren't page links (theme toggle, dropdown
        // opener, palette choices) — they shouldn't take the active-page highlight.
        if (button.id === "theme-toggle") return;
        if (button.classList.contains("nav-dropdown-toggle")) return;
        if (button.hasAttribute("data-palette-set")) return;

        setActive(button);
    });

    /* =========================================================
       Optional Global Access
    ========================================================= */

    window.setActiveNav = setActive;
    window.clearActiveNav = clearActive;

})();