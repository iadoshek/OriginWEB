/* =====================================================================
   Real OriginOS 5/6 Recent Apps (overlapping 3D card stack)
   - Horizontal swipe flips through stacked deck fanning to the LEFT
   - Swipe UP on front/any card to close/remove that app
   - Pull DOWN on card (or tap ▾ chevron) to lock/unlock (🔒)
   - Clear All (×) skips locked apps, just like real OriginOS!
   - Swipe-up & hold on #nav (gestures) OR tap 3 lines ≡ (button nav)
   ===================================================================== */
(function () {
    "use strict";
    if (window.__recentsInitialized) return;
    window.__recentsInitialized = true;

    const MAX_RECENTS = 12;
    const CARD_W = 192;
    const CARD_H = 416;
    const LOCK_KEY = "originweb_recents_locked_v1";

    const I18N = {
        ru: {
            empty: "Нет недавних приложений",
            clear: "Очистить всё",
            lock: "Закрепить",
            unlock: "Открепить",
            close: "Закрыть",
        },
        en: {
            empty: "No recent apps",
            clear: "Clear all",
            lock: "Lock",
            unlock: "Unlock",
            close: "Close",
        },
        vi: {
            empty: "Không có ứng dụng gần đây",
            clear: "Xóa tất cả",
            lock: "Khóa",
            unlock: "Mở khóa",
            close: "Đóng",
        },
    };

    const LOCK_SVG = '<svg viewBox="0 0 24 24"><path d="M18 8h-1V6c0-2.76-2.24-5-5-5S7 3.24 7 6v2H6c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V10c0-1.1-.9-2-2-2zm-6 9c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm3.1-9H8.9V6c0-1.71 1.39-3.1 3.1-3.1 1.71 0 3.1 1.39 3.1 3.1v2z"/></svg>';
    const CHEVRON_SVG = '<svg class="rc-card-chevron" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5z"/></svg>';

    let overlayEl = null;
    let stageEl = null;
    let clearBtn = null;
    let isOpen = false;
    let isAnimating = false;
    let recentIds = [];
    let lockedSet = new Set();
    let cardEls = [];
    let activeIndex = 0; // floating index for smooth deck physics (0 = newest at front)
    let animRaf = 0;
    let openMenuEl = null;
    // Live REAL app node docked straight inside its Recents card (no duplicate fullscreen app behind!)
    let liveDocked = null; // { el, id, placeholder, icon }

    function returnLiveDockedToDom(keepOpen) {
        if (!liveDocked) return null;
        const { el, id, placeholder, icon } = liveDocked;
        liveDocked = null;

        el.style.transition = "none";
        el.classList.remove("rc-live-app");
        el.style.position = "";
        el.style.top = "";
        el.style.left = "";
        el.style.right = "";
        el.style.bottom = "";
        el.style.width = "";
        el.style.height = "";
        el.style.margin = "";
        el.style.scale = "";
        el.style.translate = "";
        el.style.rotate = "";
        el.style.transform = "";
        el.style.transformOrigin = "";
        el.style.borderRadius = "";
        el.style.opacity = "";
        el.style.display = "";
        el.style.zIndex = "";
        el.style.pointerEvents = "";

        if (placeholder && placeholder.parentNode) {
            placeholder.parentNode.insertBefore(el, placeholder);
            placeholder.parentNode.removeChild(placeholder);
        }

        const allAppEl = document.getElementById("allAppIconScreen");
        const wpHomeEl = document.getElementById("wallpaperHome");
        const appDisplay = el.querySelector(".appDisplay");

        if (keepOpen) {
            el.classList.add("open");
            if (allAppEl) allAppEl.classList.add("open");
            if (wpHomeEl) wpHomeEl.classList.add("open");
            if (appDisplay) appDisplay.style.display = "flex";
            el.style.pointerEvents = "auto";
            if (typeof currentOpeningElApp !== "undefined") currentOpeningElApp = el;
            if (typeof currentOpeningEl !== "undefined" && icon) currentOpeningEl = icon;
            if (icon) icon.classList.add("hidden");
            if (typeof scrollAppScreen !== "undefined" && scrollAppScreen) scrollAppScreen.style.pointerEvents = "none";
        } else {
            el.classList.remove("open");
            if (appDisplay) appDisplay.style.display = "";
            if (icon) {
                icon.classList.remove("hidden");
                icon.classList.remove("cameraBtn-icon-dissolve");
            }
            if (typeof timeOutClosingApp !== "undefined" && timeOutClosingApp[id]) {
                clearTimeout(timeOutClosingApp[id]);
                timeOutClosingApp[id] = null;
            }
            if (typeof currentOpeningElApp !== "undefined" && currentOpeningElApp === el) {
                currentOpeningElApp = null;
                if (typeof currentOpeningEl !== "undefined") currentOpeningEl = null;
            }
            if (allAppEl && !currentOpeningElApp) allAppEl.classList.remove("open");
            if (wpHomeEl && !currentOpeningElApp) wpHomeEl.classList.remove("open");
            if (typeof scrollAppScreen !== "undefined" && scrollAppScreen && !currentOpeningElApp) {
                scrollAppScreen.style.pointerEvents = "";
            }
        }
        el.offsetHeight;
        el.style.transition = "";
        return el;
    }

    try {
        const saved = JSON.parse(localStorage.getItem(LOCK_KEY) || "[]");
        if (Array.isArray(saved)) lockedSet = new Set(saved);
    } catch (_) {}

    function saveLocks() {
        try {
            localStorage.setItem(LOCK_KEY, JSON.stringify(Array.from(lockedSet)));
        } catch (_) {}
    }

    function getLang() {
        const l = (document.documentElement.lang || localStorage.getItem("lang") || "ru").toLowerCase();
        if (l.startsWith("ru")) return "ru";
        if (l.startsWith("vi")) return "vi";
        return "en";
    }

    function speedMult() {
        return parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--bg-speedAnimation")) || 1;
    }

    function getAppMeta(appId) {
        const icon = document.querySelector(`.iconApp[data-app="${appId}"]`);
        const labelEl = icon ? icon.querySelector("label") : null;
        const name = (labelEl ? labelEl.textContent : appId.replace(/^app_/, "")).trim();
        let bg = "";
        if (icon) {
            bg = icon.style.backgroundImage || "";
            if (!bg || bg === "none") bg = getComputedStyle(icon).backgroundImage || "";
        }
        return { id: appId, name, bg, icon };
    }

    function recordRecentApp(appId) {
        if (!appId || typeof appId !== "string") return;
        if (appId.startsWith("app_none")) return;
        if (!document.getElementById(appId)) return;
        recentIds = [appId, ...recentIds.filter((id) => id !== appId)].slice(0, MAX_RECENTS);
    }

    function closeAnyMenu() {
        if (openMenuEl) {
            openMenuEl.classList.remove("open");
            openMenuEl = null;
        }
    }

    // Core OriginOS overlapping deck formula with REAL-TIME lift-shift physics:
    // While lifting card `dragOverrideIdx` upward (dragDy < 0), every card behind it
    // (i > dragOverrideIdx) smoothly slides forward 1:1 into place in real time!
    function applyStackLayout(idxFloat, dragOverrideIdx = -1, dragDy = 0) {
        const n = cardEls.length;
        const liftShift = (dragOverrideIdx >= 0 && dragDy < 0)
            ? Math.min(1, -dragDy / 175)
            : 0;
        for (let i = 0; i < n; i++) {
            const card = cardEls[i];
            let offset = i - idxFloat;
            if (liftShift > 0 && i > dragOverrideIdx) {
                offset -= liftShift;
            }
            let x = 0;
            let sc = 1;
            let op = 1;
            let z = 100;
            let y = 0;

            if (offset >= 0) {
                // Behind & peeking to the LEFT like OriginOS card deck!
                const d = Math.min(offset, 3.2);
                x = -34 * (1 - Math.pow(0.58, d)) * 2.15;
                sc = Math.max(0.76, 1 - d * 0.085);
                op = offset <= 2.6 ? Math.max(0, 1 - Math.max(0, offset - 1.3) * 0.65) : 0;
                z = Math.round(100 - offset * 10);
            } else {
                // Sliding smoothly off to the RIGHT when paging forward/back
                const r = -offset;
                x = r * 248;
                sc = 1 + Math.min(0.04, r * 0.04);
                op = Math.max(0, 1 - Math.max(0, r - 0.55) * 1.4);
                z = Math.round(100 + Math.ceil(r * 10));
            }

            // Slight right offset so the peeking left deck is clearly visible (matches screenshot!)
            const effCount = n - liftShift;
            const baseBias = effCount > 1 && offset > -0.8 ? 8 * Math.min(1, effCount - 1) : 0;
            x += baseBias;

            if (i === dragOverrideIdx) {
                y = dragDy;
                z = 140; // lifted card always travels cleanly above the deck sliding beneath it
                if (dragDy < 0) {
                    const p = Math.min(1, -dragDy / 190);
                    sc *= 1 - p * 0.14;
                    op *= 1 - p * 0.78;
                } else {
                    const p = Math.min(1, dragDy / 120);
                    sc *= 1 - p * 0.05;
                }
            }

            card.style.zIndex = String(z);
            card.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${sc.toFixed(4)})`;
            card.style.opacity = op.toFixed(3);
            card.style.pointerEvents = offset > -0.6 && offset < 1.3 && op > 0.05 ? "auto" : "none";

            const head = card.querySelector(".rc-card-head");
            if (head) {
                // Only front card clearly displays title/chevron/lock; peeking cards hide text smoothly
                const headOp = offset < -0.4 ? 1 : Math.max(0, 1 - offset * 1.65);
                head.style.opacity = headOp.toFixed(3);
            }
        }
    }

    function animateStackTo(targetIdx, durationMs) {
        if (animRaf) cancelAnimationFrame(animRaf);
        const startIdx = activeIndex;
        const clampedTarget = Math.max(0, Math.min(Math.max(0, cardEls.length - 1), targetIdx));
        const dist = clampedTarget - startIdx;
        if (Math.abs(dist) < 0.002) {
            activeIndex = clampedTarget;
            applyStackLayout(activeIndex);
            return;
        }
        const dur = Math.max(120, durationMs || Math.round(300 * speedMult()));
        const t0 = performance.now();
        const step = (now) => {
            const p = Math.min(1, (now - t0) / dur);
            // Smooth cubic ease-out spring feel
            const e = 1 - Math.pow(1 - p, 3.2);
            activeIndex = startIdx + dist * e;
            applyStackLayout(activeIndex);
            if (p < 1) animRaf = requestAnimationFrame(step);
            else animRaf = 0;
        };
        animRaf = requestAnimationFrame(step);
    }

    function buildCardPreview(appEl, meta, cardW, cardH) {
        const phoneEl = document.getElementById("phone");
        const phoneW = (phoneEl && phoneEl.offsetWidth) || 280;
        const disp = appEl ? appEl.querySelector(".appDisplay") : null;

        if (disp && disp.children.length > 0) {
            const clone = disp.cloneNode(true);
            clone.removeAttribute("id");
            clone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
            clone.querySelectorAll("script").forEach((n) => n.remove());
            clone.classList.add("rc-card-snap");
            clone.style.display = "flex";
            clone.style.opacity = "1";
            clone.style.pointerEvents = "none";
            clone.style.boxSizing = "border-box";
            const scale = cardW / phoneW;
            clone.style.width = `${phoneW}px`;
            clone.style.height = `${Math.round(cardH / scale)}px`;
            clone.style.transform = `scale(${scale.toFixed(4)})`;
            return clone;
        }

        const fb = document.createElement("div");
        fb.className = "rc-card-fallback";
        const ic = document.createElement("div");
        ic.className = "rc-card-fallback-icon";
        if (meta.bg && meta.bg !== "none") ic.style.backgroundImage = meta.bg;
        const lb = document.createElement("div");
        lb.className = "rc-card-fallback-label";
        lb.textContent = meta.name;
        fb.appendChild(ic);
        fb.appendChild(lb);
        return fb;
    }

    function toggleLock(appId, card) {
        if (lockedSet.has(appId)) lockedSet.delete(appId);
        else lockedSet.add(appId);
        saveLocks();
        const isLocked = lockedSet.has(appId);
        if (card) {
            card.classList.toggle("is-locked", isLocked);
            const menuBtn = card.querySelector("[data-rc-action='lock']");
            if (menuBtn) {
                const t = I18N[getLang()];
                menuBtn.innerHTML = `${LOCK_SVG}<span>${isLocked ? t.unlock : t.lock}</span>`;
            }
        }
    }

    function dismissCardAt(idx, startDragDy = 0) {
        const card = cardEls[idx];
        const appId = recentIds[idx];
        if (!card || !appId) return;
        closeAnyMenu();

        if (liveDocked && liveDocked.id === appId) {
            returnLiveDockedToDom(false);
        } else if (typeof currentOpeningElApp !== "undefined" && currentOpeningElApp && currentOpeningElApp.id === appId) {
            if (typeof closeApp === "function") closeApp();
        }

        // Capture where remaining cards ALREADY are (after live lift shift!) so they finish sliding seamlessly with ZERO jump!
        const startShift = startDragDy < 0 ? Math.min(1, -startDragDy / 175) : 0;
        const dur = Math.round(280 * speedMult());
        const startT = card.style.transform || "translate3d(0,0,0) scale(1)";
        const startO = parseFloat(card.style.opacity || "1");
        const liftAnim = card.animate(
            [
                { transform: startT, opacity: startO },
                { transform: "translate3d(0, -145%, 0) scale(0.8)", opacity: 0 },
            ],
            { duration: dur, easing: "cubic-bezier(0.32, 0, 0.85, 0.45)", fill: "forwards" }
        );
        liftAnim.onfinish = () => card.remove();
        setTimeout(() => { if (card.parentNode) card.remove(); }, dur + 60);

        recentIds.splice(idx, 1);
        cardEls.splice(idx, 1);

        if (recentIds.length === 0) {
            setTimeout(() => renderCards(null), Math.min(200, dur));
        } else {
            // Seamlessly finish shifting cards from their exact mid-lift position straight into target slot!
            if (startShift > 0) {
                const target = Math.max(0, Math.min(cardEls.length - 1, idx > 0 ? idx - 1 : 0));
                const fromFloat = target - (1 - startShift);
                activeIndex = fromFloat;
                applyStackLayout(fromFloat);
                animateStackTo(target, dur);
            } else {
                animateStackTo(Math.min(Math.round(activeIndex), cardEls.length - 1), dur);
            }
        }
    }

    function launchCardWithMorph(card, appId, meta) {
        const phoneEl = document.getElementById("phone");
        const bodyEl = card.querySelector(".rc-card-body");
        closeAnyMenu();

        const isLiveCard = Boolean(liveDocked && liveDocked.id === appId);
        if (!phoneEl || !bodyEl || isAnimating) {
            if (isLiveCard) {
                returnLiveDockedToDom(true);
            } else {
                returnLiveDockedToDom(false);
                if (meta && meta.icon && typeof openApp === "function") openApp(meta.icon);
                else if (typeof openAppByID === "function") openAppByID(appId);
            }
            closeRecents(false, true);
            return;
        }

        isAnimating = true;
        const phoneRect = phoneEl.getBoundingClientRect();
        const cardRect = bodyEl.getBoundingClientRect();
        const phoneW = phoneEl.offsetWidth || 280;
        const phoneH = phoneEl.offsetHeight || 617;
        const scaleX = phoneRect.width / phoneW || 1;
        const scaleY = phoneRect.height / phoneH || 1;
        const startLeft = (cardRect.left - phoneRect.left) / scaleX;
        const startTop = (cardRect.top - phoneRect.top) / scaleY;
        const sx = Math.max(0.2, cardRect.width / (phoneRect.width || 1));
        const sy = Math.max(0.2, cardRect.height / (phoneRect.height || 1));
        const endRadius = getComputedStyle(document.documentElement).getPropertyValue("--bg-borderRadiusPhone").trim() || "38px";
        const dur = Math.round(330 * speedMult());

        if (isLiveCard) {
            // Physically fly the REAL docked app node straight back out of its card to fullscreen!
            const { el, placeholder, icon } = liveDocked;
            liveDocked = null;
            phoneEl.appendChild(el);
            el.classList.remove("rc-live-app");
            el.style.position = "absolute";
            el.style.margin = "0";
            el.style.left = "0px";
            el.style.top = "0px";
            el.style.right = "auto";
            el.style.bottom = "auto";
            el.style.width = `${phoneW}px`;
            el.style.height = `${phoneH}px`;
            el.style.scale = "1";
            el.style.translate = "none";
            el.style.rotate = "none";
            el.style.transformOrigin = "top left";
            el.style.display = "flex";
            el.style.opacity = "1";
            el.style.zIndex = "955";
            el.style.transition = "none";
            el.style.pointerEvents = "none";

            card.style.opacity = "0";
            closeRecents(false, true);

            const anim = el.animate(
                [
                    {
                        transform: `translate3d(${startLeft.toFixed(1)}px, ${startTop.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
                        borderRadius: `${Math.round(18 / sx)}px`,
                    },
                    {
                        transform: "translate3d(0px, 0px, 0px) scale(1, 1)",
                        borderRadius: endRadius,
                    },
                ],
                { duration: dur, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
            );

            let done = false;
            const finish = () => {
                if (done) return;
                done = true;
                el.style.transition = "none";
                if (placeholder && placeholder.parentNode) {
                    placeholder.parentNode.insertBefore(el, placeholder);
                    placeholder.parentNode.removeChild(placeholder);
                }
                el.style.position = "";
                el.style.margin = "";
                el.style.left = "";
                el.style.top = "";
                el.style.right = "";
                el.style.bottom = "";
                el.style.width = "";
                el.style.height = "";
                el.style.scale = "";
                el.style.translate = "";
                el.style.rotate = "";
                el.style.transform = "";
                el.style.transformOrigin = "";
                el.style.borderRadius = "";
                el.style.display = "";
                el.style.opacity = "";
                el.style.zIndex = "";
                el.style.pointerEvents = "auto";
                try { anim.cancel(); } catch (_) {}

                const appDisplay = el.querySelector(".appDisplay");
                if (appDisplay) {
                    appDisplay.style.display = "flex";
                    appDisplay.style.opacity = "1";
                    appDisplay.style.pointerEvents = "";
                }
                const allAppEl = document.getElementById("allAppIconScreen");
                const wpHomeEl = document.getElementById("wallpaperHome");
                el.classList.add("open");
                if (allAppEl) allAppEl.classList.add("open");
                if (wpHomeEl) wpHomeEl.classList.add("open");
                if (typeof currentOpeningElApp !== "undefined") currentOpeningElApp = el;
                if (typeof currentOpeningEl !== "undefined" && icon) currentOpeningEl = icon;
                if (icon) icon.classList.add("hidden");
                if (typeof scrollAppScreen !== "undefined" && scrollAppScreen) scrollAppScreen.style.pointerEvents = "none";
                if (typeof window.__recordRecentApp === "function") window.__recordRecentApp(appId);
                el.offsetHeight;
                el.style.transition = "";
                isAnimating = false;
            };
            anim.onfinish = finish;
            setTimeout(finish, dur + 40);
            return;
        }

        // Switching to a DIFFERENT app card: close the previously docked live app first!
        returnLiveDockedToDom(false);

        // Reuse the card's ALREADY-built preview DOM (0.01ms!) instead of re-cloning a 2,500-node tree on click!
        const existingSnap = bodyEl.firstElementChild;
        const ghost = document.createElement("div");
        ghost.className = "rc-morph-ghost";
        ghost.style.width = `${phoneW}px`;
        ghost.style.height = `${phoneH}px`;
        ghost.style.borderRadius = endRadius;
        ghost.style.pointerEvents = "none";
        if (existingSnap) {
            existingSnap.style.transform = "scale(1)";
            existingSnap.style.width = `${phoneW}px`;
            existingSnap.style.height = `${phoneH}px`;
            ghost.appendChild(existingSnap);
        }
        phoneEl.appendChild(ghost);

        card.style.opacity = "0";

        if (meta && meta.icon && typeof openApp === "function") openApp(meta.icon);
        else if (typeof openAppByID === "function") openAppByID(appId);

        // Make sure the newly opened app receives touches immediately
        const targetAppEl = document.getElementById(appId);
        if (targetAppEl) {
            targetAppEl.style.pointerEvents = "auto";
            const targetDisp = targetAppEl.querySelector(".appDisplay");
            if (targetDisp) {
                targetDisp.style.display = "flex";
                targetDisp.style.pointerEvents = "";
            }
        }

        closeRecents(false, true);

        const anim = ghost.animate(
            [
                {
                    transform: `translate3d(${startLeft.toFixed(1)}px, ${startTop.toFixed(1)}px, 0) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`,
                    borderRadius: `${Math.round(18 / sx)}px`,
                    opacity: 1,
                },
                {
                    transform: "translate3d(0px, 0px, 0px) scale(1, 1)",
                    borderRadius: endRadius,
                    opacity: 1,
                },
            ],
            { duration: dur, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" }
        );
        let ghostDone = false;
        const finish = () => {
            if (ghostDone) return;
            ghostDone = true;
            ghost.remove();
            isAnimating = false;
        };
        anim.onfinish = finish;
        setTimeout(finish, dur + 40);
    }

    function bindStageGestures() {
        let startX = 0;
        let startY = 0;
        let lastX = 0;
        let lastY = 0;
        let lastT = 0;
        let vx = 0;
        let vy = 0;
        let startIdx = 0;
        let dragCardIdx = -1;
        let lockedAxis = null; // "h" | "v"
        let active = false;
        let moved = false;

        const onStart = (cx, cy, target) => {
            if (!isOpen || isAnimating) return;
            if (target.closest(".rc-card-chevron") || target.closest(".rc-menu") || target.closest(".rc-clear-btn")) return;
            if (animRaf) {
                cancelAnimationFrame(animRaf);
                animRaf = 0;
            }
            closeAnyMenu();
            startX = lastX = cx;
            startY = lastY = cy;
            lastT = performance.now();
            vx = vy = 0;
            startIdx = activeIndex;
            const hitCard = target.closest(".rc-card");
            dragCardIdx = hitCard ? cardEls.indexOf(hitCard) : -1;
            lockedAxis = null;
            active = true;
            moved = false;
        };

        const onMove = (cx, cy, ev) => {
            if (!active) return;
            const now = performance.now();
            const dt = Math.max(1, now - lastT);
            vx = (cx - lastX) / dt;
            vy = (cy - lastY) / dt;
            lastX = cx;
            lastY = cy;
            lastT = now;

            const dx = cx - startX;
            const dy = cy - startY;
            if (!lockedAxis && (Math.abs(dx) > 7 || Math.abs(dy) > 7)) {
                lockedAxis = Math.abs(dx) >= Math.abs(dy) ? "h" : "v";
            }

            if (lockedAxis === "h") {
                if (ev && ev.cancelable) ev.preventDefault();
                moved = true;
                // Swipe RIGHT (dx > 0) reveals older cards peeking on the LEFT!
                let nextIdx = startIdx + dx / 135;
                if (nextIdx < 0) nextIdx = nextIdx * 0.28;
                const maxIdx = Math.max(0, cardEls.length - 1);
                if (nextIdx > maxIdx) nextIdx = maxIdx + (nextIdx - maxIdx) * 0.28;
                activeIndex = nextIdx;
                applyStackLayout(activeIndex);
            } else if (lockedAxis === "v" && dragCardIdx >= 0) {
                if (ev && ev.cancelable) ev.preventDefault();
                moved = true;
                const clampedDown = Math.min(82, dy);
                applyStackLayout(activeIndex, dragCardIdx, clampedDown);
                const hint = cardEls[dragCardIdx].querySelector(".rc-lock-hint");
                if (hint) {
                    const t = I18N[getLang()];
                    const id = recentIds[dragCardIdx];
                    hint.querySelector("span").textContent = lockedSet.has(id) ? t.unlock : t.lock;
                    hint.classList.toggle("visible", dy > 32);
                }
            }
        };

        const onEnd = () => {
            if (!active) return;
            active = false;
            const dx = lastX - startX;
            const dy = lastY - startY;

            if (lockedAxis === "v" && dragCardIdx >= 0) {
                const card = cardEls[dragCardIdx];
                const hint = card ? card.querySelector(".rc-lock-hint") : null;
                if (hint) hint.classList.remove("visible");

                if (dy < -68 || vy < -0.55) {
                    dismissCardAt(dragCardIdx, dy);
                    return;
                }
                if (dy > 44 && card) {
                    toggleLock(recentIds[dragCardIdx], card);
                }
                // Spring back smoothly
                const dur = Math.round(240 * speedMult());
                const t0 = performance.now();
                const startDy = Math.min(82, dy);
                const spring = (now) => {
                    const p = Math.min(1, (now - t0) / dur);
                    const e = 1 - Math.pow(1 - p, 3);
                    applyStackLayout(activeIndex, dragCardIdx, startDy * (1 - e));
                    if (p < 1) requestAnimationFrame(spring);
                    else applyStackLayout(activeIndex);
                };
                requestAnimationFrame(spring);
                return;
            }

            if (lockedAxis === "h") {
                let target = Math.round(activeIndex);
                if (Math.abs(vx) > 0.35) {
                    target = vx > 0 ? Math.ceil(startIdx + 0.05) : Math.floor(startIdx - 0.05);
                } else if (Math.abs(dx) > 42) {
                    target = dx > 0 ? Math.min(cardEls.length - 1, Math.round(startIdx) + 1) : Math.max(0, Math.round(startIdx) - 1);
                }
                animateStackTo(target);
                return;
            }

            if (!moved) {
                if (dragCardIdx >= 0) {
                    const targetIdx = dragCardIdx;
                    if (Math.abs(targetIdx - activeIndex) > 0.35) {
                        animateStackTo(targetIdx);
                    } else {
                        const id = recentIds[targetIdx];
                        launchCardWithMorph(cardEls[targetIdx], id, getAppMeta(id));
                    }
                } else {
                    closeRecents(true);
                }
            }
        };

        stageEl.addEventListener("pointerdown", (e) => {
            if (e.pointerType === "touch") return;
            onStart(e.clientX, e.clientY, e.target);
            const mv = (ev) => onMove(ev.clientX, ev.clientY, ev);
            const up = () => {
                window.removeEventListener("pointermove", mv);
                window.removeEventListener("pointerup", up);
                window.removeEventListener("pointercancel", up);
                onEnd();
            };
            window.addEventListener("pointermove", mv);
            window.addEventListener("pointerup", up);
            window.addEventListener("pointercancel", up);
        });

        stageEl.addEventListener("touchstart", (e) => {
            if (e.touches.length !== 1) return;
            onStart(e.touches[0].clientX, e.touches[0].clientY, e.target);
        }, { passive: true });
        stageEl.addEventListener("touchmove", (e) => {
            if (!active || e.touches.length !== 1) return;
            onMove(e.touches[0].clientX, e.touches[0].clientY, e);
        }, { passive: false });
        stageEl.addEventListener("touchend", onEnd);
        stageEl.addEventListener("touchcancel", onEnd);
    }

    function buildOverlay() {
        const phoneEl = document.getElementById("phone");
        if (!phoneEl || overlayEl) return;

        overlayEl = document.createElement("div");
        overlayEl.id = "recentsOverlay";
        overlayEl.setAttribute("aria-hidden", "true");
        overlayEl.innerHTML = `
            <div class="rc-stage" id="rcStage"></div>
            <button type="button" class="rc-clear-btn" id="rcClearBtn" title="Clear all">
                <svg viewBox="0 0 24 24"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>
            </button>
        `;
        phoneEl.appendChild(overlayEl);

        stageEl = overlayEl.querySelector("#rcStage");
        clearBtn = overlayEl.querySelector("#rcClearBtn");

        clearBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            clearAllRecents();
        });

        bindStageGestures();
    }

    function renderCards(dockApp) {
        if (!stageEl || !clearBtn) return;
        const t = I18N[getLang()];
        clearBtn.title = t.clear;
        stageEl.innerHTML = "";
        cardEls = [];
        closeAnyMenu();

        if (recentIds.length === 0) {
            const empty = document.createElement("div");
            empty.className = "rc-empty";
            empty.textContent = t.empty;
            stageEl.appendChild(empty);
            clearBtn.classList.add("hidden");
            return;
        }

        const phoneEl = document.getElementById("phone");
        const phoneW = (phoneEl && phoneEl.offsetWidth) || 280;
        const phoneH = (phoneEl && phoneEl.offsetHeight) || 617;
        const dockScale = CARD_W / phoneW;

        clearBtn.classList.remove("hidden");
        recentIds.forEach((appId) => {
            const appEl = (dockApp && dockApp.id === appId) ? dockApp : document.getElementById(appId);
            if (!appEl) return;
            const meta = getAppMeta(appId);
            const isLocked = lockedSet.has(appId);

            const card = document.createElement("div");
            card.className = "rc-card" + (isLocked ? " is-locked" : "");
            card.dataset.appId = appId;

            const hint = document.createElement("div");
            hint.className = "rc-lock-hint";
            hint.innerHTML = `${LOCK_SVG}<span>${isLocked ? t.unlock : t.lock}</span>`;

            const head = document.createElement("div");
            head.className = "rc-card-head";
            head.innerHTML = `
                <div class="rc-card-icon"></div>
                <div class="rc-card-name"></div>
                ${CHEVRON_SVG}
                <span class="rc-card-lock">${LOCK_SVG}</span>
            `;
            const ic = head.querySelector(".rc-card-icon");
            if (meta.bg && meta.bg !== "none") ic.style.backgroundImage = meta.bg;
            head.querySelector(".rc-card-name").textContent = meta.name;

            const menu = document.createElement("div");
            menu.className = "rc-menu";
            menu.innerHTML = `
                <button type="button" class="rc-menu-btn" data-rc-action="lock">${LOCK_SVG}<span>${isLocked ? t.unlock : t.lock}</span></button>
                <button type="button" class="rc-menu-btn" data-rc-action="close"><span>× ${t.close}</span></button>
            `;
            menu.querySelector("[data-rc-action='lock']").addEventListener("click", (e) => {
                e.stopPropagation();
                toggleLock(appId, card);
                closeAnyMenu();
            });
            menu.querySelector("[data-rc-action='close']").addEventListener("click", (e) => {
                e.stopPropagation();
                const curIdx = cardEls.indexOf(card);
                if (curIdx >= 0) dismissCardAt(curIdx);
            });

            head.querySelector(".rc-card-chevron").addEventListener("click", (e) => {
                e.stopPropagation();
                const wasOpen = menu.classList.contains("open");
                closeAnyMenu();
                if (!wasOpen) {
                    menu.classList.add("open");
                    openMenuEl = menu;
                }
            });

            const body = document.createElement("div");
            body.className = "rc-card-body";

            // Mount the REAL live app directly inside its card — zero background duplicate, zero clone!
            if (dockApp && dockApp.id === appId && !liveDocked) {
                const placeholder = document.createComment("rc-live-slot");
                if (appEl.parentNode) appEl.parentNode.insertBefore(placeholder, appEl);
                liveDocked = { el: appEl, id: appId, placeholder, icon: meta.icon };
                appEl.classList.add("rc-live-app");
                appEl.style.width = `${phoneW}px`;
                appEl.style.height = `${Math.round(CARD_H / dockScale)}px`;
                appEl.style.transform = `scale(${dockScale.toFixed(4)})`;
                body.appendChild(appEl);
            } else if (liveDocked && liveDocked.id === appId) {
                body.appendChild(liveDocked.el);
            } else {
                body.appendChild(buildCardPreview(appEl, meta, CARD_W, CARD_H));
            }

            card.appendChild(hint);
            card.appendChild(head);
            card.appendChild(menu);
            card.appendChild(body);
            stageEl.appendChild(card);
            cardEls.push(card);
        });

        activeIndex = 0;
        applyStackLayout(0);
    }

    function openRecents(fromRect) {
        if (typeof isLock !== "undefined" && isLock) return;
        if (isOpen) return;
        const drawer = document.getElementById("appDrawer");
        if (drawer && drawer.classList.contains("open") && typeof window.closeAppDrawer === "function") {
            window.closeAppDrawer();
        }
        buildOverlay();
        if (!overlayEl) return;

        const phoneEl = document.getElementById("phone");
        const activeApp = (typeof currentOpeningElApp !== "undefined" && currentOpeningElApp) ? currentOpeningElApp : null;
        // Capture exact live screen rect (including current mid-swipe drag scale & offset!) BEFORE moving activeApp!
        const startRect = fromRect || (activeApp ? activeApp.getBoundingClientRect() : null);

        if (activeApp && activeApp.id) {
            recordRecentApp(activeApp.id);
        }

        // Remove fullscreen .open from home screen & wallpaper so the real home screen sits cleanly behind Recents!
        const allAppEl = document.getElementById("allAppIconScreen");
        const wpHomeEl = document.getElementById("wallpaperHome");
        if (activeApp) {
            if (typeof timeOutOpeningApp !== "undefined" && timeOutOpeningApp[activeApp.id]) {
                clearTimeout(timeOutOpeningApp[activeApp.id]);
                timeOutOpeningApp[activeApp.id] = null;
            }
            activeApp.style.transition = "none";
            activeApp.style.transform = "";
            activeApp.style.translate = "";
            activeApp.style.scale = "";
            activeApp.classList.remove("open");
            if (allAppEl) allAppEl.classList.remove("open");
            if (wpHomeEl) wpHomeEl.classList.remove("open");
            if (typeof currentOpeningElApp !== "undefined") currentOpeningElApp = null;
            if (typeof scrollAppScreen !== "undefined" && scrollAppScreen) scrollAppScreen.style.pointerEvents = "";
        }

        renderCards(activeApp);
        isOpen = true;
        overlayEl.setAttribute("aria-hidden", "false");
        if (phoneEl) phoneEl.classList.add("recents-open");
        overlayEl.classList.add("open");

        const dur = Math.round(340 * speedMult());
        if (cardEls.length > 0 && activeApp && startRect && startRect.width > 0) {
            // Active REAL app card glides seamlessly from its EXACT live dragged rect into the front deck slot!
            const front = cardEls[0];
            const finalT = front.style.transform || "translate3d(0,0,0) scale(1)";
            const frontBody = front.querySelector(".rc-card-body");
            if (phoneEl && frontBody) {
                const pRect = phoneEl.getBoundingClientRect();
                const cRect = frontBody.getBoundingClientRect();
                const sx = startRect.width / Math.max(1, cRect.width || CARD_W);
                const sy = startRect.height / Math.max(1, cRect.height || CARD_H);
                const scaleX = pRect.width / (phoneEl.offsetWidth || 280) || 1;
                const scaleY = pRect.height / (phoneEl.offsetHeight || 617) || 1;
                const dx = ((startRect.left + startRect.width / 2) - (cRect.left + cRect.width / 2)) / scaleX;
                const dy = ((startRect.top + startRect.height / 2) - (cRect.top + cRect.height / 2)) / scaleY;
                front.animate(
                    [
                        { transform: `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`, opacity: 1 },
                        { transform: finalT, opacity: 1 },
                    ],
                    { duration: dur, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
                );
                const head = front.querySelector(".rc-card-head");
                if (head) {
                    head.animate([{ opacity: 0 }, { opacity: 1 }], { duration: Math.round(dur * 0.65), delay: Math.round(dur * 0.28), fill: "backwards" });
                }
            }
            cardEls.slice(1).forEach((c, i) => {
                const ft = c.style.transform || "translate3d(-30px,0,0) scale(0.9)";
                const fo = parseFloat(c.style.opacity || "1");
                c.animate(
                    [
                        { transform: "translate3d(-120px, 0, 0) scale(0.84)", opacity: 0 },
                        { transform: ft, opacity: fo },
                    ],
                    { duration: dur, delay: Math.min(90, (i + 1) * 35), easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
                );
            });
        } else {
            cardEls.forEach((c, i) => {
                const ft = c.style.transform || "translate3d(0,0,0) scale(1)";
                const fo = parseFloat(c.style.opacity || "1");
                c.animate(
                    [
                        { transform: "translate3d(-80px, 38px, 0) scale(0.86)", opacity: 0 },
                        { transform: ft, opacity: fo },
                    ],
                    { duration: dur, delay: Math.min(90, i * 28), easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" }
                );
            });
        }
    }

    function closeRecents(animateCards = false, keepDockedForMorph = false) {
        if (!overlayEl || !isOpen) return;
        closeAnyMenu();
        isOpen = false;
        const phoneEl = document.getElementById("phone");
        if (animateCards) {
            const dur = Math.round(220 * speedMult());
            cardEls.forEach((c) => {
                const st = c.style.transform || "translate3d(0,0,0) scale(1)";
                const so = parseFloat(c.style.opacity || "1");
                c.animate(
                    [
                        { transform: st, opacity: so },
                        { transform: "translate3d(0, 28px, 0) scale(0.9)", opacity: 0 },
                    ],
                    { duration: dur, easing: "cubic-bezier(0.4, 0, 1, 1)" }
                );
            });
        }
        // Exiting Recents back to Home Screen -> truly return & close the docked live app!
        if (!keepDockedForMorph && liveDocked) {
            returnLiveDockedToDom(false);
        }
        overlayEl.classList.remove("open");
        overlayEl.setAttribute("aria-hidden", "true");
        if (phoneEl) phoneEl.classList.remove("recents-open");
    }

    function toggleRecents() {
        if (isOpen) closeRecents(true);
        else openRecents();
    }

    function clearAllRecents() {
        if (isAnimating) return;
        closeAnyMenu();
        const unlockedIndices = [];
        recentIds.forEach((id, i) => {
            if (!lockedSet.has(id)) unlockedIndices.push(i);
        });
        if (unlockedIndices.length === 0) {
            closeRecents(true);
            return;
        }
        isAnimating = true;
        const dur = Math.round(260 * speedMult());
        unlockedIndices.forEach((idx, order) => {
            const c = cardEls[idx];
            if (!c) return;
            const st = c.style.transform || "translate3d(0,0,0) scale(1)";
            const so = parseFloat(c.style.opacity || "1");
            c.animate(
                [
                    { transform: st, opacity: so },
                    { transform: "translate3d(0, -145%, 0) scale(0.8)", opacity: 0 },
                ],
                { duration: dur, delay: order * 35, easing: "cubic-bezier(0.32, 0, 0.85, 0.45)", fill: "forwards" }
            );
        });

        const remaining = recentIds.filter((id) => lockedSet.has(id));
        const liveWasUnlocked = Boolean(liveDocked && !lockedSet.has(liveDocked.id));
        setTimeout(() => {
            if (liveWasUnlocked) {
                returnLiveDockedToDom(false);
            }
            recentIds = remaining;
            if (remaining.length === 0) {
                closeRecents(false, false);
                renderCards(null);
            } else {
                renderCards(liveDocked ? liveDocked.el : null);
            }
            isAnimating = false;
        }, Math.min(400, unlockedIndices.length * 35 + dur * 0.8));
    }

    function bindNavButtons() {
        const navEl = document.getElementById("nav");
        if (!navEl) return;
        const buttons = navEl.querySelectorAll(".buttonStyle button");
        // [0] 3 lines (≡) -> Recents, [1] square (□) -> Home, [2] back (<)
        if (buttons[0] && !buttons[0].__rcBound) {
            buttons[0].__rcBound = true;
            buttons[0].addEventListener("click", (e) => {
                e.stopPropagation();
                e.preventDefault();
                toggleRecents();
            });
        }
        if (buttons[1] && !buttons[1].__rcBound) {
            buttons[1].__rcBound = true;
            buttons[1].addEventListener("click", (e) => {
                if (isOpen) {
                    e.stopPropagation();
                    e.preventDefault();
                    closeRecents(true);
                }
            });
        }
        if (buttons[2] && !buttons[2].__rcBound) {
            buttons[2].__rcBound = true;
            buttons[2].addEventListener("click", (e) => {
                if (isOpen) {
                    e.stopPropagation();
                    e.preventDefault();
                    closeRecents(true);
                }
            });
        }
    }

    function init() {
        buildOverlay();
        bindNavButtons();
    }

    window.__recordRecentApp = recordRecentApp;
    window.openRecents = openRecents;
    window.closeRecents = () => closeRecents(true);
    window.toggleRecents = toggleRecents;
    window.isRecentsOpen = () => isOpen;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
