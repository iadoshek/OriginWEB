/* =====================================================================
   OriginOS-style App Drawer (лента приложений)
   - Real-time 1:1 finger-tracking swipe UP to open & swipe DOWN to close
   - Real OriginOS fly-out launch animation from the tapped drawer icon
   - Edge-to-edge filled icons synced with current icon pack (--icon-bg-size: 120%)
   - Live search, A-Z / Z-A sort toggle, Settings gear, Alphabet rail
   ===================================================================== */
(function () {
    if (window.__appDrawerInitialized) return;
    window.__appDrawerInitialized = true;

    const DRAWER_I18N = {
        en: { tab: "Apps", search: "Search local apps…", rec: "Recommended", all: "All apps", empty: "No apps found" },
        ru: { tab: "Приложения", search: "Поиск локальных приложений…", rec: "Рекомендуемые", all: "Все приложения", empty: "Приложения не найдены" },
        zh: { tab: "应用", search: "搜索本地应用…", rec: "推荐", all: "全部应用", empty: "未找到应用" },
        es: { tab: "Aplicaciones", search: "Buscar aplicaciones…", rec: "Recomendadas", all: "Todas las aplicaciones", empty: "Sin resultados" },
        fr: { tab: "Applications", search: "Rechercher des applications…", rec: "Recommandées", all: "Toutes les applications", empty: "Aucune application" },
        de: { tab: "Apps", search: "Lokale Apps suchen…", rec: "Empfohlen", all: "Alle Apps", empty: "Keine Apps gefunden" },
        ja: { tab: "アプリ", search: "ローカルアプリを検索…", rec: "おすすめ", all: "すべてのアプリ", empty: "見つかりません" },
        ko: { tab: "앱", search: "로컬 앱 검색…", rec: "추천", all: "모든 앱", empty: "앱 없음" },
        pt: { tab: "Aplicativos", search: "Pesquisar aplicativos…", rec: "Recomendados", all: "Todos os aplicativos", empty: "Nenhum aplicativo" },
        ar: { tab: "التطبيقات", search: "البحث عن التطبيقات…", rec: "الموصى بها", all: "كل التطبيقات", empty: "لا توجد تطبيقات" },
    };

    const RU_RAIL = ["#", "А", "Б", "В", "Г", "Д", "Е", "Ж", "З", "И", "Й", "К", "Л", "М", "Н", "О", "П", "Р", "С", "Т", "У", "Ф", "Х", "Ц", "Ч", "Ш", "Щ", "Э", "Ю", "Я"];
    const EN_RAIL = ["#", "A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "O", "P", "Q", "R", "S", "T", "U", "V", "W", "X", "Y", "Z"];

    let drawerEl = null;
    let scrollEl = null;
    let searchInput = null;
    let clearBtn = null;
    let sortBtn = null;
    let recSection = null;
    let recGrid = null;
    let allGrid = null;
    let railEl = null;
    let toastEl = null;
    let sortAsc = true;
    let isOpen = false;
    let closeTimer = 0;
    let toastTimer = 0;

    function getLang() {
        const l = (localStorage.getItem("appLang") || "ru").toLowerCase();
        return DRAWER_I18N[l] ? l : "en";
    }

    function applyDrawerLabels() {
        if (!drawerEl) return;
        const t = DRAWER_I18N[getLang()];
        const tabEl = drawerEl.querySelector(".ad-tab");
        if (tabEl) tabEl.textContent = t.tab;
        if (searchInput) searchInput.placeholder = t.search;
        const recT = drawerEl.querySelector('[data-ad-label="rec"]');
        const allT = drawerEl.querySelector('[data-ad-label="all"]');
        if (recT) recT.textContent = t.rec;
        if (allT) allT.textContent = t.all;
        renderRail();
    }

    function clearDragInlineStyles() {
        const phoneEl = document.getElementById("phone");
        const wpEl = document.getElementById("wallpaperHome");
        const homeEl = document.getElementById("allAppIconScreen");
        if (dragRaf) {
            cancelAnimationFrame(dragRaf);
            dragRaf = 0;
        }
        if (drawerEl) {
            drawerEl.classList.remove("dragging");
            drawerEl.style.transform = "";
            drawerEl.style.opacity = "";
        }
        if (phoneEl) phoneEl.classList.remove("drawer-dragging");
        if (wpEl) {
            wpEl.style.filter = "";
            wpEl.style.transform = "";
        }
        if (homeEl) {
            homeEl.style.opacity = "";
            homeEl.style.transform = "";
        }
    }

    let dragRaf = 0;
    let pendingProgress = 0;
    function applyDragProgress(pRaw) {
        pendingProgress = Math.max(0, Math.min(1, pRaw));
        if (dragRaf) return;
        dragRaf = requestAnimationFrame(() => {
            dragRaf = 0;
            const p = pendingProgress;
            const wpEl = document.getElementById("wallpaperHome");
            const homeEl = document.getElementById("allAppIconScreen");
            // Pure GPU-composited transform + opacity during active drag (locked 60-120 FPS, zero blur shader thrash!)
            if (drawerEl) {
                drawerEl.style.transform = `translate3d(0, ${(1 - p) * 100}%, 0)`;
                drawerEl.style.opacity = `${Math.min(1, p * 1.35)}`;
            }
            if (wpEl) {
                wpEl.style.transform = p > 0.005 ? `scale(${(1 + p * 0.04).toFixed(4)}) translateZ(0)` : "";
            }
            if (homeEl && !homeEl.classList.contains("open")) {
                homeEl.style.opacity = p > 0.005 ? `${(1 - p * 0.32).toFixed(3)}` : "";
                homeEl.style.transform = p > 0.005 ? `scale(${(1 - p * 0.05).toFixed(4)}) translateZ(0)` : "";
            }
        });
    }

    function collectApps() {
        const seen = new Set();
        const apps = [];
        document.querySelectorAll(".iconApp[data-app]").forEach((icon) => {
            const id = icon.dataset.app;
            if (!id || seen.has(id)) return;
            if (id.startsWith("app_none")) return;
            const labelEl = icon.querySelector("label");
            const name = (labelEl ? labelEl.textContent : "").trim();
            if (!name) return;
            seen.add(id);

            let bg = icon.style.backgroundImage || "";
            if (!bg || bg === "none") {
                const cs = getComputedStyle(icon);
                bg = cs.backgroundImage || "";
            }
            apps.push({ id, name, bg, el: icon });
        });
        return apps;
    }

    function makeItem(app) {
        const item = document.createElement("div");
        item.className = "ad-item";
        item.dataset.appId = app.id;
        item.dataset.firstChar = (app.name.trim()[0] || "#").toUpperCase();

        const ic = document.createElement("div");
        ic.className = "ad-item-icon";
        if (app.bg && app.bg !== "none") {
            ic.style.backgroundImage = app.bg;
        }

        const nm = document.createElement("div");
        nm.className = "ad-item-name";
        nm.textContent = app.name;

        item.appendChild(ic);
        item.appendChild(nm);

        item.addEventListener("click", (e) => {
            e.stopPropagation();
            launchAppFromRect(app, ic.getBoundingClientRect());
        });
        return item;
    }

    // Launches the real app with a guaranteed 120 FPS WAAPI fly-out animation straight from the tapped drawer icon!
    function launchAppFromRect(app, iconRect) {
        const phoneEl = document.getElementById("phone");
        const nextApp = document.getElementById(app.id);
        const homeIcon = app.el || document.querySelector(`.iconApp[data-app="${app.id}"]`);

        if (!phoneEl || !nextApp || !homeIcon || !iconRect || !iconRect.width) {
            closeAppDrawer();
            if (typeof openAppByID === "function") openAppByID(app.id);
            return;
        }

        const phoneRect = phoneEl.getBoundingClientRect();
        const phoneW = phoneEl.offsetWidth || phoneRect.width || 280;
        const phoneH = phoneEl.offsetHeight || phoneRect.height || 617;
        const scaleX = phoneRect.width / phoneW || 1;
        const scaleY = phoneRect.height / phoneH || 1;
        const startLeft = (iconRect.left - phoneRect.left) / scaleX;
        const startTop = (iconRect.top - phoneRect.top) / scaleY;
        const sx = Math.max(0.08, iconRect.width / (phoneRect.width || 1));
        const sy = Math.max(0.06, iconRect.height / (phoneRect.height || 1));
        const speedMult = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bg-speedAnimation")) || 1;
        const durMs = Math.round(440 * speedMult);
        const iconRad = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bg-borderRadiusIcon")) || 17) * 0.85;
        const startRadius = Math.round(iconRad / Math.max(sx, 0.08));
        const endRadius = getComputedStyle(document.documentElement).getPropertyValue("--bg-borderRadiusPhone").trim() || "38px";

        // Trigger the real app open logic (sets classes, display, currentOpeningEl, runOpenScript)
        if (typeof openApp === "function") {
            openApp(homeIcon);
        } else if (typeof openAppByID === "function") {
            openAppByID(app.id);
        }

        // Temporarily reparent nextApp directly into #phone for exact 1:1 coordinate flight
        // (zero interference from #allAppIconScreen's scale(0.86), scale(0.95), or opacity!)
        const origParent = nextApp.parentNode;
        const placeholder = document.createComment("ad-launch-slot");
        let reparented = false;
        if (origParent && origParent !== phoneEl) {
            origParent.insertBefore(placeholder, nextApp);
            phoneEl.appendChild(nextApp);
            reparented = true;
        }

        nextApp.classList.add("ad-launching");
        nextApp.style.transition = "none";
        nextApp.style.position = "absolute";
        nextApp.style.margin = "0";
        nextApp.style.inset = "auto";
        nextApp.style.transformOrigin = "top left";
        nextApp.style.scale = "1";
        nextApp.style.translate = "none";
        nextApp.style.rotate = "none";
        nextApp.style.left = "0px";
        nextApp.style.top = "0px";
        nextApp.style.right = "auto";
        nextApp.style.bottom = "auto";
        nextApp.style.width = `${phoneW}px`;
        nextApp.style.height = `${phoneH}px`;
        nextApp.style.display = "flex";
        nextApp.style.opacity = "1";

        const anim = nextApp.animate(
            [
                {
                    transform: `translate3d(${startLeft.toFixed(1)}px, ${startTop.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
                    borderRadius: `${startRadius}px`,
                    opacity: 0.94,
                },
                {
                    transform: "translate3d(0px, 0px, 0px) scale(1, 1)",
                    borderRadius: endRadius,
                    opacity: 1,
                },
            ],
            {
                duration: durMs,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                fill: "forwards",
            }
        );

        // Smoothly close drawer underneath as the app expands
        closeAppDrawer();

        let cleaned = false;
        const cleanup = () => {
            if (cleaned) return;
            cleaned = true;
            nextApp.style.transition = "none";
            if (reparented && placeholder.parentNode) {
                placeholder.parentNode.insertBefore(nextApp, placeholder);
                placeholder.parentNode.removeChild(placeholder);
            }
            nextApp.classList.remove("ad-launching");
            nextApp.style.position = "";
            nextApp.style.margin = "";
            nextApp.style.inset = "";
            nextApp.style.transformOrigin = "";
            nextApp.style.scale = "";
            nextApp.style.translate = "";
            nextApp.style.rotate = "";
            nextApp.style.left = "";
            nextApp.style.top = "";
            nextApp.style.right = "";
            nextApp.style.bottom = "";
            nextApp.style.width = "";
            nextApp.style.height = "";
            nextApp.style.display = "";
            nextApp.style.opacity = "";
            try { anim.cancel(); } catch (_) {}
            nextApp.offsetHeight;
            nextApp.style.transition = "";
        };
        anim.onfinish = cleanup;
        setTimeout(cleanup, durMs + 120);
    }

    function renderApps() {
        if (!recGrid || !allGrid) return;
        const t = DRAWER_I18N[getLang()];
        const query = (searchInput ? searchInput.value : "").trim().toLowerCase();
        if (clearBtn) clearBtn.classList.toggle("visible", query.length > 0);

        const apps = collectApps();

        recGrid.innerHTML = "";
        if (!query) {
            recSection.style.display = "";
            recGrid.style.display = "";
            apps.slice(0, 8).forEach((app) => recGrid.appendChild(makeItem(app)));
        } else {
            recSection.style.display = "none";
            recGrid.style.display = "none";
        }

        let list = apps.filter((a) => !query || a.name.toLowerCase().includes(query));
        list.sort((a, b) => {
            const cmp = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
            return sortAsc ? cmp : -cmp;
        });

        allGrid.innerHTML = "";
        if (list.length === 0) {
            allGrid.style.display = "block";
            const empty = document.createElement("div");
            empty.className = "ad-empty";
            empty.textContent = t.empty;
            allGrid.appendChild(empty);
        } else {
            allGrid.style.display = "";
            list.forEach((app) => allGrid.appendChild(makeItem(app)));
        }
    }

    function renderRail() {
        if (!railEl) return;
        const letters = getLang() === "ru" ? RU_RAIL : EN_RAIL;
        railEl.innerHTML = "";
        letters.forEach((ch) => {
            const span = document.createElement("span");
            span.className = "ad-rail-letter";
            span.textContent = ch;
            span.dataset.ch = ch;
            railEl.appendChild(span);
        });
    }

    function jumpToLetter(ch) {
        if (!allGrid || !scrollEl) return;
        if (toastEl) {
            toastEl.textContent = ch;
            toastEl.classList.add("show");
            if (toastTimer) clearTimeout(toastTimer);
            toastTimer = setTimeout(() => toastEl.classList.remove("show"), 550);
        }
        railEl.querySelectorAll(".ad-rail-letter").forEach((el) => {
            el.classList.toggle("active", el.dataset.ch === ch);
        });
        if (ch === "#") {
            scrollEl.scrollTo({ top: 0, behavior: "smooth" });
            return;
        }
        const items = Array.from(allGrid.querySelectorAll(".ad-item"));
        const target = items.find((el) => (el.dataset.firstChar || "") >= ch);
        if (target) {
            scrollEl.scrollTo({ top: Math.max(0, target.offsetTop - 48), behavior: "smooth" });
        }
    }

    function buildDrawer() {
        const phoneEl = document.getElementById("phone");
        if (!phoneEl) return;

        drawerEl = document.createElement("div");
        drawerEl.id = "appDrawer";
        drawerEl.setAttribute("aria-hidden", "true");
        drawerEl.innerHTML = `
            <div class="ad-header">
                <div class="ad-tab">Приложения</div>
                <div class="ad-actions">
                    <button type="button" class="ad-icon-btn" id="adSortBtn" title="Sort A-Z">
                        <svg viewBox="0 0 24 24"><path d="M9.5 4h2v12.17l2.59-2.58L15.5 15l-5 5-5-5 1.41-1.41L9.5 16.17V4zm5 2h6v2h-3.6l3.6 4.4V14h-6v-2h3.6L14.5 7.6V6z"/></svg>
                    </button>
                    <button type="button" class="ad-icon-btn" id="adSettingsBtn" title="Settings">
                        <svg viewBox="0 0 24 24"><path d="M19.14 12.94a7.49 7.49 0 0 0 .05-.94 7.49 7.49 0 0 0-.05-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96a7.04 7.04 0 0 0-1.62-.94l-.36-2.54a.49.49 0 0 0-.48-.41h-3.84a.49.49 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.49.49 0 0 0 .12.64l2.03 1.58c-.03.31-.05.63-.05.94s.02.63.05.94L2.83 14.52a.5.5 0 0 0-.12.64l1.92 3.32c.13.22.39.31.6.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .6-.22l1.92-3.32a.49.49 0 0 0-.12-.64l-2.03-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/></svg>
                    </button>
                </div>
            </div>
            <div class="ad-search-wrap">
                <div class="ad-search-box">
                    <svg viewBox="0 0 24 24"><path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/></svg>
                    <input type="text" class="ad-search-input" id="adSearchInput" autocomplete="off" spellcheck="false" />
                    <button type="button" class="ad-search-clear" id="adSearchClear">×</button>
                </div>
            </div>
            <div class="ad-scroll" id="adScroll">
                <div class="ad-section-title" data-ad-label="rec">Рекомендуемые</div>
                <div class="ad-grid" id="adRecGrid"></div>
                <div class="ad-section-title" data-ad-label="all">Все приложения</div>
                <div class="ad-grid" id="adAllGrid"></div>
            </div>
            <div class="ad-rail" id="adRail"></div>
            <div class="ad-letter-toast" id="adLetterToast"></div>
        `;
        phoneEl.appendChild(drawerEl);

        scrollEl = drawerEl.querySelector("#adScroll");
        searchInput = drawerEl.querySelector("#adSearchInput");
        clearBtn = drawerEl.querySelector("#adSearchClear");
        sortBtn = drawerEl.querySelector("#adSortBtn");
        recSection = drawerEl.querySelector('[data-ad-label="rec"]');
        recGrid = drawerEl.querySelector("#adRecGrid");
        allGrid = drawerEl.querySelector("#adAllGrid");
        railEl = drawerEl.querySelector("#adRail");
        toastEl = drawerEl.querySelector("#adLetterToast");

        searchInput.addEventListener("input", renderApps);
        clearBtn.addEventListener("click", () => {
            searchInput.value = "";
            renderApps();
            searchInput.focus();
        });
        sortBtn.addEventListener("click", () => {
            sortAsc = !sortAsc;
            sortBtn.classList.toggle("desc", !sortAsc);
            renderApps();
        });
        const settingsBtn = drawerEl.querySelector("#adSettingsBtn");
        settingsBtn.addEventListener("click", () => {
            const el = document.querySelector('.iconApp[data-app="app_settings"]');
            launchAppFromRect({ id: "app_settings", el }, settingsBtn.getBoundingClientRect());
        });

        // Alphabet rail click + drag
        let railDragging = false;
        const pickFromEvent = (e) => {
            const target = document.elementFromPoint(e.clientX, e.clientY);
            if (target && target.classList.contains("ad-rail-letter")) {
                jumpToLetter(target.dataset.ch);
            }
        };
        railEl.addEventListener("pointerdown", (e) => {
            railDragging = true;
            railEl.setPointerCapture?.(e.pointerId);
            pickFromEvent(e);
            e.stopPropagation();
        });
        railEl.addEventListener("pointermove", (e) => {
            if (!railDragging) return;
            pickFromEvent(e);
            e.stopPropagation();
        });
        const stopRail = () => {
            railDragging = false;
            setTimeout(() => {
                railEl.querySelectorAll(".ad-rail-letter").forEach((el) => el.classList.remove("active"));
            }, 350);
        };
        railEl.addEventListener("pointerup", stopRail);
        railEl.addEventListener("pointercancel", stopRail);

        // =================================================================
        // Real-time 1:1 finger-tracking swipe DOWN to close
        // =================================================================
        let closeDrag = null;
        drawerEl.addEventListener("pointerdown", (e) => {
            if (!isOpen) return;
            if (e.target.closest(".ad-rail, input, button")) return;
            if (scrollEl.scrollTop > 2) return;
            closeDrag = {
                id: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                lastY: e.clientY,
                lastT: performance.now(),
                vy: 0,
                locked: false,
                progress: 1,
            };
        });
        window.addEventListener("pointermove", (e) => {
            if (!closeDrag || e.pointerId !== closeDrag.id) return;
            const dy = e.clientY - closeDrag.startY;
            const dx = e.clientX - closeDrag.startX;
            const now = performance.now();
            const dt = Math.max(1, now - closeDrag.lastT);
            closeDrag.vy = (e.clientY - closeDrag.lastY) / dt;
            closeDrag.lastY = e.clientY;
            closeDrag.lastT = now;

            if (!closeDrag.locked) {
                if (dy > 8 && Math.abs(dy) > Math.abs(dx) * 1.15) {
                    closeDrag.locked = true;
                    drawerEl.classList.add("dragging");
                    phoneEl.classList.add("drawer-dragging");
                } else if (dy < -10 || Math.abs(dx) > 16) {
                    closeDrag = null;
                    return;
                } else {
                    return;
                }
            }

            const h = phoneEl.getBoundingClientRect().height || 617;
            const p = Math.max(0, Math.min(1, 1 - dy / h));
            closeDrag.progress = p;
            applyDragProgress(p);
        });
        const endCloseDrag = (e) => {
            if (!closeDrag || (e && e.pointerId !== closeDrag.id)) return;
            const d = closeDrag;
            closeDrag = null;
            if (!d.locked) return;
            clearDragInlineStyles();
            if (d.progress <= 0.78 || d.vy >= 0.45) {
                closeAppDrawer();
            } else {
                // Spring back open
                phoneEl.classList.add("drawer-open");
                drawerEl.classList.add("open");
            }
        };
        window.addEventListener("pointerup", endCloseDrag);
        window.addEventListener("pointercancel", endCloseDrag);

        // Close on Escape
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && isOpen) closeAppDrawer();
        });

        // =================================================================
        // Real-time 1:1 finger-tracking swipe UP on home screen to open
        // Supports BOTH Pointer Events & native Touch Events (bulletproof on Android WebView!)
        // =================================================================
        const home = document.getElementById("allAppIconScreen");
        if (home) {
            let openDrag = null;
            const canStartOpen = (target) => {
                if (isOpen) return false;
                if (home.classList.contains("scaleForEdit") || home.classList.contains("open")) return false;
                if (document.querySelector(".app.open, .sys.controlCenter.open")) return false;
                if (phoneEl && (phoneEl.classList.contains("folder-open") || phoneEl.classList.contains("folder-ctx-open"))) return false;
                if (typeof dragTarget !== "undefined" && dragTarget) return false;
                if (target && target.closest && target.closest(".editorHomeScreen, .menuSettings, .menuGrid, #statusBar, .sys.controlCenter, #appDrawer, .os-folder, #osFolderOverlay, #osFolderCtxOverlay")) return false;
                const lockEl = document.getElementById("lockScreen");
                if (lockEl && getComputedStyle(lockEl).display !== "none" && lockEl.classList.contains("open")) return false;
                return true;
            };
            const beginOpenDrag = (id, x, y) => {
                openDrag = {
                    id,
                    startX: x,
                    startY: y,
                    lastY: y,
                    lastT: performance.now(),
                    vy: 0,
                    locked: false,
                    progress: 0,
                };
            };
            const moveOpenDrag = (id, x, y, cancelableEvent) => {
                if (!openDrag || id !== openDrag.id) return;
                const dy = y - openDrag.startY;
                const dx = x - openDrag.startX;
                const now = performance.now();
                const dt = Math.max(1, now - openDrag.lastT);
                openDrag.vy = (y - openDrag.lastY) / dt;
                openDrag.lastY = y;
                openDrag.lastT = now;

                if (!openDrag.locked) {
                    if (dy < -8 && Math.abs(dy) > Math.abs(dx) * 1.05) {
                        if (typeof dragTarget !== "undefined" && dragTarget) {
                            openDrag = null;
                            return;
                        }
                        if (typeof holdTimer !== "undefined" && holdTimer) {
                            clearTimeout(holdTimer);
                            holdTimer = null;
                        }
                        openDrag.locked = true;
                        applyDrawerLabels();
                        renderApps();
                        if (scrollEl) scrollEl.scrollTop = 0;
                        drawerEl.classList.add("dragging");
                        phoneEl.classList.add("drawer-dragging");
                    } else if (Math.abs(dx) > 18 || dy > 16) {
                        openDrag = null;
                        return;
                    } else {
                        return;
                    }
                }

                if (cancelableEvent && cancelableEvent.cancelable) cancelableEvent.preventDefault();
                const h = phoneEl.getBoundingClientRect().height || 617;
                const p = Math.max(0, Math.min(1, -dy / (h * 0.72)));
                openDrag.progress = p;
                applyDragProgress(p);
            };
            const finishOpenDrag = (id, isCancel = false) => {
                if (!openDrag || (id !== null && id !== openDrag.id)) return;
                const d = openDrag;
                openDrag = null;
                if (!d.locked) return;
                clearDragInlineStyles();
                const threshold = isCancel ? 0.12 : 0.22;
                if (d.progress >= threshold || d.vy <= -0.4) {
                    openAppDrawer(true);
                } else {
                    phoneEl.classList.remove("drawer-open");
                    drawerEl.classList.remove("open");
                }
            };

            // Pointer Events (desktop + modern touch)
            home.addEventListener("pointerdown", (e) => {
                if (e.pointerType === "mouse" && e.button !== 0) return;
                if (!canStartOpen(e.target)) return;
                beginOpenDrag(`p:${e.pointerId}`, e.clientX, e.clientY);
            });
            window.addEventListener("pointermove", (e) => {
                moveOpenDrag(`p:${e.pointerId}`, e.clientX, e.clientY, e);
            });
            window.addEventListener("pointerup", (e) => finishOpenDrag(`p:${e.pointerId}`, false));
            window.addEventListener("pointercancel", (e) => finishOpenDrag(`p:${e.pointerId}`, true));

            // Native Touch fallback (Android WebView where pointercancel can fire early)
            home.addEventListener("touchstart", (e) => {
                if (openDrag || e.touches.length !== 1) return;
                if (!canStartOpen(e.target)) return;
                const t = e.touches[0];
                beginOpenDrag(`t:${t.identifier}`, t.clientX, t.clientY);
            }, { passive: true });
            home.addEventListener("touchmove", (e) => {
                if (!openDrag || !openDrag.id.startsWith("t:") || e.touches.length !== 1) return;
                const t = e.touches[0];
                moveOpenDrag(`t:${t.identifier}`, t.clientX, t.clientY, e);
            }, { passive: false });
            home.addEventListener("touchend", (e) => {
                if (!openDrag || !openDrag.id.startsWith("t:")) return;
                finishOpenDrag(openDrag.id, false);
            }, { passive: true });
            home.addEventListener("touchcancel", () => {
                if (!openDrag || !openDrag.id.startsWith("t:")) return;
                finishOpenDrag(openDrag.id, true);
            }, { passive: true });
        }

        // Tap bottom nav pill to close drawer
        const navEl = document.getElementById("nav");
        if (navEl) {
            navEl.addEventListener("pointerdown", () => {
                if (isOpen) closeAppDrawer();
            });
        }

        applyDrawerLabels();
        renderApps();
    }

    function openAppDrawer(skipRefresh = false) {
        if (!drawerEl || isOpen) return;
        const phoneEl = document.getElementById("phone");
        if (closeTimer) {
            clearTimeout(closeTimer);
            closeTimer = 0;
        }
        isOpen = true;
        if (!skipRefresh) {
            applyDrawerLabels();
            renderApps();
            if (scrollEl) scrollEl.scrollTop = 0;
        }
        if (phoneEl) {
            phoneEl.classList.remove("drawer-closing");
            phoneEl.classList.add("drawer-open");
        }
        drawerEl.classList.add("open");
        drawerEl.setAttribute("aria-hidden", "false");
    }

    function closeAppDrawer() {
        if (!drawerEl || !isOpen) return;
        const phoneEl = document.getElementById("phone");
        isOpen = false;
        clearDragInlineStyles();
        if (searchInput) searchInput.blur();
        drawerEl.classList.remove("open");
        drawerEl.setAttribute("aria-hidden", "true");
        if (phoneEl) {
            phoneEl.classList.remove("drawer-open");
            phoneEl.classList.add("drawer-closing");
            closeTimer = setTimeout(() => {
                phoneEl.classList.remove("drawer-closing");
                closeTimer = 0;
            }, 340);
        }
    }

    window.openAppDrawer = openAppDrawer;
    window.closeAppDrawer = closeAppDrawer;
    window.refreshAppDrawer = () => {
        applyDrawerLabels();
        renderApps();
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", buildDrawer, { once: true });
    } else {
        buildDrawer();
    }
})();
