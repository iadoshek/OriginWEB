/* =====================================================================
   Authentic OriginOS Folders
   - 1x1, 2x2 (3x3 grid), 2x1 (3x2), 1x2 (2x3)
   - Reliable tap-to-open & direct-launch from closed large folder slots
   - Exact mirror symmetric open & close morph animations (interruptible!)
   - Full native drag-and-drop (long-press & drag OR drag spotlight folder)
     with live grid drop indicator, smart app/folder swap & edge auto-scroll
   - Long-press: ONLY white circular resize button (no corner brackets!)
     + live mathematically square icon sizing during drag-resize
     + floating white context card (8 colors + add/dissolve/open/rename)
   - NO "+/Еще" tile inside open folder view
   - Respects #phone.hideIconText for BOTH home & open folder labels
   - Full participation in lock.js unlockAnimWA (data-unlockt/a/s)
   ===================================================================== */
(function () {
    "use strict";
    if (window.__osFoldersInitialized) return;
    window.__osFoldersInitialized = true;

    const STORAGE_KEY = "originweb_folders_v4";
    const MORPH_EASE = "cubic-bezier(0.22, 1, 0.36, 1)";

    const TINTS = [
        { id: "glass", bg: "rgba(220, 228, 240, 0.56)", bgDark: "rgba(42, 46, 56, 0.58)", sw: "#eef0f3" },
        { id: "black", bg: "rgba(38, 42, 50, 0.68)", bgDark: "rgba(22, 24, 30, 0.78)", sw: "#2b2e35" },
        { id: "yellow", bg: "rgba(232, 198, 128, 0.64)", bgDark: "rgba(128, 102, 52, 0.68)", sw: "#ffc66d" },
        { id: "pink", bg: "rgba(236, 148, 166, 0.62)", bgDark: "rgba(132, 62, 78, 0.66)", sw: "#f46179" },
        { id: "green", bg: "rgba(134, 206, 166, 0.62)", bgDark: "rgba(40, 98, 70, 0.66)", sw: "#13a86b" },
        { id: "sky", bg: "rgba(150, 210, 242, 0.62)", bgDark: "rgba(46, 98, 126, 0.66)", sw: "#64c4f4" },
        { id: "blue", bg: "rgba(146, 178, 240, 0.64)", bgDark: "rgba(44, 72, 130, 0.66)", sw: "#5387f2" },
        { id: "purple", bg: "rgba(182, 160, 238, 0.64)", bgDark: "rgba(78, 56, 128, 0.66)", sw: "#7c4ee4" },
    ];

    const SIZE_SPANS = { "1x1": [1, 1], "2x2": [2, 2], "2x1": [1, 2], "1x2": [2, 1] };
    const GRID_METRICS = {
        "1x1": { cols: 3, rows: 3, padX: 5.5, padY: 5.5, gapX: 2.5, gapY: 2.5, rad: 3.5 },
        "2x2": { cols: 3, rows: 3, padX: 7, padY: 7, gapX: 5, gapY: 5, rad: 8 },
        "2x1": { cols: 3, rows: 2, padX: 10, padY: 7, gapX: 7, gapY: 5, rad: 6 },
        "1x2": { cols: 2, rows: 3, padX: 7, padY: 10, gapX: 5, gapY: 7, rad: 6 },
    };

    const I18N = {
        ru: {
            defaultName: "Папка",
            colorTitle: "Цвет папки",
            add: "Добавить",
            dissolve: "Разобрать папку",
            open: "Открыть папку",
            rename: "Переименовать",
            pickTitle: "Добавить в папку",
            close: "Закрыть",
        },
        en: {
            defaultName: "Folder",
            colorTitle: "Folder color",
            add: "Add apps",
            dissolve: "Dissolve folder",
            open: "Open folder",
            rename: "Rename",
            pickTitle: "Add app",
            close: "Close",
        },
        vi: {
            defaultName: "Thư mục",
            colorTitle: "Màu thư mục",
            add: "Thêm ứng dụng",
            dissolve: "Tách thư mục",
            open: "Mở thư mục",
            rename: "Đổi tên",
            pickTitle: "Thêm",
            close: "Đóng",
        },
    };

    const SVG = {
        resize: '<svg viewBox="0 0 16 16" fill="none"><rect x="2" y="2" width="12" height="12" rx="3" stroke="#1e2128" stroke-width="1.6"/><path d="M2.5 13.5L13.5 2.5L13.5 12C13.5 12.8 12.8 13.5 12 13.5H2.5Z" fill="#1e2128"/></svg>',
        add: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/></svg>',
        dissolve: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M14 4l6 6M20 4l-6 6"/></svg>',
        open: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5"/><path d="M3 12h12m0 0-4-4m4 4-4 4"/></svg>',
        rename: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    };

    let folders = [];
    let overlayEl = null;
    let panelEl = null;
    let titleWrapEl = null;
    let titleInput = null;
    let gridEl = null;
    let pickerEl = null;
    let pickerGrid = null;
    let ctxOverlayEl = null;
    let ctxMenuEl = null;
    let ctxSpotEl = null;
    let activeFolderId = null;
    let ctxFolderId = null;
    let closeCleanupTimer = 0;
    let activePanelAnim = null;
    let activeTitleAnim = null;
    let activeLabelAnims = [];
    let lastOpenTs = 0;
    let lastCtxOpenTs = 0;
    let lastDragEndTs = 0;
    let lastLaunchTs = 0;
    let dragState = null;
    const lpTimers = new Map();
    const pendingFolderDrag = new Map();

    function clearFolderLP(folderId) {
        if (folderId) {
            const t = lpTimers.get(folderId);
            if (t) clearTimeout(t);
            lpTimers.delete(folderId);
            return;
        }
        lpTimers.forEach((t) => clearTimeout(t));
        lpTimers.clear();
    }

    function resetPanelInlineStyles() {
        if (panelEl) {
            panelEl.classList.remove("morphing");
            panelEl.style.transform = "";
            panelEl.style.opacity = "";
            panelEl.style.backgroundColor = "";
            panelEl.style.borderRadius = "";
        }
        if (titleWrapEl) {
            titleWrapEl.style.transform = "";
            titleWrapEl.style.opacity = "";
        }
        if (gridEl) {
            gridEl.querySelectorAll(".os-folder-item-name").forEach((n) => {
                n.style.opacity = "";
            });
        }
    }

    // Safety net: never leave any LP timer dangling if pointer lifts outside the folder
    document.addEventListener("pointerup", (e) => {
        clearFolderLP();
        if (e && e.pointerId !== undefined) pendingFolderDrag.delete(e.pointerId);
    }, true);
    document.addEventListener("pointercancel", (e) => {
        clearFolderLP();
        if (e && e.pointerId !== undefined) pendingFolderDrag.delete(e.pointerId);
    }, true);

    function getLang() {
        const l = (document.documentElement.lang || localStorage.getItem("lang") || "ru").toLowerCase();
        if (l.startsWith("ru")) return "ru";
        if (l.startsWith("vi")) return "vi";
        return "en";
    }

    function speedMult() {
        return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bg-speedAnimation")) || 1;
    }

    function morphDurMs() {
        return Math.max(120, Math.round(320 * speedMult()));
    }

    function getTint(tintId) {
        return TINTS.find((t) => t.id === tintId) || TINTS[0];
    }

    function getGridBounds() {
        const cs = getComputedStyle(document.documentElement);
        return {
            cols: parseInt(cs.getPropertyValue("--appscreen-grid-col"), 10) || 4,
            rows: parseInt(cs.getPropertyValue("--appscreen-grid-row"), 10) || 7,
        };
    }

    function getUnscaledRectInPhone(el, phoneEl) {
        const pr = phoneEl.getBoundingClientRect();
        const pScaleX = pr.width / (phoneEl.offsetWidth || 280) || 1;
        const pScaleY = pr.height / (phoneEl.offsetHeight || 617) || 1;
        const screenEl = document.getElementById("allAppIconScreen");
        if (screenEl && screenEl.contains(el)) {
            const sr = screenEl.getBoundingClientRect();
            const sScaleX = sr.width / (screenEl.offsetWidth || phoneEl.offsetWidth || 280) || 1;
            const sScaleY = sr.height / (screenEl.offsetHeight || phoneEl.offsetHeight || 617) || 1;
            // Temporarily neutralize :active scale(0.96) on .os-folder so morph origin never twitches!
            const prevTrans = el.style.transition;
            const prevTf = el.style.transform;
            if (el.classList.contains("os-folder")) {
                el.style.transition = "none";
                el.style.transform = "none";
            }
            const r = el.getBoundingClientRect();
            if (el.classList.contains("os-folder")) {
                el.style.transform = prevTf;
                el.style.transition = prevTrans;
            }
            return {
                left: (r.left - sr.left) / sScaleX,
                top: (r.top - sr.top) / sScaleY,
                width: r.width / sScaleX,
                height: r.height / sScaleY,
            };
        }
        const r = el.getBoundingClientRect();
        return {
            left: (r.left - pr.left) / pScaleX,
            top: (r.top - pr.top) / pScaleY,
            width: r.width / pScaleX,
            height: r.height / pScaleY,
        };
    }

    function getMorphKeyframes(folderEl, targetPanelEl, f, phoneEl) {
        const fRect = getUnscaledRectInPhone(folderEl, phoneEl);
        const pRect = getUnscaledRectInPhone(targetPanelEl, phoneEl);
        const dx = (fRect.left + fRect.width / 2) - (pRect.left + pRect.width / 2);
        const dy = (fRect.top + fRect.height / 2) - (pRect.top + pRect.height / 2);
        const sx = Math.max(0.18, fRect.width / Math.max(1, pRect.width));
        const sy = Math.max(0.18, fRect.height / Math.max(1, pRect.height));
        const sz = f ? f.size || "1x1" : "1x1";
        const baseRad = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bg-borderRadiusIcon")) || 17;
        const mult = sz === "2x2" ? 1.42 : (sz === "2x1" || sz === "1x2" ? 1.18 : 1);
        const startRad = Math.round((baseRad * mult) / Math.min(sx, sy));
        const tint = getTint(f ? f.tint : "glass");
        const isDark = phoneEl && phoneEl.classList.contains("darkMode");
        const tintBg = isDark ? tint.bgDark : tint.bg;

        const closedFrame = {
            transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
            backgroundColor: tintBg,
            borderRadius: `${startRad}px`,
            opacity: 1,
        };
        const openFrame = {
            transform: "translate3d(0px, 0px, 0px) scale(1, 1)",
            backgroundColor: "rgba(0, 0, 0, 0)",
            borderRadius: "26px",
            opacity: 1,
        };
        return { closedFrame, openFrame };
    }

    function loadFolders() {
        try {
            const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
            if (Array.isArray(raw)) {
                folders = raw.filter((f) => f && f.id && Array.isArray(f.apps) && f.apps.length > 0);
                return;
            }
        } catch (_) {}

        const blockApps = ["app_clock", "app_magisk", "app_compass", "app_gallery"];
        const existing = blockApps.filter((id) => document.querySelector(`.iconApp[data-app="${id}"]`));
        folders = existing.length >= 2
            ? [{
                id: "folder_tools",
                name: I18N[getLang()].defaultName,
                size: "2x2",
                tint: "glass",
                screenId: "appScreen1",
                row: 1,
                col: 3,
                apps: existing,
            }]
            : [];
    }

    function saveFolders() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(folders));
        } catch (_) {}
    }

    function getAppInfo(appId) {
        const icon = document.querySelector(`.iconApp[data-app="${appId}"]`);
        const labelEl = icon ? icon.querySelector("label") : null;
        const name = (labelEl ? labelEl.textContent : appId.replace(/^app_/, "")).trim();
        let bg = "";
        let bgSize = "";
        if (icon) {
            bg = icon.style.backgroundImage || "";
            if (!bg || bg === "none") bg = getComputedStyle(icon).backgroundImage || "";
            if (icon.style.backgroundSize) bgSize = icon.style.backgroundSize;
        }
        return { id: appId, name, bg, bgSize, icon };
    }

    function applyIconBg(el, info) {
        if (info.bg && info.bg !== "none") el.style.backgroundImage = info.bg;
        if (info.bgSize) el.style.setProperty("--ic-bg-size", info.bgSize);
        else el.style.removeProperty("--ic-bg-size");
    }

    // Stamp exact unlockAnimWA attributes matching appScreen.js updateIconUnlockPosAnimWithPos
    function applyUnlockAttrs(el, size, row, col) {
        const tt = size === "1x2" ? "e" : size === "2x1" ? "k" : size === "2x2" ? "d" : "v";
        const coltt = (tt === "e" || tt === "d") && col < 2 ? 1 : 0;
        const rowtt = (tt === "k" || tt === "d") && row < 2 ? 1 : 0;
        el.dataset.unlockt = tt;
        el.dataset.unlocka = `${row}${col}`;
        el.dataset.unlocks = `${row + rowtt}${col + coltt}`;
    }

    function setHomeIconHiddenInFolder(appId, hidden) {
        const icon = document.querySelector(`.iconApp[data-app="${appId}"]`);
        if (!icon) return;
        if (hidden) {
            icon.dataset.inFolder = "1";
            if (icon.dataset.unlocks) {
                icon.dataset.origUnlocks = icon.dataset.unlocks;
                delete icon.dataset.unlocks;
            }
            icon.style.display = "none";
        } else {
            delete icon.dataset.inFolder;
            if (icon.dataset.origUnlocks) {
                icon.dataset.unlocks = icon.dataset.origUnlocks;
                delete icon.dataset.origUnlocks;
            }
            icon.style.display = "";
        }
    }

    function syncAllHiddenIcons() {
        document.querySelectorAll(".iconApp[data-in-folder='1']").forEach((ic) => {
            delete ic.dataset.inFolder;
            if (ic.dataset.origUnlocks) {
                ic.dataset.unlocks = ic.dataset.origUnlocks;
                delete ic.dataset.origUnlocks;
            }
            ic.style.display = "";
        });
        const bounds = getGridBounds();
        folders.forEach((f) => {
            const [rs, cs] = SIZE_SPANS[f.size || "1x1"] || [1, 1];
            f.col = Math.max(1, Math.min(bounds.cols - cs + 1, f.col || 1));
            f.row = Math.max(1, Math.min(bounds.rows - rs + 1, f.row || 1));
            f.apps.forEach((id) => setHomeIconHiddenInFolder(id, true));
            const screen = document.getElementById(f.screenId || "appScreen1");
            if (screen) {
                screen.querySelectorAll(".iconApp[data-app^='app_none']").forEach((noneIc) => {
                    if (noneIc.dataset.inFolder === "1") return;
                    const ga = noneIc.style.gridArea || getComputedStyle(noneIc).gridArea || "";
                    const parts = ga.split("/").map((v) => parseInt(v.trim(), 10));
                    if (parts[0] >= f.row && parts[0] < f.row + rs && parts[1] >= f.col && parts[1] < f.col + cs) {
                        noneIc.dataset.inFolder = "1";
                        if (noneIc.dataset.unlocks) {
                            noneIc.dataset.origUnlocks = noneIc.dataset.unlocks;
                            delete noneIc.dataset.unlocks;
                        }
                        noneIc.style.display = "none";
                    }
                });
            }
        });
    }

    // Mathematically exact square icon sizing inside any folder surface (zero clip / zero squish!)
    function applySurfaceIconSizes(surf, w, h, fsize) {
        if (!surf || !w || !h) return;
        const m = GRID_METRICS[fsize] || GRID_METRICS["1x1"];
        const cellW = (w - m.padX * 2 - m.gapX * (m.cols - 1)) / m.cols;
        const cellH = (h - m.padY * 2 - m.gapY * (m.rows - 1)) / m.rows;
        const sq = Math.max(8, Math.floor(Math.min(cellW, cellH)));
        const rad = Math.max(3, Math.round(sq * (fsize === "1x1" ? 0.28 : 0.26)));
        surf.querySelectorAll(".os-folder-slot, .os-folder-mini-ic, .os-folder-cluster").forEach((ic) => {
            if (ic.parentElement && ic.parentElement.classList.contains("os-folder-cluster")) {
                const mini = Math.max(4, Math.floor((sq - 5) / 2));
                ic.style.width = `${mini}px`;
                ic.style.height = `${mini}px`;
                ic.style.borderRadius = `${Math.max(2, Math.round(mini * 0.26))}px`;
                return;
            }
            ic.style.width = `${sq}px`;
            ic.style.height = `${sq}px`;
            if (!ic.classList.contains("os-folder-cluster")) {
                ic.style.borderRadius = `${rad}px`;
            }
        });
    }

    function launchAppFromSlot(appId, slotRect) {
        clearFolderLP();
        const now = Date.now();
        if (now - lastLaunchTs < 120) return;
        lastLaunchTs = now;
        const phoneEl = document.getElementById("phone");
        const nextApp = document.getElementById(appId);
        const homeIcon = document.querySelector(`.iconApp[data-app="${appId}"]`);
        if (!phoneEl || !nextApp || !homeIcon || !slotRect || !slotRect.width) {
            closeFolder(true);
            closeCtxMenu();
            if (typeof openAppByID === "function") openAppByID(appId);
            return;
        }

        const phoneRect = phoneEl.getBoundingClientRect();
        const phoneW = phoneEl.offsetWidth || 280;
        const phoneH = phoneEl.offsetHeight || 617;
        const scaleX = phoneRect.width / phoneW || 1;
        const scaleY = phoneRect.height / phoneH || 1;
        const startLeft = (slotRect.left - phoneRect.left) / scaleX;
        const startTop = (slotRect.top - phoneRect.top) / scaleY;
        const sx = Math.max(0.08, slotRect.width / (phoneRect.width || 1));
        const sy = Math.max(0.06, slotRect.height / (phoneRect.height || 1));
        const dur = Math.round(400 * speedMult());
        const endRadius = getComputedStyle(document.documentElement).getPropertyValue("--bg-borderRadiusPhone").trim() || "38px";
        const startRadius = Math.round(14 / Math.max(sx, 0.08));

        if (typeof openApp === "function") openApp(homeIcon);
        else if (typeof openAppByID === "function") openAppByID(appId);

        const origParent = nextApp.parentNode;
        const placeholder = document.createComment("of-launch-slot");
        let reparented = false;
        if (origParent && origParent !== phoneEl) {
            origParent.insertBefore(placeholder, nextApp);
            phoneEl.appendChild(nextApp);
            reparented = true;
        }

        nextApp.classList.add("of-launching");
        nextApp.style.transition = "none";
        nextApp.style.position = "absolute";
        nextApp.style.margin = "0";
        nextApp.style.inset = "auto";
        nextApp.style.left = "0px";
        nextApp.style.top = "0px";
        nextApp.style.right = "auto";
        nextApp.style.bottom = "auto";
        nextApp.style.width = `${phoneW}px`;
        nextApp.style.height = `${phoneH}px`;
        nextApp.style.scale = "1";
        nextApp.style.translate = "none";
        nextApp.style.rotate = "none";
        nextApp.style.transformOrigin = "top left";
        nextApp.style.display = "flex";
        nextApp.style.opacity = "1";
        nextApp.style.pointerEvents = "auto";

        const anim = nextApp.animate(
            [
                {
                    transform: `translate3d(${startLeft.toFixed(1)}px, ${startTop.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
                    borderRadius: `${startRadius}px`,
                },
                {
                    transform: "translate3d(0px, 0px, 0px) scale(1, 1)",
                    borderRadius: endRadius,
                },
            ],
            { duration: dur, easing: MORPH_EASE, fill: "forwards" }
        );

        closeFolder(true);
        closeCtxMenu();

        let done = false;
        const cleanup = () => {
            if (done) return;
            done = true;
            nextApp.style.transition = "none";
            if (reparented) {
                if (placeholder.parentNode) {
                    placeholder.parentNode.insertBefore(nextApp, placeholder);
                    placeholder.parentNode.removeChild(placeholder);
                } else if (origParent && nextApp.parentNode !== origParent) {
                    origParent.appendChild(nextApp);
                }
            }
            nextApp.classList.remove("of-launching");
            nextApp.style.position = "";
            nextApp.style.margin = "";
            nextApp.style.inset = "";
            nextApp.style.left = "";
            nextApp.style.top = "";
            nextApp.style.right = "";
            nextApp.style.bottom = "";
            nextApp.style.width = "";
            nextApp.style.height = "";
            nextApp.style.scale = "";
            nextApp.style.translate = "";
            nextApp.style.rotate = "";
            nextApp.style.transformOrigin = "";
            nextApp.style.display = "";
            nextApp.style.opacity = "";
            nextApp.style.pointerEvents = "";
            try { anim.cancel(); } catch (_) {}
            nextApp.offsetHeight;
            nextApp.style.transition = "";
        };
        anim.onfinish = cleanup;
        setTimeout(cleanup, dur + 80);
    }

    function populateFolderSurface(surf, f, interactive) {
        surf.innerHTML = "";
        const sz = f.size || "1x1";

        if (sz === "2x2" || sz === "2x1" || sz === "1x2") {
            const cap = sz === "2x2" ? 9 : 6;
            const directCount = f.apps.length <= cap ? f.apps.length : cap - 1;

            f.apps.slice(0, directCount).forEach((appId) => {
                const info = getAppInfo(appId);
                const slot = document.createElement("div");
                slot.className = "os-folder-slot";
                slot.dataset.app = appId;
                slot.dataset.direct = "1";
                applyIconBg(slot, info);

                if (interactive) {
                    let sX = 0, sY = 0, sMoved = false, sHandled = false;
                    // Let pointerdown bubble so holding anywhere on a 2x2 folder opens menu / starts drag!
                    slot.addEventListener("pointerdown", (e) => {
                        sX = e.clientX || 0;
                        sY = e.clientY || 0;
                        sMoved = false;
                        sHandled = false;
                    });
                    slot.addEventListener("pointermove", (e) => {
                        if (Math.hypot((e.clientX || 0) - sX, (e.clientY || 0) - sY) > 14) sMoved = true;
                    });
                    slot.addEventListener("pointerup", (e) => {
                        const parent = surf.closest(".os-folder");
                        if (sMoved || dragState || ctxFolderId || (parent && parent.dataset.lpFired === "1")) return;
                        if (Date.now() - lastDragEndTs < 420) return;
                        e.stopPropagation();
                        clearFolderLP();
                        sHandled = true;
                        setTimeout(() => { sHandled = false; }, 350);
                        launchAppFromSlot(appId, slot.getBoundingClientRect());
                    });
                    slot.addEventListener("click", (e) => {
                        e.stopPropagation();
                        if (sHandled || sMoved || dragState || ctxFolderId) return;
                        if (Date.now() - lastDragEndTs < 420) return;
                        clearFolderLP();
                        launchAppFromSlot(appId, slot.getBoundingClientRect());
                    });
                }
                surf.appendChild(slot);
            });

            if (f.apps.length > cap) {
                const cluster = document.createElement("div");
                cluster.className = "os-folder-cluster";
                f.apps.slice(directCount, directCount + 4).forEach((appId) => {
                    const info = getAppInfo(appId);
                    const mini = document.createElement("div");
                    mini.className = "os-folder-mini-ic";
                    applyIconBg(mini, info);
                    cluster.appendChild(mini);
                });
                if (interactive) {
                    cluster.addEventListener("click", (e) => {
                        e.stopPropagation();
                        clearFolderLP();
                        if (dragState || ctxFolderId || Date.now() - lastDragEndTs < 420) return;
                        const parent = surf.closest(".os-folder");
                        openFolder(f.id, parent ? parent.getBoundingClientRect() : null);
                    });
                }
                surf.appendChild(cluster);
            }
        } else {
            f.apps.slice(0, 9).forEach((appId) => {
                const info = getAppInfo(appId);
                const mini = document.createElement("div");
                mini.className = "os-folder-mini-ic";
                applyIconBg(mini, info);
                surf.appendChild(mini);
            });
        }
    }

    // =================================================================
    // Native OriginOS Folder Drag-and-Drop (grid snap, swap, auto-scroll)
    // =================================================================

    function getParsedGridRect(el) {
        const raw = el.style.gridArea || getComputedStyle(el).gridArea || "";
        const parts = raw.split("/").map((v) => parseInt(v.trim(), 10));
        if (isNaN(parts[0]) || isNaN(parts[1])) return null;
        const r1 = parts[0];
        const c1 = parts[1];
        const r2 = isNaN(parts[2]) ? r1 + 1 : parts[2];
        const c2 = isNaN(parts[3]) ? c1 + 1 : parts[3];
        return { r1, c1, r2, c2 };
    }

    function rectsIntersect(a, b) {
        return !(a.r2 <= b.r1 || a.r1 >= b.r2 || a.c2 <= b.c1 || a.c1 >= b.c2);
    }

    function getCellBoundsForScreen(screenEl) {
        const sr = screenEl.getBoundingClientRect();
        const cs = getComputedStyle(screenEl);
        const colWidths = cs.gridTemplateColumns.split(/\s+/).map(parseFloat).filter((n) => n > 0);
        const rowHeights = cs.gridTemplateRows.split(/\s+/).map(parseFloat).filter((n) => n > 0);
        const bounds = getGridBounds();
        const cols = colWidths.length || bounds.cols;
        const rows = rowHeights.length || bounds.rows;
        const gapX = parseFloat(cs.columnGap) || 0;
        const gapY = parseFloat(cs.rowGap) || 0;
        const scaleX = sr.width / (screenEl.offsetWidth || sr.width || 1) || 1;
        const scaleY = sr.height / (screenEl.offsetHeight || sr.height || 1) || 1;

        const totalW = colWidths.length
            ? (colWidths.reduce((a, b) => a + b, 0) + gapX * (cols - 1)) * scaleX
            : sr.width;
        const totalH = rowHeights.length
            ? (rowHeights.reduce((a, b) => a + b, 0) + gapY * (rows - 1)) * scaleY
            : sr.height;

        const gridLeft = sr.left + (sr.width - totalW) / 2;
        const gridTop = sr.top + (sr.height - totalH) / 2;
        const cellW = (totalW - gapX * scaleX * (cols - 1)) / cols;
        const cellH = (totalH - gapY * scaleY * (rows - 1)) / rows;
        const stepX = cellW + gapX * scaleX;
        const stepY = cellH + gapY * scaleY;
        return { screenRect: sr, gridLeft, gridTop, stepX, stepY, cols, rows };
    }

    function findFolderDropTarget(f, centerX, centerY) {
        const [rs, cs] = SIZE_SPANS[f.size || "1x1"] || [1, 1];
        const screens = Array.from(document.querySelectorAll("#horizontalScrollAppScreen .appScreen"));
        let targetScreen = null;
        for (const sc of screens) {
            const r = sc.getBoundingClientRect();
            if (centerX >= r.left - 8 && centerX <= r.right + 8 && centerY >= r.top - 16 && centerY <= r.bottom + 16) {
                targetScreen = sc;
                break;
            }
        }
        if (!targetScreen && typeof currentAppScreen !== "undefined" && currentAppScreen) {
            targetScreen = currentAppScreen;
        }
        if (!targetScreen) targetScreen = screens[0];
        if (!targetScreen) return null;

        const m = getCellBoundsForScreen(targetScreen);
        let col = Math.round((centerX - m.gridLeft - (cs * m.stepX) / 2) / m.stepX) + 1;
        let row = Math.round((centerY - m.gridTop - (rs * m.stepY) / 2) / m.stepY) + 1;
        col = Math.max(1, Math.min(m.cols - cs + 1, col));
        row = Math.max(1, Math.min(m.rows - rs + 1, row));

        return evaluateFolderDrop(f, targetScreen, row, col);
    }

    function evaluateFolderDrop(f, container, row, col) {
        const [rs, cs] = SIZE_SPANS[f.size || "1x1"] || [1, 1];
        const targetRect = { r1: row, c1: col, r2: row + rs, c2: col + cs };
        const originScreen = document.getElementById(dragState.originScreenId) || container;
        const originRect = {
            r1: dragState.originRow,
            c1: dragState.originCol,
            r2: dragState.originRow + rs,
            c2: dragState.originCol + cs,
        };

        if (container.id === dragState.originScreenId && row === dragState.originRow && col === dragState.originCol) {
            return { mode: "same", container, row, col, items: [] };
        }

        const selfEl = document.querySelector(`.os-folder[data-folder-id="${f.id}"]`);
        const overlaps = [];
        for (const child of Array.from(container.children)) {
            if (child === selfEl || child.classList.contains("os-folder-drop-indicator")) continue;
            if (child.classList.contains("iconApp") && child.dataset.inFolder === "1") continue;
            if (!child.classList.contains("iconApp") && !child.classList.contains("os-folder")) continue;
            const cr = getParsedGridRect(child);
            if (!cr) continue;
            if (rectsIntersect(cr, targetRect)) {
                overlaps.push({ el: child, rect: cr });
            }
        }

        if (overlaps.length === 0) {
            return { mode: "free", container, row, col, items: [] };
        }

        // Check if every overlapping item fits cleanly inside targetRect and can swap into originRect
        // (including 1-row/1-col nudges where items slide into the vacated strip of originRect!)
        const bounds = getGridBounds();
        const swapPlan = [];
        const movingSet = new Set(overlaps.map((o) => o.el));
        const usedDest = [];

        const isDestValid = (destRect) => {
            if (destRect.r1 < 1 || destRect.c1 < 1 || destRect.r2 - 1 > bounds.rows || destRect.c2 - 1 > bounds.cols) {
                return false;
            }
            if (originScreen === container && rectsIntersect(destRect, targetRect)) return false;
            for (const u of usedDest) {
                if (rectsIntersect(u, destRect)) return false;
            }
            for (const ch of Array.from(originScreen.children)) {
                if (ch === selfEl || movingSet.has(ch) || ch.classList.contains("os-folder-drop-indicator")) continue;
                if (ch.classList.contains("iconApp") && ch.dataset.inFolder === "1") continue;
                if (!ch.classList.contains("iconApp") && !ch.classList.contains("os-folder")) continue;
                const chr = getParsedGridRect(ch);
                if (chr && rectsIntersect(chr, destRect)) return false;
            }
            return true;
        };

        for (const ov of overlaps) {
            const insideTarget =
                ov.rect.r1 >= targetRect.r1 &&
                ov.rect.r2 <= targetRect.r2 &&
                ov.rect.c1 >= targetRect.c1 &&
                ov.rect.c2 <= targetRect.c2;
            if (!insideTarget) {
                return { mode: "blocked", container, row, col, items: [] };
            }
            const hSpan = ov.rect.r2 - ov.rect.r1;
            const wSpan = ov.rect.c2 - ov.rect.c1;

            // 1) Try direct relative mirror inside originRect
            let destRect = {
                r1: originRect.r1 + (ov.rect.r1 - targetRect.r1),
                c1: originRect.c1 + (ov.rect.c1 - targetRect.c1),
                r2: originRect.r1 + (ov.rect.r1 - targetRect.r1) + hSpan,
                c2: originRect.c1 + (ov.rect.c1 - targetRect.c1) + wSpan,
            };

            // 2) Fallback: pack into any free vacated cell inside originRect (handles 1-row / 1-col nudges!)
            if (!isDestValid(destRect)) {
                let found = null;
                for (let rr = originRect.r1; rr <= originRect.r2 - hSpan && !found; rr++) {
                    for (let cc = originRect.c1; cc <= originRect.c2 - wSpan && !found; cc++) {
                        const cand = { r1: rr, c1: cc, r2: rr + hSpan, c2: cc + wSpan };
                        if (isDestValid(cand)) found = cand;
                    }
                }
                if (!found) {
                    return { mode: "blocked", container, row, col, items: [] };
                }
                destRect = found;
            }

            usedDest.push(destRect);
            swapPlan.push({
                el: ov.el,
                r1: destRect.r1,
                c1: destRect.c1,
                r2: destRect.r2,
                c2: destRect.c2,
                destScreen: originScreen,
            });
        }

        return { mode: "swap", container, row, col, items: swapPlan };
    }

    function updateDropIndicator(f, target) {
        if (!dragState || !dragState.indicatorEl) return;
        const ind = dragState.indicatorEl;
        if (!target) {
            if (ind.parentNode) ind.remove();
            return;
        }
        const [rs, cs] = SIZE_SPANS[f.size || "1x1"] || [1, 1];
        ind.dataset.fsize = f.size || "1x1";
        ind.style.gridArea = `${target.row} / ${target.col} / ${target.row + rs} / ${target.col + cs}`;
        ind.classList.toggle("swap", target.mode === "swap");
        ind.classList.toggle("blocked", target.mode === "blocked");
        if (ind.parentElement !== target.container) {
            target.container.appendChild(ind);
        }
    }

    function stopFolderAutoScroll() {
        if (dragState && dragState.autoScrollTimer) {
            clearInterval(dragState.autoScrollTimer);
            dragState.autoScrollTimer = 0;
        }
    }

    function handleFolderAutoScroll(clientX) {
        if (!dragState) return;
        const phoneEl = document.getElementById("phone");
        const scroller = document.getElementById("horizontalScrollAppScreen");
        if (!phoneEl || !scroller) return;
        const pr = phoneEl.getBoundingClientRect();
        const relX = clientX - pr.left;
        const edge = 26;

        stopFolderAutoScroll();
        if (relX < edge && scroller.scrollLeft > 1) {
            dragState.autoScrollTimer = setInterval(() => {
                if (!dragState) return;
                scroller.scrollBy({ left: -12, behavior: "auto" });
            }, 16);
        } else if (pr.width - relX < edge) {
            dragState.autoScrollTimer = setInterval(() => {
                if (!dragState) return;
                const maxScroll = scroller.scrollWidth - scroller.clientWidth;
                if (scroller.scrollLeft < maxScroll - 2) {
                    scroller.scrollBy({ left: 12, behavior: "auto" });
                } else if (!dragState.createdExtraScreen && typeof createAppScreen === "function") {
                    dragState.createdExtraScreen = true;
                    createAppScreen();
                }
            }, 16);
        }
    }

    function preventTouchScrollDuringDrag(e) {
        if (dragState && e.cancelable) e.preventDefault();
    }

    function onFolderDragMove(e) {
        if (!dragState) return;
        if (e.pointerId !== undefined && dragState.pointerId !== null && e.pointerId !== dragState.pointerId) return;
        if (e.cancelable) e.preventDefault();

        const phoneEl = document.getElementById("phone");
        if (!phoneEl) return;
        const pr = phoneEl.getBoundingClientRect();
        const scaleX = pr.width / (phoneEl.offsetWidth || 280) || 1;
        const scaleY = pr.height / (phoneEl.offsetHeight || 617) || 1;
        const dx = (e.clientX - dragState.startClientX) / scaleX;
        const dy = (e.clientY - dragState.startClientY) / scaleY;

        dragState.ghostEl.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(1.06)`;

        const gr = dragState.ghostEl.getBoundingClientRect();
        const cx = gr.left + gr.width / 2;
        const cy = gr.top + gr.height / 2;
        const target = findFolderDropTarget(dragState.folder, cx, cy);
        dragState.lastTarget = target;
        updateDropIndicator(dragState.folder, target);
        handleFolderAutoScroll(e.clientX);
    }

    function finishFolderDrag(e) {
        if (!dragState) return;
        if (e && e.pointerId !== undefined && dragState.pointerId !== null && e.pointerId !== dragState.pointerId) return;

        const st = dragState;
        dragState = null;
        lastDragEndTs = Date.now();
        stopFolderAutoScroll();

        document.removeEventListener("pointermove", onFolderDragMove);
        document.removeEventListener("pointerup", finishFolderDrag);
        document.removeEventListener("pointercancel", finishFolderDrag);
        document.removeEventListener("touchmove", preventTouchScrollDuringDrag);

        const scroller = document.getElementById("horizontalScrollAppScreen");
        if (scroller) scroller.style.scrollSnapType = st.prevScrollSnap || "";
        if (st.indicatorEl && st.indicatorEl.parentNode) st.indicatorEl.remove();

        const f = st.folder;
        const target = st.lastTarget;
        let touchedApps = false;

        if (target && (target.mode === "free" || target.mode === "swap")) {
            if (target.mode === "swap") {
                target.items.forEach((sw) => {
                    if (sw.el.classList.contains("iconApp")) {
                        sw.el.style.gridArea = `${sw.r1} / ${sw.c1} / ${sw.r2} / ${sw.c2}`;
                        if (sw.el.parentElement !== sw.destScreen) sw.destScreen.appendChild(sw.el);
                        touchedApps = true;
                    } else if (sw.el.classList.contains("os-folder")) {
                        const otherF = folders.find((x) => x.id === sw.el.dataset.folderId);
                        if (otherF) {
                            otherF.screenId = sw.destScreen.id;
                            otherF.row = sw.r1;
                            otherF.col = sw.c1;
                        }
                    }
                });
            }
            f.screenId = target.container.id;
            f.row = target.row;
            f.col = target.col;
            saveFolders();
        } else if (target && target.mode === "blocked") {
            if (typeof tb_system === "function") tb_system("not enough space");
        }

        renderHomeFolders();

        const landedEl = document.querySelector(`.os-folder[data-folder-id="${f.id}"]`);
        if (landedEl) landedEl.classList.add("is-dragging");

        if (touchedApps) {
            if (typeof updateAppPosNoRemove === "function") updateAppPosNoRemove();
            if (typeof saveAppLayout === "function") saveAppLayout();
        }

        // Smooth settle animation from current ghost rect into exact landed grid cell
        const phoneEl = document.getElementById("phone");
        const finishVisual = () => {
            if (st.ghostEl && st.ghostEl.parentNode) st.ghostEl.remove();
            if (landedEl) {
                landedEl.classList.remove("is-dragging");
                landedEl.dataset.lpFired = "";
            }
            if (typeof cleanupEmptyScreens === "function") cleanupEmptyScreens();
        };

        if (landedEl && phoneEl && st.ghostEl) {
            const pr = phoneEl.getBoundingClientRect();
            const scaleX = pr.width / (phoneEl.offsetWidth || 280) || 1;
            const scaleY = pr.height / (phoneEl.offsetHeight || 617) || 1;
            const lr = landedEl.getBoundingClientRect();
            const targetLeft = (lr.left - pr.left) / scaleX;
            const targetTop = (lr.top - pr.top) / scaleY;
            const endDx = targetLeft - st.ghostStartLeft;
            const endDy = targetTop - st.ghostStartTop;
            const startTransform = st.ghostEl.style.transform || "translate3d(0px, 0px, 0) scale(1.06)";
            const settleAnim = st.ghostEl.animate(
                [
                    { transform: startTransform },
                    { transform: `translate3d(${endDx.toFixed(1)}px, ${endDy.toFixed(1)}px, 0) scale(1)` },
                ],
                { duration: 220, easing: MORPH_EASE, fill: "forwards" }
            );
            settleAnim.onfinish = finishVisual;
            setTimeout(finishVisual, 260);
        } else {
            finishVisual();
        }
    }

    function startFolderDrag(f, originClientX, originClientY, pointerId) {
        if (dragState || activeFolderId) return;
        const phoneEl = document.getElementById("phone");
        const realEl = document.querySelector(`.os-folder[data-folder-id="${f.id}"]`);
        if (!phoneEl || !realEl) return;

        // Capture exact rect BEFORE closing ctx menu so ghost starts directly under finger
        const startSourceEl = (ctxFolderId === f.id && ctxSpotEl && ctxSpotEl.offsetWidth > 0) ? ctxSpotEl : realEl;
        const sr = startSourceEl.getBoundingClientRect();
        const pr = phoneEl.getBoundingClientRect();
        const scaleX = pr.width / (phoneEl.offsetWidth || 280) || 1;
        const scaleY = pr.height / (phoneEl.offsetHeight || 617) || 1;
        const ghostLeft = (sr.left - pr.left) / scaleX;
        const ghostTop = (sr.top - pr.top) / scaleY;
        const ghostW = sr.width / scaleX;
        const ghostH = sr.height / scaleY;

        clearFolderLP();
        if (ctxFolderId) closeCtxMenu();

        const ghost = document.createElement("div");
        ghost.className = "os-folder-drag-ghost";
        ghost.dataset.fsize = f.size || "1x1";
        ghost.style.left = `${ghostLeft.toFixed(1)}px`;
        ghost.style.top = `${ghostTop.toFixed(1)}px`;
        ghost.style.width = `${ghostW.toFixed(1)}px`;
        ghost.style.height = `${ghostH.toFixed(1)}px`;
        const tint = getTint(f.tint);
        ghost.style.setProperty("--folder-bg", tint.bg);
        ghost.style.setProperty("--folder-bg-dark", tint.bgDark);
        const surf = document.createElement("div");
        surf.className = "os-folder-surface";
        populateFolderSurface(surf, f, false);
        ghost.appendChild(surf);
        applySurfaceIconSizes(surf, ghostW, ghostH, f.size || "1x1");
        ghost.style.transform = "translate3d(0px, 0px, 0) scale(1.06)";
        phoneEl.appendChild(ghost);

        const indicator = document.createElement("div");
        indicator.className = "os-folder-drop-indicator";
        indicator.dataset.fsize = f.size || "1x1";

        const scroller = document.getElementById("horizontalScrollAppScreen");
        const prevScrollSnap = scroller ? scroller.style.scrollSnapType : "";
        if (scroller) scroller.style.scrollSnapType = "none";

        realEl.classList.add("is-dragging");

        dragState = {
            folder: f,
            folderId: f.id,
            originScreenId: f.screenId || "appScreen1",
            originRow: f.row || 1,
            originCol: f.col || 1,
            ghostEl: ghost,
            indicatorEl: indicator,
            startClientX: originClientX,
            startClientY: originClientY,
            ghostStartLeft: ghostLeft,
            ghostStartTop: ghostTop,
            ghostW,
            ghostH,
            pointerId: pointerId !== undefined ? pointerId : null,
            autoScrollTimer: 0,
            createdExtraScreen: false,
            prevScrollSnap,
            lastTarget: null,
        };

        document.addEventListener("pointermove", onFolderDragMove, { passive: false });
        document.addEventListener("pointerup", finishFolderDrag, { passive: false });
        document.addEventListener("pointercancel", finishFolderDrag, { passive: false });
        document.addEventListener("touchmove", preventTouchScrollDuringDrag, { passive: false });
    }

    // Listen globally for dragging right after long-press fires on a closed folder
    document.addEventListener("pointermove", (e) => {
        if (dragState) return;
        const p = pendingFolderDrag.get(e.pointerId);
        if (!p || !p.armed) return;
        if (Math.hypot((e.clientX || 0) - p.x, (e.clientY || 0) - p.y) > 10) {
            pendingFolderDrag.delete(e.pointerId);
            const f = folders.find((x) => x.id === p.folderId);
            if (f) startFolderDrag(f, p.x, p.y, e.pointerId);
        }
    }, { passive: false });

    function createFolderElement(f) {
        const el = document.createElement("div");
        el.className = "os-folder" + (ctxFolderId === f.id ? " ctx-hidden" : "");
        el.id = f.id;
        el.dataset.folderId = f.id;
        el.dataset.fsize = f.size || "1x1";
        const [rs, cs] = SIZE_SPANS[f.size || "1x1"] || [1, 1];
        el.style.gridArea = `${f.row} / ${f.col} / ${f.row + rs} / ${f.col + cs}`;
        const tint = getTint(f.tint);
        el.style.setProperty("--folder-bg", tint.bg);
        el.style.setProperty("--folder-bg-dark", tint.bgDark);
        // Hook directly into OriginWEB's real unlockAnimWA()!
        applyUnlockAttrs(el, f.size || "1x1", f.row, f.col);

        const surf = document.createElement("div");
        surf.className = "os-folder-surface";
        populateFolderSurface(surf, f, true);
        el.appendChild(surf);

        const label = document.createElement("label");
        label.className = "os-folder-label";
        label.textContent = f.name || I18N[getLang()].defaultName;
        el.appendChild(label);

        let lpFired = false;
        let moved = false;
        let startX = 0;
        let startY = 0;
        const startLP = (e) => {
            if (e.pointerType === "mouse" && e.button !== 0) return;
            lpFired = false;
            moved = false;
            el.dataset.lpFired = "";
            startX = e.clientX || 0;
            startY = e.clientY || 0;
            clearFolderLP(f.id);
            const pid = e.pointerId;
            const t = setTimeout(() => {
                lpTimers.delete(f.id);
                const screenEl = document.getElementById("allAppIconScreen");
                if (activeFolderId || dragState || (screenEl && screenEl.classList.contains("open"))) return;
                lpFired = true;
                el.dataset.lpFired = "1";
                // Arm seamless continue-to-drag if the user keeps moving without lifting!
                if (pid !== undefined) {
                    pendingFolderDrag.set(pid, { folderId: f.id, x: startX, y: startY, armed: true });
                }
                openCtxMenu(f.id);
            }, 420);
            lpTimers.set(f.id, t);
        };
        const moveLP = (e) => {
            if (dragState) return;
            if (!lpTimers.has(f.id)) return;
            if (Math.hypot((e.clientX || 0) - startX, (e.clientY || 0) - startY) > 16) {
                moved = true;
                clearFolderLP(f.id);
            }
        };
        const endLP = (e) => {
            clearFolderLP(f.id);
            if (dragState || Date.now() - lastDragEndTs < 420) return;
            if (lpFired || el.dataset.lpFired === "1" || moved || ctxFolderId) {
                lpFired = false;
                el.dataset.lpFired = "";
                return;
            }
            if (e.target && e.target.closest && e.target.closest(".os-folder-slot")) return;
            e.stopPropagation();
            openFolder(f.id, el.getBoundingClientRect());
        };
        const cancelLP = () => {
            clearFolderLP(f.id);
        };
        el.addEventListener("pointerdown", startLP);
        el.addEventListener("pointermove", moveLP);
        el.addEventListener("pointerup", endLP);
        el.addEventListener("pointercancel", cancelLP);

        // Reliable click fallback (never permanently blocked by stale tapHandled!)
        el.addEventListener("click", (e) => {
            e.stopPropagation();
            if (dragState || Date.now() - lastDragEndTs < 420) return;
            if (lpFired || el.dataset.lpFired === "1") {
                lpFired = false;
                el.dataset.lpFired = "";
                return;
            }
            if (ctxFolderId) return;
            if (e.target && e.target.closest && e.target.closest(".os-folder-slot")) return;
            openFolder(f.id, el.getBoundingClientRect());
        });

        // Compute exact square icon sizes once laid out
        if (typeof requestAnimationFrame === "function") {
            requestAnimationFrame(() => {
                applySurfaceIconSizes(surf, el.offsetWidth || 0, el.offsetHeight || 0, f.size || "1x1");
            });
        }

        return el;
    }

    function renderHomeFolders() {
        document.querySelectorAll(".os-folder").forEach((n) => n.remove());
        syncAllHiddenIcons();
        folders.forEach((f) => {
            const screen = document.getElementById(f.screenId || "appScreen1") || document.querySelector(".appScreen");
            if (!screen) return;
            screen.appendChild(createFolderElement(f));
        });
    }

    function buildUI() {
        const phoneEl = document.getElementById("phone");
        if (!phoneEl || overlayEl) return;
        const t = I18N[getLang()];

        overlayEl = document.createElement("div");
        overlayEl.id = "osFolderOverlay";
        overlayEl.setAttribute("aria-hidden", "true");
        overlayEl.innerHTML = `
            <div class="os-folder-title-wrap" id="osFolderTitleWrap">
                <input type="text" class="os-folder-title-input" id="osFolderTitle" maxlength="20" autocomplete="off" />
                <button type="button" class="os-folder-title-clear" id="osFolderTitleClear" aria-label="Clear">×</button>
            </div>
            <div class="os-folder-panel" id="osFolderPanel">
                <div class="os-folder-grid" id="osFolderGrid"></div>
                <div class="os-folder-picker" id="osFolderPicker">
                    <div class="os-folder-picker-head">
                        <span id="osFolderPickTitle">${t.pickTitle}</span>
                        <button type="button" class="os-folder-picker-close" id="osFolderPickClose">${t.close}</button>
                    </div>
                    <div class="os-folder-picker-grid" id="osFolderPickGrid"></div>
                </div>
            </div>
        `;
        phoneEl.appendChild(overlayEl);

        panelEl = overlayEl.querySelector("#osFolderPanel");
        titleWrapEl = overlayEl.querySelector("#osFolderTitleWrap");
        titleInput = overlayEl.querySelector("#osFolderTitle");
        gridEl = overlayEl.querySelector("#osFolderGrid");
        pickerEl = overlayEl.querySelector("#osFolderPicker");
        pickerGrid = overlayEl.querySelector("#osFolderPickGrid");

        overlayEl.addEventListener("click", (e) => {
            if (Date.now() - lastOpenTs < 420) return;
            if (e.target === overlayEl || e.target === panelEl || e.target === gridEl) closeFolder();
        });
        titleInput.addEventListener("focus", () => titleWrapEl.classList.add("editing"));
        titleInput.addEventListener("blur", () => titleWrapEl.classList.remove("editing"));
        titleInput.addEventListener("input", () => {
            const f = folders.find((x) => x.id === activeFolderId);
            if (!f) return;
            f.name = titleInput.value.trim() || I18N[getLang()].defaultName;
            saveFolders();
            const homeLabel = document.querySelector(`.os-folder[data-folder-id="${f.id}"] .os-folder-label`);
            if (homeLabel) homeLabel.textContent = f.name;
        });
        titleInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") titleInput.blur();
        });
        overlayEl.querySelector("#osFolderTitleClear").addEventListener("mousedown", (e) => {
            e.preventDefault();
            titleInput.value = "";
            titleInput.focus();
        });
        overlayEl.querySelector("#osFolderPickClose").addEventListener("click", (e) => {
            e.stopPropagation();
            pickerEl.classList.remove("open");
        });

        ctxOverlayEl = document.createElement("div");
        ctxOverlayEl.id = "osFolderCtxOverlay";
        ctxOverlayEl.setAttribute("aria-hidden", "true");
        ctxOverlayEl.innerHTML = `
            <div class="os-folder-ctx-menu" id="osFolderCtxMenu"></div>
            <div class="os-folder-spot" id="osFolderSpot"></div>
        `;
        phoneEl.appendChild(ctxOverlayEl);

        ctxMenuEl = ctxOverlayEl.querySelector("#osFolderCtxMenu");
        ctxSpotEl = ctxOverlayEl.querySelector("#osFolderSpot");

        ctxOverlayEl.addEventListener("click", (e) => {
            if (Date.now() - lastCtxOpenTs < 480) return;
            if (e.target === ctxOverlayEl) closeCtxMenu();
        });

        // Allow dragging the spotlight folder directly out of the context menu!
        ctxSpotEl.addEventListener("pointerdown", (e) => {
            if (e.target && e.target.closest && e.target.closest(".os-folder-resize-btn")) return;
            if (!ctxFolderId) return;
            const pid = e.pointerId;
            if (pid !== undefined) {
                pendingFolderDrag.set(pid, {
                    folderId: ctxFolderId,
                    x: e.clientX || 0,
                    y: e.clientY || 0,
                    armed: true,
                });
            }
        });
    }

    function positionCtxSpotlightAndMenu(f) {
        const phoneEl = document.getElementById("phone");
        const realEl = document.querySelector(`.os-folder[data-folder-id="${f.id}"]`);
        if (!phoneEl || !realEl || !ctxSpotEl || !ctxMenuEl) return;

        const phoneRect = phoneEl.getBoundingClientRect();
        const scaleX = phoneRect.width / (phoneEl.offsetWidth || 280) || 1;
        const scaleY = phoneRect.height / (phoneEl.offsetHeight || 617) || 1;
        const phoneW = phoneEl.offsetWidth || 280;
        const phoneH = phoneEl.offsetHeight || 617;

        const r = realEl.getBoundingClientRect();
        const left = (r.left - phoneRect.left) / scaleX;
        const top = (r.top - phoneRect.top) / scaleY;
        const w = r.width / scaleX;
        const h = r.height / scaleY;

        ctxSpotEl.dataset.fsize = f.size || "1x1";
        ctxSpotEl.style.left = `${left.toFixed(1)}px`;
        ctxSpotEl.style.top = `${top.toFixed(1)}px`;
        ctxSpotEl.style.width = `${w.toFixed(1)}px`;
        ctxSpotEl.style.height = `${h.toFixed(1)}px`;
        const tint = getTint(f.tint);
        ctxSpotEl.style.setProperty("--folder-bg", tint.bg);
        ctxSpotEl.style.setProperty("--folder-bg-dark", tint.bgDark);

        ctxSpotEl.innerHTML = "";
        const surf = document.createElement("div");
        surf.className = "os-folder-surface";
        populateFolderSurface(surf, f, false);
        ctxSpotEl.appendChild(surf);
        applySurfaceIconSizes(surf, w, h, f.size || "1x1");

        // Clean: ONLY the white circular diagonal-split resize button (no corner brackets!)
        const resizeBtn = document.createElement("button");
        resizeBtn.type = "button";
        resizeBtn.className = "os-folder-resize-btn";
        resizeBtn.setAttribute("aria-label", "Resize folder");
        resizeBtn.innerHTML = SVG.resize;
        attachResizeInteraction(resizeBtn, f, surf);
        ctxSpotEl.appendChild(resizeBtn);

        const menuW = 186;
        const menuH = 258;
        const gap = 14;
        const menuLeft = Math.max(12, Math.min(phoneW - menuW - 12, left + w / 2 - menuW / 2));
        const fitsAbove = top - menuH - gap >= 34;
        const menuTop = fitsAbove
            ? Math.max(34, top - menuH - gap)
            : Math.min(phoneH - menuH - 22, top + h + gap);

        ctxMenuEl.style.left = `${menuLeft.toFixed(1)}px`;
        ctxMenuEl.style.top = `${menuTop.toFixed(1)}px`;
        ctxMenuEl.style.transformOrigin = fitsAbove ? "bottom center" : "top center";
    }

    function attachResizeInteraction(btn, f, surf) {
        let startX = 0, startY = 0, startW = 0, startH = 0, dragged = false, active = false;
        let previewSize = f.size || "1x1";

        const onDown = (e) => {
            e.stopPropagation();
            e.preventDefault();
            active = true;
            dragged = false;
            previewSize = f.size || "1x1";
            startX = e.clientX;
            startY = e.clientY;
            startW = ctxSpotEl.offsetWidth || 56;
            startH = ctxSpotEl.offsetHeight || 56;
            try { btn.setPointerCapture(e.pointerId); } catch (_) {}
            ctxSpotEl.classList.add("resizing");
        };

        const onMove = (e) => {
            if (!active) return;
            const dx = e.clientX - startX;
            const dy = e.clientY - startY;
            if (Math.hypot(dx, dy) > 8) dragged = true;
            const phoneEl = document.getElementById("phone");
            const scale = (phoneEl ? phoneEl.getBoundingClientRect().width / (phoneEl.offsetWidth || 280) : 1) || 1;
            const nw = Math.max(46, Math.min(138, startW + dx / scale));
            const nh = Math.max(46, Math.min(138, startH + dy / scale));
            ctxSpotEl.style.width = `${nw.toFixed(1)}px`;
            ctxSpotEl.style.height = `${nh.toFixed(1)}px`;

            // Live grid & mathematically square icon sizing during drag!
            const wide = nw > 84;
            const tall = nh > 84;
            const nextPreview = wide && tall ? "2x2" : (wide ? "2x1" : (tall ? "1x2" : "1x1"));
            if (nextPreview !== previewSize) {
                previewSize = nextPreview;
                ctxSpotEl.dataset.fsize = previewSize;
                populateFolderSurface(surf, { ...f, size: previewSize }, false);
            }
            applySurfaceIconSizes(surf, nw, nh, previewSize);
        };

        const onUp = (e) => {
            if (!active) return;
            active = false;
            ctxSpotEl.classList.remove("resizing");
            try { btn.releasePointerCapture(e.pointerId); } catch (_) {}
            if (!dragged) {
                f.size = (f.size === "1x1") ? "2x2" : "1x1";
            } else {
                f.size = previewSize;
            }
            saveFolders();
            renderHomeFolders();
            positionCtxSpotlightAndMenu(f);
        };

        btn.addEventListener("pointerdown", onDown);
        btn.addEventListener("pointermove", onMove);
        btn.addEventListener("pointerup", onUp);
        btn.addEventListener("pointercancel", onUp);
    }

    function renderCtxMenuContents(f) {
        const t = I18N[getLang()];
        ctxMenuEl.innerHTML = `
            <div class="os-fctx-colors">
                <div class="os-fctx-head">${t.colorTitle}</div>
                <div class="os-fctx-swatch-grid" id="osFctxSwatches"></div>
            </div>
            <button type="button" class="os-fctx-row" data-act="add">${SVG.add}<span>${t.add}</span></button>
            <button type="button" class="os-fctx-row" data-act="dissolve">${SVG.dissolve}<span>${t.dissolve}</span></button>
            <button type="button" class="os-fctx-row" data-act="open">${SVG.open}<span>${t.open}</span></button>
            <button type="button" class="os-fctx-row" data-act="rename">${SVG.rename}<span>${t.rename}</span></button>
        `;

        const swGrid = ctxMenuEl.querySelector("#osFctxSwatches");
        TINTS.forEach((tint) => {
            const sw = document.createElement("button");
            sw.type = "button";
            sw.className = "os-fctx-swatch" + ((f.tint || "glass") === tint.id ? " active" : "");
            sw.style.background = tint.sw;
            sw.addEventListener("click", (e) => {
                e.stopPropagation();
                f.tint = tint.id;
                saveFolders();
                renderHomeFolders();
                renderCtxMenuContents(f);
                ctxSpotEl.style.setProperty("--folder-bg", tint.bg);
                ctxSpotEl.style.setProperty("--folder-bg-dark", tint.bgDark);
            });
            swGrid.appendChild(sw);
        });

        ctxMenuEl.querySelectorAll(".os-fctx-row").forEach((btn) => {
            btn.addEventListener("click", (e) => {
                e.stopPropagation();
                const act = btn.dataset.act;
                const realEl = document.querySelector(`.os-folder[data-folder-id="${f.id}"]`);
                const r = realEl ? realEl.getBoundingClientRect() : null;
                if (act === "add") {
                    closeCtxMenu();
                    openFolder(f.id, r);
                    openAppPicker();
                } else if (act === "dissolve") {
                    dissolveFolderById(f.id);
                } else if (act === "open") {
                    closeCtxMenu();
                    openFolder(f.id, r);
                } else if (act === "rename") {
                    closeCtxMenu();
                    openFolder(f.id, r);
                    setTimeout(() => {
                        if (titleInput) {
                            titleInput.focus();
                            titleInput.select();
                        }
                    }, 220);
                }
            });
        });
    }

    function openCtxMenu(folderId) {
        clearFolderLP();
        const screenEl = document.getElementById("allAppIconScreen");
        if (screenEl && screenEl.classList.contains("open")) return;
        buildUI();
        const f = folders.find((x) => x.id === folderId);
        if (!f || !ctxOverlayEl) return;
        if (activeFolderId) closeFolder(true);

        ctxFolderId = folderId;
        lastCtxOpenTs = Date.now();
        document.querySelectorAll(".os-folder").forEach((el) => {
            el.classList.toggle("ctx-hidden", el.dataset.folderId === folderId);
        });

        renderCtxMenuContents(f);
        positionCtxSpotlightAndMenu(f);

        ctxOverlayEl.setAttribute("aria-hidden", "false");
        ctxOverlayEl.classList.add("open");
        const phoneEl = document.getElementById("phone");
        if (phoneEl) phoneEl.classList.add("folder-ctx-open");
    }

    function closeCtxMenu() {
        if (!ctxOverlayEl || !ctxFolderId) return;
        ctxFolderId = null;
        ctxOverlayEl.classList.remove("open");
        ctxOverlayEl.setAttribute("aria-hidden", "true");
        const phoneEl = document.getElementById("phone");
        if (phoneEl) phoneEl.classList.remove("folder-ctx-open");
        document.querySelectorAll(".os-folder").forEach((el) => {
            el.classList.remove("ctx-hidden");
            el.dataset.lpFired = "";
            el.style.pointerEvents = "";
        });
        setTimeout(() => {
            if (!ctxFolderId && ctxSpotEl) ctxSpotEl.innerHTML = "";
        }, 220);
    }

    function renderExpandedFolder(f) {
        if (!f || !gridEl || !panelEl) return;
        titleInput.value = f.name || I18N[getLang()].defaultName;
        panelEl.classList.toggle("scrollable", f.apps.length > 9);

        // Clean borderless OriginOS icon grid — NO "+ / Еще" tile!
        gridEl.innerHTML = "";
        f.apps.forEach((appId) => {
            const info = getAppInfo(appId);
            const item = document.createElement("div");
            item.className = "os-folder-item";
            const ic = document.createElement("div");
            ic.className = "os-folder-item-icon";
            applyIconBg(ic, info);
            const nm = document.createElement("div");
            nm.className = "os-folder-item-name";
            nm.textContent = info.name;
            item.appendChild(ic);
            item.appendChild(nm);

            let lp = 0;
            let didExtract = false;
            let moved = false;
            let sx = 0, sy = 0;
            let handled = false;
            item.addEventListener("pointerdown", (e) => {
                didExtract = false;
                moved = false;
                handled = false;
                sx = e.clientX || 0;
                sy = e.clientY || 0;
                clearTimeout(lp);
                lp = setTimeout(() => {
                    didExtract = true;
                    removeAppFromFolder(f, appId);
                }, 480);
            });
            item.addEventListener("pointermove", (e) => {
                if (Math.hypot((e.clientX || 0) - sx, (e.clientY || 0) - sy) > 14) {
                    moved = true;
                    clearTimeout(lp);
                }
            });
            item.addEventListener("pointerup", (e) => {
                clearTimeout(lp);
                if (didExtract || moved) return;
                e.stopPropagation();
                handled = true;
                setTimeout(() => { handled = false; }, 350);
                launchAppFromSlot(appId, ic.getBoundingClientRect());
            });
            item.addEventListener("pointercancel", () => { clearTimeout(lp); moved = true; });
            item.addEventListener("click", (e) => {
                e.stopPropagation();
                if (handled || didExtract || moved) { didExtract = false; return; }
                launchAppFromSlot(appId, ic.getBoundingClientRect());
            });
            gridEl.appendChild(item);
        });
    }

    function openAppPicker() {
        const f = folders.find((x) => x.id === activeFolderId);
        if (!f || !pickerGrid || !pickerEl) return;
        const t = I18N[getLang()];
        overlayEl.querySelector("#osFolderPickTitle").textContent = t.pickTitle;
        overlayEl.querySelector("#osFolderPickClose").textContent = t.close;
        pickerGrid.innerHTML = "";
        const usedIds = new Set();
        folders.forEach((fd) => fd.apps.forEach((id) => usedIds.add(id)));
        const seen = new Set();
        document.querySelectorAll(".iconApp[data-app]").forEach((ic) => {
            const id = ic.dataset.app;
            if (!id || id.startsWith("app_none") || seen.has(id) || usedIds.has(id)) return;
            seen.add(id);
            const info = getAppInfo(id);
            const item = document.createElement("div");
            item.className = "os-folder-item";
            const iconDiv = document.createElement("div");
            iconDiv.className = "os-folder-item-icon";
            applyIconBg(iconDiv, info);
            const nm = document.createElement("div");
            nm.className = "os-folder-item-name";
            nm.textContent = info.name;
            item.appendChild(iconDiv);
            item.appendChild(nm);
            item.addEventListener("click", (e) => {
                e.stopPropagation();
                f.apps.push(id);
                saveFolders();
                renderHomeFolders();
                renderExpandedFolder(f);
                pickerEl.classList.remove("open");
            });
            pickerGrid.appendChild(item);
        });
        pickerEl.classList.add("open");
    }

    function removeAppFromFolder(f, appId) {
        f.apps = f.apps.filter((id) => id !== appId);
        setHomeIconHiddenInFolder(appId, false);
        if (f.apps.length <= 1) {
            f.apps.forEach((id) => setHomeIconHiddenInFolder(id, false));
            folders = folders.filter((x) => x.id !== f.id);
            saveFolders();
            renderHomeFolders();
            closeFolder();
            return;
        }
        saveFolders();
        renderHomeFolders();
        renderExpandedFolder(f);
    }

    function dissolveFolderById(folderId) {
        const f = folders.find((x) => x.id === folderId);
        if (!f) return;
        f.apps.forEach((id) => setHomeIconHiddenInFolder(id, false));
        folders = folders.filter((x) => x.id !== folderId);
        saveFolders();
        closeCtxMenu();
        renderHomeFolders();
        closeFolder();
    }

    function cancelInFlightFolderAnims() {
        clearTimeout(closeCleanupTimer);
        if (activePanelAnim) {
            try { activePanelAnim.cancel(); } catch (_) {}
            activePanelAnim = null;
        }
        if (activeTitleAnim) {
            try { activeTitleAnim.cancel(); } catch (_) {}
            activeTitleAnim = null;
        }
        if (activeLabelAnims.length) {
            activeLabelAnims.forEach((a) => { try { a.cancel(); } catch (_) {} });
            activeLabelAnims = [];
        }
    }

    function openFolder(folderId) {
        clearFolderLP();
        const now = Date.now();
        if (activeFolderId === folderId && now - lastOpenTs < 140) return;
        const f = folders.find((x) => x.id === folderId);
        if (!f) return;
        const folderEl = document.querySelector(`.os-folder[data-folder-id="${folderId}"]`);
        lastOpenTs = now;
        buildUI();
        cancelInFlightFolderAnims();
        resetPanelInlineStyles();
        closeCtxMenu();
        activeFolderId = folderId;
        pickerEl.classList.remove("open");
        renderExpandedFolder(f);

        const phoneEl = document.getElementById("phone");
        const dur = morphDurMs();
        // Measure EXACT unscaled keyframes BEFORE adding .folder-open / .open!
        const morph = (folderEl && phoneEl) ? getMorphKeyframes(folderEl, panelEl, f, phoneEl) : null;

        if (phoneEl) {
            phoneEl.style.setProperty("--os-folder-dur", `${dur}ms`);
            phoneEl.classList.remove("folder-closing");
            phoneEl.classList.add("folder-open");
        }

        document.querySelectorAll(".os-folder").forEach((el) => {
            el.style.pointerEvents = "";
            el.classList.remove("no-fade");
            el.classList.toggle("is-opened", el.dataset.folderId === folderId);
        });

        overlayEl.classList.remove("closing");
        overlayEl.setAttribute("aria-hidden", "false");
        overlayEl.classList.add("open");

        if (morph) {
            const { closedFrame, openFrame } = morph;
            panelEl.classList.add("morphing");
            activePanelAnim = panelEl.animate([closedFrame, openFrame], {
                duration: dur,
                easing: MORPH_EASE,
            });
            activePanelAnim.onfinish = () => {
                if (activeFolderId === folderId) panelEl.classList.remove("morphing");
                activePanelAnim = null;
            };
            activeTitleAnim = titleWrapEl.animate(
                [
                    { opacity: 0, transform: "translateY(12px)" },
                    { opacity: 1, transform: "translateY(0)" },
                ],
                { duration: Math.round(dur * 0.8), delay: Math.round(dur * 0.1), easing: MORPH_EASE, fill: "backwards" }
            );
            gridEl.querySelectorAll(".os-folder-item-name").forEach((nm) => {
                activeLabelAnims.push(
                    nm.animate([{ opacity: 0 }, { opacity: 1 }], {
                        duration: Math.round(dur * 0.65),
                        delay: Math.round(dur * 0.14),
                        easing: MORPH_EASE,
                        fill: "backwards",
                    })
                );
            });
        }
    }

    function closeFolder(instant = false) {
        if (!overlayEl || !activeFolderId) return;
        const fId = activeFolderId;
        const f = folders.find((x) => x.id === fId);
        const folderEl = document.querySelector(`.os-folder[data-folder-id="${fId}"]`);
        activeFolderId = null;
        pickerEl.classList.remove("open");
        cancelInFlightFolderAnims();

        const phoneEl = document.getElementById("phone");
        if (instant || !folderEl || !phoneEl) {
            overlayEl.classList.remove("open", "closing");
            overlayEl.setAttribute("aria-hidden", "true");
            resetPanelInlineStyles();
            if (phoneEl) phoneEl.classList.remove("folder-open", "folder-closing");
            document.querySelectorAll(".os-folder.is-opened").forEach((el) => {
                el.classList.remove("is-opened");
                el.style.pointerEvents = "";
            });
            return;
        }

        const dur = morphDurMs();
        phoneEl.style.setProperty("--os-folder-dur", `${dur}ms`);

        // EXACT mirror of openFolder(): measure unscaled rects and run [openFrame, closedFrame]!
        const { closedFrame, openFrame } = getMorphKeyframes(folderEl, panelEl, f, phoneEl);

        // Keep #osFolderOverlay.closing at opacity: 1 so panel stays crisp (no double-fade!)
        overlayEl.classList.remove("open");
        overlayEl.classList.add("closing");
        overlayEl.setAttribute("aria-hidden", "true");
        phoneEl.classList.remove("folder-open");
        phoneEl.classList.add("folder-closing");
        panelEl.classList.add("morphing");

        activePanelAnim = panelEl.animate([openFrame, closedFrame], {
            duration: dur,
            easing: MORPH_EASE,
            fill: "forwards",
        });
        activeTitleAnim = titleWrapEl.animate(
            [
                { opacity: 1, transform: "translateY(0)" },
                { opacity: 0, transform: "translateY(12px)" },
            ],
            { duration: Math.round(dur * 0.36), easing: MORPH_EASE, fill: "forwards" }
        );
        gridEl.querySelectorAll(".os-folder-item-name").forEach((nm) => {
            activeLabelAnims.push(
                nm.animate([{ opacity: 1 }, { opacity: 0 }], {
                    duration: Math.round(dur * 0.32),
                    easing: MORPH_EASE,
                    fill: "forwards",
                })
            );
        });

        let cleaned = false;
        const finishClose = () => {
            if (cleaned || activeFolderId) return;
            cleaned = true;
            // Instant seamless handoff right when the morph lands on the real folder!
            document.querySelectorAll(".os-folder.is-opened").forEach((el) => {
                el.classList.add("no-fade");
                el.classList.remove("is-opened");
                el.style.pointerEvents = "";
                el.offsetHeight;
                requestAnimationFrame(() => el.classList.remove("no-fade"));
            });
            // Hide overlay BEFORE cancelling panel WAAPI so panel can never flash at center!
            overlayEl.classList.remove("closing");
            phoneEl.classList.remove("folder-closing");
            overlayEl.offsetHeight;
            cancelInFlightFolderAnims();
            resetPanelInlineStyles();
        };

        activePanelAnim.onfinish = finishClose;
        closeCleanupTimer = setTimeout(finishClose, dur + 400);
    }

    let mergeRingEl = null;
    let mergeTargetEl = null;

    function isOneByOneIcon(ic) {
        const gr = getParsedGridRect(ic);
        if (!gr) return true;
        return gr.r2 - gr.r1 === 1 && gr.c2 - gr.c1 === 1;
    }

    function getUnscaledIconRect(ic) {
        if (ic.classList.contains("os-folder-merge-target")) {
            const prevT = ic.style.transition;
            const prevTf = ic.style.transform;
            ic.style.transition = "none";
            ic.style.transform = "none";
            const r = ic.getBoundingClientRect();
            ic.style.transform = prevTf;
            ic.style.transition = prevT;
            return r;
        }
        return ic.getBoundingClientRect();
    }

    function findMergeTarget(draggedIcon, dropX, dropY) {
        if (!draggedIcon || !draggedIcon.dataset || !draggedIcon.dataset.app) return null;
        const appId = draggedIcon.dataset.app;
        if (appId.startsWith("app_none")) return null;
        if (!isOneByOneIcon(draggedIcon)) return null;

        // 1) Existing folder hit-test (generous +6px rim)
        for (const fEl of document.querySelectorAll(".os-folder")) {
            const r = getUnscaledIconRect(fEl);
            if (!r.width || !r.height) continue;
            if (dropX >= r.left - 6 && dropX <= r.right + 6 && dropY >= r.top - 6 && dropY <= r.bottom + 6) {
                const f = folders.find((x) => x.id === fEl.dataset.folderId);
                if (f && !f.apps.includes(appId)) {
                    return { type: "folder", folder: f, el: fEl };
                }
            }
        }

        // 2) Visible 1x1 app icon hit-test (full unscaled icon box + 6px rim so aiming NEVER slips!)
        for (const ic of document.querySelectorAll(".appScreen .iconApp[data-app]")) {
            if (ic === draggedIcon || ic.dataset.inFolder === "1") continue;
            const otherId = ic.dataset.app;
            if (!otherId || otherId.startsWith("app_none") || otherId === appId) continue;
            if (!isOneByOneIcon(ic)) continue;
            const r = getUnscaledIconRect(ic);
            if (!r.width || !r.height) continue;
            if (dropX >= r.left - 6 && dropX <= r.right + 6 && dropY >= r.top - 6 && dropY <= r.bottom + 6) {
                return { type: "icon", appId: otherId, el: ic };
            }
        }
        return null;
    }

    function clearMergeHighlight() {
        if (mergeTargetEl) {
            mergeTargetEl.classList.remove("os-folder-merge-target");
            mergeTargetEl = null;
        }
        if (mergeRingEl) {
            mergeRingEl.remove();
            mergeRingEl = null;
        }
    }

    function updateMergeHighlight(draggedIcon, dropX, dropY) {
        const hit = findMergeTarget(draggedIcon, dropX, dropY);
        if (!hit) {
            clearMergeHighlight();
            return null;
        }
        if (mergeTargetEl !== hit.el) {
            clearMergeHighlight();
            mergeTargetEl = hit.el;
            hit.el.classList.add("os-folder-merge-target");
            if (hit.type === "icon") {
                const phoneEl = document.getElementById("phone");
                if (phoneEl) {
                    const pr = phoneEl.getBoundingClientRect();
                    const scaleX = pr.width / (phoneEl.offsetWidth || 280) || 1;
                    const scaleY = pr.height / (phoneEl.offsetHeight || 617) || 1;
                    const r = getUnscaledIconRect(hit.el);
                    const pad = 7;
                    mergeRingEl = document.createElement("div");
                    mergeRingEl.className = "os-folder-merge-ring";
                    mergeRingEl.style.left = `${((r.left - pr.left) / scaleX - pad).toFixed(1)}px`;
                    mergeRingEl.style.top = `${((r.top - pr.top) / scaleY - pad).toFixed(1)}px`;
                    mergeRingEl.style.width = `${(r.width / scaleX + pad * 2).toFixed(1)}px`;
                    mergeRingEl.style.height = `${(r.height / scaleY + pad * 2).toFixed(1)}px`;
                    phoneEl.appendChild(mergeRingEl);
                }
            }
        }
        return hit;
    }

    function createFolderFromApps(appIdA, appIdB) {
        const iconB = document.querySelector(`.iconApp[data-app="${appIdB}"]`);
        const gr = iconB ? getParsedGridRect(iconB) : null;
        const newFolder = {
            id: "folder_" + Date.now(),
            name: I18N[getLang()].defaultName,
            size: "1x1",
            tint: "glass",
            screenId: iconB && iconB.parentElement ? iconB.parentElement.id : "appScreen1",
            row: gr ? gr.r1 : 1,
            col: gr ? gr.c1 : 1,
            apps: [appIdB, appIdA],
        };
        folders.push(newFolder);
        saveFolders();
        renderHomeFolders();
        const fEl = document.querySelector(`.os-folder[data-folder-id="${newFolder.id}"]`);
        if (fEl) {
            fEl.animate(
                [{ transform: "scale(0.76)" }, { transform: "scale(1.08)" }, { transform: "scale(1)" }],
                { duration: 260, easing: MORPH_EASE }
            );
        }
        return newFolder;
    }

    function tryDropOnTarget(draggedIcon, dropX, dropY) {
        const hit = findMergeTarget(draggedIcon, dropX, dropY);
        clearMergeHighlight();
        if (!hit) return false;

        const appId = draggedIcon.dataset.app;
        if (hit.type === "folder") {
            if (!hit.folder.apps.includes(appId)) {
                hit.folder.apps.push(appId);
                saveFolders();
                renderHomeFolders();
                const fEl = document.querySelector(`.os-folder[data-folder-id="${hit.folder.id}"]`);
                if (fEl) {
                    fEl.animate(
                        [{ transform: "scale(1.08)" }, { transform: "scale(0.95)" }, { transform: "scale(1)" }],
                        { duration: 240, easing: MORPH_EASE }
                    );
                }
            }
            return true;
        }
        if (hit.type === "icon") {
            createFolderFromApps(appId, hit.appId);
            return true;
        }
        return false;
    }

    function init() {
        loadFolders();
        buildUI();
        renderHomeFolders();
    }

    window.osFolders = {
        open: openFolder,
        close: closeFolder,
        openMenu: openCtxMenu,
        closeMenu: closeCtxMenu,
        create: createFolderFromApps,
        tryDropOnTarget,
        findMergeTarget,
        updateMergeHighlight,
        clearMergeHighlight,
        refresh: renderHomeFolders,
        list: () => folders,
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        setTimeout(init, 60);
    }
})();
