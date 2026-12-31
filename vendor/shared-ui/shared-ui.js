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

	/* ---------------------------------------------------------
	   Modal (native <dialog>)
	   [data-modal-open="id"] opens it, [data-modal-close] closes the dialog it sits in,
	   and a click on the backdrop closes it. Esc and focus handling are built in.
	   --------------------------------------------------------- */
	function openModal(id) {
		var d = typeof id === "string" ? document.getElementById(id) : id;
		if (d && typeof d.showModal === "function" && !d.open) d.showModal();
	}

	function closeModal(d) {
		if (d && d.open) d.close();
	}

	document.addEventListener("click", function (e) {
		var opener = e.target.closest("[data-modal-open]");
		if (opener) {
			openModal(opener.getAttribute("data-modal-open"));
			return;
		}
		var closer = e.target.closest("[data-modal-close]");
		if (closer) {
			closeModal(closer.closest("dialog"));
			return;
		}
		// The dialog has no padding, so a click whose target is the dialog itself hit the backdrop
		if (e.target.matches && e.target.matches("dialog.modal")) closeModal(e.target);
	});

	/* ---------------------------------------------------------
	   Tabs: <div data-tabs> with [role=tab][aria-controls] buttons and [role=tabpanel] panels.
	   Click, or Left/Right/Home/End on a focused tab (roving tabindex, ARIA tabs pattern).
	   --------------------------------------------------------- */
	function selectTab(tab, focus) {
		var list = tab.closest('[role="tablist"]');
		if (!list) return;
		var tabs = list.querySelectorAll('[role="tab"]');
		for (var i = 0; i < tabs.length; i++) {
			var on = tabs[i] === tab;
			tabs[i].setAttribute("aria-selected", on ? "true" : "false");
			tabs[i].setAttribute("tabindex", on ? "0" : "-1");
			tabs[i].classList.toggle("is-active", on);
			var panel = document.getElementById(tabs[i].getAttribute("aria-controls"));
			if (panel) panel.classList.toggle("hidden", !on);
		}
		if (focus) tab.focus();
	}

	document.addEventListener("click", function (e) {
		var tab = e.target.closest('[data-tabs] [role="tab"]');
		if (tab) selectTab(tab, false);
	});

	document.addEventListener("keydown", function (e) {
		var tab = e.target.closest ? e.target.closest('[data-tabs] [role="tab"]') : null;
		if (!tab) return;
		var tabs = Array.prototype.slice.call(tab.closest('[role="tablist"]').querySelectorAll('[role="tab"]'));
		var i = tabs.indexOf(tab), n = tabs.length, next = -1;
		if (e.key === "ArrowRight") next = (i + 1) % n;
		else if (e.key === "ArrowLeft") next = (i - 1 + n) % n;
		else if (e.key === "Home") next = 0;
		else if (e.key === "End") next = n - 1;
		if (next < 0) return;
		e.preventDefault();
		selectTab(tabs[next], true);
	});

	/* ---------------------------------------------------------
	   Toast: SharedUI.toast(message, { type, duration })
	   Also: [data-toast="Saved" data-toast-type="success"] buttons, and an HTMX response header
	   HX-Trigger: {"toast": {"message": "Saved", "type": "success"}}.
	   The message is inserted as text, never as HTML.
	   --------------------------------------------------------- */
	var toastRegion = null;
	var canPopover = typeof HTMLElement !== "undefined" && typeof HTMLElement.prototype.showPopover === "function";

	function ensureToastRegion() {
		if (toastRegion && document.body && document.body.contains(toastRegion)) return toastRegion;
		if (!document.body) return null;
		toastRegion = document.createElement("div");
		toastRegion.className = "toast-region";
		toastRegion.setAttribute("role", "region");
		toastRegion.setAttribute("aria-label", "Notifications");
		toastRegion.setAttribute("aria-live", "polite");
		// Popover puts the region in the top layer so toasts show above an open modal
		if (canPopover) toastRegion.setAttribute("popover", "manual");
		document.body.appendChild(toastRegion);
		return toastRegion;
	}

	function raiseToastRegion() {
		if (!canPopover || !toastRegion) return;
		try {
			var shown = toastRegion.matches(":popover-open");
			// Re-open to move above a modal opened after the previous toast
			if (shown && document.querySelector("dialog[open]")) { toastRegion.hidePopover(); shown = false; }
			if (!shown) toastRegion.showPopover();
		} catch (err) { /* popover unsupported or detached: the fixed position still works */ }
	}

	function dismissToast(el) {
		if (!el || !el.parentNode || el.classList.contains("is-leaving")) return;
		el.classList.add("is-leaving");
		setTimeout(function () {
			if (el.parentNode) el.parentNode.removeChild(el);
			if (toastRegion && !toastRegion.children.length && canPopover) {
				try { toastRegion.hidePopover(); } catch (err) {}
			}
		}, 200);
	}

	function toast(message, opts) {
		opts = opts || {};
		var region = ensureToastRegion();
		if (!region || !message) return null;
		var type = opts.type || "info";
		var duration = typeof opts.duration === "number" ? opts.duration : 4000;

		var el = document.createElement("div");
		el.className = "toast" + (type !== "info" ? " toast--" + type : "");
		el.setAttribute("role", type === "danger" || type === "warning" ? "alert" : "status");

		var text = document.createElement("div");
		text.className = "toast__message";
		text.textContent = String(message);

		var close = document.createElement("button");
		close.className = "toast__close";
		close.type = "button";
		close.setAttribute("aria-label", "Dismiss");
		close.setAttribute("data-toast-close", "");
		close.innerHTML = "&times;";

		el.appendChild(text);
		el.appendChild(close);
		region.appendChild(el);
		raiseToastRegion();

		if (duration > 0) setTimeout(function () { dismissToast(el); }, duration);
		return el;
	}

	document.addEventListener("click", function (e) {
		var closeBtn = e.target.closest("[data-toast-close]");
		if (closeBtn) { dismissToast(closeBtn.closest(".toast")); return; }
		var src = e.target.closest("[data-toast]");
		if (src) toast(src.getAttribute("data-toast"), { type: src.getAttribute("data-toast-type") || "info" });
	});

	// HTMX: HX-Trigger: {"toast": {"message": "...", "type": "success"}} fires a "toast" event with that detail
	document.addEventListener("toast", function (e) {
		var d = e.detail || {};
		if (d.message) toast(d.message, d);
	});

	// Create the live region early so the first toast is announced
	if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ensureToastRegion);
	else ensureToastRegion();

	window.SharedUI = { setPalette: setPalette, setTheme: setTheme, getTheme: current, openModal: openModal, closeModal: closeModal, toast: toast };
})();
