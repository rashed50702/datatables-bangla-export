$(function () {
    const { rows: ROWS, fonts } = window.APP_CONFIG;
    const { FUNDS, METHODS, STATUSES, DISTRICTS, generate } = window.DonationData;
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const FILTERS = { q: '#fQ', fund: '#fFund', method: '#fMethod', status: '#fStatus', district: '#fDistrict' };
    const STATUS_CLASS = { Received: 'bg-success-subtle text-success-emphasis', Pending: 'bg-info-subtle text-info-emphasis', Refunded: 'bg-danger-subtle text-danger-emphasis' };
    const PHONE = '<svg class="icon icon-sm me-1" viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>';

    const money = (n) => Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const bn = (s) => String(s).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
    const count = (n) => Number(n || 0).toLocaleString('en-IN');
    const fmtDate = (iso) => iso ? `${iso.slice(8, 10)} ${MONTHS[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}` : '';
    const stamp = () => { const d = new Date(), h = d.getHours() % 12 || 12; return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${String(h).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} ${d.getHours() < 12 ? 'AM' : 'PM'}`; };
    const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
    const fillSelect = (sel, items) => $(sel).append(items.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''));

    fillSelect('#fFund', FUNDS.map((v) => [v, v]));
    fillSelect('#fMethod', METHODS.map((v) => [v, v]));
    fillSelect('#fStatus', STATUSES.map((v) => [v, v]));
    fillSelect('#fDistrict', [...DISTRICTS].sort().map(([en, bn]) => [en, `${en} / ${bn}`]));

    pdfMake.addFonts({ HindSiliguri: { normal: new URL(fonts.regular, location.href).href, bold: new URL(fonts.bold, location.href).href, italics: new URL(fonts.regular, location.href).href, bolditalics: new URL(fonts.bold, location.href).href } });
    pdfMake.setUrlResourceCaching(true);

    const params = new URLSearchParams(location.search);
    const state = Object.fromEntries(Object.keys(FILTERS).map((k) => [k, params.get(k) ?? '']));
    let filteredTotal = 0;
    Object.entries(FILTERS).forEach(([k, sel]) => $(sel).val(state[k]));

    const toastEl = document.getElementById('toast');
    const toast = (msg, type = 'success') => {
        toastEl.className = `toast align-items-center border-0 text-bg-${type === 'warning' ? 'light border border-danger-subtle' : type}`;
        $('#toastBody').text(msg);
        bootstrap.Toast.getOrCreateInstance(toastEl, { delay: 5000 }).show();
    };

    const syncUrl = () => {
        const url = new URL(location.href);
        url.search = '';
        Object.keys(FILTERS).forEach((k) => state[k] && url.searchParams.set(k, state[k]));
        history.replaceState(null, '', url);
        $('#btnClear').toggleClass('d-none', !Object.values(state).some(Boolean));
    };

    const filterSummary = () => {
        const district = DISTRICTS.find(([en]) => en === state.district);
        const parts = [['Fund', state.fund], ['Method', state.method], ['Status', state.status], ['District', district ? `${district[0]} / ${district[1]}` : ''], ['Search', state.q]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
        return parts.length ? parts.join(' | ') : 'All records';
    };

    const table = $('#donationTable').DataTable({
        data: [],
        autoWidth: false,
        pageLength: 25,
        lengthMenu: [10, 25, 50, 100, 500],
        order: [[7, 'desc'], [0, 'desc']],
        responsive: true,
        layout: { topStart: null, topEnd: null, bottomStart: ['pageLength', 'info'], bottomEnd: 'paging' },
        language: { lengthMenu: '_MENU_ per page', info: 'Showing _START_ to _END_ of _TOTAL_', infoFiltered: '(filtered from _MAX_)', emptyTable: 'No donations found', zeroRecords: 'No donations match the current filter' },
        columns: [
            { data: 'id', className: 'text-center text-nowrap text-body-secondary', responsivePriority: 6 },
            { data: 'receipt', className: 'text-nowrap fw-semibold', responsivePriority: 1 },
            { data: 'donor', className: 'text-nowrap', responsivePriority: 3 },
            { data: 'mobile', type: 'string', className: 'text-nowrap', responsivePriority: 9, render: (d, t) => t === 'display' ? `<a href="tel:${d}" class="text-reset text-decoration-none">${PHONE}${d}</a>` : d },
            { data: 'district', className: 'text-nowrap', responsivePriority: 8, render: (d, t, r) => t === 'filter' ? `${d} ${r.districtKey}` : d },
            { data: 'fund', className: 'text-nowrap', responsivePriority: 5 },
            { data: 'method', className: 'text-nowrap', responsivePriority: 10 },
            { data: 'date', className: 'text-center text-nowrap', responsivePriority: 4, render: (d, t) => t === 'sort' || t === 'type' ? d : t === 'filter' ? `${d} ${fmtDate(d)}` : fmtDate(d) },
            { data: 'status', className: 'text-center', responsivePriority: 7, render: (d, t) => t === 'display' ? `<span class="badge ${STATUS_CLASS[d]}">${d}</span>` : d },
            { data: 'remarks', className: 'remarks', responsivePriority: 11 },
            { data: 'amount', className: 'text-end text-nowrap fw-semibold', responsivePriority: 2, render: (d, t) => t === 'display' || t === 'print' ? `৳ ${money(d)}` : t === 'pdf' ? money(d) : d }
        ],
        footerCallback: function () {
            const api = this.api();
            const amounts = api.column(10, { search: 'applied' }).data();
            filteredTotal = amounts.reduce((s, v) => s + v, 0);
            const n = amounts.length;
            const avg = n ? filteredTotal / n : 0;
            $('#footTotal').text(`৳ ${money(filteredTotal)}`);
            $('#statTotal').text(count(api.rows().count())); $('#statTotalBn').text(`${bn(count(api.rows().count()))} টি দান`);
            $('#statFiltered').text(count(n)); $('#statFilteredBn').text(`${bn(count(n))} টি দান`);
            $('#statAmount').text(`৳ ${money(filteredTotal)}`); $('#statAmountBn').text(`${bn(money(filteredTotal))} টাকা`);
            $('#statAverage').text(`৳ ${money(avg)}`); $('#statAverageBn').text(`প্রতি দানে ${bn(money(avg))} টাকা`);
        }
    });

    table.search.fixed('filters', (str, r) =>
        (!state.fund || r.fund === state.fund) &&
        (!state.method || r.method === state.method) &&
        (!state.status || r.status === state.status) &&
        (!state.district || r.districtKey === state.district));

    new DataTable.Buttons(table, {
        buttons: window.Exports.build({
            money,
            total: () => filteredTotal,
            busy: (on) => $('#btnExport').prop('disabled', on).find('span').text(on ? 'Exporting...' : 'Export'),
            meta: () => {
                const now = stamp(), all = table.rows().count(), n = table.rows({ search: 'applied' }).count(), avg = n ? filteredTotal / n : 0;
                return {
                    cards: [
                        { en: 'Total Records', bn: 'মোট রেকর্ড', value: count(all), sub: `${bn(count(all))} টি দান` },
                        { en: 'Filtered Records', bn: 'ফিল্টারকৃত রেকর্ড', value: count(n), sub: `${bn(count(n))} টি দান` },
                        { en: 'Filtered Amount', bn: 'মোট পরিমাণ', value: `৳ ${money(filteredTotal)}`, sub: `${bn(money(filteredTotal))} টাকা` },
                        { en: 'Average Donation', bn: 'গড় অনুদান', value: `৳ ${money(avg)}`, sub: `প্রতি দানে ${bn(money(avg))} টাকা` }
                    ],
                    stamp: now,
                    line: `${filterSummary()} | Records: ${count(table.rows({ search: 'applied' }).count())} | Generated: ${now}`,
                    filename: `donation-register-${new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace(/[-:T]/g, '')}`
                };
            },
            failed: (e) => toast(`Export failed: ${e?.message ?? e}`, 'danger')
        })
    });

    const applyFilters = () => {
        Object.entries(FILTERS).forEach(([k, sel]) => state[k] = String($(sel).val() ?? '').trim());
        syncUrl();
        table.search(state.q).draw();
    };

    $('#fFund, #fMethod, #fStatus, #fDistrict').on('change', applyFilters);
    $('#fQ').on('input', debounce(applyFilters, 300));
    $('#btnClear').on('click', () => { Object.values(FILTERS).forEach((sel) => $(sel).val('')); applyFilters(); });
    $('[data-export]').on('click', function () { table.button(`${$(this).data('export')}:name`).trigger(); });

    table.rows.add(generate(ROWS));
    table.search(state.q).draw();
    table.columns.adjust().responsive.recalc();
    $('#btnExport').prop('disabled', false);
    $('#loadTime').text(`${count(ROWS)} records / ${bn(count(ROWS))} টি রেকর্ড`);
    syncUrl();
});
