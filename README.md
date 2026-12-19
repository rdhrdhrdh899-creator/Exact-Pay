# Exact Pay — Free UPI QR Code & Payment Link Generator

**Exact Pay** is a fast, privacy-first, serverless **UPI QR code & shareable payment link generator** designed and developed by **Dinesh Padoliya** for Indian merchants, creators, freelancers, and small businesses.

- **Live App:** https://exact-pay.vercel.app/
- **About & Developer:** https://exact-pay.vercel.app/about
- **Developer:** Dinesh Padoliya ([@rdhrdhrdh899-creator](https://github.com/rdhrdhrdh899-creator))

---

## Features

- **Instant UPI QR & Payment Links:** Enter a UPI ID (`pa`), optional payee name (`pn`), exact INR amount (`am`), and transaction note (`tn`) to generate a scannable QR code and shareable `/pay` payment link in real time.
- **Direct Bank Account Transfers (NPCI Format):** Enter a bank account number and IFSC code to automatically build a valid `AccountNumber@IFSC.ifsc.npci` UPI QR code.
- **Branded QR Export:** Download styled JPEG QR posters ready for WhatsApp sharing or print displays, with optional Pro themes, custom business logos, and 2x HD watermark-free exports.
- **Works With All Indian UPI Apps:** Compatible with Google Pay (GPay), PhonePe, Paytm, BHIM, Amazon Pay, CRED, and bank UPI apps.
- **Installable PWA & Offline Support:** Works offline and installs directly on mobile and desktop browsers.
- **Light & Dark Theme:** Responsive interface with automatic theme persistence.

## Privacy & Architecture

- Standard QR code rendering and UPI payment link formatting run 100% client-side inside your browser—no visitor sign-up required and no generator entries stored on external servers.
- Built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **qrcode**, and **Firebase Firestore** (for optional Pro UTR verification & live configuration).

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Build for production:
   ```bash
   npm run build
   ```

## Developer

**Exact Pay** is designed, developed, and maintained by **Dinesh Padoliya**.
- Website: https://exact-pay.vercel.app/
- GitHub: https://github.com/rdhrdhrdh899-creator
- Contact: rdhrdhrdh89.9@gmail.com
