// First-time welcome is now handled interactively by setupWizard.js
if (typeof window.openSetupWizard === "function") {
    window.openSetupWizard();
} else if (typeof addNotification === "function") {
    addNotification(
        "./originData/iconPacks/exquisite_icons/com.android.settings.png",
        "OriginWEB",
        `Welcome to OriginWEB V${vst}`,
        "app_settings"
    );
}
