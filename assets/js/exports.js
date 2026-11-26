window.Exports = (() => {
    const { org, reportTitle, fonts } = window.APP_CONFIG;
    const AMT = 10, LABEL = 9, CENTER = [0, 7, 8];
    const TOP_ROWS = 6;

    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const colLetter = (i) => { let s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; };
    const colIndex = (ref) => ref.replace(/\d+$/, '').split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

    const xmlNodes = (doc, xml) => {
        const tmp = new DOMParser().parseFromString(`<x xmlns="${doc.documentElement.namespaceURI}">${xml}</x>`, 'text/xml');
        return [...tmp.documentElement.childNodes].map((n) => doc.importNode(n, true));
    };
    const appendCounted = (doc, tag, xml) => {
        const parent = doc.getElementsByTagName(tag)[0], start = parent.children.length;
        xmlNodes(doc, xml).forEach((n) => parent.appendChild(n));
        parent.setAttribute('count', parent.children.length);
        return start;
    };
    const xf = (font, fill, border, h, numFmt = 0, wrap = false) =>
        `<xf numFmtId="${numFmt}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"${numFmt ? ' applyNumberFormat="1"' : ''}><alignment horizontal="${h}" vertical="center"${wrap ? ' wrapText="1"' : ''}/></xf>`;

    const customizeExcel = (xlsx, meta) => {
        const sheet = xlsx.xl.worksheets['sheet1.xml'], styles = xlsx.xl['styles.xml'], book = xlsx.xl['workbook.xml'];
        const font = appendCounted(styles, 'fonts',
            '<font><b/><sz val="11"/><color rgb="FF1A1A1A"/><name val="Calibri"/></font>' +
            '<font><b/><sz val="15"/><color rgb="FF1A4F6E"/><name val="Calibri"/></font>' +
            '<font><sz val="10"/><color rgb="FF1A1A1A"/><name val="Calibri"/></font>' +
            '<font><b/><sz val="12"/><color rgb="FF1A1A1A"/><name val="Calibri"/></font>');
        const fill = appendCounted(styles, 'fills',
            '<fill><patternFill patternType="solid"><fgColor rgb="FFEAF2F6"/><bgColor indexed="64"/></patternFill></fill>' +
            '<fill><patternFill patternType="solid"><fgColor rgb="FFF4F8FA"/><bgColor indexed="64"/></patternFill></fill>');
        const line = '<color rgb="FFCDD9E0"/>';
        const border = appendCounted(styles, 'borders', `<border><left style="thin">${line}</left><right style="thin">${line}</right><top style="thin">${line}</top><bottom style="thin">${line}</bottom><diagonal/></border>`);
        const [BOLD, TITLE, SMALL, SUB] = [font, font + 1, font + 2, font + 3];
        const x = appendCounted(styles, 'cellXfs', [
            xf(TITLE, 0, 0, 'center'), xf(0, 0, 0, 'center'), xf(SUB, 0, 0, 'center'), xf(BOLD, 0, 0, 'center'), xf(SMALL, 0, 0, 'center', 0, true),
            xf(BOLD, fill, border, 'left'), xf(BOLD, fill, border, 'center'), xf(BOLD, fill, border, 'right'),
            xf(0, 0, border, 'left'), xf(0, 0, border, 'center'), xf(0, 0, border, 'right', 4),
            xf(BOLD, fill + 1, border, 'right'), xf(BOLD, fill + 1, border, 'right', 4)
        ].join(''));
        const S = { title: x, addr: x + 1, dept: x + 2, report: x + 3, meta: x + 4, head: x + 5, headC: x + 6, headR: x + 7, body: x + 8, bodyC: x + 9, amt: x + 10, foot: x + 11, footAmt: x + 12 };

        const sheetData = sheet.getElementsByTagName('sheetData')[0];
        const rows = [...sheetData.children];
        const cols = sheet.getElementsByTagName('col').length;
        const last = colLetter(cols - 1);

        rows.forEach((row, i) => {
            const r = +row.getAttribute('r') + TOP_ROWS;
            const isHead = i === 0, isFoot = i === rows.length - 1;
            row.setAttribute('r', r);
            for (const c of row.children) {
                const ref = c.getAttribute('r'), ci = colIndex(ref);
                c.setAttribute('r', ref.replace(/\d+$/, r));
                c.setAttribute('s', isHead ? (ci === AMT ? S.headR : CENTER.includes(ci) ? S.headC : S.head)
                    : isFoot ? (ci === AMT ? S.footAmt : S.foot)
                    : ci === AMT ? S.amt : CENTER.includes(ci) ? S.bodyC : S.body);
            }
            if (isHead || isFoot) { row.setAttribute('ht', 20); row.setAttribute('customHeight', 1); }
        });

        const top = [[org.name, S.title, 24], [org.address, S.addr, 16], [org.department, S.dept, 18], [reportTitle, S.report, 18], [meta.line, S.meta, 30]];
        const topXml = top.map(([text, s, ht], i) => `<row r="${i + 1}" ht="${ht}" customHeight="1"><c r="A${i + 1}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${esc(text)}</t></is></c></row>`).join('');
        xmlNodes(sheet, topXml).reverse().forEach((n) => sheetData.insertBefore(n, sheetData.firstChild));

        const merges = sheet.getElementsByTagName('mergeCells')[0];
        [...merges.children].forEach((m) => m.setAttribute('ref', m.getAttribute('ref').replace(/\d+/g, (n) => +n + TOP_ROWS)));
        appendCounted(sheet, 'mergeCells', top.map((_, i) => `<mergeCell ref="A${i + 1}:${last}${i + 1}"/>`).join(''));

        [...sheet.getElementsByTagName('col')].forEach((c, i) => {
            const min = i === AMT ? 16 : i === 0 ? 8 : 10;
            if (+c.getAttribute('width') < min) c.setAttribute('width', min);
        });

        const ws = sheet.documentElement, firstData = TOP_ROWS + 2;
        const [sheetPr, views] = xmlNodes(sheet, `<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"><pane ySplit="${TOP_ROWS + 1}" topLeftCell="A${firstData}" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A${firstData}" sqref="A${firstData}"/></sheetView></sheetViews>`);
        ws.insertBefore(views, ws.firstChild);
        ws.insertBefore(sheetPr, ws.firstChild);
        xmlNodes(sheet, `<pageMargins left="0.3" right="0.3" top="0.4" bottom="0.5" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;L&amp;8Generated: ${esc(meta.stamp)}&amp;R&amp;8Page &amp;P of &amp;N</oddFooter></headerFooter>`).forEach((n) => ws.appendChild(n));

        const sheetName = book.getElementsByTagName('sheet')[0].getAttribute('name').replace(/'/g, "''");
        xmlNodes(book, `<definedName name="_xlnm.Print_Titles" localSheetId="0">'${sheetName}'!$${TOP_ROWS + 1}:$${TOP_ROWS + 1}</definedName>`).forEach((n) => book.getElementsByTagName('definedNames')[0].appendChild(n));
    };

    const customizePdf = (doc, meta) => {
        const table = doc.content.find((c) => c.table);
        const body = table.table.body, lastRow = body.length - 1;
        body.forEach((row, i) => row.forEach((cell, j) => {
            Object.assign(cell, { verticalAlignment: 'middle', alignment: j === AMT ? 'right' : CENTER.includes(j) ? 'center' : 'left', color: '#1a1a1a', noWrap: [1, 3, 7, AMT].includes(j) });
            if (i === 0) Object.assign(cell, { bold: true, fillColor: '#eaf2f6', color: '#1a4f6e', fontSize: 8.5 });
            if (i === lastRow) Object.assign(cell, { bold: true, fillColor: '#f4f8fa', alignment: j >= LABEL ? 'right' : 'left' });
        }));
        table.table.widths = ['auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', '*', 'auto'];
        table.margin = [0, 4, 0, 0];
        table.layout = {
            hLineWidth: () => 0.5, vLineWidth: () => 0.5, hLineColor: () => '#cdd9e0', vLineColor: () => '#cdd9e0',
            fillColor: (i) => (i > 0 && i < lastRow && i % 2 === 0 ? '#f8fafb' : null),
            paddingTop: () => 1.5, paddingBottom: () => 0.5, paddingLeft: () => 4, paddingRight: () => 4
        };
        doc.pageMargins = [20, 20, 20, 32];
        doc.defaultStyle = { font: 'HindSiliguri', fontSize: 8, lineHeight: 1, color: '#1a1a1a' };
        doc.content = [
            { text: org.name, fontSize: 14, bold: true, alignment: 'center', color: '#1a4f6e' },
            { text: org.address, fontSize: 9, alignment: 'center' },
            { text: org.department, fontSize: 10.5, bold: true, alignment: 'center', margin: [0, 2, 0, 0] },
            { text: reportTitle, fontSize: 11, bold: true, alignment: 'center', margin: [0, 6, 0, 2] },
            { text: meta.line, fontSize: 8, alignment: 'center', margin: [0, 0, 0, 6] },
            {
                table: {
                    widths: ['*', '*', '*', '*'],
                    body: [meta.cards.map((c) => ({
                        stack: [
                            { text: [{ text: c.en.toUpperCase(), bold: true, color: '#1a4f6e' }, { text: ` / ${c.bn}` }], fontSize: 7.5 },
                            { text: c.value, fontSize: 12, bold: true, margin: [0, 1, 0, 0] },
                            { text: c.sub, fontSize: 8 }
                        ],
                        fillColor: '#f4f8fa'
                    }))]
                },
                layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => '#cdd9e0', vLineColor: () => '#cdd9e0', paddingTop: () => 4, paddingBottom: () => 3, paddingLeft: () => 6, paddingRight: () => 6 },
                margin: [0, 0, 0, 6]
            },
            table
        ];
        doc.footer = (page, pages) => ({
            margin: [20, 10, 20, 0], fontSize: 7.5, color: '#1a1a1a',
            columns: [{ text: `Generated: ${meta.stamp}` }, { text: `Page ${page} of ${pages}`, alignment: 'right' }]
        });
    };

    const printHeader = (meta) => `<div class="print-head"><div class="ph-org">${esc(org.name)}</div><div>${esc(org.address)}</div><div class="ph-dept">${esc(org.department)}</div><div class="ph-title">${esc(reportTitle)}</div><div class="ph-meta">${esc(meta.line)}</div></div>`;
    const printCss = `<style>@page{size:A4 landscape;margin:10mm}body{font-family:'Hind Siliguri',sans-serif!important;font-size:10px!important;color:#1a1a1a!important;background:#fff!important}
        .print-head{text-align:center;margin-bottom:8px}.ph-org{font-size:16px;font-weight:700;color:#1a4f6e}.ph-dept{font-weight:700;font-size:12px}.ph-title{font-weight:700;font-size:13px;margin-top:6px}.ph-meta{font-size:10px;margin-top:2px}
        table{width:100%;border-collapse:collapse}th,td{border:1px solid #cdd9e0!important;padding:3px 6px!important;vertical-align:middle!important;color:#1a1a1a!important}
        thead th{background:#eaf2f6!important;color:#1a4f6e!important}tfoot th{background:#f4f8fa!important}tbody tr:nth-child(even) td{background:#f8fafb!important}
        td:nth-child(11),th:nth-child(11),tfoot th:nth-child(10){text-align:right!important;white-space:nowrap}td:nth-child(1),td:nth-child(8),td:nth-child(9){text-align:center}
        *{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>`;

    const fontsReady = async () => {
        const res = await Promise.all(Object.values(fonts).map((f) => fetch(new URL(f, location.href)).then((r) => r.ok).catch(() => false)));
        if (!res.every(Boolean)) throw new Error('Bangla font could not be loaded. Open the page through http://localhost, not as a file.');
    };

    const build = (ctx) => {
        const footer = (orth) => (html, idx) => idx === AMT ? (orth === 'excel' ? ctx.total().toFixed(2) : `${orth === 'pdf' ? '' : '৳ '}${ctx.money(ctx.total())}`) : idx === LABEL ? 'Total' : '';
        const opts = (orth) => ({ orthogonal: orth, format: { footer: footer(orth) } });
        const wrap = (base, before) => function (e, dt, node, config, cb) {
            ctx.busy(true);
            const done = () => { cb(); ctx.busy(false); };
            setTimeout(async () => {
                try {
                    if (before) await before();
                    base.call(this, e, dt, node, config, done);
                } catch (err) { ctx.failed(err); done(); }
            }, 30);
        };
        const ext = DataTable.ext.buttons;

        return [
            {
                extend: 'excelHtml5', name: 'excel', title: '', messageTop: '', messageBottom: '', sheetName: 'Donations', createEmptyCells: true, footer: true,
                filename: () => ctx.meta().filename, exportOptions: opts('excel'),
                customize: (xlsx) => customizeExcel(xlsx, ctx.meta()), action: wrap(ext.excelHtml5.action)
            },
            {
                extend: 'csvHtml5', name: 'csv', title: '', messageTop: '', messageBottom: '', bom: true, charset: 'utf-8', footer: true,
                filename: () => ctx.meta().filename, exportOptions: opts('excel'), action: wrap(ext.csvHtml5.action)
            },
            {
                extend: 'pdfHtml5', name: 'pdf', title: '', messageTop: '', messageBottom: '', orientation: 'landscape', pageSize: 'A4', footer: true,
                filename: () => ctx.meta().filename, exportOptions: opts('pdf'),
                customize: (doc) => customizePdf(doc, ctx.meta()), action: wrap(ext.pdfHtml5.action, fontsReady)
            },
            {
                extend: 'print', name: 'print', title: '', messageTop: () => printHeader(ctx.meta()), messageBottom: '', footer: true, autoPrint: true,
                exportOptions: opts('print'),
                customize: (win) => win.document.head.insertAdjacentHTML('beforeend', printCss)
            }
        ];
    };

    return { build };
})();
