const enabledCheckbox = document.getElementById("enabled");
const autoSkipCheckbox = document.getElementById("autoSkip");

// Charger les paramètres existants
chrome.storage.sync.get({ enabled: true, autoSkip: true }, ({ enabled, autoSkip }) => {
  enabledCheckbox.checked = enabled;
  autoSkipCheckbox.checked = autoSkip;
});

// Sauvegarder "Extension activée"
enabledCheckbox.addEventListener("change", () => {
  chrome.storage.sync.set({ enabled: enabledCheckbox.checked });
});

// Sauvegarder "Skip automatique"
autoSkipCheckbox.addEventListener("change", () => {
  chrome.storage.sync.set({ autoSkip: autoSkipCheckbox.checked });
});
