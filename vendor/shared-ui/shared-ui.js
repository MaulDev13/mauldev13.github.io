/*! shared-ui v0.1.0 | MIT License | https://github.com/MaulDev13/shared-ui */
/* shared-ui: theme toggle. No dependencies. HTMX-safe (uses event delegation). */
(function () {
	"use strict";
	var root = document.documentElement;
	// Storage key is configurable: <html data-theme-key="theme">. Default: "shared-ui-theme".
	var KEY = root.getAttribute("data-theme-key") || "shared-ui-theme";
	var mq = window.matchMedia("(prefers-color-scheme: dark)");

	function stored() {
		try {
			var v = localStorage.getItem(KEY);
			return v === "light" || v === "dark" ? v : null;
		} catch (e) { return null; }
	}

	function current() {
		return root.getAttribute("data-theme") || (mq.matches ? "dark" : "light");
	}

	// Update every toggle: aria-pressed (true = dark) and the optional icon child.
	// Icon shows the theme you will switch to: moon while light, sun while dark.
	function sync() {
		var dark = current() === "dark";
		var toggles = document.querySelectorAll("[data-theme-toggle]");
		for (var i = 0; i < toggles.length; i++) {
			toggles[i].setAttribute("aria-pressed", dark ? "true" : "false");
			var icon = toggles[i].querySelector("[data-theme-icon]");
			if (icon) {
				icon.textContent = dark ? "\u2600\uFE0F" : "\uD83C\uDF19";
				icon.setAttribute("aria-hidden", "true");
			}
		}
	}

	function setTheme(theme) {
		root.setAttribute("data-theme", theme);
		try { localStorage.setItem(KEY, theme); } catch (e) {}
		sync();
	}

	// Apply saved choice immediately (load this script in <head> to avoid a flash)
	var saved = stored();
	if (saved) root.setAttribute("data-theme", saved);

	// Toggles, including ones swapped in by HTMX
	document.addEventListener("click", function (e) {
		var el = e.target.closest("[data-theme-toggle]");
		if (!el) return;
		setTheme(current() === "dark" ? "light" : "dark");
	});

	// Initial sync once the DOM exists, and after every HTMX swap
	if (document.readyState === "loading") {
		document.addEventListener("DOMContentLoaded", sync);
	} else {
		sync();
	}
	document.addEventListener("htmx:afterSwap", sync);

	// Follow OS changes only while the user has no saved choice
	function onSystemChange() {
		if (!stored()) sync();
	}
	if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
	else if (mq.addListener) mq.addListener(onSystemChange);

	/* ---------------------------------------------------------
	   Accordion
	   <div data-accordion> ... [data-accordion-trigger aria-controls="id"] ... #id.accordion__panel
	   One open at a time unless the container has data-accordion-multiple.
	   data-accordion-scroll on the container scrolls the opened item into view.
	   --------------------------------------------------------- */
	function setOpen(trigger, open) {
		var panel = document.getElementById(trigger.getAttribute("aria-controls"));
		var item = trigger.closest(".accordion__item");
		trigger.setAttribute("aria-expanded", open ? "true" : "false");
		// Panels with a .accordion__body child animate through CSS (.is-open); others use .hidden
		var animated = panel && panel.firstElementChild && panel.firstElementChild.classList.contains("accordion__body");
		if (panel && !animated) panel.classList.toggle("hidden", !open);
		if (item) item.classList.toggle("is-open", open);
	}

	document.addEventListener("click", function (e) {
		var trigger = e.target.closest("[data-accordion-trigger]");
		if (!trigger) return;
		var group = trigger.closest("[data-accordion]");
		var willOpen = trigger.getAttribute("aria-expanded") !== "true";

		if (group && willOpen && !group.hasAttribute("data-accordion-multiple")) {
			var others = group.querySelectorAll("[data-accordion-trigger]");
			for (var i = 0; i < others.length; i++) {
				if (others[i] !== trigger) setOpen(others[i], false);
			}
		}
		setOpen(trigger, willOpen);

		if (willOpen && group && group.hasAttribute("data-accordion-scroll")) {
			var target = document.getElementById(trigger.getAttribute("aria-controls"));
			if (target) setTimeout(function () {
				target.scrollIntoView({ behavior: "smooth", block: "start" });
			}, 50);
		}
	});

	/* ---------------------------------------------------------
	   Table: sortable headers and row selection (event delegation, HTMX-safe)
	   th.sortable click sorts by that column, toggling asc/desc.
	   <table data-table-select> makes a row click toggle .selected (one at a time).
	   --------------------------------------------------------- */
	function cellText(row, i) {
		var c = row.children[i];
		return c ? c.textContent.trim().toLowerCase() : "";
	}

	document.addEventListener("click", function (e) {
		var th = e.target.closest("th.sortable");
		if (th) {
			var table = th.closest("table");
			var tbody = table && table.tBodies[0];
			if (!tbody) return;
			var index = Array.prototype.indexOf.call(th.parentNode.children, th);
			var dir = th.classList.contains("asc") ? "desc" : "asc";
			var heads = table.querySelectorAll("th.sortable");
			for (var h = 0; h < heads.length; h++) {
				heads[h].classList.remove("asc", "desc");
				heads[h].removeAttribute("aria-sort");
			}
			th.classList.add(dir);
			th.setAttribute("aria-sort", dir === "asc" ? "ascending" : "descending");

			var rows = Array.prototype.slice.call(tbody.rows);
			rows.sort(function (a, b) {
				var A = cellText(a, index), B = cellText(b, index);
				var num = A !== "" && B !== "" && !isNaN(A) && !isNaN(B);
				var r = num ? Number(A) - Number(B) : A.localeCompare(B);
				return dir === "asc" ? r : -r;
			});
			rows.forEach(function (row) { tbody.appendChild(row); });
			return;
		}

		var row = e.target.closest("table[data-table-select] tbody tr");
		if (row) {
			var was = row.classList.contains("selected");
			var all = row.parentNode.querySelectorAll("tr.selected");
			for (var s = 0; s < all.length; s++) all[s].classList.remove("selected");
			if (!was) row.classList.add("selected");
		}
	});

	/* ---------------------------------------------------------
	   Nav dropdown: click/tap toggles .is-open and aria-expanded.
	   Closes on outside click, on Esc, and after choosing an item.
	   --------------------------------------------------------- */
	function setDropdown(dd, open) {
		dd.classList.toggle("is-open", open);
		var t = dd.querySelector(".nav-dropdown-toggle");
		if (t) t.setAttribute("aria-expanded", open ? "true" : "false");
	}

	function closeDropdowns(except) {
		var all = document.querySelectorAll(".nav-dropdown.is-open");
		for (var i = 0; i < all.length; i++) {
			if (all[i] !== except) setDropdown(all[i], false);
		}
	}

	document.addEventListener("click", function (e) {
		var toggle = e.target.closest(".nav-dropdown-toggle");
		if (toggle) {
			var dd = toggle.closest(".nav-dropdown");
			var willOpen = !dd.classList.contains("is-open");
			closeDropdowns(dd);
			setDropdown(dd, willOpen);
			return;
		}
		// Any other click (outside, or on a menu item) closes all open menus.
		// Blur after choosing an item so :focus-within does not keep the menu open.
		closeDropdowns(null);
		if (e.target.closest(".nav-dropdown-item") && document.activeElement) {
			document.activeElement.blur();
		}
	});

	document.addEventListener("keydown", function (e) {
		if (e.key !== "Escape") return;
		var open = document.querySelector(".nav-dropdown.is-open");
		if (!open) return;
		var t = open.querySelector(".nav-dropdown-toggle");
		closeDropdowns(null);
		if (t) t.focus();
	});

	/* ---------------------------------------------------------
	   Color palette: [data-palette-set="ocean"] sets <html data-palette>.
	   "teal" (the default) removes the attribute. Not saved; for a fixed palette,
	   write <html data-palette="..."> in your HTML.
	   --------------------------------------------------------- */
	function setPalette(name) {
		if (!name || name === "teal") root.removeAttribute("data-palette");
		else root.setAttribute("data-palette", name);
		var btns = document.querySelectorAll("[data-palette-set]");
		var active = root.getAttribute("data-palette") || "teal";
		for (var i = 0; i < btns.length; i++) {
			btns[i].setAttribute("aria-pressed", btns[i].getAttribute("data-palette-set") === active ? "true" : "false");
		}
	}

	document.addEventListener("click", function (e) {
		var el = e.target.closest("[data-palette-set]");
		if (el) setPalette(el.getAttribute("data-palette-set"));
	});

	window.SharedUI = { setPalette: setPalette, setTheme: setTheme, getTheme: current };
})();
