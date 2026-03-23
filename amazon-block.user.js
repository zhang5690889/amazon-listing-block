// ==UserScript==
// @name         Amazon Listing Blocker
// @namespace    http://tampermonkey.net/
// @version      1.1
// @description  Block Amazon products by ASIN; hide them on all pages and add a block button on product pages.
// @author       You
// @match        https://www.amazon.com/*
// @grant        none
// ==/UserScript==

(function() {
    'use strict';

    const STORAGE_KEY = 'amazon-blocked-asins';
    const ASIN_ATTR = 'data-asin';

    function getBlockedASINs() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        } catch (e) {
            return [];
        }
    }

    function isBlocked(asin) {
        return getBlockedASINs().includes(asin);
    }

    function addASIN(asin) {
        const list = getBlockedASINs();
        if (!list.includes(asin)) {
            list.push(asin);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        }
    }

    function removeASIN(asin) {
        const list = getBlockedASINs();
        const newList = list.filter(a => a !== asin);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(newList));
    }

    function extractASIN() {
        const m = location.href.match(/\/([A-Z0-9]{10})(?:[/?]|$)/);
        if (m) return m[1];
        const meta = document.querySelector('meta[itemprop="productID"]');
        if (meta) {
            const m2 = meta.content.match(/([A-Z0-9]{10})/);
            if (m2) return m2[1];
        }
        const productDiv = document.querySelector(`[${ASIN_ATTR}]`);
        if (productDiv) {
            return productDiv.getAttribute(ASIN_ATTR);
        }
        return null;
    }

    function hideBlockedProducts() {
        const blockedSet = new Set(getBlockedASINs());
        const products = document.querySelectorAll(`[${ASIN_ATTR}]`);
        products.forEach(el => {
            const asin = el.getAttribute(ASIN_ATTR);
            if (asin && blockedSet.has(asin)) {
                let container = el.closest('[data-component-type="s-product-result"], .s-result-item, .product, .a-section');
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
        const styles = {
            marginLeft: '8px',
            padding: '4px 10px',
            fontSize: '12px',
            border: '1px solid #888',
            borderRadius: '3px',
            cursor: 'pointer',
            background: '#f0f0f0'
        };
        Object.assign(styles, extraStyles);
        Object.assign(btn.style, styles);
        btn.addEventListener('click', onClick);
        return btn;
    }

    function injectBlockButton(asin, blocked) {
        if (document.getElementById('amazon-block-controls')) return;
        const titleEl = document.querySelector('#productTitle, .product-title, .a-size-large');
        if (!titleEl) return;
        const container = document.createElement('span');
        container.id = 'amazon-block-controls';
        container.style.marginLeft = '10px';
        if (blocked) {
            const btn = createButton('Unblock', () => {
                if (confirm(`Unblock ${asin}?`)) {
                    removeASIN(asin);
                    location.reload();
                }
            }, { background: '#e0ffe0', borderColor: '#8f8' });
            container.appendChild(btn);
        } else {
            const btn = createButton('Block', () => {
                if (confirm(`Block ${asin}?`)) {
                    addASIN(asin);
                    hideBlockedProducts();
                }
            }, { background: '#ffd700', borderColor: '#fc0' });
            container.appendChild(btn);
        }
        titleEl.parentElement.insertBefore(container, titleEl.nextSibling);
    }

    function init() {
        hideBlockedProducts();
        const asin = extractASIN();
        if (asin) {
            const blocked = isBlocked(asin);
            injectBlockButton(asin, blocked);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => setTimeout(init, 500));
    } else {
        setTimeout(init, 500);
    }
})();
