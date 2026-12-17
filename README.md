# LEGO® Sets — Demo Store

A small, fan-made storefront prototype for browsing real LEGO® sets and placing a demo order. It is a class project built with plain HTML, CSS, and JavaScript. It is not sponsored by or linked to the LEGO Group.

![Home page of the demo store](docs/screenshots/01-main-interface.png)

> **Demo only.** No payment is processed, nothing ships, and prices and stock are sample data. Use sample details at checkout, and do not enter a real card number.

## Project description

The store does one job well: it takes a shopper from "I want that set" to a finished demo order in about a minute. Five screens cover the whole path: catalog, product page, cart, checkout, and order confirmation.

- **Catalog:** eight real LEGO sets across seven themes, with official product photos, ratings, piece counts, age ranges, prices, and Add to cart buttons.
- **Find a set:** search by name or theme and filter with the theme dropdown.
- **Product page:** photo, price, stock status, quantity selector, description, "What is in the box" list, and set details (set number, theme, pieces, age range, release year, minifigures).
- **Cart:** change quantities, remove sets, and see live totals (8% estimated tax; free shipping over $75, otherwise $4.99). The cart is saved in the browser, so it survives a refresh.
- **Checkout:** a short three-part form with clear validation messages and sample payment fields. Card numbers and expiry dates format as you type.
- **Confirmation:** order reference, date, estimated arrival, items, shipping address, payment shown as "Card ending in 4242", and totals. The last order is saved in the browser.
- **Error handling:** empty-cart messages, a no-results search state with a Clear search button, a not-found page for unknown addresses, stock and quantity limits, and safe fallbacks for broken saved data.

**Security features:** shopper text is escaped before it is added to the page, which stops script injection (XSS). The checkout is a demo: the full card number and security code are never saved, and only the last four digits and expiry go into the saved order. All eight checkout fields are validated, and quantities are capped by stock and a demo limit of 10 per set.

## Required software

| Software | Needed for | Notes |
| --- | --- | --- |
| A web browser | Running and using the store | Tested in Chrome (Chromium). Current Edge, Firefox, and Safari should also work. |
| Python 3 | Serving the files on your computer | Tested with Python 3.12. No Python packages are needed. |

No database, Node.js, build step, or API key is needed. The page loads Inter and Outfit from Google Fonts when online and falls back to system fonts offline. The logo, banner photo, and product photos are stored in the project folder.

## Installation

There are no packages or build tools to install. You only need the project files and Python 3.

1. Download the project folder (or clone the repository).
2. Open a terminal in the project folder. This is the folder that contains `index.html`.
3. Check that Python 3 is available (optional): run `python3 --version`.

## How to run the application

From the project folder, start Python's built-in web server:

```bash
python3 -m http.server 3000
```

Then open <http://localhost:3000> in your browser.

- On Windows, use `py -m http.server 3000` if `python3` is not found.
- Press `Ctrl+C` in the terminal to stop the server.
- To use another port, change `3000` to a free port number.
- You can also serve the folder with the "Live Server" extension in VS Code or any static web server.
- Opening `index.html` directly by double-click mostly works, but a local server is recommended.

## How to use the demo

1. **Home:** browse the eight sets. Type a word such as `city` in the search box and press Enter, or use the Theme dropdown.
2. **Product page:** choose a set to see its details, pick a quantity, and click **Add to cart**.
3. **Cart:** use the + and − buttons to change quantities, or click **Remove**. Check the totals, then click **Proceed to checkout**.
4. **Checkout:** fill in the sample details below and click **Place order**. If a field is empty or invalid, a message appears under it.
5. **Confirmation:** review the order details. Reload the page to confirm the last order is still shown. Click **Continue shopping** to return to the shop.

### Sample checkout details

| Field | Sample value |
| --- | --- |
| Email address | `sam.builder@example.com` |
| Full name | `Sam Builder` |
| Street address | `12 Brick Lane` |
| City | `Springfield` |
| Postal code | `62704` |
| Card number | `4242 4242 4242 4242` (sample only) |
| Expiry date | `04/29` (any future month, MM/YY) |
| Security code | `123` (3 or 4 digits) |

The card number must have 15 or 16 digits. Letters are removed from the card, expiry, and security code fields as you type.

The cart and last order are saved in the browser under the keys `lego-cart` and `lego-last-order`. To reset the demo, clear the site data for `localhost:3000` in the browser settings.

## Screenshots

All screenshots are in [`docs/screenshots/`](docs/screenshots/).

| # | File | Shows |
| --- | --- | --- |
| 1 | [01-main-interface.png](docs/screenshots/01-main-interface.png) | Main interface: banner, search, theme filter, and catalog |
| 2 | [02-search-and-filter.png](docs/screenshots/02-search-and-filter.png) | Search for "city" with three matching sets |
| 3 | [03-product-detail.png](docs/screenshots/03-product-detail.png) | Product page for the Fire Station |
| 4 | [04-cart.png](docs/screenshots/04-cart.png) | Cart with two sets and live totals |
| 5 | [05-checkout-validation.png](docs/screenshots/05-checkout-validation.png) | Checkout error messages for all eight fields |
| 6 | [06-checkout-filled-security.png](docs/screenshots/06-checkout-filled-security.png) | Filled checkout with the demo and card-data notices |
| 7 | [07-order-confirmation.png](docs/screenshots/07-order-confirmation.png) | Order confirmation for a placed demo order |
| 8 | [08-security-escaped-input.png](docs/screenshots/08-security-escaped-input.png) | HTML typed into the name field is shown as plain text |
| 9 | [09-mobile-shop.png](docs/screenshots/09-mobile-shop.png) | Home page on a 390 px phone screen |

## Project structure

```text
.
├── index.html                 Page shell, header, footer, and script links
├── styles.css                 Layout, colors, and responsive rules
├── app.js                     Routing, catalog, cart, checkout, escaping, storage
├── data.js                    The eight sets (facts, prices, stock, image paths)
├── assets/
│   ├── lego-logo.svg          Genuine LEGO logo (Wikimedia Commons)
│   ├── lego-bricks.jpg        Banner photo (Wikimedia Commons, CC BY-SA 2.0)
│   └── sets/                  Official product photos named by set number
├── docs/
│   ├── Prototype-Documentation.pdf
│   ├── Prototype-Documentation.docx
│   └── screenshots/           Nine screenshots used in the documentation
└── README.md
```

## Documentation

- [Prototype-Documentation.pdf](docs/Prototype-Documentation.pdf) — read-only version for submission.
- [Prototype-Documentation.docx](docs/Prototype-Documentation.docx) — editable version.

The document covers the Project Overview, Features Implemented, Planned Future Features, Security Features, Challenges, Reflection, Screenshots, and a short run guide.

The file `LEGO-Demo-Store-Submission.zip` in the project root bundles the application, README, documentation, and screenshots for upload to GitHub or a course drop box.

## Credits and disclaimer

- **Banner photo:** ["Lego Color Bricks"](https://commons.wikimedia.org/wiki/File:Lego_Color_Bricks.jpg) by Alan Chia, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/), via Wikimedia Commons. Resized for the web.
- **Product photos and LEGO logo:** belong to the LEGO Group. This non-commercial class demo uses them for educational purposes only.
- **Fonts:** Inter and Outfit, served by Google Fonts.
- LEGO® is a trademark of the LEGO Group. This fan-made demo is for a class project and is not sponsored by or linked to the LEGO Group.
