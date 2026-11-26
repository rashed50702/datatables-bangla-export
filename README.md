# DataTables Bangla Export

A plain HTML + Bootstrap 5 + jQuery + DataTables demo that shows mixed **বাংলা + English** data, with exports to PDF, Excel, CSV and Print that render Bangla correctly. Conjuncts (যুক্তাক্ষর), reph and pre-base vowel signs are shaped properly, and the ৳ sign is supported.

No build step, no backend. All libraries and fonts are bundled locally, so it also works offline.

## Features

- 5,000 generated donation records with mixed Bangla/English names, districts, funds, methods and remarks
- Filters for search, fund, method, status and district, kept in the URL so they survive a reload, with a clear-filter button
- Bilingual summary cards (Bangla digits included) and a footer total for the filtered rows, also shown in the PDF export
- Responsive table with collapsible row details on mobile
- Single **Export** dropdown:
  - **PDF**: pdfmake with an embedded Hind Siliguri font, A4 landscape, repeating header row and page numbers
  - **Excel (.xlsx)**: report header, frozen header row, auto column widths, vertically centered cells, numeric right-aligned amounts (`#,##0.00`), total row, A4 landscape print setup
  - **CSV**: UTF-8 with a BOM, so Excel opens Bangla correctly
  - **Print**: browser print view in the same font, with the report header

## Run

Serve the folder over HTTP (for example XAMPP `htdocs`, or `php -S localhost:8000`) and open `index.html`.

> PDF export loads the font by URL, so open the page through `http://`, not `file://`.

## Structure

```
index.html
assets/
  css/app.css         page styles and @font-face
  js/config.js        organisation header, row count, font paths
  js/data.js          mixed Bangla/English data generator
  js/exports.js       Excel / CSV / PDF / Print customisation
  js/app.js           table, filters, URL sync, summary cards
  fonts/              Hind Siliguri (SIL Open Font License, see OFL.txt)
  vendor/             jQuery, Bootstrap, DataTables, Buttons, Responsive, JSZip, pdfmake
```

## Using a different Bangla font

Put the `.ttf` files in `assets/fonts/` and update `fonts` in `assets/js/config.js` and the `@font-face` rules in `assets/css/app.css`. Use a Unicode font that includes Latin glyphs as well (for example Hind Siliguri or Noto Sans Bengali), so mixed text renders in a single font.

## Built with

jQuery 4.1 · Bootstrap 5.3 · DataTables 3.1 · Buttons 4.1 · Responsive 4.1 · JSZip 3.10 · pdfmake 0.3
