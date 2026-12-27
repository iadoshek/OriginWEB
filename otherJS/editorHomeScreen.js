const editorHomeScreen = document.querySelector(".editorHomeScreen");
editorHomeScreen.settingsBtn = editorHomeScreen.querySelector(".settingsBtn");
editorHomeScreen.gridBtn = editorHomeScreen.querySelector(".gridBtn");
editorHomeScreen.menuSettings = editorHomeScreen.querySelector(".menuSettings");
editorHomeScreen.menuGrid = editorHomeScreen.querySelector(".menuGrid");

/* =====================================================================
   Home Screen Grid Presets (default: 4x7)
   - 4x6: classic comfortable layout (icon 55px)
   - 4x7: default tall OriginOS layout (icon 52px)
   - 5x6: compact 5-column layout (icon 45px)
   ===================================================================== */
window.HOME_GRID_PRESETS = {
    "4x6": { cols: 4, rows: 6, iconPx: 55, label: "4×6" },
    "4x7": { cols: 4, rows: 7, iconPx: 52, label: "4×7" },
    "5x6": { cols: 5, rows: 6, iconPx: 45, label: "5×6" },
};

(function buildHomeGridMiniPreviews() {
    document.querySelectorAll(".editorHomeScreen .grid-mini-preview").forEach((el) => {
        if (el.childElementCount > 0) return;
        const c = parseInt(el.dataset.cols, 10) || 4;
        const r = parseInt(el.dataset.rows, 10) || 7;
        el.style.gridTemplateColumns = `repeat(${c}, 4px)`;
        el.style.gridTemplateRows = `repeat(${r}, 4px)`;
        const frag = document.createDocumentFragment();
        for (let i = 0; i < c * r; i++) {
            frag.appendChild(document.createElement("i"));
        }
        el.appendChild(frag);
    });
})();

function syncHomeGridButtons(activeKey) {
    const key = window.HOME_GRID_PRESETS[activeKey] ? activeKey : "4x7";
    document.querySelectorAll("#homeGridPresetBtns .grid-preset-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.grid === key);
    });
}
window.syncHomeGridButtons = syncHomeGridButtons;

function _parseIconSpan(icon) {
    const cs = getComputedStyle(icon);
    const rs = parseInt(cs.gridRowStart, 10) || 1;
    const csStart = parseInt(cs.gridColumnStart, 10) || 1;
    const reRaw = cs.gridRowEnd;
    const ceRaw = cs.gridColumnEnd;
    let rSpan = 1;
    let cSpan = 1;
    if (reRaw && reRaw.startsWith("span")) {
        rSpan = parseInt(reRaw.replace("span", "").trim(), 10) || 1;
    } else if (!isNaN(parseInt(reRaw, 10))) {
        rSpan = Math.max(1, parseInt(reRaw, 10) - rs);
    }
    if (ceRaw && ceRaw.startsWith("span")) {
        cSpan = parseInt(ceRaw.replace("span", "").trim(), 10) || 1;
    } else if (!isNaN(parseInt(ceRaw, 10))) {
        cSpan = Math.max(1, parseInt(ceRaw, 10) - csStart);
    }
    return { row: rs, col: csStart, rSpan, cSpan };
}

function _buildOccMatrix(rows, cols) {
    return Array.from({ length: rows + 1 }, () => Array(cols + 1).fill(false));
}

function _canPlace(occ, r, c, rSpan, cSpan, rows, cols) {
    if (r < 1 || c < 1 || r + rSpan - 1 > rows || c + cSpan - 1 > cols) return false;
    for (let rr = r; rr < r + rSpan; rr++) {
        for (let cc = c; cc < c + cSpan; cc++) {
            if (occ[rr][cc]) return false;
        }
    }
    return true;
}

function _markOcc(occ, r, c, rSpan, cSpan) {
    for (let rr = r; rr < r + rSpan; rr++) {
        for (let cc = c; cc < c + cSpan; cc++) {
            occ[rr][cc] = true;
        }
    }
}

function reflowIconsToGrid(newCols, newRows) {
    const screens = Array.from(document.querySelectorAll("#horizontalScrollAppScreen .appScreen"));
    if (!screens.length) return;

    const occByScreen = new Map();
    const overflow = [];

    for (const screen of screens) {
        const occ = _buildOccMatrix(newRows, newCols);
        occByScreen.set(screen, occ);
        const icons = Array.from(screen.querySelectorAll(":scope > .iconApp"));
        for (const icon of icons) {
            const { row, col, rSpan, cSpan } = _parseIconSpan(icon);
            const w = Math.min(cSpan, newCols);
            const h = Math.min(rSpan, newRows);
            if (_canPlace(occ, row, col, h, w, newRows, newCols)) {
                _markOcc(occ, row, col, h, w);
                icon.style.gridArea = `${row} / ${col} / span ${h} / span ${w}`;
            } else {
                overflow.push({ icon, screen, h, w });
            }
        }
    }

    // Place overflow icons in first available slot on their screen, else next screen
    for (const item of overflow) {
        let placed = false;
        const ordered = [item.screen, ...screens.filter((s) => s !== item.screen)];
        for (const scr of ordered) {
            const occ = occByScreen.get(scr);
            outer: for (let r = 1; r <= newRows; r++) {
                for (let c = 1; c <= newCols; c++) {
                    if (_canPlace(occ, r, c, item.h, item.w, newRows, newCols)) {
                        _markOcc(occ, r, c, item.h, item.w);
                        if (item.icon.parentElement !== scr) scr.appendChild(item.icon);
                        item.icon.style.gridArea = `${r} / ${c} / span ${item.h} / span ${item.w}`;
                        placed = true;
                        break outer;
                    }
                }
            }
            if (placed) break;
        }
        if (!placed && typeof createAppScreen === "function") {
            const newScr = createAppScreen();
            if (newScr && typeof newScr.then !== "function") {
                screens.push(newScr);
                const occ = _buildOccMatrix(newRows, newCols);
                occByScreen.set(newScr, occ);
                _markOcc(occ, 1, 1, item.h, item.w);
                newScr.appendChild(item.icon);
                item.icon.style.gridArea = `1 / 1 / span ${item.h} / span ${item.w}`;
            }
        }
    }

    // Keep favApp dock within column count cleanly
    const fav = document.getElementById("favApp");
    if (fav) {
        const favIcons = Array.from(fav.querySelectorAll(":scope > .iconApp"));
        const favOcc = _buildOccMatrix(1, newCols);
        const favOverflow = [];
        for (const icon of favIcons) {
            const { col } = _parseIconSpan(icon);
            if (_canPlace(favOcc, 1, col, 1, 1, 1, newCols)) {
                _markOcc(favOcc, 1, col, 1, 1);
                icon.style.gridArea = `1 / ${col} / span 1 / span 1`;
            } else {
                favOverflow.push(icon);
            }
        }
        for (const icon of favOverflow) {
            for (let c = 1; c <= newCols; c++) {
                if (_canPlace(favOcc, 1, c, 1, 1, 1, newCols)) {
                    _markOcc(favOcc, 1, c, 1, 1);
                    icon.style.gridArea = `1 / ${c} / span 1 / span 1`;
                    break;
                }
            }
        }
    }
}

async function applyHomeGrid(presetKey, save = true) {
    const key = window.HOME_GRID_PRESETS[presetKey] ? presetKey : "4x7";
    const preset = window.HOME_GRID_PRESETS[key];
    if (!preset) return;

    root.style.setProperty("--appscreen-grid-col", String(preset.cols));
    root.style.setProperty("--appscreen-grid-row", String(preset.rows));
    root.style.setProperty("--icon-px", `${preset.iconPx}px`);

    COLS = String(preset.cols);
    ROWS = String(preset.rows);

    reflowIconsToGrid(preset.cols, preset.rows);

    if (save) {
        try {
            localStorage.setItem("homeGrid", key);
        } catch (_) {}
    }
    syncHomeGridButtons(key);

    if (typeof updateGap === "function") {
        await updateGap(true);
    }
    if (typeof createAllAnimations === "function") {
        try {
            allGroupUnlockAnim = createAllAnimations(ROWS, COLS);
        } catch (_) {}
    }
    if (typeof updateAppPositions === "function" && !allApp.classList.contains("scaleForEdit")) {
        updateAppPositions(() => {}, true);
    }
}
window.applyHomeGrid = applyHomeGrid;

// Sync button highlight immediately on load
syncHomeGridButtons(localStorage.getItem("homeGrid") || "4x7");

function _unbindEditorGridControls() {
    document.querySelectorAll("#homeGridPresetBtns .grid-preset-btn").forEach((btn) => {
        if (btn._gridHandler) {
            btn.removeEventListener("click", btn._gridHandler);
            delete btn._gridHandler;
        }
    });
    if (editorHomeScreen.menuGrid) {
        const closeBtn = editorHomeScreen.menuGrid.querySelector(".closeBtn");
        if (closeBtn && closeBtn._gridCloseHandler) {
            closeBtn.removeEventListener("click", closeBtn._gridCloseHandler);
            delete closeBtn._gridCloseHandler;
        }
    }
}

function _unbindEditorMenuControls() {
    const el1 = document.getElementById("toggle_turnBlurOff2");
    if (el1 && el1._removeHandler) {
        el1.removeEventListener("click", el1._removeHandler);
        delete el1._removeHandler;
    }
    const el2 = document.getElementById("toggle_turnLiquidDockBarOff2");
    if (el2 && el2._removeHandler) {
        el2.removeEventListener("click", el2._removeHandler);
        delete el2._removeHandler;
    }
    const el3 = document.getElementById("toggle_turnDockBarOff2");
    if (el3 && el3._removeHandler) {
        el3.removeEventListener("click", el3._removeHandler);
        delete el3._removeHandler;
    }
    const closeBtn = editorHomeScreen.menuSettings.querySelector(".closeBtn");
    if (closeBtn && closeBtn.hanlder) {
        closeBtn.removeEventListener("click", closeBtn.hanlder);
        delete closeBtn.hanlder;
    }
    if (!editorHomeScreen.menuGrid || !editorHomeScreen.menuGrid.classList.contains("open")) {
        editorHomeScreen.querySelector("[name='appApp']").classList.remove("notWork");
    }
}

function openEditorHomeScreen() {
    if (editorHomeScreen.timeout) clearTimeout(editorHomeScreen.timeout);
    editorHomeScreen.classList.remove("displayN");
    syncHomeGridButtons(localStorage.getItem("homeGrid") || "4x7");
    requestAnimationFrame(() => {
        allApp.classList.add("scaleForEdit");
    });

    editorHomeScreen.querySelector("[name='done']").addEventListener("click", closeEditorHomeScreen);

    // Dedicated "Сетка" / "Grid" button next to Settings gear
    editorHomeScreen.gridHandler = function () {
        if (!editorHomeScreen.menuGrid) return;
        if (editorHomeScreen.menuGrid.classList.contains("open")) return;
        // Close settings sheet if open
        if (editorHomeScreen.menuSettings.classList.contains("open")) {
            editorHomeScreen.menuSettings.classList.remove("open");
            _unbindEditorMenuControls();
        }
        editorHomeScreen.menuGrid.classList.add("open");
        syncHomeGridButtons(localStorage.getItem("homeGrid") || "4x7");
        editorHomeScreen.querySelector("[name='appApp']").classList.add("notWork");

        const closeBtn = editorHomeScreen.menuGrid.querySelector(".closeBtn");
        closeBtn._gridCloseHandler = function () {
            editorHomeScreen.menuGrid.classList.remove("open");
            _unbindEditorGridControls();
            editorHomeScreen.querySelector("[name='appApp']").classList.remove("notWork");
        };
        closeBtn.addEventListener("click", closeBtn._gridCloseHandler);

        document.querySelectorAll("#homeGridPresetBtns .grid-preset-btn").forEach((btn) => {
            btn._gridHandler = () => applyHomeGrid(btn.dataset.grid, true);
            btn.addEventListener("click", btn._gridHandler);
        });
    };
    if (editorHomeScreen.gridBtn) {
        editorHomeScreen.gridBtn.addEventListener("click", editorHomeScreen.gridHandler);
    }

    editorHomeScreen.menuHanlder = function () {
        if (editorHomeScreen.menuSettings.classList.contains("open")) return;
        // Close grid sheet if open
        if (editorHomeScreen.menuGrid && editorHomeScreen.menuGrid.classList.contains("open")) {
            editorHomeScreen.menuGrid.classList.remove("open");
            _unbindEditorGridControls();
        }
        editorHomeScreen.menuSettings.classList.add("open");

        editorHomeScreen.querySelector("[name='appApp']").classList.add("notWork");

        const closeBtn = editorHomeScreen.menuSettings.querySelector(".closeBtn");
        closeBtn.hanlder = function () {
            editorHomeScreen.menuSettings.classList.remove("open");
            _unbindEditorMenuControls();
        };
        closeBtn.addEventListener("click", closeBtn.hanlder);

        {
            const el = document.getElementById("toggle_turnBlurOff2");
            el._removeHandler = (e) => {
                const element = e.target;
                element.classList.toggle("active");
                document.getElementById("toggle_turnBlurOff").classList.toggle("active");
                document.getElementById("blurAllApp").classList.toggle("displayN");
                localStorage.setItem("turnBlurOff", element.classList.contains("active") ? "0" : "1");
            };
            el.addEventListener("click", el._removeHandler);
        }
        {
            const el = document.getElementById("toggle_turnLiquidDockBarOff2");
            el._removeHandler = (e) => {
                const element = e.target;
                element.classList.toggle("active");
                document.getElementById("pager").classList.toggle("liquid");
                document.getElementById("favApp").classList.toggle("liquid");
                localStorage.setItem("turnLiquidDockBarOff", element.classList.contains("active") ? "0" : "1");
            };
            el.addEventListener("click", el._removeHandler);
        }
        {
            const el = document.getElementById("toggle_turnDockBarOff2");
            el._removeHandler = (e) => {
                const element = e.target;
                element.classList.toggle("active");
                document.getElementById("favApp").classList.toggle("hiddenBackground");
                localStorage.setItem("turnDockBarOff", element.classList.contains("active") ? "0" : "1");
            };
            el.addEventListener("click", el._removeHandler);
        }
    };
    editorHomeScreen.settingsBtn.addEventListener("click", editorHomeScreen.menuHanlder);
}

function closeEditorHomeScreen() {
    allApp.classList.remove("scaleForEdit");
    const spd = typeof speed === "number" ? speed : parseFloat(speed) || 1;
    let settled = false;
    const syncAfterEdit = async () => {
        if (settled) return;
        settled = true;
        editorHomeScreen.classList.add("displayN");
        const gridASCR = document.querySelector(".appScreen");
        if (gridASCR) {
            appScreenWidth = gridASCR.offsetWidth;
            appScreenHeight = gridASCR.offsetHeight;
        }
        await updateGap(true);
        await updateAppPositions(() => {}, true);
    };
    const onDone = (e) => {
        if (e.target === allApp && e.propertyName === "transform") {
            allApp.removeEventListener("transitionend", onDone);
            if (editorHomeScreen.timeout) clearTimeout(editorHomeScreen.timeout);
            syncAfterEdit();
        }
    };
    allApp.addEventListener("transitionend", onDone);
    editorHomeScreen.timeout = setTimeout(() => {
        allApp.removeEventListener("transitionend", onDone);
        syncAfterEdit();
    }, Math.round(980 * spd));

    editorHomeScreen.querySelector("[name='done']").removeEventListener("click", closeEditorHomeScreen);
    if (editorHomeScreen.menuHanlder) {
        editorHomeScreen.settingsBtn.removeEventListener("click", editorHomeScreen.menuHanlder);
        delete editorHomeScreen.menuHanlder;
    }
    if (editorHomeScreen.gridBtn && editorHomeScreen.gridHandler) {
        editorHomeScreen.gridBtn.removeEventListener("click", editorHomeScreen.gridHandler);
        delete editorHomeScreen.gridHandler;
    }

    if (editorHomeScreen.menuGrid) editorHomeScreen.menuGrid.classList.remove("open");
    _unbindEditorGridControls();
    editorHomeScreen.menuSettings.classList.remove("open");
    _unbindEditorMenuControls();
}

// Long-press on empty home screen area for 335ms → open Home Screen Editor
(function setupEmptyHomeLongPress() {
    if (window.__editorEmptyHoldBound) return;
    window.__editorEmptyHoldBound = true;

    const HOLD_MS = 335;
    const MOVE_SLOP_PX = 8;
    let timer = null;
    let startX = 0;
    let startY = 0;
    let activePointerId = null;

    const cancel = () => {
        if (timer) {
            clearTimeout(timer);
            timer = null;
        }
        activePointerId = null;
    };

    const isBlockedContext = () => {
        if (typeof allApp === "undefined" || !allApp) return true;
        if (allApp.classList.contains("scaleForEdit")) return true;
        if (allApp.classList.contains("open")) return true;
        if (typeof dragTarget !== "undefined" && dragTarget) return true;
        if (document.querySelector(".app.open")) return true;
        if (document.querySelector(".sys.controlCenter.open")) return true;
        const phoneEl = document.getElementById("phone");
        if (phoneEl && (phoneEl.classList.contains("folder-open") || phoneEl.classList.contains("folder-ctx-open"))) return true;
        const lockEl = document.getElementById("lockScreen");
        if (lockEl && getComputedStyle(lockEl).display !== "none" && lockEl.classList.contains("open")) return true;
        const setupEl = document.getElementById("setupWizard");
        if (setupEl && getComputedStyle(setupEl).display !== "none" && setupEl.classList.contains("open")) return true;
        return false;
    };

    const isEmptyAreaTarget = (target) => {
        if (!target || typeof target.closest !== "function") return false;
        const blocked = target.closest(
            ".iconApp, .app, .widget, .folder, .os-folder, #osFolderOverlay, #osFolderCtxOverlay, .editorHomeScreen, .sys.controlCenter, #statusBar, #nav, .overlayFullScreen, .pw-overlay, button, input, .toggleBtn, .menuSettings, .menuGrid"
        );
        return !blocked;
    };

    const bind = () => {
        const home = document.getElementById("allAppIconScreen");
        if (!home) return;

        home.addEventListener("pointerdown", (e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            if (isBlockedContext()) return;
            if (!isEmptyAreaTarget(e.target)) return;

            cancel();
            startX = e.clientX;
            startY = e.clientY;
            activePointerId = e.pointerId;

            timer = setTimeout(() => {
                timer = null;
                activePointerId = null;
                if (isBlockedContext()) return;
                if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
                    try { navigator.vibrate(12); } catch (_) {}
                }
                if (typeof openEditorHomeScreen === "function") openEditorHomeScreen();
            }, HOLD_MS);
        });

        home.addEventListener("pointermove", (e) => {
            if (timer === null || e.pointerId !== activePointerId) return;
            if (Math.hypot(e.clientX - startX, e.clientY - startY) > MOVE_SLOP_PX) {
                cancel();
            }
        });

        window.addEventListener("pointerup", cancel);
        window.addEventListener("pointercancel", cancel);
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", bind, {once: true});
    } else {
        bind();
    }
})();

