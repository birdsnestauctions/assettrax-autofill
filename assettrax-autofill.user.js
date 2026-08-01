// ==UserScript==
// @name         AssetTrax Autofill (Staff Initials + Location)
// @namespace    bna-tools
// @version      2.1
// @description  Auto-fills Staff Initials and Location fields with values you set, on AssetTrax item pages
// @match        https://app.prod.assettrax.com/*
// @grant        GM_setValue
// @grant        GM_getValue
// @run-at       document-idle
// @downloadURL  https://github.com/birdsnestauctions/assettrax-autofill/raw/refs/heads/main/assettrax-autofill.user.js
// @updateURL    https://github.com/birdsnestauctions/assettrax-autofill/raw/refs/heads/main/assettrax-autofill.user.js
// ==/UserScript==

(function () {
  'use strict';

  console.log('[AT Autofill] script loaded on', location.href);

  const INITIALS_KEY = 'assettrax_initials_autofill';
  const LOCATION_KEY = 'assettrax_location_autofill';

  // ---- storage helpers (fall back to localStorage if GM_* unavailable) ----
  function getInitialsValue() {
    try {
      if (typeof GM_getValue === 'function') return GM_getValue(INITIALS_KEY, '');
    } catch (e) {}
    return localStorage.getItem(INITIALS_KEY) || '';
  }

  function setInitialsValue(val) {
    try {
      if (typeof GM_setValue === 'function') {
        GM_setValue(INITIALS_KEY, val);
        return;
      }
    } catch (e) {}
    localStorage.setItem(INITIALS_KEY, val);
  }

  function getLocationValue() {
    try {
      if (typeof GM_getValue === 'function') return GM_getValue(LOCATION_KEY, '');
    } catch (e) {}
    return localStorage.getItem(LOCATION_KEY) || '';
  }

  function setLocationValue(val) {
    try {
      if (typeof GM_setValue === 'function') {
        GM_setValue(LOCATION_KEY, val);
        return;
      }
    } catch (e) {}
    localStorage.setItem(LOCATION_KEY, val);
  }

  // ---- React-safe value setter ----
  function setNativeValue(element, value) {
    const proto = Object.getPrototypeOf(element);
    const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
    if (descriptor && descriptor.set) {
      descriptor.set.call(element, value);
    } else {
      element.value = value;
    }
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    element.dispatchEvent(new Event('blur', { bubbles: true }));
  }

  // ---- find a field by its placeholder attribute ----
  // (this app is Angular; "labels" like "Staff Initials" are actually the
  // placeholder text on the input itself, not separate label elements)
  function findFieldByLabel(placeholderText) {
    return document.querySelector(
      'input[placeholder="' + placeholderText + '"], textarea[placeholder="' + placeholderText + '"]'
    );
  }

  // ---- track which item we've already autofilled (by URL) so we don't
  //      keep re-filling fields you've intentionally cleared ----
  let lastFilledUrl = '';

  function runAutofill() {
    const url = location.href;
    const initialsField = findFieldByLabel('Staff Initials');
    const locationField = findFieldByLabel('Location');

    console.log('[AT Autofill] scan → initials field:', !!initialsField, '| location field:', !!locationField);

    const initialsVal = getInitialsValue();
    if (initialsField && initialsVal && !initialsField.value.trim()) {
      console.log('[AT Autofill] filling Staff Initials with', initialsVal);
      setNativeValue(initialsField, initialsVal);
    }

    const locVal = getLocationValue();
    console.log('[AT Autofill] stored location value:', JSON.stringify(locVal));
    if (locationField && locVal && !locationField.value.trim()) {
      console.log('[AT Autofill] filling Location with', locVal);
      setNativeValue(locationField, locVal);
    }

    if (initialsField || locationField) lastFilledUrl = url;
  }

  // ---- debounce mutations since this is a single-page app ----
  let debounceTimer = null;
  const observer = new MutationObserver(() => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(runAutofill, 250);
  });
  observer.observe(document.body, { childList: true, subtree: true });

  // run once on load too
  setTimeout(runAutofill, 1000);

  // ---- floating settings buttons (top-center) to set/change autofill values ----
  function makeButton(id, label, left, getFn, setFn, promptText, defaultVal) {
    if (document.getElementById(id)) return;

    const btn = document.createElement('button');
    btn.id = id;
    btn.textContent = label;
    btn.style.position = 'fixed';
    btn.style.top = '12px';
    btn.style.left = left;
    btn.style.transform = 'translateX(-50%)';
    btn.style.zIndex = '999999';
    btn.style.padding = '10px 14px';
    btn.style.background = '#2D6B5E';
    btn.style.color = '#fff';
    btn.style.border = 'none';
    btn.style.borderRadius = '8px';
    btn.style.fontSize = '13px';
    btn.style.cursor = 'pointer';
    btn.style.boxShadow = '0 2px 8px rgba(0,0,0,0.25)';

    btn.addEventListener('click', () => {
      const current = getFn();
      const next = prompt(promptText, current);
      if (next !== null) {
        const trimmed = next.trim();
        setFn(trimmed || defaultVal);
        alert(label.replace(/^\S+\s/, '') + ' autofill set to: "' + (trimmed || defaultVal) + '"');
      }
    });

    document.body.appendChild(btn);
  }

  function addSettingsButtons() {
    makeButton(
      'at-autofill-initials-btn',
      '✏️ Set Initials Autofill',
      'calc(50% - 110px)',
      getInitialsValue,
      setInitialsValue,
      'Autofill value for Staff Initials field (your initials):',
      ''
    );
    makeButton(
      'at-autofill-location-btn',
      '📍 Set Location Autofill',
      'calc(50% + 110px)',
      getLocationValue,
      setLocationValue,
      'Autofill value for Location field (e.g. BSMT):',
      ''
    );
  }

  setTimeout(addSettingsButtons, 1000);
  setInterval(addSettingsButtons, 3000); // re-add if SPA nav wipes it
})();
