/* ======================================================
   OriginWEB Welcome & Setup Wizard + Perf Profile + FPS
   ====================================================== */
(function () {
    const I18N = {
        en: {
            startBtn: "Get started",
            skipBtn: "Skip",
            backBtn: "←",
            nextBtn: "Next",
            finishBtn: "Done",
            perfTitle: "System",
            perfLabel: "Smoothness",
            modeUltra: "Light",
            modeBal: "Balanced",
            modeQual: "Ultra",
            fpsTitle: "FPS Counter",
            lookTitle: "Appearance",
            themeLabel: "Theme",
            themeLight: "Light",
            themeDark: "Dark",
            wpLabel: "Wallpaper",
            iconLabel: "Icons",
            unlockLabel: "Unlock animation",
            speedLabel: "Animation speed",
            persTitle: "Ready",
            nameLabel: "Device name",
            navLabel: "Navigation",
            navSwipe: "Gestures",
            navButtons: "Buttons",
            fpTitle: "Fingerprint",
            modeNames: {ultra: "Light", balanced: "Balanced", quality: "Ultra"},
            notifTitle: "OriginOS 6",
            notifBody: "v2.1.00 — ready.",
        },
        ru: {
            startBtn: "Начать",
            skipBtn: "Пропустить",
            backBtn: "←",
            nextBtn: "Далее",
            finishBtn: "Готово",
            perfTitle: "Система",
            perfLabel: "Плавность",
            modeUltra: "Лёгкий",
            modeBal: "Баланс",
            modeQual: "Ультра",
            fpsTitle: "Счётчик FPS",
            lookTitle: "Оформление",
            themeLabel: "Тема",
            themeLight: "Светлая",
            themeDark: "Тёмная",
            wpLabel: "Обои",
            iconLabel: "Иконки",
            unlockLabel: "Анимация разблокировки",
            speedLabel: "Скорость анимации",
            persTitle: "Готово",
            nameLabel: "Имя устройства",
            navLabel: "Навигация",
            navSwipe: "Жесты",
            navButtons: "Кнопки",
            fpTitle: "Отпечаток пальца",
            modeNames: {ultra: "Лёгкий", balanced: "Баланс", quality: "Ультра"},
            notifTitle: "OriginOS 6",
            notifBody: "v2.1.00 — готово.",
        },
    };

    const WALLPAPERS = [
        {full: "./originData/wallpaper/wallpaper_2.webp", thumb: "./originData/wallpaper/thumbs/wallpaper_2.jpg"},
        {full: "./originData/wallpaper/wallpaper_1.webp", thumb: "./originData/wallpaper/thumbs/wallpaper_1.jpg"},
        {full: "./originData/wallpaper/wallpaper_3.webp", thumb: "./originData/wallpaper/thumbs/wallpaper_3.jpg"},
        {full: "./originData/wallpaper/wallpaper_4.webp", thumb: "./originData/wallpaper/thumbs/wallpaper_4.jpg"},
        {full: "./originData/wallpaper/wallpaper_5.webp", thumb: "./originData/wallpaper/thumbs/wallpaper_5.jpg"},
        {
            full: "./originData/wallpaper/coloros15/wallpaper_2.jpg",
            thumb: "./originData/wallpaper/thumbs/coloros15__wallpaper_2.jpg",
        },
        {
            full: "./originData/wallpaper/coloros15/wallpaper_1.jpg",
            thumb: "./originData/wallpaper/thumbs/coloros15__wallpaper_1.jpg",
        },
        {
            full: "./originData/wallpaper/coloros15/wallpaper_3.jpg",
            thumb: "./originData/wallpaper/thumbs/coloros15__wallpaper_3.jpg",
        },
        {
            full: "./originData/wallpaper/coloros15/wallpaper_4.jpg",
            thumb: "./originData/wallpaper/thumbs/coloros15__wallpaper_4.jpg",
        },
        {
            full: "./originData/wallpaper/coloros15/wallpaper_6.jpg",
            thumb: "./originData/wallpaper/thumbs/coloros15__wallpaper_6.jpg",
        },
    ];

    const state = {
        step: 0,
        lang: localStorage.getItem("setupLang") === "ru" ? "ru" : "en",
        perfMode: localStorage.getItem("perfMode") || "balanced",
        fpsOverlay: localStorage.getItem("fpsOverlay") === "1",
        darkMode: localStorage.getItem("darkMode") === "1",
        wallpaper: localStorage.getItem("wallpaperHome") || "url('./originData/wallpaper/wallpaper_2.webp')",
        iconPack: localStorage.getItem("iconPack") || "exquisite_icons",
        unlockAnim: localStorage.getItem("unlockAnimation") || "OriginOS",
        speedVal: parseFloat(localStorage.getItem("speedAnimation") || "0.9"),
        deviceName: localStorage.getItem("phoneName") || "vivo x300 pro",
        nav: localStorage.getItem("nav") || "swipe",
        fingerprint: localStorage.getItem("fingerprint") === "1",
    };

    /* ================= FPS MONITOR ================= */
    let fpsRaf = 0;
    let fpsFrames = 0;
    let fpsLast = 0;

    function setFpsMonitor(enabled) {
        state.fpsOverlay = !!enabled;
        localStorage.setItem("fpsOverlay", enabled ? "1" : "0");
        const pill = document.getElementById("fpsMonitor");
        if (!pill) return;

        if (!enabled) {
            pill.classList.remove("visible", "fps-mid", "fps-low");
            if (fpsRaf) {
                cancelAnimationFrame(fpsRaf);
                fpsRaf = 0;
            }
            return;
        }

        pill.classList.add("visible");
        fpsFrames = 0;
        fpsLast = performance.now();
        if (fpsRaf) cancelAnimationFrame(fpsRaf);

        const tick = (now) => {
            if (!state.fpsOverlay) return;
            fpsFrames++;
            const delta = now - fpsLast;
            if (delta >= 500) {
                const fps = Math.round((fpsFrames * 1000) / delta);
                const valEl = pill.querySelector(".fps-val");
                if (valEl) valEl.textContent = `${fps} FPS`;
                pill.classList.toggle("fps-mid", fps >= 35 && fps < 52);
                pill.classList.toggle("fps-low", fps < 35);
                fpsFrames = 0;
                fpsLast = now;
            }
            fpsRaf = requestAnimationFrame(tick);
        };
        fpsRaf = requestAnimationFrame(tick);
    }
    window.setFpsMonitor = setFpsMonitor;

    /* ================= PERFORMANCE PROFILE ================= */
    function applyPerfMode(mode, persist = true) {
        const valid = ["ultra", "balanced", "quality"].includes(mode) ? mode : "balanced";
        state.perfMode = valid;
        document.body.classList.remove("perf-ultra", "perf-balanced", "perf-quality");
        document.body.classList.add(`perf-${valid}`);

        const phoneEl = document.getElementById("phone");
        const blurToggle1 = document.getElementById("toggle_turnBlurOff");
        const blurToggle2 = document.getElementById("toggle_turnBlurOff2");
        const advBlurToggle = document.getElementById("toggle_turnAdvancedBlurOn");
        const liquidToggle = document.getElementById("toggle_turnLiquidOff");
        const shadowToggle = document.getElementById("togglePhoneShadow");
        const blurAllApp = document.getElementById("blurAllApp");

        const syncSpeed = (val) => {
            if (!persist && localStorage.getItem("speedAnimation")) return;
            state.speedVal = val;
            document.documentElement.style.setProperty("--bg-speedAnimation", String(val));
            if (typeof speed !== "undefined") speed = val;
            if (persist) localStorage.setItem("speedAnimation", String(val));
        };

        // On boot (persist=false), never overwrite user's saved blur/liquid/shadow toggles!
        if (!persist) {
            const savedBlurOff = localStorage.getItem("turnBlurOff");
            const savedAdvBlur = localStorage.getItem("turnAdvancedBlurOn");
            if (savedBlurOff === "1") {
                if (blurAllApp) blurAllApp.classList.add("displayN");
                if (phoneEl) phoneEl.classList.add("no-app-blur");
                if (blurToggle1) blurToggle1.classList.remove("active");
                if (blurToggle2) blurToggle2.classList.remove("active");
            } else {
                if (blurAllApp) blurAllApp.classList.remove("displayN");
                if (phoneEl) phoneEl.classList.remove("no-app-blur");
                if (blurToggle1) blurToggle1.classList.add("active");
                if (blurToggle2) blurToggle2.classList.add("active");
                // Ensure perf-ultra/mat-opaque can never secretly kill blur & show black dim
                if (document.body.classList.contains("perf-ultra")) {
                    document.body.classList.remove("perf-ultra");
                    document.body.classList.add("perf-balanced");
                }
                document.body.classList.remove("mat-opaque");
            }
            if (savedAdvBlur === "1") {
                document.body.classList.remove("perf-ultra", "mat-opaque");
                document.documentElement.style.setProperty("--bg-advancedBlur", "6px");
                document.documentElement.style.setProperty("--app-blur", "14px");
                document.body.style.setProperty("--bg-advancedBlur", "6px");
                document.body.style.setProperty("--app-blur", "14px");
                if (advBlurToggle) advBlurToggle.classList.add("active");
            } else if (savedAdvBlur === "0") {
                document.documentElement.style.setProperty("--bg-advancedBlur", "0px");
                document.body.style.setProperty("--bg-advancedBlur", "0px");
                if (advBlurToggle) advBlurToggle.classList.remove("active");
            }
            const savedBlurStrength = localStorage.getItem("blurStrength");
            if (savedBlurStrength !== null) {
                const n = Math.max(0, Math.min(30, parseInt(savedBlurStrength, 10) || 0));
                document.documentElement.style.setProperty("--app-blur", `${n}px`);
                document.documentElement.style.setProperty("--bg-advancedBlur", `${Math.round(n * 0.6)}px`);
                document.body.style.setProperty("--app-blur", `${n}px`);
                document.body.style.setProperty("--bg-advancedBlur", `${Math.round(n * 0.6)}px`);
            }
            return;
        }

        if (valid === "ultra") {
            syncSpeed(0.7);
            document.documentElement.style.setProperty("--bg-advancedBlur", "0px");
            if (blurAllApp) blurAllApp.classList.add("displayN");
            if (blurToggle1) blurToggle1.classList.remove("active");
            if (blurToggle2) blurToggle2.classList.remove("active");
            if (advBlurToggle) advBlurToggle.classList.remove("active");
            if (phoneEl) {
                phoneEl.classList.add("noLiquid");
                phoneEl.classList.remove("phoneShadow");
            }
            if (liquidToggle) liquidToggle.classList.remove("active");
            if (shadowToggle) shadowToggle.classList.remove("active");
            if (persist) {
                localStorage.setItem("turnBlurOff", "1");
                localStorage.setItem("turnLiquidOff", "1");
                localStorage.setItem("turnAdvancedBlurOn", "0");
                localStorage.setItem("togglePhoneShadow", "0");
            }
        } else if (valid === "balanced") {
            syncSpeed(0.9);
            document.documentElement.style.setProperty("--bg-advancedBlur", "0px");
            if (blurAllApp) blurAllApp.classList.remove("displayN");
            if (blurToggle1) blurToggle1.classList.add("active");
            if (blurToggle2) blurToggle2.classList.add("active");
            if (advBlurToggle) advBlurToggle.classList.remove("active");
            if (phoneEl) {
                phoneEl.classList.remove("noLiquid");
                phoneEl.classList.remove("phoneShadow");
            }
            if (liquidToggle) liquidToggle.classList.add("active");
            if (shadowToggle) shadowToggle.classList.remove("active");
            if (persist) {
                localStorage.setItem("turnBlurOff", "0");
                localStorage.setItem("turnLiquidOff", "0");
                localStorage.setItem("turnAdvancedBlurOn", "0");
                localStorage.setItem("togglePhoneShadow", "0");
            }
        } else {
            syncSpeed(1.0);
            document.documentElement.style.setProperty("--bg-advancedBlur", "4px");
            if (blurAllApp) blurAllApp.classList.remove("displayN");
            if (blurToggle1) blurToggle1.classList.add("active");
            if (blurToggle2) blurToggle2.classList.add("active");
            if (advBlurToggle) advBlurToggle.classList.add("active");
            if (phoneEl) {
                phoneEl.classList.remove("noLiquid");
                phoneEl.classList.add("phoneShadow");
            }
            if (liquidToggle) liquidToggle.classList.add("active");
            if (shadowToggle) shadowToggle.classList.add("active");
            if (persist) {
                localStorage.setItem("turnBlurOff", "0");
                localStorage.setItem("turnLiquidOff", "0");
                localStorage.setItem("turnAdvancedBlurOn", "1");
                localStorage.setItem("togglePhoneShadow", "1");
                localStorage.setItem("speedAnimation", "1");
            }
        }

        if (persist) localStorage.setItem("perfMode", valid);
    }
    window.applyPerfMode = applyPerfMode;

    function applyTheme(isDark) {
        state.darkMode = !!isDark;
        const phoneEl = document.getElementById("phone");
        const toggle = document.getElementById("toggleDarkMode");
        if (phoneEl) phoneEl.classList.toggle("darkMode", state.darkMode);
        if (toggle) toggle.classList.toggle("active", state.darkMode);
        localStorage.setItem("darkMode", state.darkMode ? "1" : "0");
    }

    function applyWallpaper(urlCss) {
        const cleanUrl = urlCss.startsWith("url(") ? urlCss : `url('${urlCss}')`;
        state.wallpaper = cleanUrl;
        document.documentElement.style.setProperty("--bg-wallpaperHome", cleanUrl);
        document.documentElement.style.setProperty("--bg-wallpaperLock", cleanUrl);
        localStorage.setItem("wallpaperHome", cleanUrl);
        localStorage.setItem("wallpaperLock", cleanUrl);
    }

    function applyIconPack(pack) {
        state.iconPack = pack;
        localStorage.setItem("iconPack", pack);
        if (typeof window.iconType !== "undefined") window.iconType = pack;
        if (typeof iconType !== "undefined") iconType = pack;
        const resolveUrl = (rel) => (window.__IMG_ASSETS__ && window.__IMG_ASSETS__[rel]) || rel;
        document.querySelectorAll(".iconApp").forEach((icon) => {
            const sz = icon.dataset.size || "1x1";
            const img = icon.dataset[`image${sz}`] || icon.dataset.image1x1;
            if (img && img !== "1" && !img.includes("app_magisk")) {
                icon.style.backgroundImage = `url('${resolveUrl(`./originData/iconPacks/${pack}/${img}`)}')`;
            }
        });
        document.querySelectorAll("#app_SettingsAppIcon .iconAppPre").forEach((pre) => {
            const img = pre.dataset.iconImg;
            if (img) pre.style.backgroundImage = `url('${resolveUrl(`./originData/iconPacks/${pack}/${img}`)}')`;
        });
        document.querySelectorAll("#iconStyleSelector .icon-style-btn").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.iconpack === pack);
        });
    }

    function applyUnlockAnim(animName) {
        state.unlockAnim = animName;
        localStorage.setItem("unlockAnimation", animName);
        if (typeof window.changeUnlockAnimStyle === "function") {
            try {
                window.changeUnlockAnimStyle(animName);
            } catch {}
        }
        const uaPage = document.getElementById("app_SettingsAppUnlockAnim");
        if (uaPage) {
            const sum = document.getElementById("unlockAnimSummaryVal");
            uaPage.querySelectorAll(".ua-item").forEach((it) => {
                const match = it.dataset.value === animName;
                it.classList.toggle("active", match);
                if (match && sum) {
                    const txt = it.querySelector(".settingsText");
                    if (txt) sum.textContent = txt.textContent.trim();
                }
            });
        }
    }

    function applySpeed(val) {
        const v = Math.min(5, Math.max(0.1, parseFloat(val) || 1));
        state.speedVal = v;
        if (typeof applyGlobalAnimSpeed === "function") {
            applyGlobalAnimSpeed(v);
        } else {
            document.documentElement.style.setProperty("--bg-speedAnimation", String(v));
            if (typeof speed !== "undefined") speed = v;
            localStorage.setItem("speedAnimation", String(v));
        }
        const valEl = document.getElementById("setupSpeedVal");
        if (valEl) valEl.textContent = `${v.toFixed(1)}×`;
        const sliderEl = document.getElementById("setupSpeedSlider");
        if (sliderEl) sliderEl.value = String(v);
    }

    function applyDeviceName(name) {
        const clean = (name || "vivo x300 pro").trim() || "vivo x300 pro";
        state.deviceName = clean;
        localStorage.setItem("phoneName", clean);
        localStorage.setItem("rightBigTextNameDeviceInAbout", clean);
        const a = document.getElementById("phoneName");
        const b = document.getElementById("rightBigTextNameDeviceInAbout");
        if (a) a.textContent = clean;
        if (b) b.textContent = clean;
    }

    function applyNav(nav) {
        const val = nav === "buttonStyle" ? "buttonStyle" : "swipe";
        state.nav = val;
        localStorage.setItem("nav", val);
        if (typeof window.navStyle === "function") {
            try {
                window.navStyle(val);
            } catch {}
        }
        document.querySelectorAll("#app_SettingsAppSysNav [data-nav]").forEach((it) => {
            it.classList.toggle("active", it.dataset.nav === val);
        });
    }

    function applyFingerprint(on) {
        state.fingerprint = !!on;
        localStorage.setItem("fingerprint", on ? "1" : "0");
        const el = document.getElementById("toggle_fingerprint");
        const b1 = document.getElementById("fingerBtn");
        const b2 = document.getElementById("fingerBtn2");
        const anim = document.getElementById("ani_fingerprint");
        if (el) el.classList.toggle("active", on);
        if (b1) b1.classList.toggle("displayN", !on);
        if (b2) b2.classList.toggle("displayN", !on);
        if (anim) anim.classList.toggle("displayN", !on);
        if (on && typeof window.loadFpAnim === "function") {
            window.loadFpAnim();
        }
    }

    /* ================= RENDER TEXT & ACTIVE STATES ================= */
    function updateI18n() {
        const t = I18N[state.lang] || I18N.en;
        const screen = document.querySelector(".setUpScreen");
        if (!screen) return;

        screen.querySelectorAll("[data-i18n]").forEach((el) => {
            const key = el.getAttribute("data-i18n");
            if (t[key]) el.textContent = t[key];
        });

        screen.querySelectorAll(".setup-lang-btn").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.lang === state.lang);
        });

        updateFooter();
        updateSummary();
    }

    function updateSummary() {
        const t = I18N[state.lang] || I18N.en;
        const sum = document.getElementById("setupSummary");
        if (!sum) return;
        const animLabels = {OriginOS: "OriginOS", ColorOS: "ColorOS", HyperOS: "HyperOS", OneUI7: "OneUI 7", HarmonyOS: "HarmonyOS"};
        sum.innerHTML = `${t.summaryPrefix} <strong>${t.modeNames[state.perfMode]}</strong> • ${
            state.darkMode ? t.themeDark : t.themeLight
        } • ${state.iconPack === "exquisite_icons" ? "Exquisite" : "Flat"} • <strong>${
            animLabels[state.unlockAnim] || state.unlockAnim
        }</strong> • ${state.speedVal.toFixed(2)}×`;
    }

    function updateFooter() {
        const t = I18N[state.lang] || I18N.en;
        const backBtn = document.getElementById("setupBackBtn");
        const nextBtn = document.getElementById("setupNextBtn");
        const skipBtn = document.getElementById("setupSkipBtn");
        if (!nextBtn) return;

        if (state.step === 0) {
            if (backBtn) backBtn.style.display = "none";
            nextBtn.textContent = t.startBtn;
            if (skipBtn) skipBtn.style.display = "inline-block";
        } else if (state.step === 3) {
            if (backBtn) backBtn.style.display = "inline-flex";
            nextBtn.textContent = t.finishBtn;
            if (skipBtn) skipBtn.style.display = "none";
        } else {
            if (backBtn) backBtn.style.display = "inline-flex";
            nextBtn.textContent = t.nextBtn;
            if (skipBtn) skipBtn.style.display = "none";
        }
    }

    function syncUIControls() {
        const screen = document.querySelector(".setUpScreen");
        if (!screen) return;

        screen.querySelectorAll("[data-perf]").forEach((el) => {
            el.classList.toggle("active", el.dataset.perf === state.perfMode);
        });
        screen.querySelectorAll("[data-theme]").forEach((el) => {
            el.classList.toggle("active", (el.dataset.theme === "dark") === state.darkMode);
        });
        screen.querySelectorAll("[data-iconpack]").forEach((el) => {
            el.classList.toggle("active", el.dataset.iconpack === state.iconPack);
        });
        screen.querySelectorAll("[data-unlock]").forEach((el) => {
            el.classList.toggle("active", el.dataset.unlock === state.unlockAnim);
        });
        screen.querySelectorAll("[data-navchoice]").forEach((el) => {
            el.classList.toggle("active", el.dataset.navchoice === state.nav);
        });
        screen.querySelectorAll(".setup-wp-item").forEach((el) => {
            el.classList.toggle("active", state.wallpaper.includes(el.dataset.wp));
        });

        const fpsSw = document.getElementById("setupFpsSwitch");
        if (fpsSw) fpsSw.classList.toggle("active", state.fpsOverlay);
        const fpSw = document.getElementById("setupFpSwitch");
        if (fpSw) fpSw.classList.toggle("active", state.fingerprint);

        const speedSlider = document.getElementById("setupSpeedSlider");
        if (speedSlider) speedSlider.value = String(state.speedVal);
        const speedVal = document.getElementById("setupSpeedVal");
        if (speedVal) speedVal.textContent = `${state.speedVal.toFixed(2)}×`;

        const nameInput = document.getElementById("setupDeviceName");
        if (nameInput) nameInput.value = state.deviceName;

        updateSummary();
    }

    function goToStep(nextStep) {
        const clamped = Math.max(0, Math.min(3, nextStep));
        state.step = clamped;
        const screen = document.querySelector(".setUpScreen");
        if (!screen) return;

        screen.querySelectorAll(".setup-step").forEach((el) => {
            const idx = parseInt(el.dataset.step, 10);
            el.classList.toggle("active", idx === clamped);
            el.classList.toggle("prev", idx < clamped);
        });
        screen.querySelectorAll(".setup-dot").forEach((dot) => {
            dot.classList.toggle("active", parseInt(dot.dataset.step, 10) === clamped);
        });

        updateFooter();
        updateSummary();
    }

    function closeSetupWizard(sendWelcomeNotif = false) {
        const screen = document.querySelector(".setUpScreen");
        if (!screen) return;

        localStorage.setItem("setupCompleted", "1");
        localStorage.setItem("setupLang", state.lang);

        screen.classList.remove("open");
        screen.classList.add("closing");

        setTimeout(() => {
            screen.classList.remove("visible", "closing");
            if (typeof window.unlockAnimWA === "function") {
                try {
                    window.unlockAnimWA();
                } catch {}
            }
            if (sendWelcomeNotif && typeof window.addNotification === "function") {
                const t = I18N[state.lang] || I18N.en;
                setTimeout(() => {
                    window.addNotification(
                        "./originData/iconPacks/exquisite_icons/com.android.settings.png",
                        t.notifTitle,
                        t.notifBody,
                        "app_settings"
                    );
                }, 320);
            }
        }, 360);
    }

    function openSetupWizard() {
        const screen = document.querySelector(".setUpScreen");
        if (!screen) return;

        state.step = 0;
        syncUIControls();
        updateI18n();
        goToStep(0);

        // Restart SVG stroke animation smoothly
        const svg = screen.querySelector(".hello__svg");
        if (svg) {
            svg.style.animation = "none";
            svg.offsetHeight;
            svg.style.animation = "";
        }

        screen.classList.remove("closing");
        screen.classList.add("visible");
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                screen.classList.add("open");
            });
        });
    }
    window.openSetupWizard = openSetupWizard;

    function bindEvents() {
        const screen = document.querySelector(".setUpScreen");
        if (!screen || screen.dataset.bound === "1") return;
        screen.dataset.bound = "1";

        // Populate fast wallpaper thumbnails
        const wpStrip = document.getElementById("setupWpStrip");
        if (wpStrip && !wpStrip.children.length) {
            WALLPAPERS.forEach((wp) => {
                const btn = document.createElement("button");
                btn.type = "button";
                btn.className = "setup-wp-item";
                btn.dataset.wp = wp.full;
                btn.style.backgroundImage = `url('${wp.thumb}')`;
                btn.addEventListener("click", () => {
                    applyWallpaper(wp.full);
                    syncUIControls();
                });
                wpStrip.appendChild(btn);
            });
        }

        screen.querySelectorAll(".setup-lang-btn").forEach((btn) => {
            btn.addEventListener("click", () => {
                state.lang = btn.dataset.lang;
                localStorage.setItem("setupLang", state.lang);
                updateI18n();
            });
        });

        screen.querySelectorAll(".setup-dot").forEach((dot) => {
            dot.addEventListener("click", () => goToStep(parseInt(dot.dataset.step, 10)));
        });

        screen.querySelectorAll("[data-perf]").forEach((btn) => {
            btn.addEventListener("click", () => {
                applyPerfMode(btn.dataset.perf, true);
                syncUIControls();
            });
        });

        screen.querySelectorAll("[data-theme]").forEach((btn) => {
            btn.addEventListener("click", () => {
                applyTheme(btn.dataset.theme === "dark");
                syncUIControls();
            });
        });

        screen.querySelectorAll("[data-iconpack]").forEach((btn) => {
            btn.addEventListener("click", () => {
                applyIconPack(btn.dataset.iconpack);
                syncUIControls();
            });
        });

        screen.querySelectorAll("[data-unlock]").forEach((btn) => {
            btn.addEventListener("click", () => {
                applyUnlockAnim(btn.dataset.unlock);
                syncUIControls();
            });
        });

        screen.querySelectorAll("[data-navchoice]").forEach((btn) => {
            btn.addEventListener("click", () => {
                applyNav(btn.dataset.navchoice);
                syncUIControls();
            });
        });

        const fpsSw = document.getElementById("setupFpsSwitch");
        if (fpsSw) {
            fpsSw.addEventListener("click", () => {
                setFpsMonitor(!state.fpsOverlay);
                syncUIControls();
            });
        }

        const fpSw = document.getElementById("setupFpSwitch");
        if (fpSw) {
            fpSw.addEventListener("click", () => {
                applyFingerprint(!state.fingerprint);
                syncUIControls();
            });
        }

        const speedSlider = document.getElementById("setupSpeedSlider");
        if (speedSlider) {
            speedSlider.addEventListener("input", () => {
                applySpeed(speedSlider.value);
                updateSummary();
            });
        }

        const nameInput = document.getElementById("setupDeviceName");
        if (nameInput) {
            nameInput.addEventListener("input", () => {
                applyDeviceName(nameInput.value);
            });
        }

        document.getElementById("setupBackBtn")?.addEventListener("click", () => goToStep(state.step - 1));
        document.getElementById("setupNextBtn")?.addEventListener("click", () => {
            if (state.step < 3) goToStep(state.step + 1);
            else closeSetupWizard(true);
        });
        document.getElementById("setupSkipBtn")?.addEventListener("click", () => {
            applyPerfMode("balanced", true);
            closeSetupWizard(true);
        });
    }

    window.addEventListener("DOMContentLoaded", () => {
        // Apply saved perfMode immediately
        applyPerfMode(state.perfMode, false);
        if (localStorage.getItem("speedAnimation")) {
            applySpeed(localStorage.getItem("speedAnimation"));
        }
        if (state.fpsOverlay) {
            setFpsMonitor(true);
        }
        bindEvents();
        updateI18n();
    });
})();
