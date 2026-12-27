const root = document.documentElement;
const rootStyle = getComputedStyle(root);
let vst = "2.1.00",
    vstt = "2100";

let buildProp = {};

let deviceType;
let originDeviceType;

window.addEventListener("DOMContentLoaded", async () => {
    // Run init.js as module
    try {
        await import("./init.js");
    } catch (err) {
        console.error("Failed to load ./init.js", err);
    }
});
function formatSize(bytes) {
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + " KB";
    return (bytes / 1024 / 1024).toFixed(2) + " MB";
}
const deviceMemory = navigator.deviceMemory;

let appScreenWidth;
let appScreenHeight;

async function updateGap(force = false) {
    const fav = document.querySelector(".favApp, #favApp");
    if (!force && allApp.classList.contains("scaleForEdit")) return;

    const getCSSVar = (name) => parseFloat(getComputedStyle(root).getPropertyValue(name));
    const cell = getCSSVar("--icon-px");

    const screenEl = document.querySelector(".appScreen");
    const effW = appScreenWidth || (screenEl ? screenEl.offsetWidth : 0);
    const effH = appScreenHeight || (screenEl ? screenEl.offsetHeight : 0);

    const cols = parseInt(COLS, 10) || 4;
    const rows = parseInt(ROWS, 10) || 7;

    /* GAP X */
    const usedW = cols * cell;
    const freeW = effW - usedW;
    const gapX = cols > 1 ? freeW / (cols - 1) : 0;

    /* GAP Y */
    const usedH = rows * cell;
    const freeH = effH - usedH;
    const gapY = rows > 1 ? freeH / (rows - 1) : 0;

    root.style.setProperty("--gap-x", `${Math.max(gapX, 0)}px`);
    root.style.setProperty("--gap-y", `${Math.max(gapY, 0)}px`);

    if (fav) {
        const style = getComputedStyle(fav);
        const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) + 8;

        const contentWidth = fav.clientWidth - padding;

        const used = cols * cell;
        const free = contentWidth - used;

        const gap = cols > 1 ? free / (cols - 1) : 0;

        root.style.setProperty("--fav-gap-x", `${Math.max(gap, 0)}px`);
    }
}
