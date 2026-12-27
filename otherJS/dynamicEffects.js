/* ======================================================
   OriginWEB Dynamic Effects Controller
   Applies real OriginOS 5/6/7-inspired effects cleanly
   using compositor-only transform + opacity animations
   ====================================================== */
(function () {
    const DE_DEFAULTS = {
        transition: "default", // default | efficient | instant
        screenAnim: "center", // center | top | instant
        material: "natural", // realistic | natural | soft | opaque
        glow: true,
        ripple: true,
        glint: true,
        spring: true,
    };

    function loadDE() {
        try {
            const raw = localStorage.getItem("dynamicEffects_v1");
            if (raw) return {...DE_DEFAULTS, ...JSON.parse(raw)};
        } catch {}
        return {...DE_DEFAULTS};
    }

    function saveDE(cfg) {
        try {
            localStorage.setItem("dynamicEffects_v1", JSON.stringify(cfg));
        } catch {}
    }

    let de = loadDE();
    let glowEl = null;
    let glowTimer = 0;
    const ripplePool = [];
    let rippleIdx = 0;

    function ensureOverlays() {
        const phone = document.getElementById("phone");
        if (!phone) return;

        if (!glowEl) {
            glowEl = document.createElement("div");
            glowEl.id = "owDynamicGlow";
            phone.appendChild(glowEl);
        }
        if (!ripplePool.length) {
            for (let i = 0; i < 4; i++) {
                const r = document.createElement("div");
                r.className = "ow-ripple";
                phone.appendChild(r);
                ripplePool.push(r);
            }
        }
    }

    function triggerGlow(clientX, clientY) {
        if (!de.glow || !glowEl) return;
        const phone = document.getElementById("phone");
        if (!phone) return;
        const rect = phone.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

        glowEl.style.transform = `translate3d(${x}px, ${y}px, 0) scale(1)`;
        glowEl.classList.add("active");
        clearTimeout(glowTimer);
        glowTimer = setTimeout(() => {
            glowEl.classList.remove("active");
        }, 220);
    }

    function triggerRipple(clientX, clientY) {
        if (!de.ripple || !ripplePool.length) return;
        const phone = document.getElementById("phone");
        if (!phone) return;
        const rect = phone.getBoundingClientRect();
        const x = clientX - rect.left;
        const y = clientY - rect.top;
        if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

        const r = ripplePool[rippleIdx % ripplePool.length];
        rippleIdx++;
        r.style.setProperty("--rx", `${x}px`);
        r.style.setProperty("--ry", `${y}px`);
        r.classList.remove("play");
        // Single lightweight restart on pooled element
        void r.offsetWidth;
        r.classList.add("play");
    }

    function applyDE(updateSpeed = true) {
        const b = document.body;
        const phone = document.getElementById("phone");

        // Transition profile
        b.classList.remove("tr-default", "tr-efficient", "tr-instant");
        b.classList.add(`tr-${de.transition}`);
        if (updateSpeed) {
            const speedMap = {default: "1", efficient: "0.5", instant: "0.1"};
            const v = speedMap[de.transition] || "1";
            if (typeof applyGlobalAnimSpeed === "function") {
                applyGlobalAnimSpeed(v);
            } else {
                document.documentElement.style.setProperty("--bg-speedAnimation", v);
                if (typeof speed !== "undefined") speed = parseFloat(v);
                localStorage.setItem("speedAnimation", v);
            }
        }

        // Material style
        b.classList.remove("mat-realistic", "mat-natural", "mat-soft", "mat-opaque");
        b.classList.add(`mat-${de.material}`);

        // Toggles
        b.classList.toggle("fx-glint", !!de.glint);
        b.classList.toggle("no-spring", !de.spring);

        if (phone) {
            phone.classList.remove("screenAnim-center", "screenAnim-top", "screenAnim-instant");
            phone.classList.add(`screenAnim-${de.screenAnim}`);
        }

        syncUI();
    }

    function syncUI() {
        const page = document.getElementById("app_SettingsAppDynamicEffects");
        if (!page) return;

        page.querySelectorAll("[data-de-tr]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.deTr === de.transition);
        });
        page.querySelectorAll("[data-de-screen]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.deScreen === de.screenAnim);
        });
        page.querySelectorAll("[data-de-mat]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.deMat === de.material);
        });
        page.querySelectorAll("[data-de-toggle]").forEach((sw) => {
            const key = sw.dataset.deToggle;
            sw.classList.toggle("active", !!de[key]);
        });

        const badge = document.getElementById("deStatusSub");
        // Sync native OriginOS .select dropdowns
        const syncSelect = (selName, attrName, val) => {
            const sel = document.querySelector(`#app_SettingsAppDynamicEffects .select[name='${selName}']`);
            if (!sel) return;
            const cur = sel.querySelector(".currentValue");
            sel.querySelectorAll(".itemChild").forEach((it) => {
                const match = it.getAttribute(attrName) === val;
                it.classList.toggle("active", match);
                if (match && cur) cur.textContent = it.textContent;
            });
        };
        syncSelect("deTransition", "data-de-tr", de.transition);
        syncSelect("deScreenAnim", "data-de-screen", de.screenAnim);
        syncSelect("deMaterial", "data-de-mat", de.material);

        document.querySelectorAll("#app_SettingsAppDynamicEffects [data-de-toggle]").forEach((el) => {
            el.classList.toggle("active", !!de[el.dataset.deToggle]);
        });
    }

    function wireNativeSelect(page, selName, attrName, key) {
        const sel = page.querySelector(`.select[name='${selName}']`);
        if (!sel || sel.dataset.deBound === "1") return;
        sel.dataset.deBound = "1";
        const box = sel.querySelector(".selectBoxs");
        const cur = sel.querySelector(".currentValue");
        sel.addEventListener("click", (e) => {
            if (e.target.closest(".selectTrigger")) {
                page.querySelectorAll(".selectBoxs.open").forEach((b) => {
                    if (b !== box) b.classList.remove("open");
                });
                box.classList.toggle("open");
            }
        });
        box.querySelectorAll(".itemChild").forEach((it) => {
            it.addEventListener("click", () => {
                const v = it.getAttribute(attrName);
                de[key] = v;
                if (cur) cur.textContent = it.textContent;
                box.querySelectorAll(".itemChild").forEach((x) => x.classList.remove("active"));
                it.classList.add("active");
                saveDE(de);
                applyDE();
                setTimeout(() => box.classList.remove("open"), 160);
            });
        });
    }

    /* ============================================================
       Deep Animation Bezier Editor (1-to-1 modal card style)
       ============================================================ */
    const CURVE_DEFAULTS = {
        open: {x1: 0.387, y1: 0.086, x2: 0.558, y2: 1.012, dur: 380},
        close: {x1: 0.4, y1: 0.0, x2: 0.2, y2: 1.0, dur: 320},
        spring: {x1: 0.34, y1: 1.36, x2: 0.64, y2: 1.0, dur: 500},
    };
    const CURVE_TITLES = {
        open: "Create a bezier curve for opening app animation:",
        close: "Create a bezier curve for closing app animation:",
        spring: "Create a bezier curve for spring animation:",
    };
    const CURVE_STORE = "deepAnimCurves";

    function loadCurves() {
        try {
            const raw = JSON.parse(localStorage.getItem(CURVE_STORE) || "{}");
            return {
                open: {...CURVE_DEFAULTS.open, ...(raw.open || {})},
                close: {...CURVE_DEFAULTS.close, ...(raw.close || {})},
                spring: {...CURVE_DEFAULTS.spring, ...(raw.spring || {})},
            };
        } catch {
            return {
                open: {...CURVE_DEFAULTS.open},
                close: {...CURVE_DEFAULTS.close},
                spring: {...CURVE_DEFAULTS.spring},
            };
        }
    }

    function fmtBezier(c) {
        return `cubic-bezier(${c.x1.toFixed(3)}, ${c.y1.toFixed(3)}, ${c.x2.toFixed(3)}, ${c.y2.toFixed(3)})`;
    }

    function applyCurvesToCSS(curves) {
        const r = document.documentElement.style;
        r.setProperty("--de-open-curve", fmtBezier(curves.open));
        r.setProperty("--de-close-curve", fmtBezier(curves.close));
        r.setProperty("--de-spring-curve", fmtBezier(curves.spring));
        r.setProperty("--de-open-dur", `${curves.open.dur}ms`);
        r.setProperty("--de-close-dur", `${curves.close.dur}ms`);
        r.setProperty("--de-spring-dur", `${curves.spring.dur}ms`);
    }

    function bindDeepAnimEditor() {
        const page = document.getElementById("app_SettingsAppDeepAnimation");
        if (!page || page.dataset.daBound === "1") return;
        page.dataset.daBound = "1";

        const saved = loadCurves();
        const draft = {
            open: {...saved.open},
            close: {...saved.close},
            spring: {...saved.spring},
        };
        applyCurvesToCSS(saved);
        let activeTab = "open";

        const svg = document.getElementById("daCurveSvg");
        const gridG = document.getElementById("daGrid");
        const pathEl = document.getElementById("daCurvePath");
        const l1 = document.getElementById("daHandleLine1");
        const l2 = document.getElementById("daHandleLine2");
        const h1 = document.getElementById("daP1");
        const h2 = document.getElementById("daP2");
        const titleEl = document.getElementById("daSheetTitle");
        const inputEl = document.getElementById("daBezierInput");
        const durEl = document.getElementById("daDur");
        const durVal = document.getElementById("daDurVal");
        const submitBtn = document.getElementById("daSubmitBtn");
        const cancelBtn = document.getElementById("daResetBtn");

        // Exact square 4×4 coordinate system: (0,0) -> (36,224), (1,1) -> (224,36)
        const GX = 36,
            GW = 188,
            GY0 = 224,
            GH = 188;
        const toSvg = (x, y) => [GX + x * GW, GY0 - y * GH];
        const fromSvg = (sx, sy) => [
            Math.max(0, Math.min(1, (sx - GX) / GW)),
            Math.max(-0.2, Math.min(1.3, (GY0 - sy) / GH)),
        ];

        if (gridG && !gridG.childNodes.length) {
            const ns = "http://www.w3.org/2000/svg";
            for (let i = 0; i <= 4; i++) {
                const vx = GX + (GW * i) / 4;
                const vl = document.createElementNS(ns, "line");
                vl.setAttribute("x1", vx);
                vl.setAttribute("y1", GY0 - GH);
                vl.setAttribute("x2", vx);
                vl.setAttribute("y2", GY0);
                vl.setAttribute("class", "da-grid-line");
                gridG.appendChild(vl);

                const hy = GY0 - (GH * i) / 4;
                const hl = document.createElementNS(ns, "line");
                hl.setAttribute("x1", GX);
                hl.setAttribute("y1", hy);
                hl.setAttribute("x2", GX + GW);
                hl.setAttribute("y2", hy);
                hl.setAttribute("class", "da-grid-line");
                gridG.appendChild(hl);
            }
        }

        function render(updateInput = true) {
            const c = draft[activeTab];
            const [sx1, sy1] = toSvg(c.x1, c.y1);
            const [sx2, sy2] = toSvg(c.x2, c.y2);
            pathEl.setAttribute("d", `M ${GX} ${GY0} C ${sx1.toFixed(1)} ${sy1.toFixed(1)}, ${sx2.toFixed(1)} ${sy2.toFixed(1)}, ${GX + GW} ${GY0 - GH}`);
            l1.setAttribute("x2", sx1.toFixed(1));
            l1.setAttribute("y2", sy1.toFixed(1));
            l2.setAttribute("x2", sx2.toFixed(1));
            l2.setAttribute("y2", sy2.toFixed(1));
            h1.setAttribute("cx", sx1.toFixed(1));
            h1.setAttribute("cy", sy1.toFixed(1));
            h2.setAttribute("cx", sx2.toFixed(1));
            h2.setAttribute("cy", sy2.toFixed(1));
            if (titleEl) titleEl.textContent = CURVE_TITLES[activeTab];
            if (updateInput && inputEl) inputEl.value = fmtBezier(c);
            if (durEl) durEl.value = String(c.dur);
            if (durVal) durVal.textContent = `${c.dur} ms`;
            page.querySelectorAll(".da-tab").forEach((t) => {
                t.classList.toggle("active", t.dataset.daTab === activeTab);
            });
        }

        // Parse typed/pasted cubic-bezier(x1, y1, x2, y2)
        inputEl?.addEventListener("input", () => {
            const m = inputEl.value.match(/(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)\s*,\s*(-?\d*\.?\d+)/);
            if (!m) return;
            draft[activeTab].x1 = Math.max(0, Math.min(1, parseFloat(m[1])));
            draft[activeTab].y1 = Math.max(-0.5, Math.min(1.6, parseFloat(m[2])));
            draft[activeTab].x2 = Math.max(0, Math.min(1, parseFloat(m[3])));
            draft[activeTab].y2 = Math.max(-0.5, Math.min(1.6, parseFloat(m[4])));
            render(false);
        });

        let dragging = null;
        const pointerToSvg = (e) => {
            const pt = svg.createSVGPoint();
            pt.x = e.clientX;
            pt.y = e.clientY;
            const loc = pt.matrixTransform(svg.getScreenCTM().inverse());
            return [loc.x, loc.y];
        };

        [h1, h2].forEach((handle) => {
            handle.addEventListener("pointerdown", (e) => {
                dragging = handle.dataset.handle;
                handle.setPointerCapture(e.pointerId);
                e.stopPropagation();
            });
            handle.addEventListener("pointermove", (e) => {
                if (!dragging || dragging !== handle.dataset.handle) return;
                const [sx, sy] = pointerToSvg(e);
                const [nx, ny] = fromSvg(sx, sy);
                if (dragging === "p1") {
                    draft[activeTab].x1 = nx;
                    draft[activeTab].y1 = ny;
                } else {
                    draft[activeTab].x2 = nx;
                    draft[activeTab].y2 = ny;
                }
                render(true);
            });
            handle.addEventListener("pointerup", () => (dragging = null));
            handle.addEventListener("pointercancel", () => (dragging = null));
        });

        page.querySelectorAll(".da-tab").forEach((tab) => {
            tab.addEventListener("click", () => {
                activeTab = tab.dataset.daTab;
                render(true);
            });
        });

        durEl?.addEventListener("input", () => {
            draft[activeTab].dur = parseInt(durEl.value, 10) || 380;
            render(false);
        });

        submitBtn?.addEventListener("click", () => {
            saved[activeTab] = {...draft[activeTab]};
            localStorage.setItem(CURVE_STORE, JSON.stringify(saved));
            applyCurvesToCSS(saved);
            if (typeof tb_system === "function") tb_system("Curve applied", 900);
        });

        cancelBtn?.addEventListener("click", () => {
            const isSame = fmtBezier(draft[activeTab]) === fmtBezier(saved[activeTab]) && draft[activeTab].dur === saved[activeTab].dur;
            draft[activeTab] = isSame ? {...CURVE_DEFAULTS[activeTab]} : {...saved[activeTab]};
            render(true);
        });

        render(true);
    }

    /* ============================================================
       Popular Languages — English is primary/default, Russian included
       Full Settings + common UI translation
       ============================================================ */
    const LANGS = [
        {
            code: "en", name: "English", sub: "English (Default)",
            settings: "Settings", about: "About", aboutSub: "OS information • phone name • website version",
            animation: "Animation", soundTitle: "Sounds & vibration", display: "Display & brightness",
            homeLockWp: "Home screen, lock screen & wallpaper", sysMgmt: "System management & upgrade",
            languages: "Languages", dynamicEffects: "Dynamic effects", enhancedFx: "Enhanced dynamic effects",
            homeTransition: "Home screen transition", screenOnOff: "Screen on/off animation",
            dynMaterial: "Dynamic material", effects: "Effects", unlockAnimSpeed: "Unlock animation & speed",
            deepAnim: "Deep animation tuning", deepAnimSub: "Bezier curves & springs",
            fpSecurity: "Fingerprint & security", soundMode: "Sound mode", volume: "Volume",
            vibration: "Vibration & haptics", sysSounds: "System sounds",
            hiddenNavBg: "Hidden system navigation background",
            dict: {}
        },
        {
            code: "ru", name: "Русский", sub: "Russian",
            settings: "Настройки", about: "О телефоне", aboutSub: "Информация об ОС • имя устройства • версия",
            animation: "Анимация", soundTitle: "Звуки и вибрация", display: "Экран и яркость",
            homeLockWp: "Рабочий стол, экран блокировки и обои", sysMgmt: "Управление системой и обновление",
            languages: "Языки", dynamicEffects: "Динамические эффекты", enhancedFx: "Улучшенные эффекты",
            homeTransition: "Переход рабочего стола", screenOnOff: "Анимация вкл./выкл. экрана",
            dynMaterial: "Динамический материал", effects: "Эффекты", unlockAnimSpeed: "Анимация и скорость разблокировки",
            deepAnim: "Тонкая настройка анимации", deepAnimSub: "Кривые Безье и пружины",
            fpSecurity: "Отпечаток и безопасность", soundMode: "Режим звука", volume: "Громкость",
            vibration: "Вибрация и тактильный отклик", sysSounds: "Системные звуки",
            hiddenNavBg: "Скрывать фон системной навигации",
            dict: {
                "0.1× — 5.0× (higher = slower)": "0.1× — 5.0× (больше = медленнее)",
                "About": "О телефоне",
                "About this version": "Об этой версии",
                "Action button": "Кнопка действия",
                "Adaptive color temperature": "Адаптивная цветовая температура",
                "Advanced blur": "Расширенное размытие",
                "Alarm": "Будильник",
                "Always on display": "Всегда включённый экран",
                "Always on display style": "Стиль всегда включённого экрана",
                "Animation": "Анимация",
                "Animation speed": "Скорость анимации",
                "Blur intensity": "Сила размытия",
                "Tap preview to replay": "Нажмите на предпросмотр, чтобы повторить",
                "Anti-fatigue brightness": "Защита от усталости глаз",
                "App name:": "Имя приложения:",
                "Appearance": "Оформление",
                "Auto-brightness": "Автояркость",
                "Auto-rotate screen": "Автоповорот экрана",
                "Auto-screen off": "Автоблокировка экрана",
                "Bezier curves & springs": "Кривые Безье и пружины",
                "Blurred animation when opening app": "Размытие при открытии приложений",
                "Bold text": "Жирный шрифт",
                "Border radius phone": "Скругление рамки телефона",
                "Brightness": "Яркость",
                "Browser": "Браузер",
                "Cancel": "Отмена",
                "Change password": "Изменить пароль",
                "Charging sound": "Звук зарядки",
                "Classic": "Классический",
                "Color temperature": "Цветовая температура",
                "Controls center": "Центр управления",
                "Cool": "Холодный",
                "Crystal optical lens refraction": "Оптическое преломление стекла",
                "Dark": "Тёмная",
                "Dark mode": "Тёмная тема",
                "Deep animation tuning": "Тонкая настройка анимации",
                "Developer options": "Для разработчиков",
                "Dim screen below minimum for night use": "Снижение яркости ниже минимума ночью",
                "Disable blur": "Отключить размытие",
                "Display & brightness": "Экран и яркость",
                "Do Not Disturb": "Не беспокоить",
                "Done": "Готово",
                "Home screen grid": "Сетка рабочего стола",
                "Grid": "Сетка",
                "Icon style": "Стиль иконок",
                "Minimal": "Минимальный",
                "Exquisite": "Изящный",
                "Control center": "Центр управления",
                "Controls center": "Центр управления",
                "Control center style": "Стиль центра управления", "Frosted backdrop": "Размытие под шторкой", "Dim wallpaper in dark theme": "Приглушать обои в тёмной теме", "Softens wallpaper brightness in dark mode": "Снижает яркость обоев в тёмном режиме",
                "Dark": "Тёмный",
                "Light": "Светлый",
                "Don't show text": "Не показывать подписи",
                "Double tap to turn on/off screen": "Двойное касание для вкл./выкл. экрана",
                "Duration": "Длительность",
                "Dynamic effects": "Динамические эффекты",
                "Dynamic glow": "Динамическое свечение",
                "Dynamic material": "Динамический материал",
                "Edit home screen": "Редактировать рабочий стол",
                "Effects": "Эффекты",
                "Enabling this option may reduce performance.": "Включение может снизить производительность.",
                "Enhanced dynamic effects": "Улучшенные эффекты",
                "Extra dim": "Экстра-затемнение",
                "Eye comfort & protection": "Комфорт и защита зрения",
                "Eye protection": "Защита зрения",
                "Eye protection intensity": "Интенсивность защиты зрения",
                "Fingerprint": "Отпечаток пальца",
                "Fingerprint & security": "Отпечаток и безопасность",
                "Fingerprint animation": "Анимация отпечатка пальца",
                "Focus": "Фокус",
                "Font & display size": "Шрифт и масштаб",
                "Font size": "Размер шрифта",
                "Fullscreen mode": "Полноэкранный режим",
                "GPU": "ГП",
                "Glint sheen": "Перелив света",
                "Gradually warm screen before bedtime": "Постепенно теплеет перед сном",
                "Haptic feedback": "Тактильный отклик",
                "HarmonyOS controls center": "Центр управления HarmonyOS",
                "Height phone": "Высота телефона",
                "Hidden system navigation background": "Скрывать фон системной навигации",
                "Home screen": "Рабочий стол",
                "Home screen transition": "Переход рабочего стола",
                "Home screen, lock screen & wallpaper": "Рабочий стол, экран блокировки и обои",
                "Icon": "Иконки",
                "Icon size:": "Размер иконок:",
                "Keep screen on while looking": "Не выключать экран при взгляде",
                "Keyboard haptics": "Вибрация клавиатуры",
                "Keypad touch tone": "Звук клавиш",
                "Languages": "Языки",
                "Light": "Светлая",
                "Liquid glass": "Жидкое стекло",
                "Lock screen": "Экран блокировки",
                "Match white point to ambient light": "Подстраивать баланс белого под свет",
                "Media": "Мультимедиа",
                "More info": "Подробнее",
                "Normal": "Обычный",
                "Not recommended on low-end devices.": "Не рекомендуется на слабых устройствах.",
                "Notification": "Уведомления",
                "OS information • phone name • website version": "Информация об ОС • имя устройства • версия",
                "Off": "Выкл.",
                "On": "Вкл.",
                "Opacity": "Прозрачность",
                "Other": "Другое",
                "Password & security": "Пароль и безопасность",
                "Password and security": "Пароль и безопасность",
                "Phone shadow": "Тень телефона",
                "Professional": "Профессиональный",
                "Real Liquid Glass": "Настоящее жидкое стекло",
                "Reduce blue light with warmer colors": "Снижает синий свет тёплыми оттенками",
                "Refraction strength": "Сила преломления",
                "Ring": "Звонок",
                "Ringtone": "Мелодия звонка",
                "Rounded corner:": "Скругление углов:",
                "Scale": "Гамма",
                "Scheduled": "По расписанию",
                "Screen & color": "Экран и цвет",
                "Screen color mode": "Цветовой режим экрана",
                "Screen lock sound": "Звук блокировки",
                "Screen on/off animation": "Анимация вкл./выкл. экрана",
                "Screen refresh rate": "Частота обновления",
                "Screen resolution": "Разрешение экрана",
                "Settings": "Настройки",
                "Silent": "Без звука",
                "Sleep comfort mode": "Комфорт перед сном",
                "Smart": "Умная",
                "Softens peak brightness over time": "Плавно смягчает пиковую яркость",
                "Sound & vibration": "Звук и вибрация",
                "Sound mode": "Режим звука",
                "Sounds & vibration": "Звуки и вибрация",
                "Spring motion": "Пружинное движение",
                "Standard": "Стандартный",
                "Submit": "Применить",
                "Sunset to sunrise": "От заката до рассвета",
                "System corner radius:": "Скругление системы:",
                "System management & upgrade": "Управление системой и обновление",
                "System navigation": "Системная навигация",
                "System sounds": "Системные звуки",
                "System style": "Стиль системы",
                "Touch ripple": "Волна касания",
                "Touch sounds": "Звуки нажатия",
                "Unlock animation": "Анимация разблокировки",
                "Unlock animation & speed": "Анимация и скорость разблокировки",
                "Upload your video for lock screen wallpaper": "Загрузите видео для обоев блокировки",
                "Upload your wallpaper": "Загрузите свои обои",
                "Vibrate on ring": "Вибрация при звонке",
                "Vibration": "Вибрация",
                "Vibration & haptics": "Вибрация и тактильный отклик",
                "Vibration intensity": "Интенсивность вибрации",
                "Vivid": "Яркий",
                "Volume": "Громкость",
                "Wallpaper": "Обои",
                "Warm": "Тёплый",
                "Width phone": "Ширина телефона",
                "darken wallpaper in dark mode": "Затемнять обои в тёмной теме",
                "dynamic effects": "Динамические эффекты",
                "home screen and lock screen settings": "Настройки рабочего стола и блокировки",
                "lock screen password": "Пароль экрана блокировки",
                "phone color": "Цвет телефона",
                "source code": "Исходный код",
                "system style": "Стиль системы"
            }
        },
        {
            code: "zh", name: "中文", sub: "Chinese",
            settings: "设置", about: "关于手机", aboutSub: "系统信息 • 设备名称 • 版本",
            animation: "动画", soundTitle: "声音与振动", display: "显示与亮度",
            homeLockWp: "桌面、锁屏与壁纸", sysMgmt: "系统管理与升级",
            languages: "语言", dynamicEffects: "动态效果", enhancedFx: "增强动态效果",
            homeTransition: "桌面切换动画", screenOnOff: "亮屏/息屏动画",
            dynMaterial: "动态材质", effects: "光影效果", unlockAnimSpeed: "解锁动画与速度",
            deepAnim: "深度动画调节", deepAnimSub: "贝塞尔曲线与弹簧",
            fpSecurity: "指纹与安全", soundMode: "声音模式", volume: "音量",
            vibration: "振动与触感", sysSounds: "系统提示音",
            hiddenNavBg: "隐藏系统导航背景",
            dict: {
                "Animation speed": "动画速度", "Unlock animation": "解锁动画",
                "Blurred animation when opening app": "打开应用模糊动画", "Advanced blur": "高级模糊",
                "System navigation": "系统导航", "Developer options": "开发者选项",
                "Password & security": "密码与安全", "Wallpaper": "壁纸", "Lock screen": "锁屏",
                "Theme": "主题", "Font": "字体", "Dark mode": "深色模式", "Brightness": "亮度",
                "Media": "媒体", "Ringtone": "铃声", "Notification": "通知", "Alarm": "闹钟",
                "Vibrate on ring": "来电振动", "Haptic feedback": "触感反馈", "Keyboard haptics": "键盘触感",
                "Vibration intensity": "振动强度", "Keypad touch tone": "拨号键音",
                "Screen lock sound": "锁屏声音", "Charging sound": "充电提示音", "Touch sounds": "触摸提示音",
                "Do Not Disturb": "勿扰模式", "Duration": "时长", "Dynamic glow": "动态光效",
                "Touch ripple": "触摸涟漪", "Glint sheen": "流光效果", "Spring motion": "弹簧动画"
            }
        },
        {
            code: "es", name: "Español", sub: "Spanish",
            settings: "Ajustes", about: "Acerca del teléfono", aboutSub: "Sistema • nombre • versión",
            animation: "Animación", soundTitle: "Sonido y vibración", display: "Pantalla y brillo",
            homeLockWp: "Inicio, bloqueo y fondo", sysMgmt: "Sistema y actualización",
            languages: "Idiomas", dynamicEffects: "Efectos dinámicos", enhancedFx: "Efectos mejorados",
            homeTransition: "Transición de inicio", screenOnOff: "Animación de pantalla",
            dynMaterial: "Material dinámico", effects: "Efectos", unlockAnimSpeed: "Desbloqueo y velocidad",
            deepAnim: "Ajuste avanzado de animación", deepAnimSub: "Curvas Bézier y resortes",
            fpSecurity: "Huella y seguridad", soundMode: "Modo de sonido", volume: "Volumen",
            vibration: "Vibración y háptica", sysSounds: "Sonidos del sistema",
            hiddenNavBg: "Ocultar fondo de navegación",
            dict: {
                "Animation speed": "Velocidad de animación", "Unlock animation": "Animación de desbloqueo",
                "Blurred animation when opening app": "Desenfoque al abrir apps", "Advanced blur": "Desenfoque avanzado",
                "System navigation": "Navegación del sistema", "Developer options": "Opciones de desarrollador",
                "Password & security": "Contraseña y seguridad", "Wallpaper": "Fondo de pantalla", "Lock screen": "Pantalla de bloqueo",
                "Media": "Multimedia", "Ringtone": "Tono de llamada", "Notification": "Notificación", "Alarm": "Alarma",
                "Vibrate on ring": "Vibrar al sonar", "Haptic feedback": "Respuesta háptica", "Keyboard haptics": "Háptica del teclado",
                "Vibration intensity": "Intensidad de vibración", "Keypad touch tone": "Tono del teclado",
                "Screen lock sound": "Sonido de bloqueo", "Charging sound": "Sonido de carga", "Touch sounds": "Sonidos táctiles",
                "Do Not Disturb": "No molestar", "Duration": "Duración", "Dynamic glow": "Brillo dinámico",
                "Touch ripple": "Onda táctil", "Glint sheen": "Reflejo de luz", "Spring motion": "Movimiento elástico"
            }
        },
        {
            code: "fr", name: "Français", sub: "French",
            settings: "Paramètres", about: "À propos", aboutSub: "Système • nom • version",
            animation: "Animation", soundTitle: "Son et vibration", display: "Affichage et luminosité",
            homeLockWp: "Écran d'accueil et fond", sysMgmt: "Système et mise à jour",
            languages: "Langues", dynamicEffects: "Effets dynamiques", enhancedFx: "Effets améliorés",
            homeTransition: "Transition d'accueil", screenOnOff: "Animation d'écran",
            dynMaterial: "Matériau dynamique", effects: "Effets", unlockAnimSpeed: "Déverrouillage et vitesse",
            deepAnim: "Réglage avancé des animations", deepAnimSub: "Courbes de Bézier et ressorts",
            fpSecurity: "Empreinte et sécurité", soundMode: "Mode sonore", volume: "Volume",
            vibration: "Vibration et haptique", sysSounds: "Sons système",
            hiddenNavBg: "Masquer le fond de navigation",
            dict: {
                "Animation speed": "Vitesse d'animation", "Unlock animation": "Animation de déverrouillage",
                "System navigation": "Navigation système", "Developer options": "Options développeur",
                "Password & security": "Mot de passe et sécurité", "Wallpaper": "Fond d'écran", "Lock screen": "Écran verrouillé",
                "Media": "Média", "Ringtone": "Sonnerie", "Notification": "Notification", "Alarm": "Alarme",
                "Vibrate on ring": "Vibrer en sonnerie", "Haptic feedback": "Retour haptique", "Keyboard haptics": "Haptique clavier",
                "Vibration intensity": "Intensité de vibration", "Keypad touch tone": "Son des touches",
                "Screen lock sound": "Son de verrouillage", "Charging sound": "Son de charge", "Touch sounds": "Sons tactiles",
                "Do Not Disturb": "Ne pas déranger", "Duration": "Durée", "Dynamic glow": "Lueur dynamique",
                "Touch ripple": "Onde tactile", "Glint sheen": "Reflet lumineux", "Spring motion": "Effet ressort"
            }
        },
        {
            code: "de", name: "Deutsch", sub: "German",
            settings: "Einstellungen", about: "Über das Telefon", aboutSub: "System • Name • Version",
            animation: "Animation", soundTitle: "Ton & Vibration", display: "Display & Helligkeit",
            homeLockWp: "Start-, Sperrbildschirm & Hintergrund", sysMgmt: "System & Update",
            languages: "Sprachen", dynamicEffects: "Dynamische Effekte", enhancedFx: "Erweiterte Effekte",
            homeTransition: "Startbildschirm-Übergang", screenOnOff: "Bildschirmanimation",
            dynMaterial: "Dynamisches Material", effects: "Effekte", unlockAnimSpeed: "Entsperren & Tempo",
            deepAnim: "Erweiterte Animationen", deepAnimSub: "Bézier-Kurven & Federn",
            fpSecurity: "Fingerabdruck & Sicherheit", soundMode: "Tonmodus", volume: "Lautstärke",
            vibration: "Vibration & Haptik", sysSounds: "Systemtöne",
            hiddenNavBg: "Navigationshintergrund ausblenden",
            dict: {
                "Animation speed": "Animationsgeschwindigkeit", "Unlock animation": "Entsperranimation",
                "System navigation": "Systemnavigation", "Developer options": "Entwickleroptionen",
                "Password & security": "Passwort & Sicherheit", "Wallpaper": "Hintergrund", "Lock screen": "Sperrbildschirm",
                "Media": "Medien", "Ringtone": "Klingelton", "Notification": "Benachrichtigung", "Alarm": "Wecker",
                "Vibrate on ring": "Beim Klingeln vibrieren", "Haptic feedback": "Haptisches Feedback", "Keyboard haptics": "Tastaturhaptik",
                "Vibration intensity": "Vibrationsstärke", "Keypad touch tone": "Tastenton",
                "Screen lock sound": "Sperrton", "Charging sound": "Ladeton", "Touch sounds": "Berührungstöne",
                "Do Not Disturb": "Nicht stören", "Duration": "Dauer", "Dynamic glow": "Dynamisches Leuchten",
                "Touch ripple": "Tipp-Welle", "Glint sheen": "Lichtglanz", "Spring motion": "Federbewegung"
            }
        },
        {
            code: "ja", name: "日本語", sub: "Japanese",
            settings: "設定", about: "デバイス情報", aboutSub: "OS情報 • デバイス名 • バージョン",
            animation: "アニメーション", soundTitle: "サウンドとバイブレーション", display: "画面と明るさ",
            homeLockWp: "ホーム・ロック画面と壁紙", sysMgmt: "システム管理と更新",
            languages: "言語", dynamicEffects: "ダイナミック効果", enhancedFx: "強化された効果",
            homeTransition: "ホーム画面切り替え", screenOnOff: "画面オン/オフ",
            dynMaterial: "ダイナミック素材", effects: "効果", unlockAnimSpeed: "ロック解除と速度",
            deepAnim: "アニメーション詳細設定", deepAnimSub: "ベジェ曲線とスプリング",
            fpSecurity: "指紋とセキュリティ", soundMode: "サウンドモード", volume: "音量",
            vibration: "バイブレーション", sysSounds: "システム音",
            hiddenNavBg: "ナビゲーション背景を非表示",
            dict: {
                "Animation speed": "アニメーション速度", "Unlock animation": "ロック解除アニメーション",
                "System navigation": "システムナビゲーション", "Developer options": "開発者向けオプション",
                "Password & security": "パスワードとセキュリティ", "Wallpaper": "壁紙", "Lock screen": "ロック画面",
                "Media": "メディア", "Ringtone": "着信音", "Notification": "通知", "Alarm": "アラーム",
                "Vibrate on ring": "着信時にバイブ", "Haptic feedback": "触覚フィードバック", "Keyboard haptics": "キーボード触覚",
                "Vibration intensity": "振動の強さ", "Keypad touch tone": "キーパッド音",
                "Screen lock sound": "画面ロック音", "Charging sound": "充電音", "Touch sounds": "タッチ音",
                "Do Not Disturb": "サイレントモード", "Duration": "時間", "Dynamic glow": "ダイナミックグロー",
                "Touch ripple": "タッチ波紋", "Glint sheen": "光沢", "Spring motion": "スプリング動作"
            }
        },
        {
            code: "ko", name: "한국어", sub: "Korean",
            settings: "설정", about: "휴대전화 정보", aboutSub: "OS 정보 • 기기 이름 • 버전",
            animation: "애니메이션", soundTitle: "소리 및 진동", display: "디스플레이 및 밝기",
            homeLockWp: "홈, 잠금화면 및 배경화면", sysMgmt: "시스템 관리 및 업데이트",
            languages: "언어", dynamicEffects: "다이내믹 효과", enhancedFx: "향상된 효과",
            homeTransition: "홈 화면 전환", screenOnOff: "화면 켜짐/꺼짐",
            dynMaterial: "다이내믹 소재", effects: "효과", unlockAnimSpeed: "잠금 해제 및 속도",
            deepAnim: "애니메이션 세부 설정", deepAnimSub: "베지어 곡선 및 스프링",
            fpSecurity: "지문 및 보안", soundMode: "소리 모드", volume: "음량",
            vibration: "진동 및 햅틱", sysSounds: "시스템 소리",
            hiddenNavBg: "내비게이션 배경 숨기기",
            dict: {
                "Animation speed": "애니메이션 속도", "Unlock animation": "잠금 해제 애니메이션",
                "System navigation": "시스템 내비게이션", "Developer options": "개발자 옵션",
                "Password & security": "비밀번호 및 보안", "Wallpaper": "배경화면", "Lock screen": "잠금화면",
                "Media": "미디어", "Ringtone": "벨소리", "Notification": "알림", "Alarm": "알람",
                "Vibrate on ring": "벨소리 시 진동", "Haptic feedback": "햅틱 피드백", "Keyboard haptics": "키보드 햅틱",
                "Vibration intensity": "진동 세기", "Keypad touch tone": "키패드 터치음",
                "Screen lock sound": "화면 잠금 소리", "Charging sound": "충전 소리", "Touch sounds": "터치 소리",
                "Do Not Disturb": "방해 금지", "Duration": "지속 시간", "Dynamic glow": "다이내믹 글로우",
                "Touch ripple": "터치 물결", "Glint sheen": "빛 반사", "Spring motion": "스프링 모션"
            }
        },
        {
            code: "pt", name: "Português", sub: "Portuguese",
            settings: "Configurações", about: "Sobre o telefone", aboutSub: "Sistema • nome • versão",
            animation: "Animação", soundTitle: "Som e vibração", display: "Tela e brilho",
            homeLockWp: "Início, bloqueio e papel de parede", sysMgmt: "Sistema e atualização",
            languages: "Idiomas", dynamicEffects: "Efeitos dinâmicos", enhancedFx: "Efeitos aprimorados",
            homeTransition: "Transição inicial", screenOnOff: "Animação de tela",
            dynMaterial: "Material dinâmico", effects: "Efeitos", unlockAnimSpeed: "Desbloqueio e velocidade",
            deepAnim: "Ajuste avançado de animação", deepAnimSub: "Curvas Bézier e molas",
            fpSecurity: "Digital e segurança", soundMode: "Modo de som", volume: "Volume",
            vibration: "Vibração e tátil", sysSounds: "Sons do sistema",
            hiddenNavBg: "Ocultar fundo da navegação",
            dict: {
                "Animation speed": "Velocidade da animação", "Unlock animation": "Animação de desbloqueio",
                "System navigation": "Navegação do sistema", "Developer options": "Opções do desenvolvedor",
                "Password & security": "Senha e segurança", "Wallpaper": "Papel de parede", "Lock screen": "Tela de bloqueio",
                "Media": "Mídia", "Ringtone": "Toque", "Notification": "Notificação", "Alarm": "Alarme",
                "Vibrate on ring": "Vibrar ao tocar", "Haptic feedback": "Resposta tátil", "Keyboard haptics": "Tátil do teclado",
                "Vibration intensity": "Intensidade de vibração", "Keypad touch tone": "Tom das teclas",
                "Screen lock sound": "Som de bloqueio", "Charging sound": "Som ao carregar", "Touch sounds": "Sons de toque",
                "Do Not Disturb": "Não perturbe", "Duration": "Duração", "Dynamic glow": "Brilho dinâmico",
                "Touch ripple": "Onda de toque", "Glint sheen": "Reflexo", "Spring motion": "Efeito mola"
            }
        },
        {
            code: "ar", name: "العربية", sub: "Arabic",
            settings: "الإعدادات", about: "حول الهاتف", aboutSub: "النظام • الاسم • الإصدار",
            animation: "الحركة", soundTitle: "الصوت والاهتزاز", display: "الشاشة والسطوع",
            homeLockWp: "الشاشة الرئيسية والقفل والخلفية", sysMgmt: "إدارة النظام والتحديث",
            languages: "اللغات", dynamicEffects: "التأثيرات الديناميكية", enhancedFx: "تأثيرات محسنة",
            homeTransition: "انتقال الشاشة الرئيسية", screenOnOff: "حركة الشاشة",
            dynMaterial: "مادة ديناميكية", effects: "التأثيرات", unlockAnimSpeed: "إلغاء القفل والسرعة",
            deepAnim: "ضبط الحركات المتقدم", deepAnimSub: "منحنيات بيزيه والنوابض",
            fpSecurity: "البصمة والأمان", soundMode: "وضع الصوت", volume: "مستوى الصوت",
            vibration: "الاهتزاز واللمس", sysSounds: "أصوات النظام",
            hiddenNavBg: "إخفاء خلفية التنقل",
            dict: {
                "Animation speed": "سرعة الحركة", "Unlock animation": "حركة إلغاء القفل",
                "System navigation": "التنقل في النظام", "Developer options": "خيارات المطور",
                "Password & security": "كلمة المرور والأمان", "Wallpaper": "الخلفية", "Lock screen": "شاشة القفل",
                "Media": "الوسائط", "Ringtone": "النغمة", "Notification": "الإشعارات", "Alarm": "المنبه",
                "Vibrate on ring": "اهتزاز عند الرنين", "Haptic feedback": "ردود الفعل اللمسية", "Keyboard haptics": "لمس لوحة المفاتيح",
                "Vibration intensity": "شدة الاهتزاز", "Keypad touch tone": "نغمة المفاتيح",
                "Screen lock sound": "صوت القفل", "Charging sound": "صوت الشحن", "Touch sounds": "أصوات اللمس",
                "Do Not Disturb": "عدم الإزعاج", "Duration": "المدة", "Dynamic glow": "توهج ديناميكي",
                "Touch ripple": "تموج اللمس", "Glint sheen": "لمعان الضوء", "Spring motion": "حركة نابضة"
            }
        }
    ];


    // Complete unified translations for ALL UI buttons, settings, editor, control center & labels
    const EXTRA_UI_DICTS = {
        ru: {
            "1 min": "1 мин", "2 min": "2 мин", "5 min": "5 мин", "10 min": "10 мин",
            "15 sec": "15 сек", "30 sec": "30 сек", "60 Hz": "60 Гц", "120 Hz": "120 Гц",
            "AOD Off": "AOD выкл.", "Airplane mode": "Режим полёта", "Bluetooth": "Bluetooth",
            "Blur animation": "Анимация размытия", "Boost mode": "Ускоренный режим",
            "Bright": "Яркий", "Browser storage": "Хранилище браузера",
            "Browser, GPU, etc.": "Браузер, GPU и др.", "CPU": "Процессор",
            "Calculator": "Калькулятор", "Can't get": "Недоступно", "Center": "По центру",
            "Click": "Нажать", "Click here to get the open source code": "Открыть исходный код",
            "Click to rename": "Нажмите, чтобы переименовать", "Closing": "Закрытие",
            "Create a bezier curve for opening app animation:": "Кривая Безье для открытия приложений:",
            "Create app": "Создать", "DC dimming": "DC-димминг", "Default": "По умолчанию",
            "Developer": "Разработчик", "Devices": "Устройства",
            "Dock bar": "Нижняя панель", "Dock bar with liquid glass": "Стеклянная нижняя панель",
            "Duckweed": "Ряска", "Efficient": "Экономичный", "English": "Английский",
            "Flashlight": "Фонарик", "Fountain": "Фонтан", "Game mode": "Игровой режим",
            "High (1.5K)": "Высокое (1.5K)", "Instant": "Мгновенно",
            "Join my group": "Вступить в группу", "Location": "Геолокация",
            "Mobile data": "Мобильные данные", "Natural": "Естественный", "Nfc": "NFC",
            "None": "Нет", "Not playing": "Не воспроизводится", "Opaque": "Непрозрачный",
            "Opening": "Открытие", "Powered by": "На базе", "Realistic": "Реалистичный",
            "Report bug and more": "Сообщить об ошибке", "Scale:": "Масштаб:",
            "Select items": "Выбрать элементы", "Share": "Поделиться",
            "Smart switch": "Умное переключение", "Smooth": "Плавный",
            "Soft": "Мягкий", "Speed up": "Ускорить", "Spring": "Пружина",
            "Standard (1080p)": "Стандарт (1080p)", "Style 1": "Стиль 1",
            "Style 2": "Стиль 2", "Style 3": "Стиль 3", "Top": "Сверху",
            "Ultra (2K)": "Ультра (2K)", "Unknow": "Неизвестно", "Version": "Версия",
            "Vibrate": "Вибрация", "Wifi": "Wi-Fi", "animation 1": "Анимация 1",
            "calculator": "Калькулятор", "camera": "Камера", "dialer": "Телефон",
            "music": "Музыка", "my files": "Мои файлы", "settings": "Настройки",
            "cloud white": "Облачно-белый", "dune brown": "Дюнный коричневый",
            "mist blue": "Туманно-синий", "phantom black": "Фантомно-чёрный",
            "font weight:": "Толщина шрифта:", "transparent:": "Прозрачность:",
            "set for both screen": "Для обоих экранов",
            "set for home screen": "Для рабочего стола",
            "set for lock screen": "Для экрана блокировки",
            "none": "Нет", "used": "использовано",
            "Control center": "Центр управления", "Controls center": "Центр управления",
            "Control center style": "Стиль центра управления",
            "Dark": "Тёмный", "Light": "Светлый",
            "Grid": "Сетка", "Home screen grid": "Сетка рабочего стола",
            "Icon style": "Стиль иконок", "Minimal": "Минимальный", "Exquisite": "Изящный",
            "Unlock animation": "Анимация разблокировки",
            "Tap preview to replay": "Нажмите на предпросмотр, чтобы повторить",
            "Blur intensity": "Сила размытия", "Done": "Готово", "Cancel": "Отмена",
            "Edit": "Изм.", "Add": "Добавить", "Icon": "Иконки", "Wallpaper": "Обои",
            "Lock screen": "Экран блокировки", "Home screen": "Рабочий стол",
            "Sound & vibration": "Звуки и вибрация", "Display & brightness": "Экран и яркость",
            "Languages": "Языки", "System navigation": "Системная навигация",
            "Password and security": "Пароль и безопасность", "Liquid glass": "Жидкое стекло",
            "Action button": "Кнопка действия", "Developer options": "Для разработчиков",
            "About": "О телефоне", "About this version": "Об этой версии",
            "More info": "Подробнее", "Phone color": "Цвет корпуса", "phone color": "Цвет корпуса",
            "System style": "Стиль системы", "Always on display": "Всегда включённый экран",
            "Dynamic effects": "Динамические эффекты", "Animation": "Анимация",
            "Deep animation tuning": "Тонкая настройка анимации",
            "Home screen, lock screen & wallpaper": "Рабочий стол, экран блокировки и обои",
            "home screen and lock screen settings": "Настройки рабочего стола и блокировки",
            "System management & upgrade": "Управление системой и обновление",
            "4 PIN": "4 ПИН", "Save": "Сохранить", "Apply": "Применить", "Reset": "Сброс",
        },
        zh: {
            "Settings": "设置", "About": "关于手机", "About this version": "关于此版本",
            "Animation": "动画", "Sound & vibration": "声音与振动", "Display & brightness": "显示与亮度",
            "Languages": "语言", "System navigation": "系统导航", "System style": "系统风格",
            "Password and security": "密码与安全", "Liquid glass": "液态玻璃",
            "Action button": "操作按钮", "Developer options": "开发者选项", "More info": "更多信息",
            "Home screen, lock screen & wallpaper": "桌面、锁屏与壁纸",
            "home screen and lock screen settings": "桌面与锁屏设置",
            "System management & upgrade": "系统管理与升级",
            "Dynamic effects": "动态效果", "Deep animation tuning": "深度动画调节",
            "Unlock animation": "解锁动画", "Tap preview to replay": "点击预览以重播",
            "Blur intensity": "模糊强度", "Blur animation": "模糊动画",
            "Control center": "控制中心", "Controls center": "控制中心",
            "Control center style": "控制中心样式", "Frosted backdrop": "背景磨砂模糊", "Dim wallpaper in dark theme": "深色模式下调暗壁纸", "Softens wallpaper brightness in dark mode": "在深色模式下降低壁纸亮度", "Dark": "深色", "Light": "浅色",
            "Grid": "网格", "Home screen grid": "桌面网格",
            "Icon": "图标", "Icon style": "图标样式", "Minimal": "简约", "Exquisite": "精致",
            "Dock bar": "底部栏", "Dock bar with liquid glass": "液态玻璃底部栏",
            "Create app": "创建", "Done": "完成", "Cancel": "取消", "Edit": "编辑", "Add": "添加",
            "Wallpaper": "壁纸", "Lock screen": "锁屏", "Always on display": "息屏显示",
            "Phone color": "机身颜色", "phone color": "机身颜色",
            "Wifi": "Wi-Fi", "Bluetooth": "蓝牙", "Mobile data": "移动数据",
            "Airplane mode": "飞行模式", "Flashlight": "手电筒", "Location": "定位",
            "Vibrate": "振动", "Nfc": "NFC", "Not playing": "未播放",
            "Don't show text": "隐藏图标名称", "Icon size:": "图标大小：",
            "Rounded corner:": "圆角：", "App name:": "应用名称：",
            "set for both screen": "设为双屏", "set for home screen": "设为桌面",
            "set for lock screen": "设为锁屏", "Select items": "选择项目",
            "Brightness": "亮度", "Auto-brightness": "自动亮度", "Dark mode": "深色模式",
            "Opening": "打开", "Closing": "关闭", "Default": "默认", "None": "无",
            "Version": "版本", "Developer": "开发者", "Devices": "设备", "4 PIN": "4位密码",
            "calculator": "计算器", "camera": "相机", "dialer": "拨号", "music": "音乐",
            "my files": "文件", "settings": "设置", "none": "无",
            "Save": "保存", "Apply": "应用", "Reset": "重置", "Style 1": "样式 1",
            "Style 2": "样式 2", "Style 3": "样式 3", "Center": "居中", "Top": "顶部",
        },
        es: {
            "Settings": "Ajustes", "About": "Acerca del teléfono", "About this version": "Sobre esta versión",
            "Animation": "Animación", "Sound & vibration": "Sonido y vibración", "Display & brightness": "Pantalla y brillo",
            "Languages": "Idiomas", "System navigation": "Navegación del sistema", "System style": "Estilo del sistema",
            "Password and security": "Contraseña y seguridad", "Liquid glass": "Cristal líquido",
            "Action button": "Botón de acción", "Developer options": "Opciones de desarrollador", "More info": "Más info",
            "Home screen, lock screen & wallpaper": "Inicio, bloqueo y fondo",
            "home screen and lock screen settings": "Ajustes de inicio y bloqueo",
            "System management & upgrade": "Sistema y actualizaciones",
            "Dynamic effects": "Efectos dinámicos", "Deep animation tuning": "Ajuste fino de animación",
            "Unlock animation": "Animación de desbloqueo", "Tap preview to replay": "Toca la vista previa para repetir",
            "Blur intensity": "Intensidad de desenfoque", "Blur animation": "Animación de desenfoque",
            "Control center": "Centro de control", "Controls center": "Centro de control",
            "Control center style": "Estilo del centro de control", "Frosted backdrop": "Fondo difuminado", "Dim wallpaper in dark theme": "Atenuar fondo en modo oscuro", "Softens wallpaper brightness in dark mode": "Reduce el brillo del fondo en modo oscuro", "Dark": "Oscuro", "Light": "Claro",
            "Grid": "Cuadrícula", "Home screen grid": "Cuadrícula de inicio",
            "Icon": "Iconos", "Icon style": "Estilo de iconos", "Minimal": "Minimalista", "Exquisite": "Exquisito",
            "Dock bar": "Barra dock", "Dock bar with liquid glass": "Dock con cristal líquido",
            "Create app": "Crear", "Done": "Listo", "Cancel": "Cancelar", "Edit": "Editar", "Add": "Añadir",
            "Wallpaper": "Fondo de pantalla", "Lock screen": "Pantalla de bloqueo", "Always on display": "Pantalla siempre activa",
            "Phone color": "Color del teléfono", "phone color": "Color del teléfono",
            "Wifi": "Wi-Fi", "Bluetooth": "Bluetooth", "Mobile data": "Datos móviles",
            "Airplane mode": "Modo avión", "Flashlight": "Linterna", "Location": "Ubicación",
            "Vibrate": "Vibrar", "Nfc": "NFC", "Not playing": "Sin reproducción",
            "Don't show text": "Ocultar nombres", "Icon size:": "Tamaño:",
            "Rounded corner:": "Esquinas:", "App name:": "Nombre:",
            "set for both screen": "Ambas pantallas", "set for home screen": "Pantalla inicio",
            "set for lock screen": "Pantalla bloqueo", "Select items": "Seleccionar",
            "Brightness": "Brillo", "Auto-brightness": "Brillo automático", "Dark mode": "Modo oscuro",
            "Opening": "Apertura", "Closing": "Cierre", "Default": "Predeterminado", "None": "Ninguno",
            "Version": "Versión", "Developer": "Desarrollador", "Devices": "Dispositivos", "4 PIN": "4 PIN",
            "calculator": "Calculadora", "camera": "Cámara", "dialer": "Teléfono", "music": "Música",
            "my files": "Archivos", "settings": "Ajustes", "none": "Nada",
            "Save": "Guardar", "Apply": "Aplicar", "Reset": "Restablecer", "Style 1": "Estilo 1",
            "Style 2": "Estilo 2", "Style 3": "Estilo 3", "Center": "Centro", "Top": "Arriba",
        },
        fr: {
            "Settings": "Paramètres", "About": "À propos", "About this version": "À propos de cette version",
            "Animation": "Animation", "Sound & vibration": "Son et vibration", "Display & brightness": "Écran et luminosité",
            "Languages": "Langues", "System navigation": "Navigation système", "System style": "Style système",
            "Password and security": "Mot de passe et sécurité", "Liquid glass": "Verre liquide",
            "Action button": "Bouton d'action", "Developer options": "Options développeur", "More info": "Plus d'infos",
            "Home screen, lock screen & wallpaper": "Accueil, verrouillage et fond",
            "home screen and lock screen settings": "Paramètres d'accueil et verrouillage",
            "System management & upgrade": "Gestion système et mises à jour",
            "Dynamic effects": "Effets dynamiques", "Deep animation tuning": "Réglage fin d'animation",
            "Unlock animation": "Animation de déverrouillage", "Tap preview to replay": "Touchez l'aperçu pour rejouer",
            "Blur intensity": "Intensité du flou", "Blur animation": "Animation de flou",
            "Control center": "Centre de contrôle", "Controls center": "Centre de contrôle",
            "Control center style": "Style du centre de contrôle", "Frosted backdrop": "Arrière-plan flouté", "Dim wallpaper in dark theme": "Assombrir le fond en mode sombre", "Softens wallpaper brightness in dark mode": "Réduit la luminosité du fond en mode sombre", "Dark": "Sombre", "Light": "Clair",
            "Grid": "Grille", "Home screen grid": "Grille d'accueil",
            "Icon": "Icônes", "Icon style": "Style d'icônes", "Minimal": "Minimal", "Exquisite": "Raffiné",
            "Dock bar": "Barre dock", "Dock bar with liquid glass": "Dock verre liquide",
            "Create app": "Créer", "Done": "Terminé", "Cancel": "Annuler", "Edit": "Modifier", "Add": "Ajouter",
            "Wallpaper": "Fond d'écran", "Lock screen": "Écran de verrouillage", "Always on display": "Écran toujours actif",
            "Phone color": "Couleur", "phone color": "Couleur",
            "Wifi": "Wi-Fi", "Bluetooth": "Bluetooth", "Mobile data": "Données mobiles",
            "Airplane mode": "Mode avion", "Flashlight": "Torche", "Location": "Localisation",
            "Vibrate": "Vibreur", "Nfc": "NFC", "Not playing": "Aucune lecture",
            "Don't show text": "Masquer les noms", "Icon size:": "Taille :",
            "Rounded corner:": "Coins :", "App name:": "Nom :",
            "set for both screen": "Les deux écrans", "set for home screen": "Écran d'accueil",
            "set for lock screen": "Écran verrouillé", "Select items": "Sélectionner",
            "Brightness": "Luminosité", "Auto-brightness": "Luminosité auto", "Dark mode": "Mode sombre",
            "Opening": "Ouverture", "Closing": "Fermeture", "Default": "Défaut", "None": "Aucun",
            "Version": "Version", "Developer": "Développeur", "Devices": "Appareils", "4 PIN": "4 PIN",
            "calculator": "Calculatrice", "camera": "Appareil photo", "dialer": "Téléphone", "music": "Musique",
            "my files": "Fichiers", "settings": "Paramètres", "none": "Aucun",
            "Save": "Enregistrer", "Apply": "Appliquer", "Reset": "Réinitialiser", "Style 1": "Style 1",
            "Style 2": "Style 2", "Style 3": "Style 3", "Center": "Centre", "Top": "Haut",
        },
        de: {
            "Settings": "Einstellungen", "About": "Über das Telefon", "About this version": "Über diese Version",
            "Animation": "Animation", "Sound & vibration": "Ton & Vibration", "Display & brightness": "Display & Helligkeit",
            "Languages": "Sprachen", "System navigation": "Systemnavigation", "System style": "Systemstil",
            "Password and security": "Passwort & Sicherheit", "Liquid glass": "Flüssiges Glas",
            "Action button": "Aktionstaste", "Developer options": "Entwickleroptionen", "More info": "Mehr Infos",
            "Home screen, lock screen & wallpaper": "Start, Sperrbildschirm & Hintergrund",
            "home screen and lock screen settings": "Start- & Sperrbildschirm-Einstellungen",
            "System management & upgrade": "Systemverwaltung & Updates",
            "Dynamic effects": "Dynamische Effekte", "Deep animation tuning": "Animations-Feintuning",
            "Unlock animation": "Entsperranimation", "Tap preview to replay": "Vorschau tippen zum Wiederholen",
            "Blur intensity": "Unschärfe-Stärke", "Blur animation": "Unschärfe-Animation",
            "Control center": "Kontrollzentrum", "Controls center": "Kontrollzentrum",
            "Control center style": "Kontrollzentrum-Stil", "Frosted backdrop": "Hintergrund-Unschärfe", "Dim wallpaper in dark theme": "Hintergrund im Dunkelmodus abdunkeln", "Softens wallpaper brightness in dark mode": "Verringert die Helligkeit im Dunkelmodus", "Dark": "Dunkel", "Light": "Hell",
            "Grid": "Raster", "Home screen grid": "Startbildschirm-Raster",
            "Icon": "Symbole", "Icon style": "Symbolstil", "Minimal": "Minimal", "Exquisite": "Exquisit",
            "Dock bar": "Dock-Leiste", "Dock bar with liquid glass": "Dock mit Glas-Effekt",
            "Create app": "Erstellen", "Done": "Fertig", "Cancel": "Abbrechen", "Edit": "Bearbeiten", "Add": "Hinzufügen",
            "Wallpaper": "Hintergrundbild", "Lock screen": "Sperrbildschirm", "Always on display": "Always-On-Display",
            "Phone color": "Gerätefarbe", "phone color": "Gerätefarbe",
            "Wifi": "WLAN", "Bluetooth": "Bluetooth", "Mobile data": "Mobile Daten",
            "Airplane mode": "Flugmodus", "Flashlight": "Taschenlampe", "Location": "Standort",
            "Vibrate": "Vibration", "Nfc": "NFC", "Not playing": "Keine Wiedergabe",
            "Don't show text": "Namen ausblenden", "Icon size:": "Symbolgröße:",
            "Rounded corner:": "Ecken:", "App name:": "App-Name:",
            "set for both screen": "Beide Bildschirme", "set for home screen": "Startbildschirm",
            "set for lock screen": "Sperrbildschirm", "Select items": "Auswählen",
            "Brightness": "Helligkeit", "Auto-brightness": "Auto-Helligkeit", "Dark mode": "Dunkelmodus",
            "Opening": "Öffnen", "Closing": "Schließen", "Default": "Standard", "None": "Keine",
            "Version": "Version", "Developer": "Entwickler", "Devices": "Geräte", "4 PIN": "4 PIN",
            "calculator": "Rechner", "camera": "Kamera", "dialer": "Telefon", "music": "Musik",
            "my files": "Dateien", "settings": "Einstellungen", "none": "Keine",
            "Save": "Speichern", "Apply": "Anwenden", "Reset": "Zurücksetzen", "Style 1": "Stil 1",
            "Style 2": "Stil 2", "Style 3": "Stil 3", "Center": "Mitte", "Top": "Oben",
        },
        ja: {
            "Settings": "設定", "About": "端末情報", "About this version": "バージョン情報",
            "Animation": "アニメーション", "Sound & vibration": "サウンドとバイブ", "Display & brightness": "画面と明るさ",
            "Languages": "言語", "System navigation": "システムナビゲーション", "System style": "システムスタイル",
            "Password and security": "パスワードとセキュリティ", "Liquid glass": "リキッドガラス",
            "Action button": "アクションボタン", "Developer options": "開発者向けオプション", "More info": "詳細",
            "Home screen, lock screen & wallpaper": "ホーム・ロック画面・壁紙",
            "home screen and lock screen settings": "ホームとロック画面の設定",
            "System management & upgrade": "システム管理と更新",
            "Dynamic effects": "ダイナミック効果", "Deep animation tuning": "詳細アニメーション設定",
            "Unlock animation": "ロック解除アニメーション", "Tap preview to replay": "プレビューをタップして再生",
            "Blur intensity": "ぼかしの強さ", "Blur animation": "ぼかしアニメーション",
            "Control center": "コントロールセンター", "Controls center": "コントロールセンター",
            "Control center style": "コントロールセンターのスタイル", "Frosted backdrop": "背景ぼかし", "Dim wallpaper in dark theme": "ダークモードで壁紙を暗くする", "Softens wallpaper brightness in dark mode": "ダークモード時に壁紙の明るさを抑えます", "Dark": "ダーク", "Light": "ライト",
            "Grid": "グリッド", "Home screen grid": "ホーム画面グリッド",
            "Icon": "アイコン", "Icon style": "アイコンスタイル", "Minimal": "ミニマル", "Exquisite": "エレガント",
            "Dock bar": "ドックバー", "Dock bar with liquid glass": "ガラスドックバー",
            "Create app": "作成", "Done": "完了", "Cancel": "キャンセル", "Edit": "編集", "Add": "追加",
            "Wallpaper": "壁紙", "Lock screen": "ロック画面", "Always on display": "常時表示",
            "Phone color": "本体カラー", "phone color": "本体カラー",
            "Wifi": "Wi-Fi", "Bluetooth": "Bluetooth", "Mobile data": "モバイルデータ",
            "Airplane mode": "機内モード", "Flashlight": "ライト", "Location": "位置情報",
            "Vibrate": "バイブ", "Nfc": "NFC", "Not playing": "停止中",
            "Don't show text": "名前を非表示", "Icon size:": "サイズ：",
            "Rounded corner:": "角丸：", "App name:": "アプリ名：",
            "set for both screen": "両方に設定", "set for home screen": "ホームに設定",
            "set for lock screen": "ロック画面に設定", "Select items": "項目を選択",
            "Brightness": "明るさ", "Auto-brightness": "自動調光", "Dark mode": "ダークモード",
            "Opening": "開く", "Closing": "閉じる", "Default": "標準", "None": "なし",
            "Version": "バージョン", "Developer": "開発者", "Devices": "デバイス", "4 PIN": "4桁PIN",
            "calculator": "電卓", "camera": "カメラ", "dialer": "電話", "music": "音楽",
            "my files": "ファイル", "settings": "設定", "none": "なし",
            "Save": "保存", "Apply": "適用", "Reset": "リセット", "Style 1": "スタイル 1",
            "Style 2": "スタイル 2", "Style 3": "スタイル 3", "Center": "中央", "Top": "上部",
        },
        ko: {
            "Settings": "설정", "About": "휴대전화 정보", "About this version": "버전 정보",
            "Animation": "애니메이션", "Sound & vibration": "소리 및 진동", "Display & brightness": "화면 및 밝기",
            "Languages": "언어", "System navigation": "시스템 내비게이션", "System style": "시스템 스타일",
            "Password and security": "비밀번호 및 보안", "Liquid glass": "리퀴드 글래스",
            "Action button": "동작 버튼", "Developer options": "개발자 옵션", "More info": "자세히",
            "Home screen, lock screen & wallpaper": "홈, 잠금화면 및 배경화면",
            "home screen and lock screen settings": "홈 및 잠금화면 설정",
            "System management & upgrade": "시스템 관리 및 업데이트",
            "Dynamic effects": "동적 효과", "Deep animation tuning": "세부 애니메이션 설정",
            "Unlock animation": "잠금 해제 애니메이션", "Tap preview to replay": "미리보기를 탭하여 다시 재생",
            "Blur intensity": "블러 강도", "Blur animation": "블러 애니메이션",
            "Control center": "제어 센터", "Controls center": "제어 센터",
            "Control center style": "제어 센터 스타일", "Frosted backdrop": "배경 흐림 효과", "Dim wallpaper in dark theme": "다크 모드에서 배경화면 어둡게", "Softens wallpaper brightness in dark mode": "다크 모드에서 배경화면 밝기를 낮춥니다", "Dark": "다크", "Light": "라이트",
            "Grid": "격자", "Home screen grid": "홈 화면 격자",
            "Icon": "아이콘", "Icon style": "아이콘 스타일", "Minimal": "미니멀", "Exquisite": "정교함",
            "Dock bar": "독 바", "Dock bar with liquid glass": "유리 독 바",
            "Create app": "생성", "Done": "완료", "Cancel": "취소", "Edit": "편집", "Add": "추가",
            "Wallpaper": "배경화면", "Lock screen": "잠금화면", "Always on display": "항상 표시",
            "Phone color": "기기 색상", "phone color": "기기 색상",
            "Wifi": "Wi-Fi", "Bluetooth": "블루투스", "Mobile data": "모바일 데이터",
            "Airplane mode": "비행기 모드", "Flashlight": "손전등", "Location": "위치",
            "Vibrate": "진동", "Nfc": "NFC", "Not playing": "재생 안 함",
            "Don't show text": "이름 숨기기", "Icon size:": "크기:",
            "Rounded corner:": "모서리:", "App name:": "앱 이름:",
            "set for both screen": "양쪽 모두 설정", "set for home screen": "홈 화면 설정",
            "set for lock screen": "잠금 화면 설정", "Select items": "항목 선택",
            "Brightness": "밝기", "Auto-brightness": "자동 밝기", "Dark mode": "다크 모드",
            "Opening": "열기", "Closing": "닫기", "Default": "기본", "None": "없음",
            "Version": "버전", "Developer": "개발자", "Devices": "기기", "4 PIN": "4자리 PIN",
            "calculator": "계산기", "camera": "카메라", "dialer": "전화", "music": "음악",
            "my files": "내 파일", "settings": "설정", "none": "없음",
            "Save": "저장", "Apply": "적용", "Reset": "초기화", "Style 1": "스타일 1",
            "Style 2": "스타일 2", "Style 3": "스타일 3", "Center": "가운데", "Top": "상단",
        },
        pt: {
            "Settings": "Configurações", "About": "Sobre o telefone", "About this version": "Sobre esta versão",
            "Animation": "Animação", "Sound & vibration": "Som e vibração", "Display & brightness": "Tela e brilho",
            "Languages": "Idiomas", "System navigation": "Navegação do sistema", "System style": "Estilo do sistema",
            "Password and security": "Senha e segurança", "Liquid glass": "Vidro líquido",
            "Action button": "Botão de ação", "Developer options": "Opções do desenvolvedor", "More info": "Mais info",
            "Home screen, lock screen & wallpaper": "Início, bloqueio e papel de parede",
            "home screen and lock screen settings": "Configurações de início e bloqueio",
            "System management & upgrade": "Sistema e atualizações",
            "Dynamic effects": "Efeitos dinâmicos", "Deep animation tuning": "Ajuste fino de animação",
            "Unlock animation": "Animação de desbloqueio", "Tap preview to replay": "Toque na prévia para repetir",
            "Blur intensity": "Intensidade do desfoque", "Blur animation": "Animação de desfoque",
            "Control center": "Central de controle", "Controls center": "Central de controle",
            "Control center style": "Estilo da central de controle", "Frosted backdrop": "Fundo desfocado", "Dim wallpaper in dark theme": "Escurecer papel de parede no modo escuro", "Softens wallpaper brightness in dark mode": "Suaviza o brilho do fundo no modo escuro", "Dark": "Escuro", "Light": "Claro",
            "Grid": "Grade", "Home screen grid": "Grade da tela inicial",
            "Icon": "Ícones", "Icon style": "Estilo dos ícones", "Minimal": "Minimalista", "Exquisite": "Elegante",
            "Dock bar": "Barra dock", "Dock bar with liquid glass": "Dock vidro líquido",
            "Create app": "Criar", "Done": "Concluir", "Cancel": "Cancelar", "Edit": "Editar", "Add": "Adicionar",
            "Wallpaper": "Papel de parede", "Lock screen": "Tela de bloqueio", "Always on display": "Tela sempre ativa",
            "Phone color": "Cor do telefone", "phone color": "Cor do telefone",
            "Wifi": "Wi-Fi", "Bluetooth": "Bluetooth", "Mobile data": "Dados móveis",
            "Airplane mode": "Modo avião", "Flashlight": "Lanterna", "Location": "Localização",
            "Vibrate": "Vibrar", "Nfc": "NFC", "Not playing": "Não reproduzindo",
            "Don't show text": "Ocultar nomes", "Icon size:": "Tamanho:",
            "Rounded corner:": "Cantos:", "App name:": "Nome:",
            "set for both screen": "Ambas as telas", "set for home screen": "Tela inicial",
            "set for lock screen": "Tela de bloqueio", "Select items": "Selecionar",
            "Brightness": "Brilho", "Auto-brightness": "Brilho automático", "Dark mode": "Modo escuro",
            "Opening": "Abertura", "Closing": "Fechamento", "Default": "Padrão", "None": "Nenhum",
            "Version": "Versão", "Developer": "Desenvolvedor", "Devices": "Dispositivos", "4 PIN": "4 PIN",
            "calculator": "Calculadora", "camera": "Câmera", "dialer": "Telefone", "music": "Música",
            "my files": "Arquivos", "settings": "Configurações", "none": "Nada",
            "Save": "Salvar", "Apply": "Aplicar", "Reset": "Redefinir", "Style 1": "Estilo 1",
            "Style 2": "Estilo 2", "Style 3": "Estilo 3", "Center": "Centro", "Top": "Topo",
        },
        ar: {
            "Settings": "الإعدادات", "About": "حول الهاتف", "About this version": "حول هذا الإصدار",
            "Animation": "الرسوم المتحركة", "Sound & vibration": "الصوت والاهتزاز", "Display & brightness": "الشاشة والسطوع",
            "Languages": "اللغات", "System navigation": "تنقل النظام", "System style": "نمط النظام",
            "Password and security": "كلمة المرور والأمان", "Liquid glass": "الزجاج السائل",
            "Action button": "زر الإجراء", "Developer options": "خيارات المطور", "More info": "مزيد من المعلومات",
            "Home screen, lock screen & wallpaper": "الرئيسية والقفل والخلفية",
            "home screen and lock screen settings": "إعدادات الرئيسية والقفل",
            "System management & upgrade": "إدارة النظام والتحديث",
            "Dynamic effects": "المؤثرات الديناميكية", "Deep animation tuning": "ضبط دقيق للرسوم",
            "Unlock animation": "حركة فتح القفل", "Tap preview to replay": "اضغط على المعاينة للإعادة",
            "Blur intensity": "شدة التمويه", "Blur animation": "حركة التمويه",
            "Control center": "مركز التحكم", "Controls center": "مركز التحكم",
            "Control center style": "نمط مركز التحكم", "Frosted backdrop": "تمويه الخلفية", "Dim wallpaper in dark theme": "تعتيم الخلفية في الوضع الداكن", "Softens wallpaper brightness in dark mode": "يخفض سطوع الخلفية في الوضع الداكن", "Dark": "داكن", "Light": "فاتح",
            "Grid": "الشبكة", "Home screen grid": "شبكة الشاشة الرئيسية",
            "Icon": "الأيقونات", "Icon style": "نمط الأيقونات", "Minimal": "بسيط", "Exquisite": "أنيق",
            "Dock bar": "الشريط السفلي", "Dock bar with liquid glass": "شريط سفلي زجاجي",
            "Create app": "إنشاء", "Done": "تم", "Cancel": "إلغاء", "Edit": "تعديل", "Add": "إضافة",
            "Wallpaper": "الخلفية", "Lock screen": "شاشة القفل", "Always on display": "الشاشة الدائمة",
            "Phone color": "لون الهاتف", "phone color": "لون الهاتف",
            "Wifi": "واي فاي", "Bluetooth": "بلوتوث", "Mobile data": "بيانات الجوال",
            "Airplane mode": "وضع الطيران", "Flashlight": "المصباح", "Location": "الموقع",
            "Vibrate": "اهتزاز", "Nfc": "NFC", "Not playing": "لا يوجد تشغيل",
            "Don't show text": "إخفاء الأسماء", "Icon size:": "الحجم:",
            "Rounded corner:": "الحواف:", "App name:": "اسم التطبيق:",
            "set for both screen": "للشاشتين", "set for home screen": "للشاشة الرئيسية",
            "set for lock screen": "لشاشة القفل", "Select items": "تحديد العناصر",
            "Brightness": "السطوع", "Auto-brightness": "سطوع تلقائي", "Dark mode": "الوضع الداكن",
            "Opening": "الفتح", "Closing": "الإغلاق", "Default": "افتراضي", "None": "لا شيء",
            "Version": "الإصدار", "Developer": "المطور", "Devices": "الأجهزة", "4 PIN": "4 أرقام",
            "calculator": "الآلة الحاسبة", "camera": "الكاميرا", "dialer": "الهاتف", "music": "الموسيقى",
            "my files": "الملفات", "settings": "الإعدادات", "none": "لا شيء",
            "Save": "حفظ", "Apply": "تطبيق", "Reset": "إعادة ضبط", "Style 1": "نمط 1",
            "Style 2": "نمط 2", "Style 3": "نمط 3", "Center": "وسط", "Top": "أعلى",
        },
    };

    // Merge extra dictionaries into every LANGS entry & build fast case-insensitive lookup maps
    window.__LANG_DICT_MAP__ = {};
    const _LANG_LOWER_MAP = {};
    LANGS.forEach((l) => {
        if (!l.dict) l.dict = {};
        if (EXTRA_UI_DICTS[l.code]) {
            Object.assign(l.dict, EXTRA_UI_DICTS[l.code]);
        }
        window.__LANG_DICT_MAP__[l.code] = l.dict;
        const lower = {};
        for (const k in l.dict) lower[k.toLowerCase()] = l.dict[k];
        _LANG_LOWER_MAP[l.code] = lower;
    });

    const _TRANSLATE_SEL =
        ".settingsText, .settingsTextSmall, .backBtnForAppInApp, .contentName, .disp-sec-title, .disp-preview-label, .snd-sec-title, .snd-lbl, .da-title, .da-sub, .lang-title, .disp-seg-btn, .snd-mode-btn, .disp-chip, .de-pill, .da-btn, .gridBtnLabel, .grid-preset-title, .icon-style-label, .cc-style-summary, .cc-theme-title, .ua-title, .ua-hint, .aboutI4ItemTextSmall, .editorHomeScreen [name='appApp'], .editorHomeScreen [name='done'], .sys.controlCenter label, .sys.controlCenter .doneBtn, .passwordScreen .bottomBtn, #app_settings button, .editorHomeScreen button, .sys.controlCenter button";

    function _lookupTranslation(orig, code) {
        if (!orig || code === "en") return orig;
        const dict = window.__LANG_DICT_MAP__[code];
        const lower = _LANG_LOWER_MAP[code];
        if (!dict) return null;
        if (Object.prototype.hasOwnProperty.call(dict, orig)) return dict[orig];
        const lk = orig.toLowerCase();
        if (lower && Object.prototype.hasOwnProperty.call(lower, lk)) return lower[lk];
        return null;
    }

    function _translateNodeTree(rootEl, codeArg) {
        if (!rootEl) return;
        const code = codeArg || localStorage.getItem("appLang") || "en";
        rootEl.querySelectorAll(_TRANSLATE_SEL).forEach((el) => {
            if (el.hasAttribute("data-lang-key")) return;
            if (el.children.length > 0) return;
            if (el.closest("#languageListContainer")) return;
            if (!el.dataset.origText) el.dataset.origText = el.textContent.trim();
            const orig = el.dataset.origText;
            if (!orig) return;
            if (code === "en") {
                el.textContent = orig;
            } else {
                const mapped = _lookupTranslation(orig, code);
                if (mapped) el.textContent = mapped;
            }
        });
    }
    window.__translateNodeTree__ = _translateNodeTree;

    function applyAppLanguage(code) {
        const entry = LANGS.find((l) => l.code === code) || LANGS[0];
        localStorage.setItem("appLang", entry.code);
        localStorage.setItem("setupLang", entry.code === "ru" ? "ru" : "en");
        document.documentElement.setAttribute("lang", entry.code);
        document.querySelectorAll("[data-lang-key]").forEach((el) => {
            const k = el.getAttribute("data-lang-key");
            if (entry[k]) el.textContent = entry[k];
        });
        // Translate ENTIRE OS UI: Settings, Home Editor, Grid menu, Control Center, Live CC Preview, Password Screen
        ["#app_settings", ".editorHomeScreen", ".sys.controlCenter", ".passwordScreen", "#ccLiveMount"].forEach((s) => {
            document.querySelectorAll(s).forEach((rootEl) => _translateNodeTree(rootEl, entry.code));
        });
        // Translate common standalone buttons
        document.querySelectorAll('.doneBtn, [name="done"]').forEach((el) => {
            if (el.children.length > 0) return;
            if (!el.dataset.origCommon) el.dataset.origCommon = el.textContent.trim();
            const orig = el.dataset.origCommon || "Done";
            el.textContent = entry.code === "en" ? orig : (_lookupTranslation(orig, entry.code) || orig);
        });
        const pwInfo = document.getElementById("passwordIn4");
        if (pwInfo) {
            if (!pwInfo.dataset.origText) pwInfo.dataset.origText = pwInfo.textContent;
            pwInfo.textContent =
                entry.code === "ru"
                    ? pwInfo.dataset.origText
                          .replace("password: not set", "пароль: не задан")
                          .replace("password:", "пароль:")
                    : pwInfo.dataset.origText;
        }
        const sumEl = document.getElementById("ccStyleSummaryVal");
        if (sumEl && sumEl.dataset.origText) {
            sumEl.textContent = entry.code === "en" ? sumEl.dataset.origText : (_lookupTranslation(sumEl.dataset.origText, entry.code) || sumEl.dataset.origText);
        }
        const hint = document.getElementById("currentLangHint");
        if (hint) hint.textContent = entry.name;
        document.querySelectorAll("#languageListContainer .settingsItem").forEach((row) => {
            row.classList.toggle("active", row.dataset.langCode === entry.code);
        });
    }
    window.applyAppLanguage = applyAppLanguage;

    function bindLanguages() {
        const box = document.getElementById("languageListContainer");
        if (!box || box.dataset.langBound === "1") return;
        box.dataset.langBound = "1";
        box.innerHTML = LANGS.map((l, idx) => {
            const cls = idx === 0 ? "brTop" : idx === LANGS.length - 1 ? "brBottom" : "";
            return `<div class="settingsItem ${cls}" data-lang-code="${l.code}" style="cursor:pointer;">
                <div class="sortByY">
                    <div class="settingsText marginLeft">${l.name}</div>
                    <div class="settingsTextSmall magrinL5">${l.sub}</div>
                </div>
                <svg class="lang-row-check" xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960">
                    <path d="M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z"/>
                </svg>
            </div>`;
        }).join("");
        box.querySelectorAll(".settingsItem").forEach((row) => {
            row.addEventListener("click", () => applyAppLanguage(row.dataset.langCode));
        });
        applyAppLanguage(localStorage.getItem("appLang") || localStorage.getItem("setupLang") || "en");
    }

    /* ============================================================
       OriginOS 6 Sound & Vibration (with subtle real haptics/tone)
       ============================================================ */
    const SND_STORE = "soundSettings_v1";
    const SND_DEF = {
        mode: "ring",
        media: 70,
        ring: 80,
        notif: 65,
        alarm: 90,
        vib: 75,
        vibrateOnRing: true,
        haptics: true,
        kbHaptics: true,
        keypadTone: "scale",
        lockSound: true,
        chargeSound: true,
        touchSound: false,
        dnd: false,
    };

    function playTinyTone(freq = 520, ms = 45, vol = 0.04) {
        try {
            const Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            const ctx = new Ctx();
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = "sine";
            o.frequency.value = freq;
            g.gain.setValueAtTime(vol, ctx.currentTime);
            g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + ms / 1000);
            o.connect(g);
            g.connect(ctx.destination);
            o.start();
            o.stop(ctx.currentTime + ms / 1000);
        } catch {}
    }

    function bindSoundSettings() {
        const page = document.getElementById("app_SettingsAppSound");
        if (!page || page.dataset.sndBound === "1") return;
        page.dataset.sndBound = "1";
        let snd = {...SND_DEF};
        try {
            snd = {...SND_DEF, ...JSON.parse(localStorage.getItem(SND_STORE) || "{}")};
        } catch {}
        const save = () => localStorage.setItem(SND_STORE, JSON.stringify(snd));
        const vibe = (ms = 12) => {
            if (snd.haptics && navigator.vibrate) navigator.vibrate(Math.max(4, Math.round((ms * snd.vib) / 75)));
        };

        page.querySelectorAll("[data-snd-mode]").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.sndMode === snd.mode);
            btn.addEventListener("click", () => {
                snd.mode = btn.dataset.sndMode;
                page.querySelectorAll("[data-snd-mode]").forEach((b) => b.classList.toggle("active", b === btn));
                save();
                if (snd.mode !== "silent") vibe(16);
                if (snd.mode === "ring") playTinyTone(620, 50, 0.035);
            });
        });

        [
            ["sndMedia", "sndMediaVal", "media"],
            ["sndRing", "sndRingVal", "ring"],
            ["sndNotif", "sndNotifVal", "notif"],
            ["sndAlarm", "sndAlarmVal", "alarm"],
            ["sndVib", "sndVibVal", "vib"],
        ].forEach(([id, valId, key]) => {
            const el = document.getElementById(id);
            const valEl = document.getElementById(valId);
            if (!el) return;
            el.value = String(snd[key]);
            if (valEl) valEl.textContent = `${snd[key]}%`;
            el.addEventListener("input", () => {
                snd[key] = parseInt(el.value, 10) || 0;
                if (valEl) valEl.textContent = `${snd[key]}%`;
                save();
            });
            el.addEventListener("change", () => {
                if (key === "vib") vibe(18);
                else if (snd.mode === "ring") playTinyTone(460 + snd[key] * 2.5, 45, 0.025);
            });
        });

        page.querySelectorAll("[data-snd-toggle]").forEach((sw) => {
            const k = sw.dataset.sndToggle;
            sw.classList.toggle("active", !!snd[k]);
            sw.addEventListener("click", () => {
                snd[k] = !snd[k];
                sw.classList.toggle("active", !!snd[k]);
                save();
                if (snd[k]) vibe(10);
            });
        });

        const toneSel = page.querySelector(".select[name='keypadTone']");
        if (toneSel) {
            const box = toneSel.querySelector(".selectBoxs");
            const cur = toneSel.querySelector(".currentValue");
            toneSel.addEventListener("click", (e) => {
                if (e.target.closest(".selectTrigger")) box.classList.toggle("open");
            });
            box.querySelectorAll(".itemChild").forEach((it) => {
                const match = it.dataset.tone === snd.keypadTone;
                it.classList.toggle("active", match);
                if (match && cur) cur.textContent = it.textContent;
                it.addEventListener("click", () => {
                    snd.keypadTone = it.dataset.tone;
                    if (cur) cur.textContent = it.textContent;
                    box.querySelectorAll(".itemChild").forEach((x) => x.classList.remove("active"));
                    it.classList.add("active");
                    save();
                    if (snd.keypadTone === "classic") playTinyTone(697, 45, 0.03);
                    if (snd.keypadTone === "scale") playTinyTone(523, 55, 0.03);
                    setTimeout(() => box.classList.remove("open"), 160);
                });
            });
        }
    }

    /* ============================================================
       Plain tiny FPS text right under #passwordIn4 (no button/pill)
       ============================================================ */
    function startPlainFps() {
        const el = document.getElementById("fpsIn4");
        if (!el || el.dataset.started === "1") return;
        el.dataset.started = "1";
        let frames = 0;
        let last = performance.now();
        function tick(now) {
            if (!document.hidden) {
                frames++;
                const dt = now - last;
                if (dt >= 500) {
                    const fps = Math.round((frames * 1000) / dt);
                    el.textContent = `fps: ${fps}`;
                    frames = 0;
                    last = now;
                }
            } else {
                frames = 0;
                last = now;
            }
            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    }

    /* ============================================================
       OriginOS 6 Display, Brightness & Eye Protection Engine
       ============================================================ */
    const DISP_STORE = "displaySettings_v1";
    const DISP_DEF = {
        brightness: 100,
        darkSchedule: false,
        autoBright: true,
        antiFatigue: false,
        extraDim: false,
        eyeProtect: false,
        eyeIntensity: 45,
        sleepComfort: false,
        natureTone: false,
        colorMode: "standard", // standard | pro | bright
        colorTemp: 0, // -50 (cool) .. +50 (warm)
        refresh: "auto", // auto | 120 | 60
        res: "1.5k", // 1080 | 1.5k | 2k
        fontSize: 100, // 85..120
        boldText: false,
        timeout: "1m",
        autoRotate: false,
        keepOnLook: false,
    };

    let dispState = {...DISP_DEF};
    let dispTintEl = null;
    let dispDimEl = null;

    function loadDisp() {
        try {
            const raw = JSON.parse(localStorage.getItem(DISP_STORE) || "{}");
            dispState = {...DISP_DEF, ...raw};
        } catch {
            dispState = {...DISP_DEF};
        }
        if (localStorage.getItem("brightness")) {
            dispState.brightness = Math.min(100, Math.max(20, Number(localStorage.getItem("brightness")) || 100));
        }
    }

    function saveDisp() {
        try {
            localStorage.setItem(DISP_STORE, JSON.stringify(dispState));
        } catch {}
    }

    function ensureDisplayOverlays() {
        const phone = document.getElementById("phone");
        if (!phone) return;
        if (!dispTintEl) {
            dispTintEl = document.createElement("div");
            dispTintEl.id = "owDisplayTint";
            phone.appendChild(dispTintEl);
        }
        if (!dispDimEl) {
            dispDimEl = document.createElement("div");
            dispDimEl.id = "owExtraDim";
            phone.appendChild(dispDimEl);
        }
    }

    function applyDisplayState() {
        const phone = document.getElementById("phone");
        if (!phone) return;
        ensureDisplayOverlays();

        // 1. Unified filter: brightness × anti-fatigue × color mode
        const brightScale = Math.min(100, Math.max(20, dispState.brightness)) / 100;
        const fatigueMul = dispState.antiFatigue ? 0.92 : 1;
        let sat = 1;
        let con = 1;
        if (dispState.colorMode === "pro") {
            sat = 0.88;
            con = 0.98;
        } else if (dispState.colorMode === "bright") {
            sat = 1.24;
            con = 1.04;
        }
        phone.style.filter = `brightness(${(brightScale * fatigueMul).toFixed(3)}) saturate(${sat}) contrast(${con})`;

        // 2. Warm Eye Protection / Sleep Comfort / Color Temperature tint overlay
        let warmScore = 0;
        if (dispState.eyeProtect) warmScore += dispState.eyeIntensity * 0.9;
        if (dispState.sleepComfort) warmScore += 32;
        if (dispState.natureTone) warmScore += 10;
        warmScore += dispState.colorTemp * 0.7;

        if (dispTintEl) {
            if (warmScore > 2) {
                const alpha = Math.min(0.46, warmScore / 190);
                dispTintEl.style.backgroundColor = "rgb(255, 168, 72)";
                dispTintEl.style.opacity = alpha.toFixed(3);
            } else if (warmScore < -2) {
                const alpha = Math.min(0.24, Math.abs(warmScore) / 140);
                dispTintEl.style.backgroundColor = "rgb(110, 175, 255)";
                dispTintEl.style.opacity = alpha.toFixed(3);
            } else {
                dispTintEl.style.opacity = "0";
            }
        }

        // 3. Extra dim veil
        if (dispDimEl) {
            dispDimEl.style.opacity = dispState.extraDim ? "0.28" : "0";
        }

        // 4. Font size & bold text (scoped cleanly inside Settings UI)
        const sRoot = document.getElementById("app_settings");
        if (sRoot) {
            sRoot.style.fontSize = `${dispState.fontSize}%`;
        }
        phone.classList.toggle("disp-bold-text", !!dispState.boldText);

        // 5. Sync brightness readout
        const bVal = document.getElementById("dispBrightnessVal");
        if (bVal) bVal.textContent = `${Math.round(dispState.brightness)}%`;
    }

    function syncDispThemeCards() {
        const phone = document.getElementById("phone");
        const isDark = phone ? phone.classList.contains("darkMode") : false;
        document.querySelectorAll("[data-disp-theme]").forEach((card) => {
            card.classList.toggle("active", (card.dataset.dispTheme === "dark") === isDark);
        });
        const tgl = document.getElementById("toggleDarkMode");
        if (tgl) tgl.classList.toggle("active", isDark);
    }

    window.syncDispThemeCards = syncDispThemeCards;
    window.setDisplayBrightness = (val) => {
        dispState.brightness = Math.min(100, Math.max(20, Number(val) || 100));
        localStorage.setItem("brightness", String(dispState.brightness));
        saveDisp();
        applyDisplayState();
    };

    function bindDisplaySettings() {
        loadDisp();
        applyDisplayState();
        syncDispThemeCards();

        const page = document.getElementById("app_SettingsAppDisplayAndBrightness");
        if (!page || page.dataset.dispBound === "1") return;
        page.dataset.dispBound = "1";

        // Light / Dark visual preview cards
        page.querySelectorAll("[data-disp-theme]").forEach((card) => {
            card.addEventListener("click", () => {
                const dark = card.dataset.dispTheme === "dark";
                document.getElementById("phone")?.classList.toggle("darkMode", dark);
                localStorage.setItem("darkMode", dark ? "1" : "0");
                syncDispThemeCards();
            });
        });

        // Toggles
        page.querySelectorAll("[data-disp-toggle]").forEach((sw) => {
            const k = sw.dataset.dispToggle;
            sw.classList.toggle("active", !!dispState[k]);
            sw.addEventListener("click", () => {
                dispState[k] = !dispState[k];
                sw.classList.toggle("active", !!dispState[k]);
                saveDisp();
                applyDisplayState();
            });
        });

        // Dim wallpaper in dark theme (permanent binding on both toggle pill & row)
        const dimToggle = document.getElementById("toggle_turnDarkenWallpaperOff");
        const dimRow = document.getElementById("row_dimWallpaperDark");
        const applyDimWp = (on) => {
            const ph = document.getElementById("phone");
            if (ph) ph.classList.toggle("wp-dim-dark", on);
            const wp = document.getElementById("wallpaperHome");
            if (wp) wp.style.opacity = "";
            if (dimToggle) dimToggle.classList.toggle("active", on);
        };
        if (dimToggle) {
            applyDimWp(localStorage.getItem("turnDarkenWallpaperOff") !== "1");
            const flipDimWp = (e) => {
                e.stopPropagation();
                const nextOn = !dimToggle.classList.contains("active");
                localStorage.setItem("turnDarkenWallpaperOff", nextOn ? "0" : "1");
                applyDimWp(nextOn);
            };
            dimToggle.addEventListener("click", flipDimWp);
            if (dimRow) dimRow.addEventListener("click", flipDimWp);
        }

        // Eye protection intensity slider
        const eyeEl = document.getElementById("dispEyeRange");
        const eyeVal = document.getElementById("dispEyeVal");
        if (eyeEl) {
            eyeEl.value = String(dispState.eyeIntensity);
            if (eyeVal) eyeVal.textContent = `${dispState.eyeIntensity}%`;
            eyeEl.addEventListener("input", () => {
                dispState.eyeIntensity = parseInt(eyeEl.value, 10) || 45;
                if (eyeVal) eyeVal.textContent = `${dispState.eyeIntensity}%`;
                saveDisp();
                applyDisplayState();
            });
        }

        // Color temperature slider
        const tempEl = document.getElementById("dispTempRange");
        const tempVal = document.getElementById("dispTempVal");
        const fmtTemp = (v) => (v === 0 ? "Default" : v > 0 ? `Warm +${v}` : `Cool ${v}`);
        if (tempEl) {
            tempEl.value = String(dispState.colorTemp);
            if (tempVal) tempVal.textContent = fmtTemp(dispState.colorTemp);
            tempEl.addEventListener("input", () => {
                dispState.colorTemp = parseInt(tempEl.value, 10) || 0;
                if (tempVal) tempVal.textContent = fmtTemp(dispState.colorTemp);
                saveDisp();
                applyDisplayState();
            });
        }

        // Font size slider
        const fontEl = document.getElementById("dispFontRange");
        const fontVal = document.getElementById("dispFontVal");
        if (fontEl) {
            fontEl.value = String(dispState.fontSize);
            if (fontVal) fontVal.textContent = `${dispState.fontSize}%`;
            fontEl.addEventListener("input", () => {
                dispState.fontSize = parseInt(fontEl.value, 10) || 100;
                if (fontVal) fontVal.textContent = `${dispState.fontSize}%`;
                saveDisp();
                applyDisplayState();
            });
        }

        // Native OriginOS select dropdowns
        const wireDispSelect = (selName, attr, key) => {
            const sel = page.querySelector(`.select[name='${selName}']`);
            if (!sel) return;
            const box = sel.querySelector(".selectBoxs");
            const cur = sel.querySelector(".currentValue");
            sel.addEventListener("click", (e) => {
                if (e.target.closest(".selectTrigger")) {
                    page.querySelectorAll(".selectBoxs.open").forEach((b) => {
                        if (b !== box) b.classList.remove("open");
                    });
                    box.classList.toggle("open");
                }
            });
            box.querySelectorAll(".itemChild").forEach((it) => {
                const match = it.getAttribute(attr) === dispState[key];
                it.classList.toggle("active", match);
                if (match && cur) cur.textContent = it.textContent;
                it.addEventListener("click", () => {
                    dispState[key] = it.getAttribute(attr);
                    if (cur) cur.textContent = it.textContent;
                    box.querySelectorAll(".itemChild").forEach((x) => x.classList.remove("active"));
                    it.classList.add("active");
                    saveDisp();
                    applyDisplayState();
                    setTimeout(() => box.classList.remove("open"), 160);
                });
            });
        };
        wireDispSelect("dispColorMode", "data-disp-color", "colorMode");
        wireDispSelect("dispRefresh", "data-disp-hz", "refresh");
        wireDispSelect("dispRes", "data-disp-res", "res");
        wireDispSelect("dispTimeout", "data-disp-to", "timeout");

        // Sync initial brightness slider value
        const brRng = document.getElementById("inputRangeBrightness");
        if (brRng) brRng.value = String(Math.round(dispState.brightness));
    }

    /* ============================================================
       Real Liquid Glass — Smooth Optical Lens Refraction
       Single clean displacement pass (no harsh color splitting)
       with subtle curved rim bend and crystal-clear flat center.
       ============================================================ */
    function generatePillLensMapDataURL() {
        const w = 512,
            h = 256,
            r = 88,
            bevel = 48;
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        const img = ctx.createImageData(w, h);
        const d = img.data;
        const hx = w / 2 - r,
            hy = h / 2 - r;
        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const px = x - w / 2;
                const py = y - h / 2;
                const dx = Math.abs(px) - hx;
                const dy = Math.abs(py) - hy;
                const ox = Math.max(dx, 0);
                const oy = Math.max(dy, 0);
                const outside = Math.hypot(ox, oy);
                const inside = Math.min(Math.max(dx, dy), 0);
                const distFromEdge = -(outside + inside - r);
                let nx = 0,
                    ny = 0;
                if (distFromEdge >= 0 && distFromEdge < bevel) {
                    const t = 1 - distFromEdge / bevel;
                    // Smooth optical lens profile with zero seam into the flat center
                    const s = Math.sin(t * Math.PI * 0.5);
                    const mag = s * s;
                    if (outside > 0.001) {
                        nx = (ox / outside) * Math.sign(px) * mag;
                        ny = (oy / outside) * Math.sign(py) * mag;
                    } else if (dx > dy) {
                        nx = Math.sign(px) * mag;
                    } else {
                        ny = Math.sign(py) * mag;
                    }
                }
                const i = (y * w + x) * 4;
                d[i] = Math.round(128 + nx * 127);
                d[i + 1] = Math.round(128 + ny * 127);
                d[i + 2] = 128;
                d[i + 3] = 255;
            }
        }
        ctx.putImageData(img, 0, 0);
        return c.toDataURL("image/png");
    }

    function generateRoundDomeMapDataURL() {
        const s = 256,
            half = s / 2;
        const c = document.createElement("canvas");
        c.width = s;
        c.height = s;
        const ctx = c.getContext("2d");
        const img = ctx.createImageData(s, s);
        const d = img.data;
        for (let y = 0; y < s; y++) {
            for (let x = 0; x < s; x++) {
                const dx = (x - half) / half;
                const dy = (y - half) / half;
                const dist = Math.hypot(dx, dy);
                let nx = 0,
                    ny = 0;
                if (dist > 0.35 && dist <= 1.0) {
                    const t = (dist - 0.35) / 0.65;
                    const mag = Math.pow(t, 2.2);
                    nx = (dx / dist) * mag;
                    ny = (dy / dist) * mag;
                }
                const i = (y * s + x) * 4;
                d[i] = Math.round(128 + nx * 127);
                d[i + 1] = Math.round(128 + ny * 127);
                d[i + 2] = 128;
                d[i + 3] = 255;
            }
        }
        ctx.putImageData(img, 0, 0);
        return c.toDataURL("image/png");
    }

    function buildLensFilterXML(id, dispId, mapUrl, baseScale) {
        const s = baseScale.toFixed(4);
        return (
            `<filter id="${id}" x="0%" y="0%" width="100%" height="100%" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">` +
            `<feImage href="${mapUrl}" x="0" y="0" width="1" height="1" preserveAspectRatio="none" result="map"/>` +
            `<feDisplacementMap id="${dispId}" in="SourceGraphic" in2="map" scale="${s}" xChannelSelector="R" yChannelSelector="G"/>` +
            `</filter>`
        );
    }

    let lgSvgInjected = false;
    function ensureRealLiquidLens(scale) {
        const pillNorm = scale / 550;
        const roundNorm = scale / 420;
        if (!lgSvgInjected) {
            lgSvgInjected = true;
            try {
                const pillUrl = generatePillLensMapDataURL();
                const roundUrl = generateRoundDomeMapDataURL();
                const ns = "http://www.w3.org/2000/svg";
                const svg = document.createElementNS(ns, "svg");
                svg.setAttribute("width", "0");
                svg.setAttribute("height", "0");
                svg.setAttribute("aria-hidden", "true");
                svg.style.position = "absolute";
                svg.style.pointerEvents = "none";
                svg.innerHTML =
                    `<defs>` +
                    buildLensFilterXML("real-lg-lens", "lg-pill-disp", pillUrl, pillNorm) +
                    buildLensFilterXML("real-lg-lens-round", "lg-rnd-disp", roundUrl, roundNorm) +
                    `</defs>`;
                document.body.appendChild(svg);
            } catch {}
        } else {
            document.getElementById("lg-pill-disp")?.setAttribute("scale", pillNorm.toFixed(4));
            document.getElementById("lg-rnd-disp")?.setAttribute("scale", roundNorm.toFixed(4));
        }
    }

    function supportsSvgBackdropRefraction() {
        const ua = navigator.userAgent || "";
        return /Chrome|Chromium|Edg\//.test(ua) && !/iPhone|iPad|iPod/.test(ua);
    }

    function bindRealLiquidGlass() {
        const phone = document.getElementById("phone");
        const tgl = document.getElementById("toggle_realLiquidGlass");
        const row = document.getElementById("realLiquidScaleRow");
        const rng = document.getElementById("inputRealLiquidScale");
        const valEl = document.getElementById("realLiquidScaleVal");

        const apply = (on, scale) => {
            if (phone) {
                phone.classList.toggle("realLiquidGlass", on);
                phone.classList.toggle("hasSvgLens", on && supportsSvgBackdropRefraction() && scale > 0);
            }
            if (on) ensureRealLiquidLens(scale);
            if (row) row.style.display = on ? "" : "none";
            if (tgl) tgl.classList.toggle("active", on);
            if (rng) rng.value = String(scale);
            if (valEl) valEl.textContent = String(scale);
        };

        let on = localStorage.getItem("realLiquidGlass") === "1";
        let rawScale = parseInt(localStorage.getItem("realLiquidScale") ?? "24", 10);
        let scale = Number.isFinite(rawScale) ? Math.max(0, Math.min(60, rawScale)) : 24;
        apply(on, scale);

        if (tgl && tgl.dataset.rlgBound !== "1") {
            tgl.dataset.rlgBound = "1";
            tgl.addEventListener("click", () => {
                on = !on;
                localStorage.setItem("realLiquidGlass", on ? "1" : "0");
                apply(on, scale);
            });
        }
        if (rng && rng.dataset.rlgBound !== "1") {
            rng.dataset.rlgBound = "1";
            rng.addEventListener("input", () => {
                const v = parseInt(rng.value, 10);
                scale = Number.isFinite(v) ? Math.max(0, Math.min(60, v)) : 24;
                localStorage.setItem("realLiquidScale", String(scale));
                apply(on, scale);
            });
        }
    }

    function bindDE() {
        ensureOverlays();
        bindDeepAnimEditor();
        bindLanguages();
        bindSoundSettings();
        bindDisplaySettings();
        bindRealLiquidGlass();
        startPlainFps();

        // Pointer glow + ripple listener (passive, zero scroll blocking)
        const phone = document.getElementById("phone");
        if (phone && phone.dataset.dePointerBound !== "1") {
            phone.dataset.dePointerBound = "1";
            phone.addEventListener(
                "pointerdown",
                (e) => {
                    if (de.glow) triggerGlow(e.clientX, e.clientY);
                    if (de.ripple) triggerRipple(e.clientX, e.clientY);
                },
                {passive: true}
            );
        }

        const page = document.getElementById("app_SettingsAppDynamicEffects");
        if (!page || page.dataset.bound === "1") return;
        page.dataset.bound = "1";

        wireNativeSelect(page, "deTransition", "data-de-tr", "transition");
        wireNativeSelect(page, "deScreenAnim", "data-de-screen", "screenAnim");
        wireNativeSelect(page, "deMaterial", "data-de-mat", "material");

        page.querySelectorAll("[data-de-toggle]").forEach((sw) => {
            sw.addEventListener("click", () => {
                const key = sw.dataset.deToggle;
                de[key] = !de[key];
                saveDE(de);
                applyDE();
            });
        });

        // Rotating multilingual greeting on Welcome Screen (auto-stops once setup closes)
        const greetEl = document.getElementById("setupRotatingHello");
        if (greetEl) {
            const words = ["Hello", "你好", "Bonjour", "Hola", "こんにちは", "안녕하세요"];
            let wi = 0;
            const greetTimer = setInterval(() => {
                const screen = document.querySelector(".setUpScreen");
                if (!screen || !screen.classList.contains("open")) {
                    if (localStorage.getItem("setupDone") === "1") clearInterval(greetTimer);
                    return;
                }
                if (document.hidden) return;
                greetEl.classList.add("swap");
                setTimeout(() => {
                    wi = (wi + 1) % words.length;
                    greetEl.textContent = words[wi];
                    greetEl.classList.remove("swap");
                }, 260);
            }, 2200);
        }
    }

    window.applyDynamicEffects = applyDE;

    window.addEventListener("DOMContentLoaded", () => {
        bindDE();
        const hasCustomDE = localStorage.getItem("dynamicEffects_v1") !== null;
        applyDE(hasCustomDE && !localStorage.getItem("speedAnimation"));
    });
})();
