// ==UserScript==
// @name         Amazon Listing Blocker
// @namespace    http://tampermonkey.net/
// @version      1.2
// @description  Block Amazon products by ASIN; hide them on all pages and add a block/unblock button on product pages and search results.
// @author       You
// @match        https://www.amazon.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const STORAGE_KEY = 'amazon-blocked-asins';
    const ASIN_ATTR = 'data-asin';

    function getBlocked() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        } catch (e) {
            return [];
        }
    }

    function setBlocked(list) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }

    function isBlocked(asin) {
        return getBlocked().includes(asin);
    }

    function addASIN(asin) {
        const list = getBlocked();
        if (!list.includes(asin)) {
            list.push(asin);
            setBlocked(list);
        }
    }

    function removeASIN(asin) {
        const list = getBlocked();
        const newList = list.filter(a => a !== asin);
        setBlocked(newList);
    }

    function extractASINFromURL() {
        const url = location.href;
        // Pattern: /dp/ASIN or /gp/product/ASIN
        const m = url.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/);
        if (m) return m[1];
        // Also catch short links like /product/ASIN
        const m2 = url.match(/\/(?:product)\/([A-Z0-9]{10})/);
        if (m2) return m2[1];
        return null;
    }

    function findProductElements() {
        // Product cards in search results or best sellers lists
        return document.querySelectorAll(`[${ASIN_ATTR}], [data-automation-id="product-card"]`);
    }

    function hideBlockedElements() {
        const blockedSet = new Set(getBlocked());
        const elements = findProductElements();
        elements.forEach(el => {
            const asin = el.getAttribute(ASIN_ATTR) || el.dataset.asin;
            if (asin && blockedSet.has(asin)) {
                // Hide the entire card/container
                const container = el.closest('.s-result-item, .product, .a-section, [data-component-type="s-product-result"]');
                if (container) {
                    container.style.display = 'none';
                } else {
                    el.style.display = 'none';
                }
            }
        });
    }

    function createButton(text, onClick, extraStyles = {}) {
        const btn = document.createElement('button');
        btn.textContent = text;
        const base = {
            marginLeft: '8px',
            padding: '4px 10px',
            fontSize: '12px',
            border: '1px solid #888',
            borderRadius: '3px',
            cursor: 'pointer',
            background: '#f0f0f0',
            color: '#000'
        };
        Object.assign(base, extraStyles);
        Object.assign(btn.style, base);
        btn.addEventListener('click', onClick);
        return btn;
    }

    function showToast(message) {
        const toast = document.createElement('div');
        toast.textContent = message;
        toast.style.cssText = 'position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#333;color:#fff;padding:8px 12px;border-radius:4px;font-size:14px;z-index:99999;';
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 2500);
    }

    function injectControlsForElement(productEl, asin) {
        // Avoid double injection
        if (productEl.querySelector('#amazon-block-controls')) return;

        const blocked = isBlocked(asin);
        const btn = blocked
            ? createButton('Unblock', () => { removeASIN(asin); location.reload(); }, { background: '#e0ffe0', borderColor: '#8f8' })
            : createButton('Block', () => { addASIN(asin); hideBlockedElements(); showToast(`Blocked ${asin}`); }, { background: '#ffd700', borderColor: '#fc0' });

        const container = document.createElement('span');
        container.id = 'amazon-block-controls';
        container.style.marginLeft = '10px';
        container.appendChild(btn);

        // Insert after title if possible, else near product
        const titleEl = productEl.querySelector('#productTitle, .product-title, .a-size-large');
        const parent = titleEl ? titleEl.parentElement : productEl;
        parent.appendChild(container);
    }

    function blockCurrentPageASIN(asin) {
        if (!asin) return;
        addASIN(asin);
        hideBlockedElements();
        showToast(`Blocked ${asin} on this page`);
    }

    function init() {
        hideBlockedElements();

        // Try to get ASIN from URL
        let asin = extractASINFromURL();
        if (asin) {
            // Inject controls on the product page itself
            const mainProduct = document.querySelector(`[${ASIN_ATTR}], .product, #productTitle`)?.closest('body') || document.body;
            injectControlsForElement(mainProduct, asin);
        } else {
            // Search results or listing pages: inject button for each visible product
            const products = findProductElements();
            products.forEach(el => {
                const a = el.getAttribute(ASIN_ATTR) || el.dataset.asin;
                if (a) injectControlsForElement(el, a);
            });
        }
    }

    // Observe DOM changes for infinite scroll / AJAX-loaded products
    const observer = new MutationObserver((mutations) => {
        // Re-run hiding and re-inject controls for new nodes
        hideBlockedElements();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Run after DOM ready and also on URL changes (SPA navigation)
    function start() {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => setTimeout(init, 500));
        } else {
            setTimeout(init, 500);
        }
    }

    // Handle Amazon's SPA navigation (turkey?)
    let lastUrl = location.href;
    setInterval(() => {
        if (location.href !== lastUrl) {
            lastUrl = location.href;
            setTimeout(init, 500);
        }
    }, 1000);

    start();
})();
