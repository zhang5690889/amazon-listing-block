// ==UserScript==
// @name         Amazon Listing Blocker
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  Add a block button to Amazon product pages to hide unwanted listings
// @author       You
// @match        https://www.amazon.com/dp/*
// @match        https://www.amazon.com/product/*
// @match        https://www.amazon.com/gp/product/*
// @match        https://www.amazon.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const STORAGE_KEY = 'amazon-blocked-asins';
    const BLOCK_BUTTON_ID = 'amazon-block-btn';
    const UNBLOCK_BUTTON_ID = 'amazon-unblock-btn';

    function getBlockedASINs() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        } catch (e) {
            return [];
        }
    }

    function addBlockedASIN(asin) {
        const list = getBlockedASINs();
        if (!list.includes(asin)) {
            list.push(asin);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        }
    }

    function removeBlockedASIN(asin) {
        const list = getBlockedASINs();
        const filtered = list.filter(a => a !== asin);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    }

    function isBlocked(asin) {
        return getBlockedASINs().includes(asin);
    }

    function hideProduct(productElement) {
        if (productElement) {
            productElement.style.display = 'none';
        }
    }

    function findASINFromURL() {
        const url = window.location.href;
        // Amazon ASIN is usually 10 alphanumeric characters; try common patterns
        const m = url.match(/\/([A-Z0-9]{10})(?:[/?]|$)/);
        if (m) return m[1];
        // Also check meta tag
        const metaASIN = document.querySelector('meta[itemprop="productID"]');
        if (metaASIN) {
            const content = metaASIN.getAttribute('content');
            if (content) {
                const m2 = content.match(/([A-Z0-9]{10})/);
                if (m2) return m2[1];
            }
        }
        // Look for data-asin on common elements
        const productDiv = document.querySelector('[data-asin]') || document.querySelector('.product') || document.querySelector('[data-component-type="s-product-result"]');
        if (productDiv) {
            const asin = productDiv.getAttribute('data-asin');
            if (asin) return asin;
        }
        return null;
    }

    function createBlockButton(onClick) {
        const btn = document.createElement('button');
        btn.id = BLOCK_BUTTON_ID;
        btn.textContent = '🚫 Block Listing';
        Object.assign(btn.style, {
            marginLeft: '10px',
            padding: '6px 12px',
            background: '#ffd700',
            border: '1px solid #ccc',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px'
        });
        btn.addEventListener('click', onClick);
        return btn;
    }

    function createUnblockButton(onClick) {
        const btn = document.createElement('button');
        btn.id = UNBLOCK_BUTTON_ID;
        btn.textContent = '✅ Unblock Listing';
        Object.assign(btn.style, {
            marginLeft: '10px',
            padding: '6px 12px',
            background: '#e0ffe0',
            border: '1px solid #ccc',
            borderRadius: '4px',
            cursor: 'pointer',
            fontSize: '14px'
        });
        btn.addEventListener('click', onClick);
        return btn;
    }

    function showInfo(message) {
        const info = document.createElement('div');
        info.textContent = message;
        info.style.cssText = 'position:fixed;top:10px;left:10px;background:#fff;border:1px solid #ccc;padding:5px;z-index:9999;font-size:12px;';
        document.body.appendChild(info);
        setTimeout(() => info.remove(), 3000);
    }

    function main() {
        const asin = findASINFromURL();
        if (!asin) return; // Not a product page

        if (isBlocked(asin)) {
            hideProduct(document.body); // simplest: hide entire page for blocked product
            showInfo(`This product (${asin}) is blocked. Redirecting to Amazon homepage...`);
            setTimeout(() => location.href = 'https://www.amazon.com', 2000);
            return;
        }

        // Find a place to inject the block button; target near product title
        const titleSelectors = [
            '#productTitle',
            '.product-title',
            '.a-size-large',
            '[data-automation-id="product-title"]'
        ];
        let titleEl = null;
        for (const sel of titleSelectors) {
            titleEl = document.querySelector(sel);
            if (titleEl) break;
        }

        if (titleEl) {
            const existingBtn = document.getElementById(BLOCK_BUTTON_ID);
            if (!existingBtn) {
                const btn = createBlockButton(() => {
                    if (confirm(`Block product ASIN ${asin}? This will hide it on all pages.`)) {
                        addBlockedASIN(asin);
                        showInfo(`Blocked ${asin}. Reloading...`);
                        location.reload();
                    }
                });
                titleEl.parentElement.insertBefore(btn, titleEl.nextSibling);
            }
        } else {
            // Fallback: inject into body with fixed position
            const btn = createBlockButton(() => {
                if (confirm(`Block product ASIN ${asin}?`)) {
                    addBlockedASIN(asin);
                    showInfo(`Blocked ${asin}.`);
                    location.reload();
                }
            });
            btn.style.position = 'fixed';
            btn.style.top = '10px';
            btn.style.right = '10px';
            document.body.appendChild(btn);
        }
    }

    // Run after a short delay to let page load
    setTimeout(main, 1000);
})();
