addScroll(
    document.getElementById("viewportScrollYSettingsMain"),
    document.getElementById("contentScrollYSettingsMain")
);

const _settingsRoot = document.getElementById("app_settings");

_settingsRoot.querySelectorAll(".settingsItem").forEach((item) => {
    if (!item.dataset.openappid) return;
    item.addEventListener("click", settingsItemEvent_app_settings);
});

function settingsItemEvent_app_settings(e) {
    const target = document.getElementById(e.currentTarget.dataset.openappid);
    if (!target) return;

    if (target.dataset.requestpassword === "1") {
        showPasswordScreen(
            () => {
                settingsItemEvent_app_settings_core(target);
            },
            "Enter password to unlock",
            0
        );
    } else settingsItemEvent_app_settings_core(target);
}

function _closeSettingsPanel(target, skipAnim = false) {
    if (!target || !target.classList.contains("open")) return;
    // Clear any inline drag transform/transition before class transition runs
    target.classList.remove("edge-dragging", "edge-settling");
    if (skipAnim) {
        target.style.transition = "none";
    } else {
        target.style.transform = "";
        target.style.transition = "";
        target.style.opacity = "";
    }

    removeClassAnim(target);

    if (skipAnim) {
        requestAnimationFrame(() => {
            target.style.transition = "";
            target.style.transform = "";
            target.style.opacity = "";
        });
    }

    const backBtn = target.querySelector(".backBtnForAppInApp");
    if (backBtn && target._backBtnHandler) {
        backBtn.removeEventListener("click", target._backBtnHandler);
        target._backBtnHandler = null;
    }

    const scrollYSettings = target.querySelector(".scrollYSettings");
    const scrollContent = target.querySelector(".scrollContent");
    if (scrollYSettings && scrollContent) {
        removeScroll(scrollYSettings, scrollContent);
    }

    target.querySelectorAll(".inputInSettings").forEach((el) => {
        el.removeEventListener("input", functionNameForApp_settings[el.id]);
    });

    functionWhenCloseAppInApp_settings[target.id]?.();
}
window.closeSettingsSubPage = _closeSettingsPanel;

function _bindSettingsBackBtn(target) {
    const backBtn = target.querySelector(".backBtnForAppInApp");
    if (!backBtn) return;
    if (target._backBtnHandler) {
        backBtn.removeEventListener("click", target._backBtnHandler);
    }
    const handler = function () {
        _closeSettingsPanel(target);
    };
    target._backBtnHandler = handler;
    backBtn.addEventListener("click", handler);
}

function settingsItemEvent_app_settings_core(target) {
    if (target) {
        document.querySelectorAll("#app_settings .appInApp.open").forEach((el) => {
            if (
                el.parentElement.id == target.parentElement.id &&
                el.id != target.id &&
                !target.classList.contains("fullScr")
            )
                _closeSettingsPanel(el);
        });
        target.classList.remove("edge-dragging", "edge-settling");
        target.style.transform = "";
        target.style.transition = "";
        target.style.opacity = "";
        addClassAnim(target);

        _bindSettingsBackBtn(target);

        target.querySelectorAll(".inputInSettings").forEach((el) => {
            el.addEventListener("input", functionNameForApp_settings[el.id]);
        });

        const scrollYSettings = target.querySelector(".scrollYSettings");
        const scrollContent = target.querySelector(".scrollContent");
        if (scrollYSettings && scrollContent) {
            addScroll(scrollYSettings, scrollContent);
        }
        functionWhenOpenAppInApp_settings[target.id]?.();
    }
}

_settingsRoot.querySelectorAll(".appInApp.open").forEach((panel) => {
    _bindSettingsBackBtn(panel);
    const scrollYSettings = panel.querySelector(".scrollYSettings");
    const scrollContent = panel.querySelector(".scrollContent");
    if (scrollYSettings && scrollContent) {
        addScroll(scrollYSettings, scrollContent);
    }
});

/* =====================================================================
   OriginOS / Android 15 Side-Edge Back Gesture for Settings Sub-Pages
   - Works on BOTH left edge (swipe right) and right edge (swipe left)
   - Touch + mouse pointer support
   - 1:1 interactive panel drag (left edge) + rubber-band preview (right edge)
   - Curved edge glass indicator pill with crisp chevron & ready snap
   - Velocity flick detection + spring-back / smooth commit
   - Deepest nested .appInApp.open always closes first
   ===================================================================== */
(function setupSettingsEdgeBack() {
    if (window._teardownSettingsEdgeBack) window._teardownSettingsEdgeBack();
    const root = document.getElementById("app_settings");
    if (!root) return;

    const EDGE_ZONE_PX = 36;
    const LOCK_SLOP_PX = 7;
    const COMMIT_RATIO = 0.28;
    const COMMIT_VELOCITY = 0.42; // px/ms

    // Ensure indicator element exists inside #app_settings
    let indicator = root.querySelector(":scope > .edge-back-indicator");
    if (!indicator) {
        indicator = document.createElement("div");
        indicator.className = "edge-back-indicator left";
        indicator.innerHTML = '<div class="edge-back-pill"><span class="edge-back-chevron"></span></div>';
        root.appendChild(indicator);
    }

    let state = null;
    let settleTimer = null;

    function getTopOpenPanel() {
        const openPanels = Array.from(root.querySelectorAll(".appInApp.open"));
        if (!openPanels.length) return null;
        // Prefer deepest nested panel (last in DOM tree / highest ancestor depth)
        let best = openPanels[0];
        let bestDepth = -1;
        for (const p of openPanels) {
            let depth = 0;
            let cur = p.parentElement;
            while (cur && cur !== root) {
                if (cur.classList && cur.classList.contains("appInApp")) depth++;
                cur = cur.parentElement;
            }
            if (depth >= bestDepth) {
                bestDepth = depth;
                best = p;
            }
        }
        return best;
    }

    function hideIndicator() {
        indicator.classList.remove("dragging", "ready");
        indicator.style.opacity = "0";
        indicator.style.transform = "translate3d(0, 0, 0) scaleX(0.25)";
    }

    function updateIndicator(side, clientY, absDx, ready) {
        const rect = root.getBoundingClientRect();
        const relY = Math.max(82, Math.min(rect.height - 82, clientY - rect.top));
        indicator.classList.toggle("left", side === "left");
        indicator.classList.toggle("right", side === "right");
        indicator.classList.add("dragging");
        indicator.classList.toggle("ready", ready);
        indicator.style.top = `${relY}px`;
        // Smooth rubber-band width curve (0..1.18)
        const pull = Math.min(1.18, Math.pow(absDx / 95, 0.72));
        const op = Math.min(1, absDx / 28);
        indicator.style.opacity = op.toFixed(3);
        indicator.style.transform = `translate3d(0, 0, 0) scaleX(${(0.28 + pull * 0.78).toFixed(3)})`;
    }

    function rubberBand(dx, max) {
        // Gentle damped slide so right-edge drags still move the tab smoothly
        return (1 - Math.exp(-Math.abs(dx) / Math.max(1, max))) * max * 0.52;
    }

    function onStart(e) {
        if (e.button !== undefined && e.button !== 0) return;
        const target = e.target;
        if (target && target.closest('input[type="range"], [data-no-edge-back], .colorPicker')) return;

        const panel = getTopOpenPanel();
        if (!panel) return;

        const rect = root.getBoundingClientRect();
        const x = e.clientX;
        const y = e.clientY;
        const fromLeft = x - rect.left <= EDGE_ZONE_PX;
        const fromRight = rect.right - x <= EDGE_ZONE_PX;
        if (!fromLeft && !fromRight) return;

        // Avoid interfering with horizontal scroll areas that aren't at start
        const horizScroll = target && target.closest(".horizontalScroll");
        if (horizScroll && horizScroll.scrollLeft > 4 && fromLeft) return;

        if (settleTimer) {
            clearTimeout(settleTimer);
            settleTimer = null;
        }
        panel.classList.remove("edge-settling");

        state = {
            pointerId: e.pointerId,
            side: fromLeft ? "left" : "right",
            panel,
            panelWidth: panel.getBoundingClientRect().width || rect.width || 300,
            startX: x,
            startY: y,
            lastX: x,
            lastT: performance.now(),
            vx: 0,
            locked: null, // "back" | "cancel"
        };
    }

    function onMove(e) {
        if (!state || e.pointerId !== state.pointerId) return;
        const dx = e.clientX - state.startX;
        const dy = e.clientY - state.startY;
        const inwardDx = state.side === "left" ? dx : -dx;

        if (!state.locked) {
            if (Math.hypot(dx, dy) < LOCK_SLOP_PX) return;
            if (Math.abs(dy) > Math.abs(dx) * 1.15 || inwardDx <= 0) {
                state.locked = "cancel";
                state = null;
                return;
            }
            state.locked = "back";
            state.panel.classList.add("edge-dragging");
            try {
                root.setPointerCapture(e.pointerId);
            } catch (_) {}
        }

        if (e.cancelable) e.preventDefault();
        e.stopPropagation();

        const now = performance.now();
        const dt = Math.max(1, now - state.lastT);
        const instantInwardV = (state.side === "left" ? e.clientX - state.lastX : state.lastX - e.clientX) / dt;
        state.vx = state.vx * 0.6 + instantInwardV * 0.4;
        state.lastX = e.clientX;
        state.lastT = now;

        const clampedInward = Math.max(0, inwardDx);
        const progress = clampedInward / Math.max(1, state.panelWidth);
        const ready = progress >= COMMIT_RATIO || (clampedInward > 42 && state.vx >= COMMIT_VELOCITY);

        // Left edge: direct 1:1 follow; Right edge: smooth OriginOS slide preview
        const slideX =
            state.side === "left"
                ? clampedInward
                : rubberBand(clampedInward, state.panelWidth * 0.9);

        state.panel.style.transform = `translate3d(${slideX.toFixed(1)}px, 0, 0)`;
        updateIndicator(state.side, e.clientY, clampedInward, ready);
    }

    function finishGesture(e, forceCancel = false) {
        if (!state || (e && e.pointerId !== undefined && e.pointerId !== state.pointerId)) return;
        const s = state;
        state = null;

        try {
            root.releasePointerCapture(s.pointerId);
        } catch (_) {}

        hideIndicator();
        if (s.locked !== "back") return;

        const inwardDx = Math.max(0, s.side === "left" ? (e ? e.clientX : s.lastX) - s.startX : s.startX - (e ? e.clientX : s.lastX));
        const progress = inwardDx / Math.max(1, s.panelWidth);
        const shouldClose = !forceCancel && (progress >= COMMIT_RATIO || (inwardDx > 38 && s.vx >= COMMIT_VELOCITY));
        const spd = typeof speed === "number" ? speed : 1;

        s.panel.classList.remove("edge-dragging");
        s.panel.classList.add("edge-settling");

        if (shouldClose) {
            const dur = Math.max(160, Math.min(280, Math.round((1 - Math.min(0.85, progress)) * 300))) * spd;
            s.panel.style.transition = `transform ${dur}ms cubic-bezier(0.22, 1, 0.36, 1), opacity ${Math.round(dur * 0.85)}ms ease`;
            s.panel.style.transform = "translate3d(104%, 0, 0)";
            s.panel.style.opacity = "0";
            settleTimer = setTimeout(() => {
                settleTimer = null;
                s.panel.classList.remove("edge-settling");
                // Close cleanly without double-transition jump
                _closeSettingsPanel(s.panel, true);
            }, dur + 16);
        } else {
            const dur = Math.round(240 * spd);
            s.panel.style.transition = `transform ${dur}ms cubic-bezier(0.22, 1, 0.36, 1)`;
            s.panel.style.transform = "translate3d(0, 0, 0)";
            settleTimer = setTimeout(() => {
                settleTimer = null;
                s.panel.classList.remove("edge-settling");
                s.panel.style.transition = "";
                s.panel.style.transform = "";
            }, dur + 20);
        }
    }

    const onUp = (e) => finishGesture(e, false);
    const onCancel = (e) => finishGesture(e, true);

    root.addEventListener("pointerdown", onStart, { capture: true, passive: true });
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onCancel, { passive: true });

    window._teardownSettingsEdgeBack = () => {
        if (settleTimer) clearTimeout(settleTimer);
        root.removeEventListener("pointerdown", onStart, { capture: true });
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        window.removeEventListener("pointercancel", onCancel);
        hideIndicator();
        window._teardownSettingsEdgeBack = null;
    };
})();
