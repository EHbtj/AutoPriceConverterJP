/* GPL-3.0-or-later. */
const APCI18n = (() => {
  function message(key, ...substitutions) {
    return chrome.i18n.getMessage(key, substitutions.map(String));
  }

  const locale = /^ja(?:-|$)/i.test(chrome.i18n.getUILanguage()) ? "ja" : "en";

  function localizePage() {
    document.documentElement.lang = locale;
    for (const node of document.querySelectorAll("[data-i18n]")) {
      node.textContent = message(node.dataset.i18n);
    }
    for (const node of document.querySelectorAll("[data-i18n-label]")) {
      node.setAttribute("aria-label", message(node.dataset.i18nLabel));
    }
  }

  return { locale, message, localizePage };
})();
