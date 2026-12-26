(() => {
  'use strict';

  const STORAGE_KEYS = {
    profile: 'billspark_profile_v1',
    clients: 'billspark_clients_v1',
    history: 'billspark_history_v1',
    draft: 'billspark_draft_v1',
  };

  const CURRENCIES = {
    INR: { symbol: '₹', locale: 'en-IN', name: 'Rupees', sub: 'Paise', system: 'IN' },
    USD: { symbol: '$', locale: 'en-US', name: 'Dollars', sub: 'Cents', system: 'INTL' },
    EUR: { symbol: '€', locale: 'en-IE', name: 'Euros', sub: 'Cents', system: 'INTL' },
    GBP: { symbol: '£', locale: 'en-GB', name: 'Pounds', sub: 'Pence', system: 'INTL' },
    AED: { symbol: 'AED ', locale: 'en-AE', name: 'Dirhams', sub: 'Fils', system: 'INTL' },
    AUD: { symbol: 'A$', locale: 'en-AU', name: 'Dollars', sub: 'Cents', system: 'INTL' },
    CAD: { symbol: 'C$', locale: 'en-CA', name: 'Dollars', sub: 'Cents', system: 'INTL' },
    SGD: { symbol: 'S$', locale: 'en-SG', name: 'Dollars', sub: 'Cents', system: 'INTL' },
  };

  const DOC_TITLES = {
    TAX_INVOICE: 'Tax Invoice',
    BILL_OF_SUPPLY: 'Bill of Supply',
    QUOTATION: 'Quotation',
    PROFORMA: 'Proforma Invoice',
  };

  const INDIAN_STATES = [
    ['01', 'Jammu and Kashmir'], ['02', 'Himachal Pradesh'], ['03', 'Punjab'],
    ['04', 'Chandigarh'], ['05', 'Uttarakhand'], ['06', 'Haryana'],
    ['07', 'Delhi'], ['08', 'Rajasthan'], ['09', 'Uttar Pradesh'],
    ['10', 'Bihar'], ['11', 'Sikkim'], ['12', 'Arunachal Pradesh'],
    ['13', 'Nagaland'], ['14', 'Manipur'], ['15', 'Mizoram'],
    ['16', 'Tripura'], ['17', 'Meghalaya'], ['18', 'Assam'],
    ['19', 'West Bengal'], ['20', 'Jharkhand'], ['21', 'Odisha'],
    ['22', 'Chhattisgarh'], ['23', 'Madhya Pradesh'], ['24', 'Gujarat'],
    ['26', 'Dadra and Nagar Haveli & Daman and Diu'], ['27', 'Maharashtra'],
    ['29', 'Karnataka'], ['30', 'Goa'], ['31', 'Lakshadweep'],
    ['32', 'Kerala'], ['33', 'Tamil Nadu'], ['34', 'Puducherry'],
    ['35', 'Andaman and Nicobar Islands'], ['36', 'Telangana'],
    ['37', 'Andhra Pradesh'], ['38', 'Ladakh'], ['97', 'Other Territory / Outside India'],
  ];

  // Utility: safe HTML escaping
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function todayISO(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().slice(0, 10);
  }

  function formatDateDisplay(iso) {
    if (!iso) return '—';
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) return iso;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`;
  }

  function formatMoney(amount, currencyCode) {
    const cur = CURRENCIES[currencyCode] || CURRENCIES.INR;
    const num = Number.isFinite(amount) ? amount : 0;
    const formatted = Math.abs(num).toLocaleString(cur.locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return `${num < 0 ? '-' : ''}${cur.symbol}${formatted}`;
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      showToast('Storage full — remove large logo or export backup.');
    }
  }

  function nextInvoiceNumber() {
    const history = loadJson(STORAGE_KEYS.history, []);
    const yr = new Date().getFullYear();
    return `INV-${yr}-${String(history.length + 1).padStart(3, '0')}`;
  }

  // Number to words (Indian & International)
  const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

  function twoDigitWords(n) {
    if (n === 0) return '';
    if (n < 20) return ONES[n];
    return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
  }

  function threeDigitWords(n) {
    const h = Math.floor(n / 100);
    const r = n % 100;
    let out = '';
    if (h) out += ONES[h] + ' Hundred';
    if (r) out += (out ? ' ' : '') + twoDigitWords(r);
    return out;
  }

  function intToWordsIndian(num) {
    if (num === 0) return 'Zero';
    let n = Math.floor(Math.abs(num));
    const parts = [];
    const crore = Math.floor(n / 10000000);
    n %= 10000000;
    const lakh = Math.floor(n / 100000);
    n %= 100000;
    const thousand = Math.floor(n / 1000);
    n %= 1000;
    if (crore) parts.push(`${intToWordsIndian(crore)} Crore`);
    if (lakh) parts.push(`${twoDigitWords(lakh)} Lakh`);
    if (thousand) parts.push(`${twoDigitWords(thousand)} Thousand`);
    if (n) parts.push(threeDigitWords(n));
    return parts.join(' ').trim();
  }

  function intToWordsIntl(num) {
    if (num === 0) return 'Zero';
    let n = Math.floor(Math.abs(num));
    const scales = ['', 'Thousand', 'Million', 'Billion'];
    const parts = [];
    let i = 0;
    while (n > 0 && i < scales.length) {
      const chunk = n % 1000;
      if (chunk) {
        parts.unshift(threeDigitWords(chunk) + (scales[i] ? ' ' + scales[i] : ''));
      }
      n = Math.floor(n / 1000);
      i++;
    }
    return parts.join(' ').trim();
  }

  function amountInWords(amount, currencyCode) {
    const cur = CURRENCIES[currencyCode] || CURRENCIES.INR;
    const abs = Math.abs(amount);
    const whole = Math.floor(abs);
    const frac = Math.round((abs - whole) * 100);
    const converter = cur.system === 'IN' ? intToWordsIndian : intToWordsIntl;
    let res = `${converter(whole)} ${cur.name}`;
    if (frac > 0) {
      res += ` and ${twoDigitWords(frac)} ${cur.sub}`;
    }
    return `${res} Only`;
  }

  function defaultState() {
    const profile = loadJson(STORAGE_KEYS.profile, {});
    return {
      docType: 'TAX_INVOICE',
      currency: profile.currency || 'INR',
      docStatus: 'Draft',
      invoiceNumber: nextInvoiceNumber(),
      invoiceDate: todayISO(0),
      dueDate: todayISO(14),
      templateStyle: profile.templateStyle || 'modern',
      accentColor: profile.accentColor || '#2563eb',
      logoDataUrl: profile.logoDataUrl || '',
      fromName: profile.fromName || '',
      fromGstin: profile.fromGstin || '',
      fromEmail: profile.fromEmail || '',
      fromPhone: profile.fromPhone || '',
      fromAddress: profile.fromAddress || '',
      fromState: profile.fromState || '19',
      toName: '',
      toGstin: '',
      toEmail: '',
      toPhone: '',
      toAddress: '',
      toState: profile.fromState || '19',
      items: [
        { desc: 'Website Design & Development', hsn: '998314', qty: 1, rate: 15000, tax: 18 },
      ],
      discountPercent: 0,
      shippingAmount: 0,
      roundOff: 'yes',
      showQr: true,
      upiId: profile.upiId || '',
      upiName: profile.upiName || '',
      bankName: profile.bankName || '',
      bankAccount: profile.bankAccount || '',
      bankIfsc: profile.bankIfsc || '',
      notes: profile.notes || 'Thank you for your business! Scan the QR code to pay instantly via UPI.',
      terms: profile.terms || 'Payment due within 14 days of invoice date. Please share the payment screenshot/UTR after transfer.',
      signatoryName: profile.signatoryName || '',
      poNumber: '',
    };
  }

  function sampleState() {
    return {
      docType: 'TAX_INVOICE',
      currency: 'INR',
      docStatus: 'Sent',
      invoiceNumber: 'INV-2026-042',
      invoiceDate: todayISO(0),
      dueDate: todayISO(14),
      templateStyle: 'modern',
      accentColor: '#2563eb',
      logoDataUrl: '',
      fromName: 'PixelCraft Studio',
      fromGstin: '19ABCDE1234F1Z5',
      fromEmail: 'billing@pixelcraft.example',
      fromPhone: '+91 98765 43210',
      fromAddress: '14 Park Street, Kolkata\nWest Bengal 700016',
      fromState: '19',
      toName: 'Sunrise Retail Pvt. Ltd.',
      toGstin: '19AABCS1429B1Z1',
      toEmail: 'accounts@sunriseretail.example',
      toPhone: '+91 91234 56789',
      toAddress: '22 Salt Lake Sector V, Kolkata\nWest Bengal 700091',
      toState: '19',
      items: [
        { desc: 'Landing Page UI/UX Design & Responsive Build', hsn: '998314', qty: 1, rate: 18000, tax: 18 },
        { desc: 'Monthly SEO & Performance Maintenance', hsn: '998313', qty: 2, rate: 3500, tax: 18 },
      ],
      discountPercent: 5,
      shippingAmount: 0,
      roundOff: 'yes',
      showQr: true,
      upiId: 'pixelcraft@okaxis',
      upiName: 'PixelCraft Studio',
      bankName: 'HDFC Bank',
      bankAccount: '50100234567890',
      bankIfsc: 'HDFC0001234',
      notes: 'Thank you for working with us! You can pay directly using the UPI QR code or bank details above.',
      terms: 'Payment due within 14 days. Subject to Kolkata jurisdiction.',
      signatoryName: 'Authorized Signatory',
      poNumber: 'PO-2026-118',
    };
  }

  let state = loadJson(STORAGE_KEYS.draft, null) || defaultState();

  // DOM helpers
  const $ = (id) => document.getElementById(id);

  const FIELD_IDS = [
    'docType', 'currency', 'docStatus', 'invoiceNumber', 'invoiceDate', 'dueDate',
    'templateStyle', 'accentColor', 'fromName', 'fromGstin', 'fromEmail', 'fromPhone',
    'fromAddress', 'fromState', 'toName', 'toGstin', 'toEmail', 'toPhone',
    'toAddress', 'toState', 'discountPercent', 'shippingAmount', 'roundOff',
    'upiId', 'upiName', 'bankName', 'bankAccount', 'bankIfsc',
    'notes', 'terms', 'signatoryName', 'poNumber',
  ];

  function populateStateDropdowns() {
    const html = INDIAN_STATES.map(
      ([code, name]) => `<option value="${code}">${code} — ${esc(name)}</option>`
    ).join('');
    $('fromState').innerHTML = html;
    $('toState').innerHTML = html;
  }

  function getStateName(code) {
    const found = INDIAN_STATES.find(([c]) => c === code);
    return found ? `${found[1]} (${found[0]})` : code;
  }

  function isGstActive() {
    return state.docType === 'TAX_INVOICE' || state.docType === 'PROFORMA';
  }

  function isIntraState() {
    return (state.fromState || '') === (state.toState || '');
  }

  function calculateTotals() {
    const gstOn = isGstActive();
    const intra = isIntraState();
    const discPct = Math.max(0, Math.min(100, Number(state.discountPercent) || 0));
    const shipping = Number(state.shippingAmount) || 0;

    let subtotal = 0;
    let totalTax = 0;

    const computedItems = state.items.map((item) => {
      const qty = Math.max(0, Number(item.qty) || 0);
      const rate = Number(item.rate) || 0;
      const taxRate = gstOn ? Math.max(0, Number(item.tax) || 0) : 0;
      const lineSub = qty * rate;
      const lineAfterDisc = lineSub * (1 - discPct / 100);
      const lineTax = lineAfterDisc * (taxRate / 100);
      subtotal += lineSub;
      totalTax += lineTax;
      return {
        ...item,
        qty,
        rate,
        taxRate,
        lineSub,
        lineAfterDisc,
        lineTax,
        lineTotal: lineSub + (gstOn ? lineSub * (taxRate / 100) : 0),
      };
    });

    const discountAmount = subtotal * (discPct / 100);
    const taxableValue = subtotal - discountAmount;
    const cgst = gstOn && intra ? totalTax / 2 : 0;
    const sgst = gstOn && intra ? totalTax / 2 : 0;
    const igst = gstOn && !intra ? totalTax : 0;
    const exactTotal = taxableValue + totalTax + shipping;
    const shouldRound = state.roundOff === 'yes';
    const grandTotal = shouldRound ? Math.round(exactTotal) : exactTotal;
    const roundOffDiff = grandTotal - exactTotal;

    return {
      gstOn,
      intra,
      computedItems,
      subtotal,
      discPct,
      discountAmount,
      taxableValue,
      totalTax,
      cgst,
      sgst,
      igst,
      shipping,
      roundOffDiff,
      grandTotal,
    };
  }

  function renderUpiQrSvg(amount) {
    const upiId = (state.upiId || '').trim();
    if (!state.showQr || !upiId || state.currency !== 'INR') return '';
    if (typeof qrcode !== 'function') return '';
    const pn = (state.upiName || state.fromName || 'Payee').trim().slice(0, 50);
    const tn = (`Invoice ${state.invoiceNumber || ''}`).trim().slice(0, 50);
    const am = Math.max(0, amount).toFixed(2);
    const uri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(pn)}&am=${encodeURIComponent(am)}&cu=INR&tn=${encodeURIComponent(tn)}`;
    try {
      const qr = qrcode(0, 'M');
      qr.addData(uri);
      qr.make();
      return qr.createSvgTag({ cellSize: 3, margin: 1, scalable: true });
    } catch {
      return '';
    }
  }

  function syncInputsFromState() {
    FIELD_IDS.forEach((id) => {
      const el = $(id);
      if (el) el.value = state[id] ?? '';
    });
    $('showQr').checked = Boolean(state.showQr);
    document.documentElement.style.setProperty('--accent', state.accentColor || '#2563eb');
    renderLogoPreview();
    renderItemsEditor();
    renderSavedClientsDropdown();
    updateHistoryCount();
    renderPreview();
  }

  function renderLogoPreview() {
    const box = $('logoPreview');
    const removeBtn = $('btnRemoveLogo');
    if (state.logoDataUrl) {
      box.innerHTML = `<img src="${esc(state.logoDataUrl)}" alt="Business logo" />`;
      removeBtn.hidden = false;
    } else {
      box.textContent = 'Logo';
      removeBtn.hidden = true;
    }
  }

  function renderItemsEditor() {
    const container = $('itemsContainer');
    const gstOn = isGstActive();
    document.querySelector('.items-header').classList.toggle('no-tax', !gstOn);

    container.innerHTML = state.items.map((item, idx) => {
      const amt = (Number(item.qty) || 0) * (Number(item.rate) || 0);
      return `
        <div class="item-row ${gstOn ? '' : 'no-tax'}" data-index="${idx}">
          <div class="item-desc-wrap">
            <input type="text" class="item-desc" data-field="desc" data-index="${idx}" value="${esc(item.desc)}" placeholder="Service or product description" />
            <input type="text" class="item-hsn" data-field="hsn" data-index="${idx}" value="${esc(item.hsn || '')}" placeholder="HSN / SAC code (optional)" />
          </div>
          <input type="number" data-field="qty" data-index="${idx}" min="0" step="0.01" value="${esc(item.qty)}" aria-label="Quantity" />
          <input type="number" data-field="rate" data-index="${idx}" min="0" step="0.01" value="${esc(item.rate)}" aria-label="Rate" />
          <input type="number" class="tax-input" data-field="tax" data-index="${idx}" min="0" max="100" step="0.1" value="${esc(item.tax)}" ${gstOn ? '' : 'disabled'} aria-label="Tax percentage" />
          <div class="item-amount" id="itemAmt-${idx}">${formatMoney(amt, state.currency)}</div>
          <button type="button" class="btn btn-danger-ghost" data-remove="${idx}" title="Remove item" aria-label="Remove item">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>
          </button>
        </div>
      `;
    }).join('');
  }

  function renderPreview() {
    const totals = calculateTotals();
    const cur = state.currency;
    const banner = $('gstModeBanner');
    const previewTaxLabel = $('previewTaxLabel');

    if (!totals.gstOn) {
      banner.textContent = 'Non-GST mode — tax columns are hidden on this document.';
      banner.className = 'gst-mode-banner non-gst';
      previewTaxLabel.textContent = 'Non-GST Document';
    } else if (totals.intra) {
      banner.textContent = `Intra-state GST active (${getStateName(state.fromState)}) — tax splits equally into CGST + SGST.`;
      banner.className = 'gst-mode-banner';
      previewTaxLabel.textContent = 'Intra-state GST (CGST + SGST)';
    } else {
      banner.textContent = `Inter-state GST active (${getStateName(state.fromState)} → ${getStateName(state.toState)}) — applies IGST.`;
      banner.className = 'gst-mode-banner';
      previewTaxLabel.textContent = 'Inter-state GST (IGST)';
    }

    const paper = $('invoicePaper');
    paper.className = `invoice-paper tpl-${state.templateStyle || 'modern'}`;

    const fromMetaLines = [];
    if (state.fromAddress) fromMetaLines.push(state.fromAddress);
    if (totals.gstOn && state.fromState) fromMetaLines.push(`State: ${getStateName(state.fromState)}`);
    if (state.fromGstin) fromMetaLines.push(`GSTIN: ${state.fromGstin.toUpperCase()}`);
    if (state.fromEmail) fromMetaLines.push(state.fromEmail);
    if (state.fromPhone) fromMetaLines.push(state.fromPhone);

    const toMetaLines = [];
    if (state.toAddress) toMetaLines.push(state.toAddress);
    if (totals.gstOn && state.toState) toMetaLines.push(`Place of Supply: ${getStateName(state.toState)}`);
    if (state.toGstin) toMetaLines.push(`GSTIN: ${state.toGstin.toUpperCase()}`);
    if (state.toEmail) toMetaLines.push(state.toEmail);
    if (state.toPhone) toMetaLines.push(state.toPhone);

    const rowsHtml = totals.computedItems.map((it, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td>
          <strong>${esc(it.desc || 'Untitled Item')}</strong>
          ${it.hsn ? `<span class="inv-item-sub">HSN/SAC: ${esc(it.hsn)}</span>` : ''}
        </td>
        <td class="num">${it.qty}</td>
        <td class="num">${formatMoney(it.rate, cur)}</td>
        ${totals.gstOn ? `<td class="num">${it.taxRate}%</td>` : ''}
        <td class="num"><strong>${formatMoney(it.lineSub, cur)}</strong></td>
      </tr>
    `).join('');

    const taxRowsHtml = totals.gstOn
      ? (totals.intra
          ? `<tr><td>CGST</td><td>${formatMoney(totals.cgst, cur)}</td></tr>
             <tr><td>SGST</td><td>${formatMoney(totals.sgst, cur)}</td></tr>`
          : `<tr><td>IGST</td><td>${formatMoney(totals.igst, cur)}</td></tr>`)
      : '';

    const qrSvg = renderUpiQrSvg(totals.grandTotal);
    const hasBankDetails = state.upiId || state.bankName || state.bankAccount || state.bankIfsc;

    const paymentHtml = (qrSvg || hasBankDetails) ? `
      <div class="inv-payment-section">
        ${qrSvg ? `
          <div class="inv-qr-box">
            ${qrSvg}
            <div class="inv-qr-caption">Scan to Pay<br/>${formatMoney(totals.grandTotal, cur)}</div>
          </div>
        ` : '<div></div>'}
        <div>
          <div class="inv-bank-title">Payment Details</div>
          <div class="inv-bank-grid">
            ${state.upiId ? `<span>UPI ID</span><span><strong>${esc(state.upiId)}</strong></span>` : ''}
            ${state.bankName ? `<span>Bank</span><span>${esc(state.bankName)}</span>` : ''}
            ${state.bankAccount ? `<span>Account No</span><span>${esc(state.bankAccount)}</span>` : ''}
            ${state.bankIfsc ? `<span>IFSC / SWIFT</span><span>${esc(state.bankIfsc)}</span>` : ''}
          </div>
        </div>
      </div>
    ` : '';

    paper.innerHTML = `
      <div>
        <div class="inv-header">
          <div class="inv-brand">
            ${state.logoDataUrl ? `<img class="inv-logo" src="${esc(state.logoDataUrl)}" alt="Logo" />` : ''}
            <div>
              <h1 class="inv-company">${esc(state.fromName || 'Your Business Name')}</h1>
              <div class="inv-company-meta">${esc(fromMetaLines.join('\n'))}</div>
            </div>
          </div>
          <div class="inv-title-block">
            <h2 class="inv-doc-title">${esc(DOC_TITLES[state.docType] || 'Invoice')}</h2>
            <table class="inv-meta-table">
              <tr><td>No:</td><td>${esc(state.invoiceNumber || '—')}</td></tr>
              <tr><td>Date:</td><td>${formatDateDisplay(state.invoiceDate)}</td></tr>
              <tr><td>Due:</td><td>${formatDateDisplay(state.dueDate)}</td></tr>
              ${state.poNumber ? `<tr><td>PO Ref:</td><td>${esc(state.poNumber)}</td></tr>` : ''}
            </table>
            <span class="inv-status-badge status-${esc(state.docStatus || 'Draft')}">${esc(state.docStatus || 'Draft')}</span>
          </div>
        </div>

        <div class="inv-parties">
          <div>
            <div class="inv-party-label">Bill To</div>
            <p class="inv-party-name">${esc(state.toName || 'Client Name')}</p>
            <div class="inv-party-meta">${esc(toMetaLines.join('\n') || 'Add client details on the left')}</div>
          </div>
          <div>
            <div class="inv-party-label">Amount Due</div>
            <p class="inv-party-name" style="font-size:22px; color:var(--accent);">${formatMoney(totals.grandTotal, cur)}</p>
            <div class="inv-party-meta">${state.dueDate ? `Due by ${formatDateDisplay(state.dueDate)}` : ''}</div>
          </div>
        </div>

        <table class="inv-table">
          <thead>
            <tr>
              <th style="width:36px">#</th>
              <th>Description</th>
              <th class="num" style="width:68px">Qty</th>
              <th class="num" style="width:105px">Rate</th>
              ${totals.gstOn ? `<th class="num" style="width:68px">GST</th>` : ''}
              <th class="num" style="width:115px">Amount</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>

        <div class="inv-summary-row">
          <div class="inv-words">
            <div class="inv-words-label">Amount in Words</div>
            <div class="inv-words-val">${esc(amountInWords(totals.grandTotal, cur))}</div>
          </div>
          <table class="inv-totals">
            <tr><td>Subtotal</td><td>${formatMoney(totals.subtotal, cur)}</td></tr>
            ${totals.discountAmount > 0 ? `<tr><td>Discount (${totals.discPct}%)</td><td>-${formatMoney(totals.discountAmount, cur)}</td></tr>` : ''}
            ${totals.gstOn && totals.discountAmount > 0 ? `<tr><td>Taxable Value</td><td>${formatMoney(totals.taxableValue, cur)}</td></tr>` : ''}
            ${taxRowsHtml}
            ${totals.shipping !== 0 ? `<tr><td>Shipping / Other</td><td>${formatMoney(totals.shipping, cur)}</td></tr>` : ''}
            ${Math.abs(totals.roundOffDiff) >= 0.005 ? `<tr><td>Round Off</td><td>${totals.roundOffDiff >= 0 ? '+' : ''}${formatMoney(totals.roundOffDiff, cur)}</td></tr>` : ''}
            <tr class="grand-total"><td>Total (${esc(cur)})</td><td>${formatMoney(totals.grandTotal, cur)}</td></tr>
          </table>
        </div>

        ${paymentHtml}
      </div>

      <div>
        <div class="inv-footer">
          <div class="inv-notes-block">
            ${state.notes ? `<div class="note-group"><strong>Notes</strong>${esc(state.notes).replace(/\n/g, '<br/>')}</div>` : ''}
            ${state.terms ? `<div class="note-group"><strong>Terms &amp; Conditions</strong>${esc(state.terms).replace(/\n/g, '<br/>')}</div>` : ''}
          </div>
          <div class="inv-signature">
            <div class="inv-sig-line"></div>
            <div class="inv-sig-name">${esc(state.signatoryName || state.fromName || 'Authorized Signatory')}</div>
            <div class="inv-sig-label">Authorized Signatory</div>
          </div>
        </div>
        <div class="inv-powered">Generated with BillSpark • Fast GST &amp; UPI Invoice Generator</div>
      </div>
    `;

    saveJson(STORAGE_KEYS.draft, state);
  }

  // Toast
  let toastTimer;
  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  }

  // Saved Business Profile
  function saveProfile() {
    saveJson(STORAGE_KEYS.profile, {
      currency: state.currency,
      templateStyle: state.templateStyle,
      accentColor: state.accentColor,
      logoDataUrl: state.logoDataUrl,
      fromName: state.fromName,
      fromGstin: state.fromGstin,
      fromEmail: state.fromEmail,
      fromPhone: state.fromPhone,
      fromAddress: state.fromAddress,
      fromState: state.fromState,
      upiId: state.upiId,
      upiName: state.upiName,
      bankName: state.bankName,
      bankAccount: state.bankAccount,
      bankIfsc: state.bankIfsc,
      notes: state.notes,
      terms: state.terms,
      signatoryName: state.signatoryName,
    });
    showToast('Business profile saved as default.');
  }

  // Saved Clients
  function renderSavedClientsDropdown() {
    const clients = loadJson(STORAGE_KEYS.clients, []);
    const sel = $('savedClientSelect');
    sel.innerHTML = `<option value="">Load saved client (${clients.length})...</option>` +
      clients.map((c, idx) => `<option value="${idx}">${esc(c.toName || 'Unnamed')}</option>`).join('');
  }

  function saveCurrentClient() {
    if (!state.toName.trim()) {
      showToast('Enter a client name first.');
      return;
    }
    const clients = loadJson(STORAGE_KEYS.clients, []);
    const existingIdx = clients.findIndex((c) => c.toName.toLowerCase() === state.toName.trim().toLowerCase());
    const record = {
      toName: state.toName.trim(),
      toGstin: state.toGstin,
      toEmail: state.toEmail,
      toPhone: state.toPhone,
      toAddress: state.toAddress,
      toState: state.toState,
    };
    if (existingIdx >= 0) clients[existingIdx] = record;
    else clients.unshift(record);
    saveJson(STORAGE_KEYS.clients, clients);
    renderSavedClientsDropdown();
    showToast(`Saved client "${record.toName}".`);
  }

  // Invoice History
  function updateHistoryCount() {
    const history = loadJson(STORAGE_KEYS.history, []);
    $('historyCount').textContent = history.length;
  }

  function saveToHistory() {
    const totals = calculateTotals();
    const history = loadJson(STORAGE_KEYS.history, []);
    const id = state.invoiceNumber || `INV-${Date.now()}`;
    const entry = {
      id,
      savedAt: new Date().toISOString(),
      total: totals.grandTotal,
      currency: state.currency,
      status: state.docStatus,
      toName: state.toName || 'Unnamed Client',
      docType: state.docType,
      data: JSON.parse(JSON.stringify(state)),
    };
    const idx = history.findIndex((h) => h.id === id);
    if (idx >= 0) history[idx] = entry;
    else history.unshift(entry);
    saveJson(STORAGE_KEYS.history, history);
    updateHistoryCount();
    showToast(`Saved ${id} to history.`);
  }

  function openHistoryModal() {
    const history = loadJson(STORAGE_KEYS.history, []);
    const totalBilled = history.reduce((s, h) => s + (Number(h.total) || 0), 0);
    const totalPaid = history.filter((h) => h.status === 'Paid').reduce((s, h) => s + (Number(h.total) || 0), 0);
    const totalPending = totalBilled - totalPaid;
    const baseCur = history[0]?.currency || state.currency;

    $('historySummary').innerHTML = `
      <div class="stat-card"><div class="stat-label">Total Billed</div><div class="stat-value">${formatMoney(totalBilled, baseCur)}</div></div>
      <div class="stat-card"><div class="stat-label">Paid</div><div class="stat-value" style="color:var(--success);">${formatMoney(totalPaid, baseCur)}</div></div>
      <div class="stat-card"><div class="stat-label">Pending</div><div class="stat-value" style="color:var(--warning);">${formatMoney(totalPending, baseCur)}</div></div>
    `;

    const list = $('historyList');
    if (!history.length) {
      list.innerHTML = `<div class="history-empty">No saved invoices yet. Click <strong>Save</strong> in the top bar to keep a copy here.</div>`;
    } else {
      list.innerHTML = history.map((h, idx) => `
        <div class="history-row">
          <div>
            <div class="history-title">${esc(h.id)} — ${esc(h.toName)}</div>
            <div class="history-meta">${esc(DOC_TITLES[h.docType] || 'Invoice')} • Saved ${formatDateDisplay(h.savedAt.slice(0, 10))}</div>
          </div>
          <div class="history-right">
            <span class="inv-status-badge status-${esc(h.status || 'Draft')}" style="margin:0;">${esc(h.status || 'Draft')}</span>
            <span class="history-amt">${formatMoney(h.total, h.currency || 'INR')}</span>
            <button type="button" class="btn btn-secondary btn-sm" data-load-history="${idx}">Load</button>
            <button type="button" class="btn btn-danger-ghost" data-del-history="${idx}" title="Delete">&times;</button>
          </div>
        </div>
      `).join('');
    }
    $('historyModal').hidden = false;
  }

  // WhatsApp Share
  function openWhatsAppModal() {
    const totals = calculateTotals();
    const digits = (state.toPhone || '').replace(/\D/g, '');
    $('waPhone').value = digits.length === 10 ? `91${digits}` : digits;

    const lines = [
      `Hi ${state.toName || 'there'},`,
      '',
      `Here are the details for *${DOC_TITLES[state.docType] || 'Invoice'} #${state.invoiceNumber || ''}* from *${state.fromName || 'us'}*:`,
      `• Amount: *${formatMoney(totals.grandTotal, state.currency)}*`,
      `• Invoice Date: ${formatDateDisplay(state.invoiceDate)}`,
      `• Due Date: ${formatDateDisplay(state.dueDate)}`,
    ];
    if (state.upiId && state.currency === 'INR') {
      lines.push(`• UPI ID: *${state.upiId}*`);
    }
    lines.push('', 'Please let me know once processed. Thank you!');
    $('waMessage').value = lines.join('\n');
    $('whatsappModal').hidden = false;
  }

  // Events
  function bindEvents() {
    FIELD_IDS.forEach((id) => {
      const el = $(id);
      if (!el) return;
      el.addEventListener('input', () => {
        state[id] = el.value;
        if (id === 'accentColor') {
          document.documentElement.style.setProperty('--accent', el.value);
        }
        if (id === 'docType') {
          renderItemsEditor();
        }
        renderPreview();
      });
      el.addEventListener('change', () => {
        state[id] = el.value;
        if (id === 'currency' || id === 'docType') {
          renderItemsEditor();
        }
        renderPreview();
      });
    });

    $('showQr').addEventListener('change', (e) => {
      state.showQr = e.target.checked;
      renderPreview();
    });

    // Color swatches
    document.querySelectorAll('.swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        const c = btn.dataset.color;
        state.accentColor = c;
        $('accentColor').value = c;
        document.documentElement.style.setProperty('--accent', c);
        renderPreview();
      });
    });

    // Mobile view toggle
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
          b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
        });
        document.querySelector('.workspace').dataset.activeView = btn.dataset.view;
      });
    });

    // Logo upload
    $('logoUpload').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 1024 * 1024) {
        showToast('Please use an image under 1 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        state.logoDataUrl = String(reader.result);
        renderLogoPreview();
        renderPreview();
        showToast('Logo added.');
      };
      reader.readAsDataURL(file);
    });

    $('btnRemoveLogo').addEventListener('click', () => {
      state.logoDataUrl = '';
      renderLogoPreview();
      renderPreview();
    });

    // Line items events (delegated)
    $('itemsContainer').addEventListener('input', (e) => {
      const target = e.target;
      const idx = Number(target.dataset.index);
      const field = target.dataset.field;
      if (!Number.isInteger(idx) || !field || !state.items[idx]) return;
      state.items[idx][field] = (field === 'qty' || field === 'rate' || field === 'tax')
        ? target.value
        : target.value;
      const amtEl = $(`itemAmt-${idx}`);
      if (amtEl) {
        const amt = (Number(state.items[idx].qty) || 0) * (Number(state.items[idx].rate) || 0);
        amtEl.textContent = formatMoney(amt, state.currency);
      }
      renderPreview();
    });

    $('itemsContainer').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-remove]');
      if (!btn) return;
      const idx = Number(btn.dataset.remove);
      if (state.items.length === 1) {
        showToast('At least one line item is required.');
        return;
      }
      state.items.splice(idx, 1);
      renderItemsEditor();
      renderPreview();
    });

    $('btnAddItem').addEventListener('click', () => {
      state.items.push({ desc: '', hsn: '', qty: 1, rate: 0, tax: isGstActive() ? 18 : 0 });
      renderItemsEditor();
      renderPreview();
    });

    // Top bar actions
    $('btnSaveProfile').addEventListener('click', saveProfile);
    $('btnSaveClient').addEventListener('click', saveCurrentClient);
    $('savedClientSelect').addEventListener('change', (e) => {
      const idx = e.target.value;
      if (idx === '') return;
      const clients = loadJson(STORAGE_KEYS.clients, []);
      const c = clients[Number(idx)];
      if (c) {
        Object.assign(state, c);
        syncInputsFromState();
        showToast(`Loaded client "${c.toName}".`);
      }
      e.target.value = '';
    });

    $('btnLoadDemo').addEventListener('click', () => {
      state = sampleState();
      syncInputsFromState();
      showToast('Sample GST invoice loaded.');
    });

    $('btnNew').addEventListener('click', () => {
      state = defaultState();
      syncInputsFromState();
      showToast('New invoice ready.');
    });

    $('btnSave').addEventListener('click', saveToHistory);
    $('btnHistory').addEventListener('click', openHistoryModal);
    $('btnWhatsApp').addEventListener('click', openWhatsAppModal);
    $('btnPrint').addEventListener('click', () => {
      const prevTitle = document.title;
      document.title = `${state.invoiceNumber || 'Invoice'}_${(state.toName || 'Client').replace(/\s+/g, '_')}`;
      window.print();
      setTimeout(() => { document.title = prevTitle; }, 500);
    });

    // History modal actions
    $('historyList').addEventListener('click', (e) => {
      const loadBtn = e.target.closest('[data-load-history]');
      const delBtn = e.target.closest('[data-del-history]');
      const history = loadJson(STORAGE_KEYS.history, []);
      if (loadBtn) {
        const entry = history[Number(loadBtn.dataset.loadHistory)];
        if (entry?.data) {
          state = JSON.parse(JSON.stringify(entry.data));
          syncInputsFromState();
          $('historyModal').hidden = true;
          showToast(`Loaded ${entry.id}.`);
        }
      } else if (delBtn) {
        const idx = Number(delBtn.dataset.delHistory);
        history.splice(idx, 1);
        saveJson(STORAGE_KEYS.history, history);
        updateHistoryCount();
        openHistoryModal();
      }
    });

    // WhatsApp modal actions
    $('btnCopyWa').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText($('waMessage').value);
        showToast('Message copied to clipboard.');
      } catch {
        $('waMessage').select();
        document.execCommand('copy');
        showToast('Message copied.');
      }
    });

    $('btnOpenWa').addEventListener('click', () => {
      const phone = $('waPhone').value.replace(/\D/g, '');
      const text = encodeURIComponent($('waMessage').value);
      const url = phone ? `https://wa.me/${phone}?text=${text}` : `https://wa.me/?text=${text}`;
      window.open(url, '_blank', 'noopener,noreferrer');
    });

    // Close modals
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => { $(btn.dataset.close).hidden = true; });
    });
    document.querySelectorAll('.modal-backdrop').forEach((bg) => {
      bg.addEventListener('click', (e) => { if (e.target === bg) bg.hidden = true; });
    });

    // Export / Import JSON backup
    $('btnExportJson').addEventListener('click', () => {
      const payload = {
        exportedAt: new Date().toISOString(),
        profile: loadJson(STORAGE_KEYS.profile, {}),
        clients: loadJson(STORAGE_KEYS.clients, []),
        history: loadJson(STORAGE_KEYS.history, []),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `billspark-backup-${todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast('Backup exported.');
    });

    $('importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result));
          if (data.profile) saveJson(STORAGE_KEYS.profile, data.profile);
          if (Array.isArray(data.clients)) saveJson(STORAGE_KEYS.clients, data.clients);
          if (Array.isArray(data.history)) saveJson(STORAGE_KEYS.history, data.history);
          renderSavedClientsDropdown();
          updateHistoryCount();
          showToast('Backup restored successfully.');
        } catch {
          showToast('Invalid JSON backup file.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    $('btnResetForm').addEventListener('click', () => {
      if (!confirm('Clear the current invoice draft? Your saved history and profile stay intact.')) return;
      localStorage.removeItem(STORAGE_KEYS.draft);
      state = defaultState();
      syncInputsFromState();
      showToast('Form reset.');
    });
  }

  // Init
  populateStateDropdowns();
  bindEvents();
  syncInputsFromState();
})();
