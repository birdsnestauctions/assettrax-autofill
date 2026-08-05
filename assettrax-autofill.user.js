// ==UserScript==
// @name         AssetTrax Autofill (Staff Initials + Location)
// @namespace    bna-tools
// @version      3.0
// @description  Auto-fills Staff Initials, Location, Consignor, and Consignor # fields with values you set, on AssetTrax item pages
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
  const CONSIGNOR_KEY = 'assettrax_consignor_autofill';
  const CONSIGNOR_NUM_KEY = 'assettrax_consignor_number_autofill';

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

  function getConsignorValue() {
    try {
      if (typeof GM_getValue === 'function') return GM_getValue(CONSIGNOR_KEY, '');
    } catch (e) {}
    return localStorage.getItem(CONSIGNOR_KEY) || '';
  }

  function setConsignorValue(val) {
    try {
      if (typeof GM_setValue === 'function') {
        GM_setValue(CONSIGNOR_KEY, val);
        return;
      }
    } catch (e) {}
    localStorage.setItem(CONSIGNOR_KEY, val);
  }

  function getConsignorNumberValue() {
    try {
      if (typeof GM_getValue === 'function') return GM_getValue(CONSIGNOR_NUM_KEY, '');
    } catch (e) {}
    return localStorage.getItem(CONSIGNOR_NUM_KEY) || '';
  }

  function setConsignorNumberValue(val) {
    try {
      if (typeof GM_setValue === 'function') {
        GM_setValue(CONSIGNOR_NUM_KEY, val);
        return;
      }
    } catch (e) {}
    localStorage.setItem(CONSIGNOR_NUM_KEY, val);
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
    const consignorField = findFieldByLabel('Consignor');
    const consignorNumField = findFieldByLabel('Consignor #');

    console.log('[AT Autofill] scan → initials field:', !!initialsField, '| location field:', !!locationField, '| consignor field:', !!consignorField, '| consignor# field:', !!consignorNumField);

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

    const consignorVal = getConsignorValue();
    if (consignorField && consignorVal && !consignorField.value.trim()) {
      console.log('[AT Autofill] filling Consignor with', consignorVal);
      setNativeValue(consignorField, consignorVal);
    }

    const consignorNumVal = getConsignorNumberValue();
    if (consignorNumField && consignorNumVal && !consignorNumField.value.trim()) {
      console.log('[AT Autofill] filling Consignor # with', consignorNumVal);
      setNativeValue(consignorNumField, consignorNumVal);
    }

    if (initialsField || locationField || consignorField || consignorNumField) lastFilledUrl = url;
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

  // ---- single small collapsed settings icon (top-center) that expands
  //      into a menu with the two autofill options, so it stays out of the way ----
  function addSettingsUI() {
    if (document.getElementById('at-autofill-toggle')) return;

    const toggle = document.createElement('button');
    toggle.id = 'at-autofill-toggle';
    toggle.textContent = '⚙️';
    toggle.title = 'Autofill settings';
    toggle.style.position = 'fixed';
    toggle.style.top = '8px';
    toggle.style.left = '50%';
    toggle.style.transform = 'translateX(-50%)';
    toggle.style.zIndex = '999999';
    toggle.style.width = '30px';
    toggle.style.height = '30px';
    toggle.style.lineHeight = '30px';
    toggle.style.padding = '0';
    toggle.style.background = '#2D6B5E';
    toggle.style.color = '#fff';
    toggle.style.border = 'none';
    toggle.style.borderRadius = '50%';
    toggle.style.fontSize = '14px';
    toggle.style.cursor = 'pointer';
    toggle.style.boxShadow = '0 2px 6px rgba(0,0,0,0.25)';
    toggle.style.opacity = '0.55';
    toggle.addEventListener('mouseenter', () => (toggle.style.opacity = '1'));
    toggle.addEventListener('mouseleave', () => (toggle.style.opacity = '0.55'));

    const menu = document.createElement('div');
    menu.id = 'at-autofill-menu';
    menu.style.position = 'fixed';
    menu.style.top = '42px';
    menu.style.left = '50%';
    menu.style.transform = 'translateX(-50%)';
    menu.style.zIndex = '999999';
    menu.style.display = 'none';
    menu.style.flexDirection = 'column';
    menu.style.gap = '6px';
    menu.style.background = '#fff';
    menu.style.border = '1px solid #ccc';
    menu.style.borderRadius = '8px';
    menu.style.padding = '8px';
    menu.style.boxShadow = '0 2px 8px rgba(0,0,0,0.25)';

    function makeMenuButton(label, getFn, setFn, promptText, defaultVal) {
      const btn = document.createElement('button');
      btn.textContent = label;
      btn.style.padding = '8px 12px';
      btn.style.background = '#2D6B5E';
      btn.style.color = '#fff';
      btn.style.border = 'none';
      btn.style.borderRadius = '6px';
      btn.style.fontSize = '13px';
      btn.style.cursor = 'pointer';
      btn.style.whiteSpace = 'nowrap';
      btn.addEventListener('click', () => {
        const current = getFn();
        const next = prompt(promptText, current);
        if (next !== null) {
          const trimmed = next.trim();
          setFn(trimmed || defaultVal);
          alert(label.replace(/^\S+\s/, '') + ' set to: "' + (trimmed || defaultVal) + '"');
        }
        menu.style.display = 'none';
      });
      return btn;
    }

    menu.appendChild(
      makeMenuButton(
        '✏️ Set Initials',
        getInitialsValue,
        setInitialsValue,
        'Autofill value for Staff Initials field (your initials):',
        ''
      )
    );
    menu.appendChild(
      makeMenuButton(
        '📍 Set Location',
        getLocationValue,
        setLocationValue,
        'Autofill value for Location field (e.g. BSMT):',
        ''
      )
    );
    menu.appendChild(
      makeMenuButton(
        '🏷️ Set Consignor',
        getConsignorValue,
        setConsignorValue,
        'Autofill value for Consignor field:',
        ''
      )
    );
    menu.appendChild(
      makeMenuButton(
        '🔢 Set Consignor #',
        getConsignorNumberValue,
        setConsignorNumberValue,
        'Autofill value for Consignor # field:',
        ''
      )
    );

    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      menu.style.display = menu.style.display === 'none' ? 'flex' : 'none';
    });
    document.addEventListener('click', (e) => {
      if (!menu.contains(e.target) && e.target !== toggle) menu.style.display = 'none';
    });

    document.body.appendChild(toggle);
    document.body.appendChild(menu);
  }

  setTimeout(addSettingsUI, 1000);
  setInterval(addSettingsUI, 3000); // re-add if SPA nav wipes it
})();
