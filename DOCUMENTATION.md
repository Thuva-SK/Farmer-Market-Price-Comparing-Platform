# Farmer Market Price Comparing Platform — Full Documentation

> **Platform type:** Static client-side web app (no server required)  
> **Stack:** HTML5 · Vanilla CSS3 · Vanilla JavaScript (ES5/ES6)  
> **Storage:** Browser `localStorage`  
> **Charts:** Custom canvas engine (`chart-lite.js`) — zero external dependencies  
> **Font:** Google Fonts — Inter (weights 400–800)

---

## Table of Contents

1. [Project Summary](#1-project-summary)
2. [Folder & File Structure](#2-folder--file-structure)
3. [Data Model](#3-data-model)
4. [Global JavaScript API — `FarmerData`](#4-global-javascript-api--farmerdata)
5. [Pages — Detailed Breakdown](#5-pages--detailed-breakdown)
   - [5.1 Home — `index.html`](#51-home--indexhtml)
   - [5.2 Dashboard — `dashboard.html`](#52-dashboard--dashboardhtml)
   - [5.3 Comparison — `comparison.html`](#53-comparison--comparisonhtml)
   - [5.4 Trends — `trends.html`](#54-trends--trendshtml)
   - [5.5 Tips — `tips.html`](#55-tips--tipshtml)
   - [5.6 Admin — `admin.html`](#56-admin--adminhtml)
6. [JavaScript Files — Detailed Breakdown](#6-javascript-files--detailed-breakdown)
   - [6.1 `data.js`](#61-datajs)
   - [6.2 `layout.js`](#62-layoutjs)
   - [6.3 `dashboard.js`](#63-dashboardjs)
   - [6.4 `comparison.js`](#64-comparisonjs)
   - [6.5 `trends.js`](#65-trendsjs)
   - [6.6 `admin.js`](#66-adminjs)
   - [6.7 `chart-lite.js`](#67-chart-litejs)
7. [CSS Architecture — `style.css`](#7-css-architecture--stylecss)
8. [Responsive Design Breakpoints](#8-responsive-design-breakpoints)
9. [Navigation System](#9-navigation-system)
10. [Admin Authentication](#10-admin-authentication)
11. [Seed / Default Data](#11-seed--default-data)
12. [Features Summary](#12-features-summary)
13. [Known Limitations](#13-known-limitations)

---

## 1. Project Summary

The **Farmer Market Price Comparing Platform** is a browser-only web application designed for Sri Lankan farmers and market coordinators. It lets users:

- View crop price records across districts in a searchable, filterable table
- Compare prices between districts using a bar chart
- Analyse price trends over time with stats, a chart, and auto-generated advice
- Read practical farming and selling tips
- Add, edit, and delete crop price records via a password-protected admin panel

All data is stored in the browser's `localStorage` — no backend, no database, no internet connection needed after first load (except for loading Google Fonts).

---

## 2. Folder & File Structure

```
Farmer-Market-Price-Comparing-Platform/
│
├── index.html            ← Home / Landing page
├── dashboard.html        ← Searchable crop price table
├── comparison.html       ← District bar-chart comparison
├── trends.html           ← Price trend analysis
├── tips.html             ← Farmer tips (static content)
├── admin.html            ← Admin login + CRUD panel
├── DOCUMENTATION.md      ← This file
│
├── css/
│   └── style.css         ← All styles for the entire application
│
├── js/
│   ├── data.js           ← Data layer: localStorage CRUD, helpers, nav toggle
│   ├── layout.js         ← Shared navbar & footer renderer
│   ├── dashboard.js      ← Dashboard page: search, filter, table render
│   ├── comparison.js     ← Comparison page: district bar chart
│   ├── trends.js         ← Trends page: line/bar chart, stats, summary
│   ├── admin.js          ← Admin: login, CRUD, pagination, search/filter
│   └── chart-lite.js     ← Custom canvas chart engine (bar + line)
│
└── assets/
    └── images/
        └── market-pattern.svg   ← Decorative SVG background used in header/footer/login
```

**Script loading order per page:**

| Page | Scripts (in load order) |
|---|---|
| `index.html` | `layout.js` → `data.js` |
| `dashboard.html` | `layout.js` → `data.js` → `dashboard.js` |
| `comparison.html` | `layout.js` → `chart-lite.js` → `data.js` → `comparison.js` |
| `trends.html` | `layout.js` → `chart-lite.js` → `data.js` → `trends.js` |
| `tips.html` | `layout.js` → `data.js` |
| `admin.html` | `layout.js` → `data.js` → `admin.js` |

> `chart-lite.js` must be loaded **before** `data.js` and page scripts because it defines `window.Chart` which the page scripts depend on.

---

## 3. Data Model

All records are saved in `localStorage` under the key `"farmerMarketRecords"` as a JSON array.

### Record Object

```json
{
  "id": 1748524800000,
  "crop": "Tomato",
  "district": "Colombo",
  "category": "Vegetable",
  "price": 310,
  "date": "2026-05-18"
}
```

### Field Constraints

| Field | Type | Rules |
|---|---|---|
| `id` | Number | Auto-generated via `Date.now()`. Seed records use sequential integers (1–24). |
| `crop` | String | Min 2 characters. Letters and spaces only (`/^[A-Za-z\s]+$/`). |
| `district` | String | Min 2 characters. Letters and spaces only. |
| `category` | String | Must be exactly one of: `Vegetable`, `Fruit`, `Grain`, `Spice`. |
| `price` | Number | Integer between 1 and 5000 (Rs per kg). |
| `date` | String | ISO format `YYYY-MM-DD`. Cannot be a future date. |

### Validation Rules (enforced in `data.js → validateRecord()`)

1. Crop name must be ≥ 2 letters, no numbers or symbols
2. District name must be ≥ 2 letters, no numbers or symbols
3. Category must exactly match one of the 4 valid options
4. Price must be a number between 1 and 5000
5. Date cannot be empty or in the future

---

## 4. Global JavaScript API — `FarmerData`

`data.js` exposes a single global object `window.FarmerData` that all other scripts use:

```js
window.FarmerData = {
  getRecords,       // → Array of all records from localStorage
  saveRecords,      // (records[]) → Overwrites all records in localStorage
  addRecord,        // (record) → Adds new record with auto ID
  updateRecord,     // (id, record) → Updates record matching id
  deleteRecord,     // (id) → Removes record matching id
  uniqueValues,     // (key) → Sorted array of unique values for that field
  getTrendSeries,   // (crop) → { labels: [], prices: [] } — daily averages
  validateRecord,   // (record) → Array of error strings (empty = valid)
  formatPrice       // (price) → "Rs. 310/kg" formatted string
}
```

### Method Details

#### `getRecords()`
- Calls `seedData()` first (so data always exists on first visit)
- Reads and JSON-parses `localStorage["farmerMarketRecords"]`
- Returns `[]` if nothing is stored

#### `saveRecords(records)`
- JSON-stringifies the records array and writes it to `localStorage`

#### `addRecord(record)`
- Gets current records, assigns `record.id = Date.now()`, pushes to array, saves

#### `updateRecord(id, record)`
- Loops through records, finds the one with matching `id`, replaces it, saves

#### `deleteRecord(id)`
- Filters out the record with matching `id`, saves the remaining records

#### `uniqueValues(key)`
- Iterates all records, collects unique values for the given field key
- Returns alphabetically sorted array
- Used to populate filter dropdowns with districts, categories, crop names

#### `getTrendSeries(crop)`
- Filters records for the given crop name
- Groups prices by date, calculates average price per date
- Returns `{ labels: ["2026-05-18", ...], prices: [295, ...] }` sorted chronologically
- Used by the Trends page to draw charts and compute statistics

#### `validateRecord(record)`
- Validates all 5 fields against their constraints
- Returns an array of human-readable error strings
- Empty array means the record is valid and can be saved

#### `formatPrice(price)`
- Returns `"Rs. " + price.toLocaleString("en-LK") + "/kg"`

---

## 5. Pages — Detailed Breakdown

---

### 5.1 Home — `index.html`

**Title:** Farmer Market Price Dashboard  
**Purpose:** Landing/marketing page that introduces the platform and links to all modules.

#### Sections

**Hero Section** (`.hero`)
- Two-column grid layout
- Left column (`.hero-content`):
  - Eyebrow label: "Sri Lankan Agriculture Price Intelligence"
  - `<h1>` heading: "Farmer Market Price Dashboard"
  - Description paragraph
  - Feature badges: "Live-style dashboard", "District comparison", "Price trend charts"
  - Two CTA buttons: **View Crop Prices** → `dashboard.html`, **Compare Districts** → `comparison.html`
- Right column (`.hero-panel`):
  - Market card with "Rs" icon and label
  - Animated mini bar chart (pure CSS, 6 bars with `growBar` keyframe animation)
  - Two price strip rows: Tomato Rs. 310/kg, Carrot Rs. 260/kg
  - District chip badges: Colombo, Kandy, Jaffna, Dambulla

**Market Overview Section** (`.section`)
- 4-column stat cards grid (`.stats-grid`)
- Each card has a `data-count` attribute; `animateCounters()` in `data.js` counts up from 0 on load
- Cards: **8** Tracked crops · **9** Districts · **24** Market records · **5** Core modules

**Platform Modules Section** (`.section.tinted`)
- 4 clickable feature cards (`.feature-card`) in a grid (`.card-grid`)
- Each card: icon abbreviation, `<h3>` title, short description, links to a module page
  - **DB** → Crop Price Dashboard (`dashboard.html`)
  - **CP** → District Comparison (`comparison.html`)
  - **TR** → Trend Analysis (`trends.html`)
  - **TP** → Farmer Tips (`tips.html`)

**Decision Support Section** (`.section`)
- Two-column layout: copy on left, preview table on right (`.website-preview`)
- Preview table shows 3 static sample rows: Chilli/Jaffna/760, Mango/Colombo/310, Rice/Polonnaruwa/150
- CTA button: **Analyze Trends** → `trends.html`

**Feature Band Section** (`.section`)
- Full-width green-gradient band (`.feature-band`)
- Heading and paragraph on left, **Open Dashboard** button on right

---

### 5.2 Dashboard — `dashboard.html`

**Title:** Crop Price Dashboard  
**Purpose:** Main data view — shows all crop price records with search and filter controls.

#### HTML Structure

```
main.app-shell
└── section.content-area
    ├── div.page-title          ← "Crop Price Dashboard"
    ├── div.stats-grid.compact  ← 3 stat cards
    ├── div.toolbar             ← Search + 2 filter dropdowns
    └── div.table-card
        └── table               ← Crop price records table
            ├── thead            ← Column headers
            └── tbody#priceTableBody  ← Populated by dashboard.js
```

#### Stat Cards (`.stats-grid.compact`)

| ID | Label |
|---|---|
| `#totalRecords` | Total records (updates with filters) |
| `#avgPrice` | Average Rs/kg (updates with filters) |
| `#topPrice` | Highest Rs/kg (updates with filters) |

#### Toolbar (`.toolbar`)

| Element | ID | Function |
|---|---|---|
| Text search `<input>` | `#searchInput` | Searches across crop + district + category |
| District `<select>` | `#districtFilter` | Exact-match filter by district |
| Category `<select>` | `#categoryFilter` | Exact-match filter by category |

All 3 inputs fire `renderTable()` on every `input` event (live filtering).

#### Table Columns

| Column | Content |
|---|---|
| Crop | `<strong>` crop name |
| District | District name |
| Category | Category wrapped in `.pill` span (badge style) |
| Price | Formatted via `FarmerData.formatPrice()` |
| Date | ISO date string |

#### Features
- Live search & filter (no submit button needed)
- Stat cards update in real time as filters narrow results
- Table shows "No matching crop prices found." when empty
- Table is horizontally scrollable on narrow screens (`min-width: 720px` on table, `overflow-x: auto` on `.table-card`)

---

### 5.3 Comparison — `comparison.html`

**Title:** District Price Comparison  
**Purpose:** Select a crop and visually compare its average price across all districts via a bar chart.

#### HTML Structure

```
main.app-shell
└── section.content-area
    ├── div.page-title              ← "District Price Comparison"
    ├── div.toolbar.chart-toolbar   ← Crop selector
    ├── div.chart-card              ← Canvas bar chart
    │   └── canvas#comparisonChart
    └── div.insight-grid#comparisonInsights  ← 3 auto-generated stat cards
```

#### Crop Selector
- `<select id="cropSelect">` — populated on load with all unique crop names from data
- On `change` event → `renderChart()` is called

#### Bar Chart
- Rendered on `<canvas id="comparisonChart">` by `chart-lite.js`
- One bar per district that has records for the selected crop
- Bar colour: `#17a35b` (green), hover colour: `#ffd43b` (yellow)
- Y-axis starts at 0, labelled with Rs values
- District names on X-axis
- Value shown above each bar

#### Insight Cards
Automatically generated by `renderInsights()` after each chart draw:

| Card | Content |
|---|---|
| 1 | **Highest price district** — district name + price |
| 2 | **Lowest price district** — district name + price |
| 3 | **Average market price** — Rs/kg across all districts |

#### Features
- Instantly re-renders on crop change (old chart destroyed, new one drawn)
- Hover tooltip shows `"DistrictName: Rs. XX/kg"`
- Insight cards calculated fresh from the filtered data

---

### 5.4 Trends — `trends.html`

**Title:** Price Trend Analysis  
**Purpose:** Select a crop and analyse how its price has moved over time — with stats, a chart, a data table, and auto-generated advice.

#### HTML Structure

```
main.app-shell
└── section.content-area
    ├── div.page-title                    ← "Price Trend Analysis"
    ├── div.toolbar.chart-toolbar         ← Crop selector
    ├── div.trend-banner#trendBanner      ← Direction banner
    ├── div.trend-stats-grid#trendStats   ← 6 stat cards
    ├── div.chart-card.tall               ← Bar chart
    │   └── canvas#trendChart
    ├── div.trend-table-wrapper           ← Price history table
    │   ├── div.trend-table-header        ← "Price History" + record count
    │   └── div.table-card
    │       └── table.trend-data-table
    │           └── tbody#trendTableBody
    └── div.trend-summary-card            ← Auto advice paragraph
```

#### Trend Banner (`#trendBanner`)

| State | CSS class | Colour | Arrow |
|---|---|---|---|
| Price went up | `.trend-up` | Green | ▲ shown |
| Price went down | `.trend-down` | Red | ▼ shown |
| No change / single record | `.trend-neutral` | Grey-green | ▲ shown |

Banner content:
- Label: `"[Crop] price trend"`
- Value: `"+35 Rs/kg  (+12%)"` or similar
- Sub: `"Price has increased/decreased across N market records."`

#### 6 Stat Cards

| ID | Label | Value |
|---|---|---|
| `#statOpen` | Opening | First price in series |
| `#statClose` | Closing | Last price in series |
| `#statChange` | Change | Difference (green if +, red if −) |
| `#statHigh` | Highest | Max price in series |
| `#statLow` | Lowest | Min price in series |
| `#statAvg` | Average | Mean price |

#### Bar Chart
- `<canvas id="trendChart">` using `chart-lite.js`
- X-axis = dates, Y-axis = average price
- Same bar style as Comparison chart

#### Price History Table

| Column | Content |
|---|---|
| Date | Bold date label |
| Price (Rs/kg) | Formatted price |
| Change | Coloured `+X` or `−X` vs previous row (`.change-cell.up/.down/.neutral`) |

#### Trend Summary Card
- Auto-generated paragraph built by `renderSummary()`
- Includes: crop name, direction, total change, % change, highest, lowest, average
- Ends with advice: **"hold"** if price rising, **"sell soon"** if declining, **"stable"** if flat

#### Features
- All sections update together on crop change
- Handles edge case of only 1 data point (shows "not enough data" message)
- Chart hover tooltip showing `"Date: Rs. XX/kg"`

---

### 5.5 Tips — `tips.html`

**Title:** Farmer Tips  
**Purpose:** Static informational page with practical farming, storage, and selling tips.

#### HTML Structure

```
main.section
├── div.section-heading    ← "Practical Agriculture and Selling Tips"
└── div.card-grid.tips-grid
    ├── article.feature-card  ← Tip 1
    ├── article.feature-card  ← Tip 2
    ├── article.feature-card  ← Tip 3
    ├── article.feature-card  ← Tip 4
    ├── article.feature-card  ← Tip 5
    └── article.feature-card  ← Tip 6
```

#### 6 Tip Cards

| Icon | Title | Advice |
|---|---|---|
| HT | Plan Harvest Timing | Check prices before harvesting large quantities; sell when demand is high |
| TC | Compare Transport Cost | Extra distance is only profitable when transport cost < price premium |
| PH | Reduce Post-Harvest Loss | Use crates, shade, careful sorting to protect quality |
| FG | Sell as a Group | Farmer groups negotiate better prices and share transport costs |
| WP | Watch Weather Patterns | Rain affects supply and transport; combine with price trends |
| PR | Keep Price Records | Record daily prices to understand seasonal patterns |

#### Layout
- 4 columns on desktop → 2 columns on tablet → 1 column on mobile (inherited from `.card-grid`)
- No JavaScript behaviour — entirely static content

---

### 5.6 Admin — `admin.html`

**Title:** Admin Login  
**Purpose:** Password-protected CRUD management interface for crop price records.

#### Page States

The page has two mutually exclusive sections toggled by `admin.js`:

**State 1 — Login Form** (`#loginSection`, `.login-shell`)

```
section.login-shell#loginSection
└── form.form-card.login-card#loginForm
    ├── p.eyebrow              ← "Secure Access"
    ├── h1                     ← "Admin Login"
    ├── p                      ← Description
    ├── div.login-help         ← Demo credentials hint
    ├── label → input#adminUsername
    ├── label → input#adminPassword
    ├── p.login-error#loginError  ← Error message (hidden when empty)
    └── button.btn.primary     ← Login button
```

**State 2 — Admin Panel** (`#adminSection`, `.app-shell.hidden`)

```
section.app-shell#adminSection
└── div.content-area
    ├── div.page-title          ← "Manage Crop Price Records"
    ├── div.admin-actions
    │   └── button#logoutBtn    ← Logout
    └── div.admin-layout        ← Two-column grid
        ├── form.form-card#recordForm   ← Add / Edit form
        │   ├── input[hidden]#recordId
        │   ├── label → input#cropName
        │   ├── label → input#district
        │   ├── label → select#category
        │   ├── label → input#price
        │   ├── label → input#date
        │   ├── div.form-actions
        │   │   ├── button#saveBtn    ← "Add Record" / "Update Record"
        │   │   └── button#resetBtn  ← "Clear"
        │   └── p.form-error#recordError
        └── div                       ← Table area
            ├── div.admin-search
            │   ├── input#adminSearchInput
            │   ├── select#adminCategoryFilter
            │   ├── select#adminDistrictFilter
            │   └── button#clearFiltersBtn
            ├── div.table-card.admin-table
            │   └── table
            │       └── tbody#adminTableBody
            └── div.pagination#adminPagination
```

#### Admin Form Fields

| Field | ID | Type | Constraint |
|---|---|---|---|
| Hidden ID | `#recordId` | hidden | Auto-managed |
| Crop Name | `#cropName` | text | Letters, min 2 chars |
| District | `#district` | text | Letters, min 2 chars |
| Category | `#category` | select | Vegetable / Fruit / Grain / Spice |
| Price (Rs/kg) | `#price` | number | 1–5000 |
| Date | `#date` | date | Not future, auto-set to today |

#### Admin Table Columns

| Column | Content |
|---|---|
| Crop | Bold name |
| District | District name |
| Category | `.pill` badge |
| Price | Formatted |
| Date | Date string |
| Actions | **Edit** (green) + **Delete** (red) icon buttons |

#### Pagination
- 10 records per page (`PAGE_SIZE = 10`)
- Shows: `"Showing 1–10 of 24 records"`
- Buttons: **Prev**, page numbers, **Next**
- Active page button styled differently
- Pagination wraps on small screens

#### Search / Filter Bar
- **Text search** (`#adminSearchInput`): searches crop, district, category
- **Category filter** (`#adminCategoryFilter`): dropdown
- **District filter** (`#adminDistrictFilter`): populated from live data
- **Clear button** (`#clearFiltersBtn`): resets all 3 filters at once
- Layout: CSS grid, collapses to single column on ≤ 768px

#### Features
- Login state persisted in `sessionStorage` (survives page refresh, cleared on tab close)
- Edit pre-fills the form and changes button to "Update Record"
- Delete shows a browser `confirm()` dialog before deleting
- Form validation shows the first error message below the form
- Resetting the form also resets the date field to today's date
- After saving/editing, table re-renders and pagination is preserved

---

## 6. JavaScript Files — Detailed Breakdown

---

### 6.1 `data.js`

**Pattern:** IIFE (Immediately Invoked Function Expression)  
**Size:** ~9.7 KB, 282 lines  
**Exposes:** `window.FarmerData`

#### Functions

```js
seedData()
```
- Checks if `localStorage["farmerMarketRecords"]` is null
- If null, seeds 24 default records
- Called automatically by `getRecords()` on every access

```js
getRecords() → Array
```
- Calls `seedData()`, then reads and parses localStorage
- Returns empty array if nothing found

```js
saveRecords(records)
```
- JSON-stringifies and writes records array to localStorage

```js
addRecord(record)
```
- Gets records, assigns `record.id = Date.now()`, pushes, saves

```js
updateRecord(id, updatedRecord)
```
- Finds record with matching id (strict numeric comparison), replaces it in-place, saves

```js
deleteRecord(id)
```
- Filters out record with matching id, saves remainder

```js
uniqueValues(key) → Array
```
- Builds a de-duplicated, sorted array of all values for `record[key]`
- Used for dropdown options (districts, categories, crop names)

```js
getTrendSeries(crop) → { labels, prices }
```
- Filters records for the given crop
- Groups by date, computes average price per date
- Returns sorted `{ labels: string[], prices: number[] }`

```js
validateRecord(record) → string[]
```
- Validates crop, district, category, price (1–5000), date (not future)
- Returns array of error messages; empty = valid

```js
formatPrice(price) → string
```
- Returns `"Rs. 310/kg"` (uses `en-LK` locale formatting)

```js
setupNavigation()
```
- Attaches `click` listener to `.nav-toggle` to toggle `.open` on `.nav-links`
- Called on `DOMContentLoaded`

```js
animateSingleCounter(counter)
```
- Counts up a `[data-count]` element from 0 to its target value
- Uses `setInterval` with a step calculated as `Math.ceil(target / 40)`
- Updates every 25ms

```js
animateCounters()
```
- Finds all `[data-count]` elements and calls `animateSingleCounter` on each
- Only has effect on `index.html` (other pages have no counter elements)

---

### 6.2 `layout.js`

**Pattern:** IIFE  
**Size:** ~3.4 KB, 117 lines  
**Purpose:** Injects shared navbar and footer into every page

#### Functions

```js
currentPage() → string
```
- Gets `window.location.pathname`, splits by `/`, takes last segment
- Returns `"index.html"` if segment is empty (e.g. served at root `/`)
- Returns the filename (e.g. `"dashboard.html"`)

```js
basePath() → string
```
- Always returns `""` — all pages are at root level
- (Previously returned `"../"` when admin was in a subfolder — now simplified)

```js
navLink(page, label, extraClass) → string
```
- Returns an `<a>` tag HTML string
- Adds `"active"` CSS class if `currentPage() === page`
- Combines active and extraClass if both present

```js
renderNavbar()
```
- Finds `#navbar`, injects full `<header>` HTML
- Includes: brand logo, hamburger button, nav links (Home, Dashboard, Comparison, Trends, Tips)
- All hrefs use `basePath() + page`

```js
renderFooter()
```
- Finds `#footer`, injects `<footer>` HTML
- Includes: brand logo, footer navigation links, copyright text

Both `renderNavbar()` and `renderFooter()` are called inside a `DOMContentLoaded` listener.

---

### 6.3 `dashboard.js`

**Size:** ~4.1 KB, 119 lines  
**Runs on:** `dashboard.html`

#### Functions

```js
fillSelect(select, label, values)
```
- Clears the select element and repopulates with an "All X" default option + all values

```js
renderFilters()
```
- Calls `FarmerData.uniqueValues("district")` and `uniqueValues("category")`
- Fills both dropdown selects via `fillSelect()`
- Called once on page load

```js
getFilteredRecords() → Array
```
- Reads values from all 3 inputs
- Filters records: text search (case-insensitive substring on crop+district+category), district match, category match
- Returns the filtered array

```js
renderStats(records)
```
- Updates `#totalRecords`, `#avgPrice`, `#topPrice` text content
- Calculates average and maximum price from the filtered array

```js
renderTable()
```
- Calls `getFilteredRecords()` → `renderStats()` → builds HTML rows → sets `tbody.innerHTML`
- Shows "No matching crop prices found." empty state row if result is empty

#### Event Listeners
- `searchInput.addEventListener("input", renderTable)` — live search
- `districtFilter.addEventListener("input", renderTable)` — live filter
- `categoryFilter.addEventListener("input", renderTable)` — live filter

---

### 6.4 `comparison.js`

**Size:** ~4.6 KB, 146 lines  
**Runs on:** `comparison.html`

#### Functions

```js
renderCropOptions()
```
- Populates `#cropSelect` with all unique crop names from data
- Called once on load

```js
getDistrictAverages(crop) → Array<{district, price}>
```
- Filters records by crop name
- Groups by district, computes average price per district
- Returns array of `{ district: string, price: number }` objects

```js
renderInsights(data)
```
- Finds highest price district, lowest price district, and overall average
- Injects 3 `.stat-card` articles into `#comparisonInsights`

```js
renderChart()
```
- Gets selected crop from `#cropSelect`
- Calls `getDistrictAverages()` → `renderInsights()`
- Destroys existing chart if any
- Creates new bar chart via `new Chart(ctx, config)`

#### Event Listeners
- `cropSelect.addEventListener("change", renderChart)` — redraws on crop change

#### Chart Config
```js
{
  type: "bar",
  data: {
    labels: ["Colombo", "Kandy", ...],
    datasets: [{ data: [310, 285, ...], backgroundColor: "#17a35b", borderRadius: 8 }]
  },
  options: { responsive: true, maintainAspectRatio: false }
}
```

---

### 6.5 `trends.js`

**Size:** ~9.5 KB, 286 lines  
**Runs on:** `trends.html`

#### DOM Elements Managed

| Variable | Element ID | Purpose |
|---|---|---|
| `cropSelect` | `#trendCropSelect` | Crop selector dropdown |
| `trendBanner` | `#trendBanner` | Colour direction banner |
| `trendBannerLabel` | `#trendBannerLabel` | Banner label text |
| `trendBannerValue` | `#trendBannerValue` | Banner change value |
| `trendBannerSub` | `#trendBannerSub` | Banner subtitle |
| `trendArrowUp` | `.trend-arrow-up` | Up arrow (▲) span |
| `trendArrowDown` | `.trend-arrow-down` | Down arrow (▼) span |
| `statOpen/Close/Change/High/Low/Avg` | `#stat*` | 6 stat card values |
| `trendTableBody` | `#trendTableBody` | Price history table rows |
| `tableCount` | `#tableCount` | "N records" label |
| `summaryTitle` | `#trendSummaryTitle` | Summary card heading |
| `summary` | `#trendSummary` | Summary card paragraph |

#### Functions

```js
renderCropOptions()
```
- Fills `#trendCropSelect` with unique crop names

```js
fmtPrice(val) → "Rs. X/kg"
fmtNum(val)   → "Rs. X"
```
- Formatting helpers used throughout the file

```js
renderBanner(crop, prices)
```
- Determines direction by comparing `prices[0]` vs `prices[prices.length-1]`
- Sets banner className (`.trend-up`, `.trend-down`, `.trend-neutral`)
- Shows/hides up/down arrows
- Sets label, value text (e.g. `"+35 Rs/kg  (+12%)"`) and subtitle

```js
renderStats(prices)
```
- Computes open, close, change, high, low, average from prices array
- Updates all 6 `#stat*` elements
- Applies `"up"` / `"down"` CSS class to `#statChange`

```js
renderTable(labels, prices)
```
- Builds `<tr>` rows for each date/price pair
- Computes per-row change vs previous row
- Applies `.change-cell.up/.down/.neutral` class to change column cell

```js
renderSummary(crop, prices)
```
- Builds a full natural-language paragraph
- Includes: direction, Rs change, % change, high/low/avg
- Appends advice: "hold" / "sell soon" / "stable"

```js
renderChart()
```
- Gets crop, calls `FarmerData.getTrendSeries(crop)`
- Calls all render functions in sequence
- Destroys old chart, draws new bar chart

#### Event Listeners
- `cropSelect.addEventListener("change", renderChart)`

---

### 6.6 `admin.js`

**Size:** ~12.4 KB, 395 lines  
**Runs on:** `admin.html`

#### Constants

| Name | Value | Purpose |
|---|---|---|
| `AUTH_KEY` | `"farmerMarketAdminLoggedIn"` | sessionStorage key for login state |
| `ADMIN_USERNAME` | `"admin"` | Hardcoded username |
| `ADMIN_PASSWORD_HASH` | `"YWRtaW4xMjM="` | Base64 of `"admin123"` |
| `PAGE_SIZE` | `10` | Records per pagination page |

#### State Variables

| Variable | Type | Purpose |
|---|---|---|
| `currentPage` | Number | Current pagination page (1-indexed) |
| `searchQuery` | String | Current text search value |
| `filterCategory` | String | Current category filter value |
| `filterDistrict` | String | Current district filter value |

#### Functions

```js
isLoggedIn() → boolean
```
- Checks `sessionStorage.getItem(AUTH_KEY) === "true"`

```js
showAdmin()
```
- Hides `#loginSection`, removes `.hidden` from `#adminSection`
- Calls `populateDistrictFilter()`, `resetForm()`, `renderTable()`

```js
showLogin()
```
- Hides `#adminSection`, removes `.hidden` from `#loginSection`

```js
resetForm()
```
- Resets all form fields via `form.reset()`
- Clears `#recordId` value
- Clears `#recordError` text
- Sets `#date` to today's date (computed manually for cross-browser safety)
- Sets `#saveBtn` text back to `"Add Record"`

```js
getFormRecord() → object
```
- Reads all form field values and returns a plain record object (without `id`)

```js
populateDistrictFilter()
```
- Gets unique districts from data, builds and injects `<option>` HTML into `#adminDistrictFilter`

```js
filterRecords(records) → Array
```
- Applies `filterCategory`, `filterDistrict`, and `searchQuery` to the records array
- Text search checks crop + district + category (case-insensitive)

```js
renderTable()
```
- Gets all records from `FarmerData.getRecords()`
- Sorts by `id` descending (newest first)
- Applies `filterRecords()` to narrow results
- Handles empty state row
- Slices for current page (`start` to `end`)
- Builds HTML for each row including Edit and Delete buttons with `data-edit`/`data-delete` attributes
- Calls `renderPagination()`

```js
renderPagination(totalRecords, totalPages)
```
- If single page: shows "Showing all N records" only
- Otherwise: builds Prev, numbered page buttons, Next
- Disabled buttons get `.pagination-disabled` class
- Active page button gets `.pagination-active` class

```js
setupPaginationClicks()
```
- Attaches single delegated `click` listener to `#adminPagination`
- Reads `event.target.dataset.page`, updates `currentPage`, calls `renderTable()`
- Scrolls `.admin-table` into view smoothly

```js
fillForm(record)
```
- Sets all form fields from a record object
- Changes `#saveBtn` text to `"Update Record"`
- Scrolls to top of page smoothly

#### Event Listeners

| Event | Element | Action |
|---|---|---|
| `submit` | `#loginForm` | Validates credentials, sets sessionStorage, calls `showAdmin()` |
| `click` | `#logoutBtn` | Removes sessionStorage key, calls `showLogin()` |
| `submit` | `#recordForm` | Validates via `FarmerData.validateRecord()`, adds or updates record |
| `click` | `#resetBtn` | Calls `resetForm()` |
| `click` | `#adminTableBody` | Delegates to edit/delete buttons via `dataset.edit`/`dataset.delete` |
| `click` | `#adminPagination` | Delegates to page buttons via `dataset.page` |
| `input` | `#adminSearchInput` | Updates `searchQuery`, resets page to 1, calls `renderTable()` |
| `change` | `#adminCategoryFilter` | Updates `filterCategory`, resets page, renders |
| `change` | `#adminDistrictFilter` | Updates `filterDistrict`, resets page, renders |
| `click` | `#clearFiltersBtn` | Resets all 3 filter values and inputs, renders |

---

### 6.7 `chart-lite.js`

**Pattern:** IIFE exposing `window.Chart` class  
**Size:** ~13.6 KB, 406 lines  
**Purpose:** Custom canvas-based charting — replaces Chart.js with zero dependencies

#### `Chart` Class

```js
new Chart(canvasElement, config)
```

**Constructor:**
- Stores canvas reference, creates 2D context
- Sets `hoveredPoint = -1` (no hover)
- Attaches `resize` event listener (redraws on window resize)
- Calls `setupHover()` and `draw()`

#### Methods

```js
setupCanvas() → { width, height }
```
- Reads `canvas.clientWidth` / `clientHeight` (minimum 320×260)
- Multiplies by `devicePixelRatio` for retina sharpness
- Sets `canvas.width`/`height` and scales context transform
- Returns logical (CSS) dimensions

```js
draw()
```
- Entry point for all rendering
- Calls `setupCanvas()`, `drawGrid()`, `drawTitle()`
- Calls `drawBars()` or `drawLine()` depending on `config.type`
- Calls `drawTooltip()` if a point is hovered

```js
drawGrid(ctx, padding, chartWidth, chartHeight, minValue, range)
```
- Draws 5 horizontal grid lines from top to bottom
- Labels Y-axis with computed values on the left side

```js
drawTitle(ctx, title, padding)
```
- Draws the dataset label text near the top-left of the chart

```js
drawBars(ctx, labels, values, dataset, padding, chartWidth, chartHeight, minValue, range)
```
- Calculates `barWidth` based on number of bars and gap (18px between bars)
- Draws each bar with rounded corners via `roundRect()`
- Draws label below bar (district/date name)
- Draws value above bar

```js
drawLine(ctx, labels, values, dataset, padding, chartWidth, chartHeight, minValue, range)
```
- Calculates step size between points
- Builds `points[]` array with `{x, y, value}`
- Optionally draws filled area under line (`dataset.fill`)
- Draws the connecting line
- Draws a circle for each data point
- Draws date label below and value above each point
- Stores `this.points` for hover detection

```js
roundRect(ctx, x, y, width, height, radius)
```
- Helper to draw a rounded-corner rectangle path
- Safe radius clamped to `Math.min(radius, width/2, height/2)`

```js
getLabelVisibility(count) → boolean[]
```
- Returns an array of true/false for whether to show each X-axis label
- Shows every label if ≤ 7 points
- Skips every other label if 8–12 points
- Shows every 3rd label if > 12 points (always shows first and last)

```js
setupHover()
```
- `mousemove` listener: finds closest `this.points` entry within 30px
- If hovered point changed, calls `draw()` to show/hide tooltip
- `mouseleave` listener: resets `hoveredPoint`, calls `draw()`

```js
drawTooltip(ctx, padding, chartWidth, chartHeight)
```
- Draws a vertical dashed crosshair line at the hovered point's X position
- Draws a yellow circle (10px radius) at the hovered point
- Builds tooltip text: `"Label: Rs. X/kg"`
- Measures text width, draws dark green rounded box
- Clamps box position to stay inside canvas edges

```js
destroy()
```
- Removes window resize listener
- Clears the canvas
- Sets `this.points = null`

#### Chart Config (Chart.js-compatible subset)

```js
{
  type: "bar" | "line",
  data: {
    labels: string[],
    datasets: [{
      label: string,
      data: number[],
      backgroundColor: string,
      borderRadius: number,          // bar only
      hoverBackgroundColor: string,  // bar only
      fill: boolean,                 // line only
      borderColor: string,           // line only
      borderWidth: number,           // line only
      pointBackgroundColor: string,  // line only
      pointBorderColor: string,      // line only
      pointRadius: number            // line only
    }]
  },
  options: {
    responsive: boolean,
    maintainAspectRatio: boolean,
    plugins: { legend: { labels: { color, font } } },
    scales: {
      y: { beginAtZero, ticks: { color }, grid: { color } },
      x: { ticks: { color }, grid: { display } }
    }
  }
}
```

> Note: `options.plugins` and `options.scales` are accepted in the config but the custom engine only uses `responsive` and `maintainAspectRatio`. Colour tokens from the config (like `backgroundColor`) are applied to bars.

---

## 7. CSS Architecture — `style.css`

**Size:** ~27 KB · ~1500 lines

### CSS Custom Properties (Design Tokens)

```css
:root {
  --forest:      #063f2f;   /* Dark green — brand primary */
  --leaf:        #138a52;   /* Medium green — accents, focus */
  --lime:        #78c850;   /* Light green */
  --sun:         #ffd23f;   /* Yellow — CTA, focus ring */
  --aqua:        #3ec6c6;   /* Teal — gradient accents */
  --coral:       #f4725a;   /* Red-orange — danger/delete */
  --ink:         #10231b;   /* Near-black body text */
  --muted:       #66756c;   /* Muted grey-green text */
  --paper:       #f8fef9;   /* Very light green-white bg */
  --mint:        #eefbf3;   /* Card tint bg */
  --cream:       #fff9df;   /* Light yellow tint */
  --line:        #d5e8dc;   /* Border colour */
  --shadow-soft: 0 2px 8px rgba(6,63,47,0.07);
  --shadow:      0 8px 28px rgba(6,63,47,0.13);
}
```

### Section Map

| Approx Lines | Section |
|---|---|
| 1–60 | Box-sizing reset, body base styles, typography, link defaults |
| 60–200 | Buttons (`.btn.primary/.secondary`), pills (`.pill`), eyebrow labels, feature icons, `fadeUp` reveal animations |
| 200–390 | Navbar, site header, brand, nav links, hamburger toggle, mobile menu |
| 390–545 | Page section containers, stat/feature/chart/table/form card styles |
| 545–615 | Footer (`.footer`, `.footer-simple`, `.footer-simple-links`) |
| 612–660 | App shell, page title, toolbar, chart toolbar |
| 660–730 | Form inputs, selects, focus styles |
| 730–900 | Admin layout grid, form card labels, login card, login help, error messages |
| 900–1120 | Hero section, mini bar chart (CSS only), price strips, district chips |
| 1120–1165 | Trend page-specific styles (banner, stat cards, trend table, summary card) |
| 1165–1255 | Admin search bar & filters (CSS grid layout + mobile stacking) |
| 1255–1320 | Pagination bar, pagination buttons, active/disabled states |
| 1317–1345 | Keyframe animations (`fadeUp`, `growBar`) |
| 1345–1510 | Responsive media queries (1024px, 768px, 620px, 480px) |

---

## 8. Responsive Design Breakpoints

| Breakpoint | Target | Key Changes |
|---|---|---|
| `> 1024px` (desktop) | Default | Full grid layouts, 2-column admin panel, inline search bar |
| `≤ 1024px` (tablet) | `@media (max-width: 1024px)` | Hamburger nav shown, 2-column stats grid, admin layout stacks to 1 column, toolbar goes single column, trend stats go to 3 columns |
| `≤ 768px` | `@media (max-width: 768px)` | Admin search bar grid stacks to 1 column (inputs go full width) |
| `≤ 620px` (mobile) | `@media (max-width: 620px)` | 1-column stats/card grids, page title stacks, chart cards shrink, footer stacks, mini chart hidden |
| `≤ 480px` (small mobile) | `@media (max-width: 480px)` | Login card padding reduces, FM badge shrinks and repositions, login heading font shrinks, pagination stacks vertically, form action buttons stack vertically |

---

## 9. Navigation System

Navigation is handled entirely by anchor tags with standard browser page loads (no client-side router).

**Navbar links** (rendered by `layout.js → renderNavbar()`):

| Link Label | Target File |
|---|---|
| Home | `index.html` |
| Dashboard | `dashboard.html` |
| Comparison | `comparison.html` |
| Trends | `trends.html` |
| Tips | `tips.html` |

**Active link highlighting:**
- `currentPage()` extracts the filename from `window.location.pathname`
- Matches against each link's page identifier
- Adds `class="active"` to the matching `<a>` element

**Admin page:**  
Not included in the navbar — must be accessed by directly typing `admin.html` in the browser.

**Mobile hamburger menu:**
- `.nav-toggle` button visible on ≤ 1024px screens
- Click toggles `.open` class on `.nav-links`
- Set up by `data.js → setupNavigation()` on `DOMContentLoaded`

---

## 10. Admin Authentication

| Property | Value |
|---|---|
| Storage mechanism | `sessionStorage` (cleared when tab is closed) |
| Session key | `"farmerMarketAdminLoggedIn"` |
| Session value | `"true"` (string) |
| Username | `admin` |
| Password | `admin123` |
| Password storage | Base64-encoded: `"YWRtaW4xMjM="` |
| Verification method | `btoa(passwordInput) === ADMIN_PASSWORD_HASH` |

**Login flow:**
1. User submits the login form
2. `admin.js` compares username and `btoa(password)` against stored values
3. If match → `sessionStorage.setItem(AUTH_KEY, "true")` → `showAdmin()`
4. If no match → sets `#loginError.textContent = "Invalid username or password."`

**Auto-login:**
- On page load, `isLoggedIn()` checks `sessionStorage`
- If already logged in (page refresh within same tab) → skips login form and shows admin panel directly

**Logout:**
- Removes `sessionStorage` key → shows login form

> ⚠️ **Security Note:** This is for demonstration only. The password is visible in the JavaScript source. Never use this pattern in a production application.

---

## 11. Seed / Default Data

24 records are seeded into `localStorage` on the first visit (if storage is empty):

| ID | Crop | District | Category | Price | Date |
|---|---|---|---|---|---|
| 1 | Tomato | Colombo | Vegetable | 310 | 2026-05-18 |
| 2 | Tomato | Kandy | Vegetable | 285 | 2026-05-18 |
| 3 | Tomato | Jaffna | Vegetable | 330 | 2026-05-18 |
| 4 | Tomato | Galle | Vegetable | 295 | 2026-05-18 |
| 5 | Carrot | Nuwara Eliya | Vegetable | 260 | 2026-05-18 |
| 6 | Carrot | Colombo | Vegetable | 340 | 2026-05-18 |
| 7 | Carrot | Kandy | Vegetable | 280 | 2026-05-18 |
| 8 | Potato | Nuwara Eliya | Vegetable | 220 | 2026-05-18 |
| 9 | Potato | Colombo | Vegetable | 275 | 2026-05-18 |
| 10 | Onion | Dambulla | Vegetable | 190 | 2026-05-18 |
| 11 | Onion | Jaffna | Vegetable | 170 | 2026-05-18 |
| 12 | Banana | Kurunegala | Fruit | 180 | 2026-05-18 |
| 13 | Banana | Galle | Fruit | 210 | 2026-05-18 |
| 14 | Mango | Kurunegala | Fruit | 240 | 2026-05-18 |
| 15 | Mango | Colombo | Fruit | 310 | 2026-05-18 |
| 16 | Rice | Anuradhapura | Grain | 145 | 2026-05-18 |
| 17 | Rice | Polonnaruwa | Grain | 150 | 2026-05-18 |
| 18 | Chilli | Dambulla | Spice | 720 | 2026-05-18 |
| 19 | Chilli | Jaffna | Spice | 760 | 2026-05-18 |
| 20 | Tomato | Dambulla | Vegetable | 270 | 2026-05-19 |
| 21 | Carrot | Galle | Vegetable | 360 | 2026-05-19 |
| 22 | Potato | Kandy | Vegetable | 245 | 2026-05-19 |
| 23 | Mango | Jaffna | Fruit | 225 | 2026-05-19 |
| 24 | Rice | Colombo | Grain | 168 | 2026-05-19 |

**Two dates** (2026-05-18 and 2026-05-19) allow Trends charts to show price movement for Tomato, Carrot, Potato, Mango, and Rice.

---

## 12. Features Summary

| Feature | Page | File |
|---|---|---|
| Animated stat counters (0 → N) | Home | `data.js → animateCounters()` |
| Decorative CSS-only mini bar chart | Home | `style.css → .mini-chart` |
| Live text search across 3 fields | Dashboard, Admin | `dashboard.js`, `admin.js` |
| Live dropdown filters (district, category) | Dashboard, Admin | `dashboard.js`, `admin.js` |
| Dynamic stat cards (total, avg, max) | Dashboard | `dashboard.js → renderStats()` |
| District bar chart with tooltips | Comparison | `comparison.js`, `chart-lite.js` |
| Insight cards (highest/lowest/avg district) | Comparison | `comparison.js → renderInsights()` |
| Price trend bar chart | Trends | `trends.js`, `chart-lite.js` |
| Trend direction banner (green/red/neutral) | Trends | `trends.js → renderBanner()` |
| 6 statistical trend metrics | Trends | `trends.js → renderStats()` |
| Price history table with change column | Trends | `trends.js → renderTable()` |
| Auto-generated advice text | Trends | `trends.js → renderSummary()` |
| Static tips cards | Tips | `tips.html` (no JS) |
| Session-based admin authentication | Admin | `admin.js` |
| Full CRUD for crop records | Admin | `admin.js`, `data.js` |
| Paginated admin table (10/page) | Admin | `admin.js → renderPagination()` |
| Admin search + multi-filter + clear | Admin | `admin.js` |
| Form validation with error display | Admin | `data.js → validateRecord()` |
| Shared navbar with active link | All pages | `layout.js → renderNavbar()` |
| Shared footer | All pages | `layout.js → renderFooter()` |
| Mobile hamburger nav menu | All pages | `data.js → setupNavigation()` |
| Responsive layout (5 breakpoints) | All pages | `style.css` media queries |
| localStorage data persistence | All pages | `data.js` |
| Seed data on first visit | All pages | `data.js → seedData()` |
| Custom canvas chart engine | Comparison, Trends | `chart-lite.js` |
| Hover tooltips on charts | Comparison, Trends | `chart-lite.js → drawTooltip()` |
| Retina/HiDPI canvas support | Comparison, Trends | `chart-lite.js → setupCanvas()` |
| Chart resize on window resize | Comparison, Trends | `chart-lite.js → resizeHandler` |

---

## 13. Known Limitations

| Area | Detail |
|---|---|
| **Authentication** | Client-side only — password is Base64-encoded in JS source. Not secure for production. |
| **Data scope** | Data is browser-local only — different users/devices/browsers see different data. |
| **Data loss risk** | Clearing browser `localStorage` resets all records to seed data. |
| **Seed reset** | Seed data only loads if `localStorage` is empty — cannot restore defaults without clearing storage. |
| **No real-time updates** | No WebSocket or polling — data only updates on user interaction. |
| **Language support** | Crop and district validation rejects non-Latin scripts (no Tamil or Sinhala input). |
| **Chart type** | Only bar and line chart types supported — no pie, doughnut, scatter, etc. |
| **Admin access link** | Admin page is not linked in the public navigation and must be accessed by direct URL. |
| **Date input** | Future dates are rejected; no validation on very old dates (e.g. year 1900 is accepted). |
| **No export** | No CSV or PDF export feature for records. |
| **No pagination on Dashboard** | Dashboard table shows all filtered records at once (no pagination). |
