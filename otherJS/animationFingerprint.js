//===============================
// Animation 1: FINGERPRINT 0 → 59
//===============================
const animationFP_time = {
    coloros_1: 25,
    coloros_2: 25,
    begonia: 13,
    duckweed: 13,
    fountain: 35,
    fusion: 30,
    gala: 30,
    phantom: 30,
    round: 30,
    smog: 30,
};
let ani_fingerprint_type = localStorage.getItem("FpAnimation1") || "begonia"; // valuea
let ani_fadein_fingerprint_type = localStorage.getItem("FpAnimation2") || "enter11/normal"; //valueb //"enter11/normal" "enter11/normal_reverse" "enter12/normal" "enter12/normal_reverse" "coloros_1" "coloros_2"
let ani_fadeout_fingerprint_type = localStorage.getItem("FpAnimation2") || "enter11/normal"; //valueb

{
    const activeEl = document.querySelector(
        `[data-valuea="${ani_fingerprint_type}"][data-valueb="${ani_fadein_fingerprint_type}"]`
    );
    if (activeEl) activeEl.classList.add("active");

    const textEl = document.querySelector(`[name="fingerprintAnimation"] .currentValue`);
    if (textEl && activeEl) textEl.textContent = activeEl.textContent.trim();
}

const fingerBtnAnim = document.getElementById("ani_fingerprint");
const animationFP_total = {
    coloros_1: 60,
    coloros_2: 60,
    begonia: 58,
    duckweed: 58,
    fountain: 17,
    fusion: 30,
    gala: 30,
    phantom: 30,
    round: 30,
    smog: 30,
};

// preload lazy state (avoid 110+ requests on boot when fingerprint is OFF)
let KGD_CACHE = {
    fingerprint: [],
    fadein: [],
    fadeout: [],
};
let fpLoadedKey = "";
let fpLoadingPromise = null;

function getFpKey() {
    return `${ani_fingerprint_type}|${ani_fadein_fingerprint_type}|${ani_fadeout_fingerprint_type}`;
}

// preload (lazy, deduplicated, respects exact frame counts -> zero 404s)
async function loadFpAnim(onSuccess = function () {}) {
    const key = getFpKey();
    if (fpLoadedKey === key && KGD_CACHE.fingerprint.length > 0) {
        onSuccess();
        return;
    }
    if (fpLoadingPromise && fpLoadedKey === key) {
        await fpLoadingPromise;
        onSuccess();
        return;
    }

    fpLoadedKey = key;
    const fpLast = animationFP_total[ani_fingerprint_type] ?? 58;

    async function preload(path, prefix, last, cacheArray) {
        cacheArray.length = 0;
        const relPath = path.replace(/^\.\/originData\/animationFingerprint\//, "").replace(/^originData\/animationFingerprint\//, "");
        const embedded =
            window.__FP_FRAMES__ &&
            (window.__FP_FRAMES__[`${relPath}::${prefix}`] || window.__FP_FRAMES__[`${path}::${prefix}`]);
        if (embedded && embedded.length) {
            for (let i = 0; i <= last; i++) {
                const img = new Image();
                img.decoding = "sync";
                const idx = Math.min(embedded.length - 1, Math.round((i / Math.max(1, last)) * (embedded.length - 1)));
                img.src = embedded[idx];
                cacheArray.push(img);
            }
            return;
        }
        const tasks = [];
        for (let i = 0; i <= last; i++) {
            const img = new Image();
            img.decoding = "async";
            img.src = `${path}/${prefix}_${i}.png`;
            cacheArray.push(img);
            if (i < 6) {
                tasks.push(
                    new Promise((res) => {
                        img.onload = img.onerror = res;
                    })
                );
            }
        }
        await Promise.all(tasks);
    }

    fpLoadingPromise = Promise.all([
        preload(
            `./originData/animationFingerprint/${ani_fingerprint_type}`,
            "kgd_fingerprint_element",
            fpLast,
            KGD_CACHE.fingerprint
        ),
        preload(
            `./originData/animationFingerprint/${ani_fadein_fingerprint_type}`,
            "kgd_osfingerprint_fadein",
            24,
            KGD_CACHE.fadein
        ),
        preload(
            `./originData/animationFingerprint/${ani_fadeout_fingerprint_type}`,
            "kgd_osfingerprint_fadeout",
            23,
            KGD_CACHE.fadeout
        ),
    ]);

    await fpLoadingPromise;
    fpLoadingPromise = null;
    onSuccess();
}
window.loadFpAnim = loadFpAnim;

// Helper: paint the visible idle fingerprint icon onto lock & password screens
function paintIdleFingerprintIcon() {
    const fi = KGD_CACHE.fadein;
    if (!fi || !fi.length) return;
    // Use the clearest visible frame (last frame of fadein)
    const img = fi[fi.length - 1];
    if (!img || !img.src) return;
    const url = `url("${img.src}")`;
    const b1 = document.getElementById("fingerBtn");
    const b2 = document.getElementById("fingerBtn2");
    if (b1 && (!b1.style.backgroundImage || b1.style.backgroundImage === "none")) b1.style.backgroundImage = url;
    if (b2 && (!b2.style.backgroundImage || b2.style.backgroundImage === "none")) b2.style.backgroundImage = url;
}

// Only preload at startup if fingerprint is actually enabled
if (localStorage.getItem("fingerprint") === "1") {
    loadFpAnim(() => paintIdleFingerprintIcon());
}
async function unloadAllPreload() {
    KGD_CACHE.fingerprint.length = 0;
    KGD_CACHE.fadein.length = 0;
    KGD_CACHE.fadeout.length = 0;
    fpLoadedKey = "";
    fpLoadingPromise = null;
}

function runFrameAnimation({getImage, applyFrame, lastFrame, frameDuration, onFinish}) {
    let frame = 0;
    let rafId = 0;
    let stopped = false;
    let nextTime = performance.now() + frameDuration;

    const img0 = getImage(0);
    if (img0 && img0.src) applyFrame(img0);
    function loop(now) {
        if (stopped) return;
        if (now >= nextTime) {
            frame++;
            if (frame > lastFrame) {
                stopped = true;
                onFinish && onFinish();
                return;
            }
            const img = getImage(frame);
            if (img && img.src) applyFrame(img);
            nextTime += frameDuration;
        }
        rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);

    return () => {
        stopped = true;
        cancelAnimationFrame(rafId);
    };
}

function run_fingerprint_animation() {
    if (!KGD_CACHE.fingerprint.length) {
        loadFpAnim(() => run_fingerprint_animation());
        return;
    }
    const last = animationFP_total[ani_fingerprint_type];
    const cache = KGD_CACHE.fingerprint;

    if (fingerBtnAnim._raf) fingerBtnAnim._raf();
    fingerBtnAnim.classList.remove("displayN");
    fingerBtnAnim.style.opacity = "1";

    fingerBtnAnim._raf = runFrameAnimation({
        lastFrame: last,
        frameDuration: animationFP_time[ani_fingerprint_type],
        getImage: (frame) => cache[frame],
        applyFrame: (img) => {
            fingerBtnAnim.style.backgroundImage = `url("${img.src}")`;
        },
        onFinish: () => {
            fingerBtnAnim.style.opacity = "0";
            fingerBtnAnim.style.backgroundImage = "";
        },
    });
}
function run_fadein_animation() {
    if (!KGD_CACHE.fadein.length) {
        loadFpAnim();
        return;
    }
    const el = document.getElementById("fingerBtn2");
    const el2 = document.getElementById("fingerBtn");
    const cache = KGD_CACHE.fadein;

    if (el._raf) el._raf();

    el._raf = runFrameAnimation({
        lastFrame: 24,
        frameDuration: 30,
        getImage: (frame) => cache[frame],
        applyFrame: (img) => {
            const url = `url("${img.src}")`;
            el.style.backgroundImage = url;
            el2.style.backgroundImage = url;
        },
    });
}
function run_fadeout_animation() {
    if (!KGD_CACHE.fadeout.length) {
        loadFpAnim();
        return;
    }
    const el = document.getElementById("fingerBtn2");
    const el2 = document.getElementById("fingerBtn");
    const cache = KGD_CACHE.fadeout;

    if (el._raf) el._raf();

    el._raf = runFrameAnimation({
        lastFrame: 23,
        frameDuration: 30,
        getImage: (frame) => cache[frame],
        applyFrame: (img) => {
            const url = `url("${img.src}")`;
            el.style.backgroundImage = url;
            el2.style.backgroundImage = url;
        },
    });
}
const fingerBtnAnimPre = document.getElementById("ani_fingerprint2");
function run_fingerprint_animation_pre(onSuccess = function () {}) {
    if (!KGD_CACHE.fingerprint.length) {
        loadFpAnim(() => run_fingerprint_animation_pre(onSuccess));
        return;
    }
    const last = animationFP_total[ani_fingerprint_type];
    const cache = KGD_CACHE.fingerprint;

    if (fingerBtnAnimPre._raf) fingerBtnAnimPre._raf();

    fingerBtnAnimPre._raf = runFrameAnimation({
        lastFrame: last,
        frameDuration: animationFP_time[ani_fingerprint_type],
        getImage: (frame) => cache[frame],
        applyFrame: (img) => {
            fingerBtnAnimPre.style.backgroundImage = `url("${img.src}")`;
        },
        onFinish: () => {
            fingerBtnAnimPre._timer = setTimeout(() => onSuccess(onSuccess), 200);
        },
    });
}
