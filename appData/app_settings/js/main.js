const viewportScrollYSettingsMain = document.getElementById("viewportScrollYSettingsMain");
const contentScrollYSettingsMain = document.getElementById("contentScrollYSettingsMain");

const functionNameForApp_settings = {
    inputRangeBrightness: function (e) {
        e.preventDefault();
        let val = Number(e.currentTarget.value);

        if (val < 20) val = 20;
        if (val > 100) val = 100;

        const percent = ((val - 20) / (100 - 20)) * 100;

        if (typeof window.setDisplayBrightness === "function") {
            window.setDisplayBrightness(val);
        } else {
            phone.style.filter = `brightness(${val / 100})`;
        }
        if (brightnessSlider) brightnessSlider.style.height = `${percent}%`;
        if (typeof value_brightness !== "undefined") value_brightness = val;
        if (typeof sliderInBrightness_brightness !== "undefined" && sliderInBrightness_brightness) {
            sliderInBrightness_brightness.style.height = `${percent}%`;
        }
        localStorage.setItem("brightness", String(val));
    },
    inputRangeIconSize: function (e) {
        const val = e.currentTarget.value;

        root.style.setProperty("--bg-scaleIcon", val);

        localStorage.setItem("scaleIcon", val);
    },
    inputRangeIconBRadius: function (e) {
        const val = e.currentTarget.value;

        root.style.setProperty("--bg-borderRadiusIcon", val + "px");

        localStorage.setItem("borderRadiusIcon", val);
    },
    scaleIconName: function (e) {
        const val = e.currentTarget.value;

        root.style.setProperty("--bg-scaleIconName", val);

        localStorage.setItem("scaleIconName", val);
    },
};

function updateAodMiniPreview() {
        const preview = document.getElementById("aodMiniPreview");
        const caption = document.getElementById("aodMiniCaption");
        if (!preview) return;
        const isOff = phone.classList.contains("aodOff");
        const st = localStorage.getItem(`aodStyle-${deviceType}`) || "1";
        preview.classList.toggle("aod-is-off", isOff);
        preview.setAttribute("data-aod-style", st);
        if (caption) {
            caption.textContent = isOff ? "Off" : `Style ${parseInt(st, 10) + 1}`;
        }
    }

    function applyGlobalAnimSpeed(raw) {
        const v = Math.min(5, Math.max(0.1, parseFloat(raw) || 1));
        root.style.setProperty("--bg-speedAnimation", String(v));
        if (typeof speed !== "undefined") speed = v;
        localStorage.setItem("speedAnimation", String(v));
        const slider = document.getElementById("inputRangeAnimSpeed");
        const label = document.getElementById("animSpeedSettingsVal");
        if (slider) slider.value = String(v);
        if (label) label.textContent = `${v.toFixed(1)}×`;
    }

    functionNameForApp_settings.inputRangeAnimSpeed = function (e) {
        applyGlobalAnimSpeed(e.currentTarget.value);
    };

    function applyBlurStrength(raw, enableIfPositive = true) {
        const n = Math.max(0, Math.min(30, parseInt(raw, 10) || 0));
        const bsEl = document.getElementById("inputRangeBlurStrength");
        const bsVal = document.getElementById("blurStrengthVal");
        if (bsEl) bsEl.value = String(n);
        if (bsVal) bsVal.textContent = `${n}px`;
        root.style.setProperty("--app-blur", `${n}px`);
        root.style.setProperty("--bg-advancedBlur", `${Math.round(n * 0.6)}px`);
        // Set on body too so body.perf-balanced / body.mat-natural never override inline html vars!
        document.body.style.setProperty("--app-blur", `${n}px`);
        document.body.style.setProperty("--bg-advancedBlur", `${Math.round(n * 0.6)}px`);
        localStorage.setItem("blurStrength", String(n));
        if (enableIfPositive && n > 0) {
            document.body.classList.remove("perf-ultra", "mat-opaque");
            const phoneEl = document.getElementById("phone");
            const blurAll = document.getElementById("blurAllApp");
            if (phoneEl) phoneEl.classList.remove("no-app-blur");
            if (blurAll) blurAll.classList.remove("displayN");
        }
        const unlockAnimation = localStorage.getItem("unlockAnimation");
        if (unlockAnimation == "HyperOS")
            filterForUnlockAnim = `blur(${rootStyle.getPropertyValue("--bg-advancedBlur").toString()})`;
    }

    functionNameForApp_settings.inputRangeBlurStrength = function (e) {
        applyBlurStrength(e.currentTarget.value);
    };

const functionWhenOpenAppInApp_settings = {
    app_SettingsAppAbout: function () {
        let totalUsed = 0;
        for (let key in localStorage) {
            if (localStorage.hasOwnProperty(key)) {
                let value = localStorage.getItem(key);
                totalUsed += key.length + (value ? value.length : 0);
            }
        }
        let totalBytes = 5 * 1024 * 1024;
        let usedBytes = totalUsed;
        if (!isNaN(totalBytes) && !isNaN(usedBytes)) {
            document.getElementById("storage").textContent = formatSize(totalBytes);
            document.getElementById("storageUsed").textContent = formatSize(usedBytes);
        }
    },
    app_SettingsAppDisplayAndBrightness: function () {
        const toggleDarkMode = document.getElementById("toggleDarkMode");
        toggleDarkMode._removeHandler = function (e) {
            this.classList.toggle("active");
            if (this.classList.contains("active")) {
                phone.classList.add("darkMode");
                localStorage.setItem("darkMode", "1");
            } else {
                phone.classList.remove("darkMode");
                localStorage.setItem("darkMode", "0");
            }
            if (typeof window.syncDispThemeCards === "function") window.syncDispThemeCards();
        };
        toggleDarkMode.addEventListener("click", toggleDarkMode._removeHandler);

        // fullscreen mode toggle
        const toggleFullScreenMode = document.getElementById("toggleFullScreenMode");
        toggleFullScreenMode._fullScreenHandler = function (e) {
            this.classList.toggle("active");
            if (this.classList.contains("active")) {
                window._addHandler = function () {
                    const width = window.innerWidth;
                    const height = window.innerHeight;

                    document.documentElement.style.setProperty("--bg-widthPhone", `${width}`);
                    document.documentElement.style.setProperty("--bg-heightPhone", `${height}`);
                    document.documentElement.style.setProperty("--bg-borderRadiusPhone", `41px`);
                };
                window.addEventListener("resize", window._addHandler);
                const width = window.innerWidth;
                const height = window.innerHeight;
                document.documentElement.style.setProperty("--bg-widthPhone", `${width}`);
                document.documentElement.style.setProperty("--bg-heightPhone", `${height}`);
                document.documentElement.style.setProperty(
                    "--bg-borderRadiusPhone",
                    `calc(41px * (min(${width} / 330, ${height} / 717)))`
                );

                if (currentOpeningElApp)
                    closeAppToCenterWithScript(() => {
                        updateGap();
                        updateAppPosNoRemove();
                        phoneRect = phone.getBoundingClientRect();
                    });

                document.getElementById("allBtnForDebug").style.display = document.getElementById(
                    "frame"
                ).style.display = "none";
                document.body.style.backgroundColor = "black";
                document.documentElement.requestFullscreen();
            } else {
                window.removeEventListener("resize", window._addHandler);
                delete window._addHandler;
                document.documentElement.style.setProperty("--bg-widthPhone", buildProp[`${deviceType}.width`]);
                document.documentElement.style.setProperty("--bg-heightPhone", buildProp[`${deviceType}.height`]);
                document.documentElement.style.setProperty(
                    "--bg-borderRadiusPhone",
                    buildProp[`${deviceType}.borderRadius`]
                );
                if (currentOpeningElApp)
                    closeAppToCenterWithScript(() => {
                        updateAppPosNoRemove();
                        phoneRect = phone.getBoundingClientRect();
                    });

                document.exitFullscreen();

                document.getElementById("allBtnForDebug").style.display = document.getElementById(
                    "frame"
                ).style.display = "";
                document.body.style.backgroundColor = "";
            }
            updateGap();
        };
        toggleFullScreenMode.addEventListener("click", toggleFullScreenMode._fullScreenHandler);
    },
    app_SettingsAppWallpaper: function () {
        const allWallpapers = document.querySelectorAll("#app_SettingsAppWallpaper .itemChild");
        allWallpapers.forEach((wallpaper) => {
            wallpaper.addEventListener("click", wallpaperSetOptions);
        });
        {
            const uploadBtn = document.querySelector('[name="uploadWallpaperBtn"]');
            const fileInput = document.getElementById("wallpaperInput");

            uploadBtn.handler = function () {
                fileInput.click();
            };
            uploadBtn.addEventListener("click", uploadBtn.handler);

            fileInput.handler = function () {
                const file = fileInput.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                    const base64 = reader.result;
                    const urlWallpaper = `url('${base64}')`;
                    localStorage.setItem("wallpaper", urlWallpaper);
                    setWallpaperOption(urlWallpaper);
                };
                reader.readAsDataURL(file);
            };

            fileInput.addEventListener("change", fileInput.handler);
        }
        {
            const uploadBtnVd = document.querySelector('[name="uploadVdWallpaperBtn"]');
            const fileInputVd = document.getElementById("wallpaperVdInput");
            const container = document.getElementById("imageForWallpaperLock");

            let currentBlobURL = null;

            uploadBtnVd.onclick = () => {
                fileInputVd.click();
            };

            fileInputVd.onchange = (e) => {
                const file = e.target.files[0];
                if (!file) return;

                const containerId = "wallpaperLock";

                removeVideoCanvas(containerId);

                if (currentBlobURL) {
                    URL.revokeObjectURL(currentBlobURL);
                    currentBlobURL = null;
                    container.classList.add("video");
                }

                currentBlobURL = URL.createObjectURL(file);

                playVideoCanvas(containerId, currentBlobURL);

                fileInputVd.value = "";
            };
        }
    },
    app_SettingsAppLockEditor: function () {
        const container = document.getElementById("app_SettingsAppLockEditor");
        container.querySelectorAll("[data-classToAdd][data-idNeedAdd]").forEach((el) => {
            const handler = () => {
                document
                .getElementById(el.getAttribute("data-idNeedAdd"))
                .classList.add(...el.getAttribute("data-classToAdd").trim().split(/\s+/));
                container.querySelectorAll("[data-classToAdd][data-idNeedAdd]").forEach((e) => {
                    e.style.pointerEvents = "none";
                });
            };
            el._addHandler = handler;
            el.addEventListener("click", handler);
        });

        container.querySelectorAll("[data-classToRemove][data-idNeedRemove]").forEach((el) => {
            const handler = () => {
                document
                .getElementById(el.getAttribute("data-idNeedRemove"))
                .classList.remove(...el.getAttribute("data-classToRemove").trim().split(/\s+/));
                container.querySelectorAll("[data-classToAdd][data-idNeedAdd]").forEach((e) => {
                    e.style.pointerEvents = "";
                });
            };
            el._removeHandler = handler;
            el.addEventListener("click", handler);
        });

        // move clock position based on saved setting
        const el = document.querySelector(".lockContent.preview");
        el._pointerHandlers = {};
        el._pointerHandlers.down = (e) => {
            el._isDragging = true;
            el._startX = e.clientX - (el._currentX || 0);
            el._startY = e.clientY - (el._currentY || 0);
            el.setPointerCapture(e.pointerId);
        };

        const edgeGap = 10;
        el._pointerHandlers.move = (e) => {
            if (!el._isDragging) return;

            el._currentX = e.clientX - el._startX;
            el._currentY = e.clientY - el._startY;

            el.style.transition = "0s";

            if (Math.abs(el._currentX) <= 8) el._currentX = 0;
            if (Math.abs(el._currentY) <= 8) el._currentY = 0;

            el.style.translate = `${el._currentX}px ${el._currentY}px`;

            const elRect = el.getBoundingClientRect();
            const parentRect = el.parentElement.getBoundingClientRect();

            const leftEdge = parentRect.left + edgeGap;
            const rightEdge = parentRect.right - edgeGap;

            if (elRect.left <= leftEdge && Math.abs(el._currentX) > 8) {
                if (lockContent.dataset.posclock == "left") return;
                lockContent.dataset.posclock = "left";
                el.dataset.posclock = "left";
                localStorage.setItem(`posClock-${deviceType}`, "left");
            } else if (elRect.right >= rightEdge && Math.abs(el._currentX) > 8) {
                if (lockContent.dataset.posclock == "right") return;
                lockContent.dataset.posclock = "right";
                el.dataset.posclock = "right";
                localStorage.setItem(`posClock-${deviceType}`, "right");
            } else {
                if (lockContent.dataset.posclock == "center") return;
                lockContent.dataset.posclock = "center";
                el.dataset.posclock = "center";
                localStorage.setItem(`posClock-${deviceType}`, "center");
            }
        };

        el._pointerHandlers.up = (e) => {
            el.style.transition = "";
            el._isDragging = false;
            el.releasePointerCapture(e.pointerId);

            document.documentElement.style.setProperty(
                "--bg-lockClockTranslate",
                `${el._currentX}px ${el._currentY}px`
            );
            localStorage.setItem(`lockClockPosition-${deviceType}`, `${el._currentX}px ${el._currentY}px`);
        };
        el.addEventListener("pointerdown", el._pointerHandlers.down);
        el.addEventListener("pointermove", el._pointerHandlers.move);
        el.addEventListener("pointerup", el._pointerHandlers.up);

        // {
        //     const el = document.querySelector(".lockContent.preview");
        //     anime.createDraggable(el, {
        //         container: "#app_SettingsAppLockEditor .phonePreview",
        //         velocityMultiplier: 0,
        //         containerFriction: 1,
        //     });
        // }

        // scale lock clock content
        const scaleLockClockSlider = document.getElementById("scaleLockClockSlider");
        const scaleLockClockValue = document.getElementById("scaleLockClockValue");
        scaleLockClockSlider._scaleHandler = (e) => {
            const scale = parseFloat(e.target.value);
            document.documentElement.style.setProperty("--bg-scaleLockContent", scale);
            scaleLockClockValue.textContent = scale.toFixed(2);
            localStorage.setItem(`scaleLockContent-${deviceType}`, scale);
        };
        scaleLockClockSlider.addEventListener("input", scaleLockClockSlider._scaleHandler);

        // font weight for lock clock
        const fontClockWeightSlider = document.getElementById("fontClockWeightSlider");
        const fontClockWeightValue = document.getElementById("fontClockWeightValue");
        fontClockWeightSlider._weightHandler = (e) => {
            const weight = parseInt(e.target.value);
            document.documentElement.style.setProperty("--bg-fontWeightLockClock", weight);
            fontClockWeightValue.textContent = weight;
            localStorage.setItem(`fontWeightLockClock-${deviceType}`, weight);
        };
        fontClockWeightSlider.addEventListener("input", fontClockWeightSlider._weightHandler);

        // color picker for lock clock
        const allColorCircles = document.querySelectorAll("#app_SettingsAppLockEditor .colorCircle");
        allColorCircles.forEach((colorCircle) => {
            colorCircle._colorHandler = (e) => {
                const color = e.currentTarget.style.backgroundColor;
                document.documentElement.style.setProperty("--bg-colorLockClock", color);
                localStorage.setItem(`colorLockClock-${deviceType}`, color);
                document.querySelectorAll("#app_SettingsAppLockEditor .colorCircle.active").forEach((activeCircle) => {
                    activeCircle.classList.remove("active");
                });
                e.currentTarget.classList.add("active");
            };
            colorCircle.addEventListener("click", colorCircle._colorHandler);
        });

        // font picker for lock clock
        const allFontCircle = document.querySelectorAll("#app_SettingsAppLockEditor .fontCircle");
        allFontCircle.forEach((fontCircle) => {
            fontCircle._fontHandler = (e) => {
                const font = e.currentTarget.style.fontFamily;
                document.documentElement.style.setProperty("--bg-fontLockClock", font);
                localStorage.setItem(`fontLockClock-${deviceType}`, font);
                e.currentTarget.classList.add("active");
                const activeFontCircles = document.querySelectorAll("#app_SettingsAppLockEditor .fontCircle.active");
                activeFontCircles.forEach((activeCircle) => {
                    if (activeCircle !== e.currentTarget) {
                        activeCircle.classList.remove("active");
                    }
                });
            };
            fontCircle.addEventListener("click", fontCircle._fontHandler);
        });

        // opacity picker for lock clock
        const opacityLockClockSlider = document.getElementById("opacityLockClockSlider");
        const opacityLockClockValue = document.getElementById("opacityLockClockValue");
        opacityLockClockSlider._opacityHandler = (e) => {
            const opacityPercent = parseInt(e.target.value);
            document.documentElement.style.setProperty("--bg-opacityLockClock", `${opacityPercent}%`);
            opacityLockClockValue.textContent = `${opacityPercent}%`;
            localStorage.setItem(`opacityLockClock-${deviceType}`, `${opacityPercent}%`);
        };
        opacityLockClockSlider.addEventListener("input", opacityLockClockSlider._opacityHandler);
        {
            const item = container.querySelectorAll('[name="allWallpaperOnStyle"] .itemChild');

            item.forEach((el) => {
                el.handler = function (e) {
                    const et = e.target;
                    const val = parseInt(et.dataset.allwallpaperonstyle);

                    currentWallpaperOnStyle = allWallpaperOnStyle[val];
                    currentWallpaperOffStyle = allWallpaperOffStyle[val != 2 ? 0 : val];

                    wallpaperLockPre.animate([{}, currentWallpaperOnStyle.wallpaperLock], {
                        duration: 300 * speed,
                        easing: "ease",
                        fill: "forwards",
                    });

                    const activeItem = container.querySelector('[name="allWallpaperOnStyle"] .itemChild.active');
                    activeItem.classList.remove("active");
                    et.classList.add("active");

                    localStorage.setItem(`allWallpaperOnStyle-${deviceType}`, val);
                    localStorage.setItem(`aodStyle-${deviceType}`, val != 2 ? 0 : val);

                    {
                        document.querySelectorAll("#app_SettingsAppAOD .itemChild.active").forEach((activeEl) => {
                            activeEl.classList.remove("active");
                        });

                        const activeItem = document.querySelector(`[data-style='${val != 2 ? 0 : val}']`);
                        if (activeItem) activeItem.classList.add("active");
                    }
                };
                el.addEventListener("click", el.handler);
            });
        }
    },
    app_SettingsAppHomeLockSettings: function () {
        const el = document.getElementById("toggle_doubleTapOnOff");
        const toggle_doubleTapOnOff = (e) => {
            const element = e.target;
            element.classList.toggle("active");
            doubleTapOnOff = element.classList.contains("active") ? 1 : 0;
            localStorage.setItem("doubleTapOnOff", element.classList.contains("active") ? "1" : "0");
        };
        el._removeHandler = toggle_doubleTapOnOff;
        el.addEventListener("click", toggle_doubleTapOnOff);
    },
    app_SettingsAppIcon: function () {
        const resolveIconUrl = (relPath) =>
            (window.__IMG_ASSETS__ && window.__IMG_ASSETS__[relPath]) || relPath;

        const syncStyleBtns = (pack) => {
            document.querySelectorAll("#iconStyleSelector .icon-style-btn").forEach((btn) => {
                btn.classList.toggle("active", btn.dataset.iconpack === pack);
            });
            document.querySelectorAll("#app_SettingsAppIcon .iconAppPre").forEach((pre) => {
                const img = pre.dataset.iconImg;
                if (!img) return;
                const url = resolveIconUrl(`./originData/iconPacks/${pack}/${img}`);
                pre.style.backgroundImage = `url('${url}')`;
            });
        };

        const applyIconStyle = (pack) => {
            if (pack !== "flat_icons" && pack !== "exquisite_icons") return;
            localStorage.setItem("iconPack", pack);
            if (typeof iconType !== "undefined") iconType = pack;
            window.iconType = pack;

            document.querySelectorAll(".iconApp").forEach((icon) => {
                const sz = icon.dataset.size || "1x1";
                const img = icon.dataset[`image${sz}`] || icon.dataset.image1x1;
                if (img && img !== "1" && !img.includes("app_magisk")) {
                    const url = resolveIconUrl(`./originData/iconPacks/${pack}/${img}`);
                    icon.style.backgroundImage = `url('${url}')`;
                    if (typeof updateBgIcon === "function") {
                        try { updateBgIcon(icon); } catch (_) {}
                    }
                }
            });

            syncStyleBtns(pack);
            // Also keep setupWizard pills in sync if present
            document.querySelectorAll("[data-iconpack]").forEach((el) => {
                el.classList.toggle("active", el.dataset.iconpack === pack);
            });
            if (typeof updateAppPosNoRemove === "function") {
                try { updateAppPosNoRemove(); } catch (_) {}
            }
        };
        window.applyGlobalIconPack = applyIconStyle;

        syncStyleBtns(localStorage.getItem("iconPack") || "exquisite_icons");

        document.querySelectorAll("#iconStyleSelector .icon-style-btn").forEach((btn) => {
            btn._styleHandler = () => applyIconStyle(btn.dataset.iconpack);
            btn.addEventListener("click", btn._styleHandler);
        });

        const el = document.getElementById("toggle_hideIconText");
        const toggle_hideIconText = (e) => {
            const element = e.target;
            element.classList.toggle("active");
            phone.classList.toggle("hideIconText");
            localStorage.setItem("hideIconText", element.classList.contains("active") ? 1 : 0);
        };
        el._removeHandler = toggle_hideIconText;
        el.addEventListener("click", toggle_hideIconText);

        {
            const el = document.getElementById("inputRangeIconSize");
            el.handler = function () {
                updateAppPosNoRemove();
            };
            el.addEventListener("pointerup", el.handler);
        }
        {
            const el = document.getElementById("inputRangeIconBRadius");
            el.handler = function () {
                updateAppPosNoRemove();
            };
            el.addEventListener("pointerup", el.handler);
        }
    },
    app_SettingsAppLiquidGlass: function () {
        {
            const elSlider = document.getElementById("inputRangeLiquidOpacity");
            elSlider._inpurtHandler = (e) => {
                const opacityPercent = parseInt(e.target.value);
                document.documentElement.style.setProperty("--bg-liquidOpacity", `${opacityPercent}%`);
                localStorage.setItem("liquidOpacity", `${opacityPercent}%`);
            };
            elSlider.addEventListener("input", elSlider._inpurtHandler);
        }
        {
            const el = document.getElementById("toggle_turnLiquidOff");
            el._inpurtHandler = function (e) {
                const element = e.target;
                element.classList.toggle("active");
                phone.classList.toggle("noLiquid");
                localStorage.setItem("turnLiquidOff", element.classList.contains("active") ? "0" : "1");

                if (phone.classList.contains("noLiquid"))
                    document.querySelectorAll(".settingsItem[notWorkBy='toggle_turnLiquidOff']").forEach((el) => {
                        el.classList.add("notWork");
                    });
                else
                    document.querySelectorAll(".settingsItem[notWorkBy='toggle_turnLiquidOff']").forEach((el) => {
                        el.classList.remove("notWork");
                    });
            };
            el.addEventListener("click", el._inpurtHandler);
        }
    },
    app_SettingsAppActionBtn: function () {
        document.getElementById("app_SettingsAppActionBtn").classList.add("animate");
        cameraBtn.classList.add("animate");
        const elAllBtnCamera = document.querySelectorAll("#app_SettingsAppActionBtn .horizontalScroll .itemChild");
        elAllBtnCamera._handler = function (e) {
            document.querySelectorAll("#app_SettingsAppActionBtn .horizontalScroll .itemChild.active").forEach((el) => {
                el.classList.remove("active");
            });
            e.target.classList.add("active");

            cameraBtn.dataset.appcamerabtn = e.target.dataset.appforcamerabtn;

            localStorage.setItem("appcamerabtn", cameraBtn.dataset.appcamerabtn);

            document
            .querySelector("#app_SettingsAppActionBtn .box .borderPhonePre .buttonPreview svg path")
            .setAttribute("d", e.target.dataset.path);
        };

        elAllBtnCamera.forEach((el) => {
            el.addEventListener("click", elAllBtnCamera._handler);
        });
    },
    app_SettingsAppPhoneColor: function () {
        {
            const updateFallbackColor = (hex) => {
                const body = document.querySelector("#phoneColorFallback .pcf-body");
                if (body && hex) body.style.setProperty("--pcf-color", hex);
            };
            const scrollItems = document.querySelectorAll("#app_SettingsAppPhoneColor .horizontalScroll .itemChild");
            scrollItems.handler = function (e) {
                document
                .querySelectorAll("#app_SettingsAppPhoneColor .horizontalScroll .itemChild.active")
                .forEach((el) => {
                    el.classList.remove("active");
                });
                e.target.classList.add("active");

                const clr = e.target.dataset.colorphone;
                document.documentElement.style.setProperty("--bg-phoneColor", clr);
                updateFallbackColor(clr);

                localStorage.setItem("colorPhone", clr);

                const iframe = document.querySelector("#app_SettingsAppPhoneColor iframe");
                if (iframe && e.target.dataset.iframe) iframe.src = e.target.dataset.iframe;
            };
            scrollItems.forEach((el) => {
                el.addEventListener("click", scrollItems.handler);
            });
            const savedColor = localStorage.getItem("colorPhone") || "#535353";
            const activeItem = document.querySelector(`[data-colorphone='${savedColor}']`) || scrollItems[0];
            if (activeItem) {
                scrollItems.forEach((el) => el.classList.remove("active"));
                activeItem.classList.add("active");
                updateFallbackColor(activeItem.dataset.colorphone);
                const iframe = document.querySelector("#app_SettingsAppPhoneColor iframe");
                if (iframe && activeItem.dataset.iframe) iframe.src = activeItem.dataset.iframe;
            }
        }
        {
            const el = document.getElementById("togglePhoneShadow");
            el.handler = function (e) {
                const element = e.target;
                element.classList.toggle("active");
                phone.classList.toggle("phoneShadow");
                localStorage.setItem("togglePhoneShadow", element.classList.contains("active") ? "1" : "0");
            };

            el.addEventListener("click", el.handler);
        }
    },
    app_SettingsAppAnimation: function () {
        {
            const speedSlider = document.getElementById("inputRangeAnimSpeed");
            const curSpeed = parseFloat(localStorage.getItem("speedAnimation")) || parseFloat(getComputedStyle(root).getPropertyValue("--bg-speedAnimation")) || 1;
            applyGlobalAnimSpeed(curSpeed);
            if (speedSlider) {
                speedSlider._speedHandler = (e) => applyGlobalAnimSpeed(e.currentTarget.value);
                speedSlider.addEventListener("input", speedSlider._speedHandler);
                speedSlider.addEventListener("change", speedSlider._speedHandler);
            }
        }
        {
            const el = document.getElementById("toggle_turnBlurOff");
            const row = document.getElementById("blurStrengthRow");
            if (row) row.classList.toggle("open", el.classList.contains("active"));
            el._removeHandler = (e) => {
                const element = e.target;
                element.classList.toggle("active");
                document.getElementById("toggle_turnBlurOff2").classList.toggle("active");
                document.getElementById("blurAllApp").classList.toggle("displayN");
                const blurOn = element.classList.contains("active");
                document.getElementById("phone").classList.toggle("no-app-blur", !blurOn);
                if (row) row.classList.toggle("open", blurOn);
                if (blurOn) {
                    document.body.classList.remove("perf-ultra", "mat-opaque");
                }
                localStorage.setItem("turnBlurOff", blurOn ? "0" : "1");
            };

            el.addEventListener("click", el._removeHandler);
        }
        {
            const el = document.getElementById("toggle_turnAdvancedBlurOn");
            el._removeHandler = (e) => {
                const element = e.target;
                element.classList.toggle("active");
                const isOn = element ? element.classList.contains("active") : false;
                if (isOn) {
                    document.body.classList.remove("perf-ultra", "mat-opaque");
                    const t1 = document.getElementById("toggle_turnBlurOff");
                    const t2 = document.getElementById("toggle_turnBlurOff2");
                    const row = document.getElementById("blurStrengthRow");
                    const blurAll = document.getElementById("blurAllApp");
                    const phoneEl = document.getElementById("phone");
                    if (t1 && !t1.classList.contains("active")) t1.classList.add("active");
                    if (t2 && !t2.classList.contains("active")) t2.classList.add("active");
                    if (blurAll) blurAll.classList.remove("displayN");
                    if (phoneEl) phoneEl.classList.remove("no-app-blur");
                    if (row) row.classList.add("open");
                    localStorage.setItem("turnBlurOff", "0");
                    applyBlurStrength(14);
                } else {
                    const fallback = Number(localStorage.getItem("blurStrength") || 10);
                    const nextVal = fallback === 14 ? 10 : fallback;
                    applyBlurStrength(nextVal);
                }
                localStorage.setItem("turnAdvancedBlurOn", isOn ? "1" : "0");
            };

            el.addEventListener("click", el._removeHandler);
        }
        {
            const bsEl = document.getElementById("inputRangeBlurStrength");
            const savedBs = localStorage.getItem("blurStrength");
            applyBlurStrength(savedBs !== null ? savedBs : 10, false);
            if (bsEl) {
                bsEl._blurHandler = (e) => applyBlurStrength(e.currentTarget.value);
                bsEl.addEventListener("change", bsEl._blurHandler);
            }
        }
        {
            const sum = document.getElementById("unlockAnimSummaryVal");
            const cur = localStorage.getItem("unlockAnimation") || "OriginOS";
            const activeItem = document.querySelector(`#app_SettingsAppUnlockAnim .ua-item[data-value="${cur}"] .settingsText`);
            if (sum) sum.textContent = activeItem ? activeItem.textContent.trim() : cur;
        }
    },
    app_SettingsAppUnlockAnim: function () {
        const page = document.getElementById("app_SettingsAppUnlockAnim");
        if (!page) return;
        const items = page.querySelectorAll(".ua-item");
        const phonePrev = document.getElementById("uaPreviewPhone");
        const homeLayer = document.getElementById("uaHomeLayer");
        const gridEl = document.getElementById("uaGrid");
        const dockEl = document.getElementById("uaDock");

        // Build REAL 4x6 grid & 4-icon dock mirroring user's actual home screen icons!
        const iconMap = {};
        if (gridEl) {
            gridEl.innerHTML = "";
            const realIcons = {};
            const screen1 = document.getElementById("appScreen1");
            if (screen1) {
                screen1.querySelectorAll(".iconApp").forEach((ic) => {
                    const ga = (ic.style.gridArea || "").split("/").map((x) => parseInt(x.trim(), 10));
                    const r = ga[0] || 0;
                    const c = ga[1] || 0;
                    if (r >= 1 && r <= 6 && c >= 1 && c <= 4) {
                        realIcons[`${r}${c}`] = getComputedStyle(ic).backgroundImage;
                    }
                });
            }
            for (let r = 1; r <= 6; r++) {
                for (let c = 1; c <= 4; c++) {
                    const cell = document.createElement("span");
                    const key = `v${r}${c}`;
                    const bg = realIcons[`${r}${c}`];
                    cell.className = "ua-icon" + (bg && bg !== "none" ? "" : " ua-empty");
                    cell.dataset.slot = key;
                    if (bg && bg !== "none") cell.style.backgroundImage = bg;
                    gridEl.appendChild(cell);
                    iconMap[key] = cell;
                }
            }
        }
        if (dockEl) {
            dockEl.innerHTML = "";
            const realFav = document.getElementById("favApp");
            const favList = realFav ? Array.from(realFav.querySelectorAll(".iconApp")).slice(0, 4) : [];
            favList.forEach((ic) => {
                const cell = document.createElement("span");
                cell.className = "ua-icon";
                const bg = getComputedStyle(ic).backgroundImage;
                if (bg && bg !== "none") cell.style.backgroundImage = bg;
                dockEl.appendChild(cell);
            });
        }

        // Exact math from createCustomUnlockAnim() in lock.js + init.js!
        const ANIM_PARAMS = {
            anim0: { scale: 4, scaleFixed: 3.2, ox: 50, oy: 40 },
            anim1: { scale: 4, scaleFixed: 3.5, ox: 50, oy: 40 },
            anim2: { scale: 0.3, scaleFixed: 0.3, ox: 50, oy: 40 },
            anim3: { scale: 2, scaleFixed: 2, ox: 50, oy: 40 },
            custom: { scale: 4, scaleFixed: 3.2, ox: 50, oy: 40 },
        };

        let previewAnims = [];
        let previewTimer = null;
        const stopPreview = () => {
            if (previewTimer) { clearTimeout(previewTimer); previewTimer = null; }
            previewAnims.forEach((a) => { try { a.cancel(); } catch {} });
            previewAnims = [];
        };

        const playPreview = (styleName) => {
            stopPreview();
            const spd = Math.max(0.2, Math.min(3, parseFloat(localStorage.getItem("speedAnimation")) || 1));
            const cfg = (typeof unlockAnimStyles !== "undefined" && unlockAnimStyles[styleName]) || {
                anim: "anim0", fav: "specialForOriginOS", duration: 500,
                easing: "cubic-bezier(.38,1.13,.05,1)", delay: 35, delayEasing: 20, group: "anim5",
            };
            const p = ANIM_PARAMS[cfg.anim] || ANIM_PARAMS.anim0;
            const groups = (typeof allGroupUnlockAnim !== "undefined" && allGroupUnlockAnim[cfg.group]) || [
                { ids: Object.keys(iconMap) },
            ];
            const W = 162;
            const H = 356;
            const startX = W * 0.1, endX = W * 0.9;
            const startY = H * 0.15, endY = H * 0.85;
            const stepX = (endX - startX) / 3;
            const stepY = (endY - startY) / 5;
            const ox = (p.ox / 100) * W;
            const oy = (p.oy / 100) * H;
            const dur = Math.round((cfg.duration || 500) * spd);
            const easing = cfg.easing || "cubic-bezier(.38,1.13,.05,1)";
            const dStep = (cfg.delay || 0) * spd;
            const dEase = (cfg.delayEasing || 0) * spd;
            const advBlur = getComputedStyle(document.body).getPropertyValue("--bg-advancedBlur").trim() || "0px";
            const useFilter = typeof cfg.filter === "function"
                ? (advBlur !== "0px" ? `blur(${advBlur})` : "blur(6px)")
                : "";

            // Wallpaper settle (same as unlockAnimWA in lock.js)
            if (homeLayer) {
                const wpEl = homeLayer.querySelector(".ua-wp-home");
                if (wpEl) {
                    const wa = wpEl.animate(
                        [{ transform: "scale(1.08)" }, { transform: "scale(1)" }],
                        { duration: Math.round(300 * spd), easing: "ease" }
                    );
                    previewAnims.push(wa);
                }
            }

            // Animate each exact ring group using exact createCustomUnlockAnim transforms
            groups.forEach((group, gIdx) => {
                const delay = Math.max(0, Math.round(gIdx * dStep - gIdx * dEase));
                (group.ids || []).forEach((id) => {
                    const el = iconMap[id];
                    if (!el || el.classList.contains("ua-empty")) return;
                    const r = parseInt(id[1], 10) - 1;
                    const c = parseInt(id[2], 10) - 1;
                    const px = startX + c * stepX;
                    const py = startY + r * stepY;
                    const sx = ox + (px - ox) * p.scale;
                    const sy = oy + (py - oy) * p.scale;
                    const dx = sx - px;
                    const dy = sy - py;
                    const fromTf = `translateX(${dx.toFixed(1)}px) translateY(${dy.toFixed(1)}px) scale(${p.scaleFixed})`;
                    const ia = el.animate(
                        [
                            { opacity: 0, transform: fromTf, filter: useFilter || "none" },
                            { opacity: 1, filter: useFilter || "none" },
                            { opacity: 1, transform: "none", filter: "none" },
                        ],
                        { duration: dur, delay, easing, composite: "replace", fill: "backwards" }
                    );
                    previewAnims.push(ia);
                });
            });

            // Dock (favApp): exact specialForOriginOS vs createCustomUnlockAnim favApp formula
            if (dockEl) {
                const lastDelay = Math.max(
                    0,
                    Math.round((groups.length - 1) * dStep - (groups.length - 1) * dEase)
                );
                let favFrom;
                if (cfg.fav === "specialForOriginOS") {
                    favFrom = "translateX(0) translateY(120%) scale(1)";
                } else {
                    const favX = W / 2;
                    const favY = endY + stepY * 1.6;
                    const fdx = (ox + (favX - ox) * p.scale) - favX;
                    const fdy = (oy + (favY - oy) * p.scale) - favY;
                    favFrom = `translateX(${fdx.toFixed(1)}px) translateY(${fdy.toFixed(1)}px) scale(${p.scale})`;
                }
                const da = dockEl.animate(
                    [
                        { opacity: 0, transform: favFrom },
                        { opacity: 1 },
                        { opacity: 1, transform: "none" },
                    ],
                    { duration: dur, delay: lastDelay, easing, composite: "replace", fill: "backwards" }
                );
                previewAnims.push(da);
            }
        };

        const curVal = localStorage.getItem("unlockAnimation") || "OriginOS";
        items.forEach((it) => {
            it.classList.toggle("active", it.dataset.value === curVal);
        });

        page._uaStop = stopPreview;
        page._uaItemHandler = (e) => {
            const target = e.currentTarget;
            const value = target.dataset.value;
            if (!value) return;
            changeUnlockAnimStyle(value);
            localStorage.setItem("unlockAnimation", value);
            items.forEach((it) => it.classList.toggle("active", it === target));
            const sum = document.getElementById("unlockAnimSummaryVal");
            const txt = target.querySelector(".settingsText");
            if (sum && txt) sum.textContent = txt.textContent.trim();
            playPreview(value);
        };
        items.forEach((it) => it.addEventListener("click", page._uaItemHandler));

        if (phonePrev) {
            page._uaReplay = () => playPreview(localStorage.getItem("unlockAnimation") || "OriginOS");
            phonePrev.addEventListener("click", page._uaReplay);
        }

        // Play real unlock preview as soon as sub-page settles in
        previewTimer = setTimeout(() => playPreview(curVal), 220);
    },
    app_SettingsAppAOD: function () {
        updateAodMiniPreview();
        {
            const allAODStyle = document.querySelectorAll("#app_SettingsAppAOD .itemChild");
            allAODStyle.handler = (e) => {
                document.querySelectorAll("#app_SettingsAppAOD .itemChild.active").forEach((activeEl) => {
                    activeEl.classList.remove("active");
                });
                e.currentTarget.classList.add("active");
                const style = e.currentTarget.getAttribute("data-style");
                currentWallpaperOffStyle = allWallpaperOffStyle[style];
                localStorage.setItem(`aodStyle-${deviceType}`, style);
                updateAodMiniPreview();
            };
            allAODStyle.forEach((el) => {
                el.addEventListener("click", allAODStyle.handler);
            });
        }

        {
            // toggle AOD on/off
            const el = document.getElementById("toggle_turnAodOff");
            el.Handler = function (e) {
                const element = e.target;
                element.classList.toggle("active");
                phone.classList.toggle("aodOff");
                localStorage.setItem("turnAodOff", element.classList.contains("active") ? "0" : "1");

                if (phone.classList.contains("aodOff")) {
                    if (currentWallpaperOnStyle === allWallpaperOnStyle[1]) {
                        currentWallpaperOffStyle = allWallpaperOffStyle[1];
                    } else {
                        currentWallpaperOffStyle = allWallpaperOffStyle[2];
                    }

                    document.querySelector("#app_SettingsAppAOD .horizontalScroll").classList.add("notWork");
                } else {
                    const aodStyle = localStorage.getItem(`aodStyle-${deviceType}`);
                    if (aodStyle) {
                        const activeItem = document.querySelector(`[data-style='${aodStyle}']`);
                        if (activeItem) activeItem.classList.add("active");
                        currentWallpaperOffStyle = allWallpaperOffStyle[aodStyle];
                    }
                    document.querySelector("#app_SettingsAppAOD .horizontalScroll").classList.remove("notWork");
                }
                updateAodMiniPreview();
            };
            el.addEventListener("click", el.Handler);
        }
    },
    app_SettingsAppPasswordAndSecurity: function () {
        {
            // Auto-load & play fingerprint preview when opening Password & Security
            if (typeof loadFpAnim === "function") {
                loadFpAnim(() => {
                    if (typeof paintIdleFingerprintIcon === "function") paintIdleFingerprintIcon();
                    if (typeof run_fingerprint_animation_pre === "function") {
                        run_fingerprint_animation_pre(run_fingerprint_animation_pre);
                    }
                });
            }
        }
        {
            const toggle_fingerprint = document.getElementById("toggle_fingerprint");
            toggle_fingerprint.handler = function (e) {
                const element = e.target;
                element.classList.toggle("active");
                const isOn = element.classList.contains("active");
                localStorage.setItem("fingerprint", isOn ? "1" : "0");
                fingerBtn.classList.toggle("displayN", !isOn);
                document.getElementById("fingerBtn2").classList.toggle("displayN", !isOn);
                document.getElementById("ani_fingerprint").classList.toggle("displayN", !isOn);
                if (isOn && typeof loadFpAnim === "function") {
                    loadFpAnim(() => {
                        if (typeof paintIdleFingerprintIcon === "function") paintIdleFingerprintIcon();
                    });
                }
            };
            toggle_fingerprint.addEventListener("click", toggle_fingerprint.handler);
        }

        {
            // Fingerprint animtion
            const selectFpAnim = document.querySelector(
                "#app_SettingsAppPasswordAndSecurity .select[name='fingerprintAnimation']"
            );

            const selectBoxs = selectFpAnim.querySelector(".selectBoxs");
            selectFpAnim.handler = (e) => {
                if (e.target.matches(".selectTrigger")) selectBoxs.classList.toggle("open");
            };
            selectFpAnim.addEventListener("click", selectFpAnim.handler);

            const currentValue = selectFpAnim.querySelector(".currentValue");

            selectBoxs.handler = async (e) => {
                const {valuea, valueb} = e.currentTarget.dataset;

                await unloadAllPreload();

                ani_fingerprint_type = valuea;
                ani_fadein_fingerprint_type = valueb;
                ani_fadeout_fingerprint_type = valueb;

                localStorage.setItem("FpAnimation1", valuea);
                localStorage.setItem("FpAnimation2", valueb);

                currentValue.textContent = e.target.textContent;

                selectBoxs.querySelectorAll(".itemChild").forEach((i) => i.classList.remove("active"));
                e.target.classList.add("active");

                clearTimeout(fingerBtnAnimPre._timer);
                loadFpAnim();

                setTimeout(() => {
                    selectBoxs.classList.remove("open");
                    run_fingerprint_animation_pre(run_fingerprint_animation_pre);
                }, 200);
            };
            selectBoxs.querySelectorAll(".itemChild").forEach((item) => {
                item.addEventListener("click", selectBoxs.handler);
            });
        }
        {
            //toggle_lockScreenPassword
            const el = document.getElementById("toggle_lockScreenPassword");
            el.handler = function (e) {
                if (!el.classList.contains("active")) {
                    createPasswordScreen(6, () => {
                        el.classList.add("active");
                        document
                        .querySelectorAll(".settingsItem[notWorkBy='toggle_lockScreenPassword']")
                        .forEach((el) => {
                            el.classList.remove("notWork");
                        });
                    });
                } else {
                    correctPassword = "";
                    localStorage.removeItem("password");
                    el.classList.remove("active");
                    document.querySelectorAll(".settingsItem[notWorkBy='toggle_lockScreenPassword']").forEach((el) => {
                        el.classList.add("notWork");
                    });
                }
            };
            el.addEventListener("click", el.handler);
        }
        {
            const el = document.querySelector('#app_SettingsAppPasswordAndSecurity [name="changePwBtn"]');
            el.handler = function () {
                createPasswordScreen(6);
            };
            el.addEventListener("click", el.handler);
        }
        run_fingerprint_animation_pre(run_fingerprint_animation_pre);
    },
    app_SettingsAppControlCenter: function () {
        const renderPreview = (val) => {
            const mount = document.getElementById("ccLiveMount");
            const wpEl = document.getElementById("ccLiveWp");
            const realCC = document.querySelector(".phone > .sys.controlCenter, .sys.controlCenter:not(.cc-live-clone)");
            if (wpEl) {
                const realWp = document.getElementById("wallpaperHome");
                if (realWp) {
                    const bg = getComputedStyle(realWp).backgroundImage;
                    if (bg && bg !== "none") wpEl.style.backgroundImage = bg;
                }
            }
            if (!mount || !realCC) return;
            let clone = mount.querySelector(".cc-live-clone");
            if (!clone) {
                clone = realCC.cloneNode(true);
                // Strip duplicate IDs so real DOM queries stay unambiguous
                clone.removeAttribute("id");
                clone.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
                clone.querySelectorAll("link, script").forEach((n) => n.remove());
                clone.classList.remove("editing");
                clone.classList.add("open", "cc-live-clone");
                clone.style.display = "flex";
                mount.innerHTML = "";
                mount.appendChild(clone);
            }
            clone.classList.toggle("cc-theme-light", val === "light");
            clone.classList.toggle("cc-theme-dark", val === "dark");
            clone.classList.toggle("cc-no-blur", localStorage.getItem("ccBackdropBlur") === "0");
            // Keep preview clone translated without calling applyAppLanguage recursively
            if (typeof window.__translateNodeTree__ === "function") {
                try {
                    window.__translateNodeTree__(clone);
                } catch (_) {}
            }
        };

        const applyTheme = (theme, save = true) => {
            const val = theme === "light" ? "light" : "dark";
            const cc = document.querySelector(".sys.controlCenter:not(.cc-live-clone)");
            if (cc) {
                cc.classList.toggle("cc-theme-light", val === "light");
                cc.classList.toggle("cc-theme-dark", val === "dark");
            }
            document.querySelectorAll("#ccThemeList .cc-theme-item").forEach((btn) => {
                btn.classList.toggle("active", btn.dataset.cctheme === val);
            });
            const sum = document.getElementById("ccStyleSummaryVal");
            if (sum) {
                const orig = val === "light" ? "Light" : "Dark";
                sum.dataset.origText = orig;
                const lang = localStorage.getItem("appLang") || "en";
                const dict = window.__LANG_DICT_MAP__ && window.__LANG_DICT_MAP__[lang];
                sum.textContent = lang === "en" ? orig : (dict && dict[orig]) || orig;
            }
            renderPreview(val);
            if (save) {
                try {
                    localStorage.setItem("controlCenterTheme", val);
                } catch (_) {}
            }
        };
        window.applyControlCenterTheme = applyTheme;

        // Rebuild clone freshly each time page opens so edits/toggles/wallpaper match 1:1
        const mount = document.getElementById("ccLiveMount");
        if (mount) mount.innerHTML = "";
        applyTheme(localStorage.getItem("controlCenterTheme") || "dark", false);

        document.querySelectorAll("#ccThemeList .cc-theme-item").forEach((btn) => {
            btn._ccThemeHandler = () => applyTheme(btn.dataset.cctheme, true);
            btn.addEventListener("click", btn._ccThemeHandler);
        });

        const blurToggle = document.getElementById("toggle_ccBackdropBlur");
        if (blurToggle) {
            const blurOn = localStorage.getItem("ccBackdropBlur") !== "0";
            blurToggle.classList.toggle("active", blurOn);
            const applyBlurFlag = (on) => {
                document.querySelectorAll(".sys.controlCenter").forEach((el) => {
                    el.classList.toggle("cc-no-blur", !on);
                });
                if (typeof phone !== "undefined" && phone) {
                    phone.classList.toggle("cc-blur-on", on);
                }
            };
            applyBlurFlag(blurOn);
            blurToggle._ccBlurHandler = () => {
                const nextOn = !blurToggle.classList.contains("active");
                blurToggle.classList.toggle("active", nextOn);
                try {
                    localStorage.setItem("ccBackdropBlur", nextOn ? "1" : "0");
                } catch (_) {}
                applyBlurFlag(nextOn);
            };
            blurToggle.addEventListener("click", blurToggle._ccBlurHandler);
        }
    },
    app_SettingsAppSysNav: function () {
        {
            const items = document.querySelectorAll("#app_SettingsAppSysNav .st");
            items.handler = function (e) {
                const el = e.target;
                document.querySelector("#app_SettingsAppSysNav .st.active")?.classList.remove("active");
                el.classList.add("active");
                navStyle(el.dataset.nav);
                updateAppPosNoRemove();
            };
            items.forEach((el) => {
                el.addEventListener("click", items.handler);
            });
        }
        {
            const hiddenToggle = document.getElementById("toggle_hiddenNav");
            const navEl = document.getElementById("nav");
            if (hiddenToggle) {
                hiddenToggle.classList.toggle("active", localStorage.getItem("hiddenNavBg") === "1");
                hiddenToggle._hiddenHandler = () => {
                    const active = hiddenToggle.classList.toggle("active");
                    localStorage.setItem("hiddenNavBg", active ? "1" : "0");
                    if (navEl) navEl.classList.toggle("hiddenNavBg", active);
                    document.getElementById("phone")?.classList.toggle("hiddenNavBg", active);
                };
                hiddenToggle.addEventListener("click", hiddenToggle._hiddenHandler);
            }
        }
    },
    app_SettingsAppAboutOcean: function () {
        const box = document.getElementById("OriginOSocean");

        box.totalClick = 0;
        box.timeOutClick;
        box.shouldShowClickTime = 0;
        if (!box.shouldntClick) box.shouldntClick = 0;

        box.onclick = () => {
            if (box.shouldntClick) {
                tb_system("You are already a developer.");
                return;
            }
            clearTimeout(box.timeOutClick);
            if (++box.totalClick === 9) {
                runScript();
                box.totalClick = 0;
            }
            box.timeOutClick = setTimeout(() => (box.totalClick = 0), 900);

            if (box.totalClick >= 2) box.shouldShowClickTime = 1;
            if (box.shouldShowClickTime) {
                tb_system(`You are now ${9 - box.totalClick} steps away from being a developer.`, 900);
            }
        };

        function runScript() {
            box.shouldntClick = 1;
            box.shouldShowClickTime = 0;
            tb_system("You are already a developer.");
            phone.classList.add("devModOn");
        }
    },
    app_SettingsDev: function () {
        const app = document.getElementById("app_SettingsDev");

        const heightPhoneEditVal = app.querySelector('[name="heightPhoneEdit"] .settingsTextSmall.value');
        const widthPhoneEditVal = app.querySelector('[name="widthPhoneEdit"] .settingsTextSmall.value');
        const borderRadiusPhoneEditVal = app.querySelector('[name="borderRadiusPhoneEdit"] .settingsTextSmall.value');

        const heightPhoneEdit = app.querySelector('[name="heightPhoneEdit"]');
        const widthPhoneEdit = app.querySelector('[name="widthPhoneEdit"]');
        const borderRadiusPhoneEdit = app.querySelector('[name="borderRadiusPhoneEdit"]');

        app.updateText = function () {
            const rootStyle = getComputedStyle(root);
            heightPhoneEditVal.textContent = rootStyle.getPropertyValue("--bg-heightPhone");
            widthPhoneEditVal.textContent = rootStyle.getPropertyValue("--bg-widthPhone");
            borderRadiusPhoneEditVal.textContent = rootStyle.getPropertyValue("--bg-borderRadiusPhone");
        };
        app.updateText();

        {
            heightPhoneEdit.handler = function () {
                showPopupInput({
                    message: "Phone height",
                    placeholder: 617,
                    defaultText: heightPhoneEditVal.textContent.trim(),
                    maxLength: 5,
                    buttonText: "OK",
                    onSubmit: (resultText) => {
                        if (resultText < 600) resultText = 600;

                        heightPhoneEditVal.textContent = resultText;
                        root.style.setProperty("--bg-heightPhone", resultText);
                        updateAppPosNoRemove();
                    },
                });
            };

            heightPhoneEdit.addEventListener("click", heightPhoneEdit.handler);
        }
        {
            widthPhoneEdit.handler = function () {
                showPopupInput({
                    message: "Phone width",
                    placeholder: 280,
                    defaultText: widthPhoneEditVal.textContent.trim(),
                    maxLength: 5,
                    buttonText: "OK",
                    onSubmit: (resultText) => {
                        if (resultText < 280) resultText = 280;

                        widthPhoneEditVal.textContent = resultText;
                        root.style.setProperty("--bg-widthPhone", resultText);
                        updateAppPosNoRemove();
                    },
                });
            };

            widthPhoneEdit.addEventListener("click", widthPhoneEdit.handler);
        }

        {
            borderRadiusPhoneEdit.handler = function () {
                showPopupInput({
                    message: "Phone border radius",
                    placeholder: "34px",
                    defaultText: borderRadiusPhoneEditVal.textContent.trim(),
                    maxLength: 5,
                    buttonText: "OK",
                    onSubmit: (resultText) => {
                        borderRadiusPhoneEditVal.textContent = resultText;
                        root.style.setProperty("--bg-borderRadiusPhone", resultText);
                        updateAppPosNoRemove();
                    },
                });
            };

            borderRadiusPhoneEdit.addEventListener("click", borderRadiusPhoneEdit.handler);
        }

        {
            const el = document.getElementById("toggle_HarmonyOSControlsCenterStyles");
            el.handle = function () {
                el.classList.toggle("active");
                controlCenter.classList.toggle("OriginOS");
                controlCenter.classList.toggle("HarmonyOS");
            };
            el.addEventListener("click", el.handle);
        }
    },
    app_SettingsAppSystemStyle: function () {
        {
            //system corner radius range
            const el = document.getElementById("inputRangeSystemCornerRadius");

            el.handler = function (e) {
                const radius = parseInt(e.target.value);
                document.documentElement.style.setProperty("--bg-systemCornerRadius", `${radius}px`);

                //--bg-borderRadiusSys in root.css

                root.style.setProperty("--bg-borderRadiusSys", `${radius}px`);

                localStorage.setItem("systemCornerRadius", radius);
            };

            el.addEventListener("input", el.handler);
        }
    },
};
const functionWhenCloseAppInApp_settings = {
    app_SettingsAppDisplayAndBrightness: function () {
        const toggleDarkMode = document.getElementById("toggleDarkMode");
        toggleDarkMode.removeEventListener("click", toggleDarkMode._removeHandler);
        delete toggleDarkMode._removeHandler;

        // fullscreen mode toggle
        const toggleFullScreenMode = document.getElementById("toggleFullScreenMode");
        toggleFullScreenMode.removeEventListener("click", toggleFullScreenMode._fullScreenHandler);
        delete toggleFullScreenMode._fullScreenHandler;
    },
    app_SettingsAppWallpaper: function () {
        const allWallpapers = document.querySelectorAll("#app_SettingsAppWallpaper .itemChild");
        allWallpapers.forEach((wallpaper) => {
            wallpaper.removeEventListener("click", wallpaperSetOptions);
        });
        {
            const uploadBtn = document.querySelector('[name="uploadWallpaperBtn"]');
            const fileInput = document.getElementById("wallpaperInput");

            uploadBtn.addEventListener("click", uploadBtn.handler);
            delete uploadBtn.handler;
            fileInput.addEventListener("change", fileInput.handler);
            delete fileInput.handler;
        }
    },
    app_SettingsAppLockEditor: function () {
        const container = document.getElementById("app_SettingsAppLockEditor");
        container.querySelectorAll("[data-classToAdd][data-idNeedAdd]").forEach((el) => {
            if (el._addHandler) {
                el.removeEventListener("click", el._addHandler);
                delete el._addHandler;
            }
        });
        container.querySelectorAll("[data-classToRemove][data-idNeedRemove]").forEach((el) => {
            if (el._removeHandler) {
                el.removeEventListener("click", el._removeHandler);
                delete el._removeHandler;
            }
        });
        const el = document.querySelector(".lockContent.preview");

        el.removeEventListener("pointerdown", el._pointerHandlers.down);
        el.removeEventListener("pointermove", el._pointerHandlers.move);
        el.removeEventListener("pointerup", el._pointerHandlers.up);
        delete el._pointerHandlers;
        delete el._isDragging;
        delete el._currentX;
        delete el._currentY;
        delete el._startX;
        delete el._startY;

        // scale lock clock content
        const scaleLockClockSlider = document.getElementById("scaleLockClockSlider");
        scaleLockClockSlider.removeEventListener("input", scaleLockClockSlider._scaleHandler);
        delete scaleLockClockSlider._scaleHandler;

        // font weight for lock clock
        const fontClockWeightSlider = document.getElementById("fontClockWeightSlider");
        fontClockWeightSlider.removeEventListener("input", fontClockWeightSlider._weightHandler);
        delete fontClockWeightSlider._weightHandler;

        // color picker for lock clock
        const allColorCircles = document.querySelectorAll("#app_SettingsAppLockEditor .colorCircle");
        allColorCircles.forEach((colorCircle) => {
            colorCircle.removeEventListener("click", colorCircle._colorHandler);
            delete colorCircle._colorHandler;
        });

        // font picker for lock clock
        const allFontCircle = document.querySelectorAll("#app_SettingsAppLockEditor .fontCircle");
        allFontCircle.forEach((fontCircle) => {
            fontCircle.removeEventListener("click", fontCircle._fontHandler);
            delete fontCircle._fontHandler;
        });

        // opacity picker for lock clock
        const opacityLockClockSlider = document.getElementById("opacityLockClockSlider");
        opacityLockClockSlider.removeEventListener("input", opacityLockClockSlider._opacityHandler);
        delete opacityLockClockSlider._opacityHandler;
        {
            const item = container.querySelectorAll('[name="allWallpaperOnStyle"] .itemChild');
            item.forEach((el) => {
                el.removeEventListener("click", el.handler);
                delete el.handler;
            });
        }
    },
    app_SettingsAppHomeLockSettings: function () {
        {
            const el = document.getElementById("toggle_doubleTapOnOff");
            el.removeEventListener("click", el._removeHandler);
            delete el._removeHandler;
        }
    },
    app_SettingsAppIcon: function () {
        document.querySelectorAll("#iconStyleSelector .icon-style-btn").forEach((btn) => {
            if (btn._styleHandler) {
                btn.removeEventListener("click", btn._styleHandler);
                delete btn._styleHandler;
            }
        });

        const el = document.getElementById("toggle_hideIconText");
        el.removeEventListener("click", el._removeHandler);
        delete el._removeHandler;

        {
            const el = document.getElementById("inputRangeIconSize");
            el.removeEventListener("pointerup", el.handler);
            delete el.handler;
        }
        {
            const el = document.getElementById("inputRangeIconBRadius");
            el.removeEventListener("pointerup", el.handler);
            delete el.handler;
        }
    },
    app_SettingsAppLiquidGlass: function () {
        {
            const elSlider = document.getElementById("inputRangeLiquidOpacity");
            elSlider.removeEventListener("input", elSlider._inpurtHandler);
            delete elSlider._inpurtHandler;
        }
        {
            const el = document.getElementById("toggle_turnLiquidOff");
            el.removeEventListener("click", el._inpurtHandler);
            delete el._inpurtHandler;
        }
    },
    app_SettingsAppActionBtn: function () {
        document.getElementById("app_SettingsAppActionBtn").classList.remove("animate");
        cameraBtn.classList.remove("animate");
        const elAllBtnCamera = document.querySelectorAll("#app_SettingsAppActionBtn .horizontalScroll .itemChild");

        elAllBtnCamera.forEach((el) => {
            el.removeEventListener("click", elAllBtnCamera._handler);
        });
        delete elAllBtnCamera._handler;
    },
    app_SettingsAppPhoneColor: function () {
        {
            const scrollItems = document.querySelectorAll("#app_SettingsAppPhoneColor .horizontalScroll .itemChild");
            scrollItems.forEach((el) => {
                el.removeEventListener("click", scrollItems.handler);
            });
            delete scrollItems.handler;
            document.querySelector("#app_SettingsAppPhoneColor iframe").src = "";
        }

        {
            const el = document.getElementById("togglePhoneShadow");
            el.removeEventListener("click", el.handler);
            delete el.handler;
        }
    },
    app_SettingsAppAnimation: function () {
        {
            const speedSlider = document.getElementById("inputRangeAnimSpeed");
            if (speedSlider && speedSlider._speedHandler) {
                speedSlider.removeEventListener("input", speedSlider._speedHandler);
                speedSlider.removeEventListener("change", speedSlider._speedHandler);
                delete speedSlider._speedHandler;
            }
        }
        {
            const el = document.getElementById("toggle_turnBlurOff");
            el.removeEventListener("click", el._removeHandler);
            delete el._removeHandler;
        }
        {
            const el = document.getElementById("toggle_turnAdvancedBlurOn");
            el.removeEventListener("click", el._removeHandler);
            delete el._removeHandler;
        }
        {
            const bsEl = document.getElementById("inputRangeBlurStrength");
            if (bsEl && bsEl._blurHandler) {
                bsEl.removeEventListener("change", bsEl._blurHandler);
                delete bsEl._blurHandler;
            }
        }
    },
    app_SettingsAppUnlockAnim: function () {
        const page = document.getElementById("app_SettingsAppUnlockAnim");
        if (!page) return;
        if (page._uaStop) {
            page._uaStop();
            delete page._uaStop;
        }
        if (page._uaItemHandler) {
            page.querySelectorAll(".ua-item").forEach((it) => {
                it.removeEventListener("click", page._uaItemHandler);
            });
            delete page._uaItemHandler;
        }
        const phonePrev = document.getElementById("uaPreviewPhone");
        if (phonePrev && page._uaReplay) {
            phonePrev.removeEventListener("click", page._uaReplay);
            delete page._uaReplay;
        }
    },
    app_SettingsAppAOD: function () {
        {
            const allAODStyle = document.querySelectorAll("#app_SettingsAppAOD .itemChild");
            allAODStyle.forEach((el) => {
                el.removeEventListener("click", allAODStyle.handler);
            });
            delete allAODStyle.handler;
        }
        {
            // toggle AOD on/off
            const el = document.getElementById("toggle_turnAodOff");
            el.removeEventListener("click", el.Handler);
            delete el.Handler;
        }
    },
    app_SettingsAppPasswordAndSecurity: function () {
        {
            const toggle_fingerprint = document.getElementById("toggle_fingerprint");
            toggle_fingerprint.removeEventListener("click", toggle_fingerprint.handler);
            delete toggle_fingerprint.handler;
        }

        {
            // Fingerprint animtion
            const selectFpAnim = document.querySelector(
                "#app_SettingsAppPasswordAndSecurity .select[name='fingerprintAnimation']"
            );
            const selectBoxs = selectFpAnim.querySelector(".selectBoxs");

            selectFpAnim.removeEventListener("click", selectFpAnim.handler);
            delete selectFpAnim.handler;

            selectBoxs.querySelectorAll(".itemChild").forEach((item) => {
                item.removeEventListener("click", selectBoxs.handler);
            });
            delete selectBoxs.handler;
        }

        {
            //toggle_lockScreenPassword
            const el = document.getElementById("toggle_lockScreenPassword");
            el.removeEventListener("click", el.handler);
            delete el.handler;
        }

        {
            const el = document.querySelector('#app_SettingsAppPasswordAndSecurity [name="changePwBtn"]');

            el.removeEventListener("click", el.handler);
            delete el.handler;
        }
        clearTimeout(fingerBtnAnimPre._timer);
        if (typeof fingerBtnAnimPre !== "undefined" && fingerBtnAnimPre._raf) {
            fingerBtnAnimPre._raf();
            fingerBtnAnimPre._raf = null;
        }
    },
    app_SettingsAppControlCenter: function () {
        document.querySelectorAll("#ccThemeList .cc-theme-item").forEach((btn) => {
            if (btn._ccThemeHandler) {
                btn.removeEventListener("click", btn._ccThemeHandler);
                delete btn._ccThemeHandler;
            }
        });
        const blurToggle = document.getElementById("toggle_ccBackdropBlur");
        if (blurToggle && blurToggle._ccBlurHandler) {
            blurToggle.removeEventListener("click", blurToggle._ccBlurHandler);
            delete blurToggle._ccBlurHandler;
        }
    },
    app_SettingsAppSysNav: function () {
        {
            const items = document.querySelectorAll("#app_SettingsAppSysNav .st");
            items.forEach((el) => {
                el.removeEventListener("click", items.handler);
            });
            delete items.handler;
        }
        {
            const hiddenToggle = document.getElementById("toggle_hiddenNav");
            if (hiddenToggle && hiddenToggle._hiddenHandler) {
                hiddenToggle.removeEventListener("click", hiddenToggle._hiddenHandler);
                delete hiddenToggle._hiddenHandler;
            }
        }
    },

    app_SettingsAppAboutOcean: function () {
        const box = document.getElementById("OriginOSocean");

        box.totalClick = 0;
        box.timeOutClick;
        box.shouldShowClickTime = 0;

        box.onclick = null;
    },
    app_SettingsDev: function () {
        const app = document.getElementById("app_SettingsDev");

        const heightPhoneEdit = app.querySelector('[name="heightPhoneEdit"]');
        const widthPhoneEdit = app.querySelector('[name="widthPhoneEdit"]');
        const borderRadiusPhoneEdit = app.querySelector('[name="borderRadiusPhoneEdit"]');

        delete app.updateText;

        {
            heightPhoneEdit.removeEventListener("click", heightPhoneEdit.handler);
            delete heightPhoneEdit.handle;
        }
        {
            widthPhoneEdit.removeEventListener("click", widthPhoneEdit.handler);
            delete widthPhoneEdit.handler;
        }
        {
            borderRadiusPhoneEdit.removeEventListener("click", borderRadiusPhoneEdit.handler);
            delete borderRadiusPhoneEdit.handler;
        }

        {
            const el = document.getElementById("toggle_HarmonyOSControlsCenterStyles");
            el.removeEventListener("click", el.handle);
            delete el.handle;
        }
    },
    app_SettingsAppSystemStyle: function () {
        {
            //system corner radius range
            const el = document.getElementById("inputRangeSystemCornerRadius");
            el.removeEventListener("pointerup", el.handler);
            delete el.handler;
        }
    },
};

function wallpaperSetOptions(e) {
    const bgImg = e.currentTarget.style.backgroundImage;
    setWallpaperOption(bgImg);
}

function setWallpaperOption(bgImg) {
    const overlay = document.querySelector(".overlayFullScreen");
    const optionBox = document.getElementById("optionSelectWallpaper");
    overlay.classList.add("openForWallpaper");

    optionBox.querySelector('[data-buttonWallpaper="setForLockScreen"]').onclick = () => {
        overlay.classList.remove("openForWallpaper");
        document.documentElement.style.setProperty("--bg-wallpaperLock", bgImg);
        localStorage.setItem("wallpaperLock", bgImg);

        {
            // load color button medium wallpaper
            const urlImg = getComputedStyle(document.documentElement)
            .getPropertyValue("--bg-wallpaperLock")
            .trim()
            .replace(/url\(["']?(.*?)["']?\)/, "$1");

            colorMediumImg(urlImg).then((color) => {
                const finalColor = darkerOrBrighterColor(color, 0.5);
                document.getElementById("colorMediumWallpaperButton").style.backgroundColor = color;

                originColorWallpaperLock = color;
                darkerColorWallpaperLock = finalColor;

                document.documentElement.style.setProperty("--bg-colorLockClock", color);
                document.querySelectorAll("#app_SettingsAppLockEditor .colorCircle.active").forEach((activeCircle) => {
                    activeCircle.classList.remove("active");
                });
                document.getElementById("colorMediumWallpaperButton").classList.add("active");
                wallpaperLockColorPre.style.cssText = `background: linear-gradient( ${darkerColorWallpaperLock}, ${originColorWallpaperLock});`;
            });
        }
        wallpaperLock.classList.remove("video");
        removeVideoCanvas("wallpaperLock");
    };
    optionBox.querySelector('[data-buttonWallpaper="setForHomeScreen"]').onclick = () => {
        overlay.classList.remove("openForWallpaper");
        document.documentElement.style.setProperty("--bg-wallpaperHome", bgImg);
        localStorage.setItem("wallpaperHome", bgImg);
    };
    optionBox.querySelector('[data-buttonWallpaper="setForBothScreen"]').onclick = () => {
        overlay.classList.remove("openForWallpaper");
        document.documentElement.style.setProperty("--bg-wallpaperLock", bgImg);
        document.documentElement.style.setProperty("--bg-wallpaperHome", bgImg);
        localStorage.setItem("wallpaperLock", bgImg);
        localStorage.setItem("wallpaperHome", bgImg);

        {
            // load color button medium wallpaper
            const urlImg = getComputedStyle(document.documentElement)
            .getPropertyValue("--bg-wallpaperLock")
            .trim()
            .replace(/url\(["']?(.*?)["']?\)/, "$1");

            colorMediumImg(urlImg).then((color) => {
                const finalColor = darkerOrBrighterColor(color, 0.5);
                document.getElementById("colorMediumWallpaperButton").style.backgroundColor = color;

                originColorWallpaperLock = color;
                darkerColorWallpaperLock = finalColor;

                document.documentElement.style.setProperty("--bg-colorLockClock", color);

                localStorage.setItem(`colorLockClock-${deviceType}`, color);

                document.querySelectorAll("#app_SettingsAppLockEditor .colorCircle.active").forEach((activeCircle) => {
                    activeCircle.classList.remove("active");
                });
                document.getElementById("colorMediumWallpaperButton").classList.add("active");
                wallpaperLockColorPre.style.cssText = `background: linear-gradient( ${darkerColorWallpaperLock}, ${originColorWallpaperLock});`;
            });
        }
        wallpaperLock.classList.remove("video");
        removeVideoCanvas("wallpaperLock");
    };
    optionBox.querySelector('[data-buttonWallpaper="cancelSetWallpaper"]').onclick = () => {
        overlay.classList.remove("openForWallpaper");
    };
}
