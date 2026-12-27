function updateTime(el) {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    el.textContent = `${hours}:${minutes}`;
}
function updateTimeQueryAll(el) {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");
    el.forEach((element) => {
        element.textContent = `${hours}:${minutes}`;
    });
}

const AllClockMain = document.querySelectorAll(".clockMain");
updateTimeQueryAll(AllClockMain);
let _lastClockMinute = new Date().getMinutes();
setInterval(() => {
    if (document.hidden) return;
    const m = new Date().getMinutes();
    if (m !== _lastClockMinute) {
        _lastClockMinute = m;
        updateTimeQueryAll(AllClockMain);
    }
}, 5000);
document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
        _lastClockMinute = new Date().getMinutes();
        updateTimeQueryAll(AllClockMain);
    }
});

const now = new Date();
const options = {
    weekday: "long", // "long" | "short" | "narrow"
    month: "short", // "numeric" | "2-digit" | "long" | "short" | "narrow"
    day: "numeric", // "numeric" | "2-digit"
    //year: "numeric", // "numeric" | "2-digit"
};

const formatted = now.toLocaleDateString("en-US", options);

document.querySelectorAll(".dateText").forEach((element) => {
    element.textContent = formatted;
});
