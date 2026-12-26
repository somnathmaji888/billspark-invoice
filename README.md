# BillSpark — GST & Freelance Invoice Generator with Dynamic UPI QR

A fast, privacy-first, **zero-backend** invoice generator built for Indian freelancers, agencies, and small businesses — plus full multi-currency support for international clients.

**Live App:** https://somnathmaji888.github.io/billspark-invoice/

## Features

- **GST & Non-GST Modes** — Switch between *Tax Invoice*, *Bill of Supply (Non-GST)*, *Quotation / Estimate*, and *Proforma Invoice*.
- **Automatic CGST / SGST / IGST Split** — Select Supplier State and Place of Supply; BillSpark automatically splits intra-state taxes into CGST + SGST and applies IGST for inter-state billing.
- **Dynamic UPI QR Code** — Generates a scannable `upi://pay` QR code directly on the invoice PDF pre-filled with the exact invoice total, payee name, and invoice number (works 100% offline via bundled `vendor/qrcode.js`).
- **Crisp Vector A4 PDF Export** — Uses clean `@media print` stylesheets for sharp, print-ready A4 PDFs with zero clutter.
- **3 Professional Templates + Custom Brand Color** — Modern Accent, Classic Corporate, and Minimal Clean layouts with custom logo upload.
- **Multi-Currency & Amount in Words** — Supports INR (Indian numbering: Crores/Lakhs), USD, EUR, GBP, AED, AUD, CAD, and SGD.
- **WhatsApp Share Summary** — Generates a ready-to-send payment message with invoice number, amount due, due date, and UPI ID, with one-click `wa.me` launch and copy.
- **100% Private Local Storage** — Save your default business profile, repeat clients, and invoice history (`Draft` / `Sent` / `Paid` / `Overdue`) right in your browser, with JSON backup & restore. No signup, no server, no tracking.

## Quick Start (Local)

No build step required. Just open `index.html` in any modern browser, or serve locally:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Project Structure

```
billspark-invoice/
├── index.html          # App layout, editor panel, live preview & modals
├── styles.css          # Responsive UI + 3 invoice themes + A4 print CSS
├── app.js              # GST math, UPI QR, amount-in-words, storage & share
├── vendor/qrcode.js    # Bundled MIT QR generator (zero external CDN needed)
├── LICENSE             # MIT License
└── README.md
```

## License

MIT License — free to use, customize, and white-label for your clients or business.
