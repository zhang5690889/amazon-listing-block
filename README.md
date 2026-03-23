# Amazon Listing Blocker

Tampermonkey user script to block unwanted Amazon product listings.

## Features

- **Block/Unblock button** on product pages and search results
- **Persistent block list** stored in browser `localStorage`
- **Hides blocked items** automatically on any Amazon page
- **Works across Amazon domains** (scripts match `https://www.amazon.com/*`)
- **Export/Import** your block list via browser console

## Installation

1. Install [Tampermonkey](https://www.tampermonkey.net/) for your browser.
2. Open the raw script URL:  
   https://raw.githubusercontent.com/zhang5690889/amazon-listing-block/master/amazon-block.user.js  
   Tampermonkey will offer to install.
3. Accept and enable the script.

## Usage

- On a product page or in search results, you’ll see a **Block** button near the product title. Click to add that product to your block list.
- To unblock, click **Unblock** on the same product page, or use the console commands below.
- Blocked products are hidden automatically on all pages.

## Console Commands

Open browser DevTools console on any Amazon page:

```javascript
// Export your block list (JSON)
JSON.parse(localStorage.getItem('amazon-blocked-asins'))

// Import block list (replace the array)
localStorage.setItem('amazon-blocked-asins', JSON.stringify(['B07XJ8C8F5', 'B08N5KWB9H']))
```

After importing, reload the page to see blocked items hidden.

## Notes

- ASINs are 10‑character alphanumeric identifiers. The script tries to extract them from URL, meta tags, and `data-asin` attributes.
- The script runs on all `amazon.com` pages. If you want other Amazon domains, add them to the `@match` directive.
- Blocking is local to your browser. To synchronize across devices, export your list and import on each device.

## Limitations

- Some dynamically loaded content may require a page refresh to hide newly added blocked items (the MutationObserver handles most cases).
- If Amazon changes HTML structure, selectors may need updating.

## License

MIT — feel free to modify and share.
