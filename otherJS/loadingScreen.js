const webNameEl = document.querySelector(".webName");
if (webNameEl) {
    webNameEl.animate(
        [
            {transform: "scale(1.18) translate3d(0, 12px, 0)", opacity: 0.4},
            {transform: "scale(1) translate3d(0, 0, 0)", opacity: 1},
        ],
        {
            duration: 380,
            easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            fill: "forwards",
        }
    );
}

const logo = document.querySelector(".loadingLogo");
const versionEl = document.querySelector(".version");
setTimeout(() => {
    if (versionEl) {
        versionEl.animate(
            [
                {transform: "translate3d(0, -6px, 0) scale(0.85)", opacity: 0},
                {transform: "translate3d(0, 0, 0) scale(1)", opacity: 1},
            ],
            {
                duration: 320,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                fill: "forwards",
            }
        );
    }
    if (logo) {
        logo.logoAnim = logo.animate(
            [
                {transform: "translate3d(0, -6px, 0) scale(0.85)", opacity: 0},
                {transform: "translate3d(0, 0, 0) scale(1)", opacity: 1},
            ],
            {
                duration: 320,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                fill: "forwards",
            }
        );
        logo.logoAnim.finished.then(() => {
            window.dispatchEvent(new CustomEvent("loadingLogo:done"));
        });
    }
}, 120);
