# Exact Pay — Complete Gen-Z "Acid-Pop Neo-Brutalist" Design System (`design.md`)

## 1. Visual Identity & Design Philosophy

- **Aesthetic Name:** Acid-Pop Neo-Brutalist Utility (Crisp, editorial Gen-Z fintech).
- **Light Mode Canvas:** Warm editorial cream paper (`#FAF9F5`) overlaid with a subtle `24px × 24px` dot-matrix grid (`.bg-genz-grid`).
- **Dark Mode Canvas:** Deep Obsidian (`bg-zinc-950`, `#09090b`) overlaid with subtle Acid Lime dot-matrix (`rgba(212, 255, 0, 0.12)`).
- **Primary Brand Accent:** Acid Lime (`#d4ff00`, hover `#e1ff4d`) paired with Electric Violet (`violet-600` / `#7c3aed`) and Hot Coral (`#ff4d6d`) accents.
- **Tactile Surfaces (Zero Blurry Drop Shadows):**
  - Instead of soft `shadow-lg` / `shadow-emerald-500/20` glows, cards and buttons use crisp **`2px solid #09090b`** borders and **hard offset shadows** (`5px 5px 0px 0px #09090b` for cards, `3px 3px 0px 0px #09090b` for buttons/small cards).
  - In Dark Mode, borders shift to `zinc-700`/`zinc-800` (`#3f3f46` / `#27272a`) and hard offset shadows shift to **`#d4ff00`** (Acid Lime).
- **Zero Pill Clutter / Unboxed Eyebrows:**
  - Section eyebrows and hero metadata are clean, unboxed dot-separated text (`Zero Signup · 100% Browser-Based · NPCI UPI Standard`), never boxed pill chips.
  - Only the Hero H1 highlight (`& Payment Links`), feature badges, and tilted step numbers (`01`, `02`, `03`) act as physical "sticker" accents.

---

## 2. Typography & Global Styles (`index.html` & `src/index.css`)

### 2.1 `index.html`
- Set mobile browser theme bar color:
  ```html
  <meta name="theme-color" content="#d4ff00" />
  ```

### 2.2 Google Fonts & Tailwind v4 `@theme` (`src/index.css`)
Import at the top of `src/index.css` **before** `@import "tailwindcss";`:

```css
@import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
@import "tailwindcss";

@custom-variant dark (&:where(.dark, .dark *));

@theme {
  --font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --font-display: "Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;
}
```

### 2.3 Font Usage Rules
- **Headlines, Logo Wordmark, Card Titles, Hero Amounts:** `font-display font-extrabold tracking-tight` (`Bricolage Grotesque`).
- **Body Copy, Labels, Navigation:** `font-sans` (`Plus Jakarta Sans`).
- **UPI IDs, Bank Accounts, IFSC, UTRs, Quick Amounts, Step Index (`01 / Instant`):** `font-mono` (`JetBrains Mono`) + `tabular-nums` for numbers.

### 2.4 Exact Global CSS Rules & Utility Classes (`src/index.css`)

```css
/* Smooth scroll & hidden scrollbars */
html {
  scroll-behavior: smooth;
  -ms-overflow-style: none;
  scrollbar-width: none;
}

::-webkit-scrollbar {
  display: none;
}

/* Acid-Pop Text Selection */
::selection,
.dark ::selection {
  background-color: #d4ff00;
  color: #09090b;
}

/* Subtle Gen-Z Dot Matrix Backdrop */
.bg-genz-grid {
  background-image: radial-gradient(rgba(9, 9, 11, 0.11) 1.25px, transparent 1.25px);
  background-size: 24px 24px;
}

.dark .bg-genz-grid {
  background-image: radial-gradient(rgba(212, 255, 0, 0.12) 1.25px, transparent 1.25px);
  background-size: 24px 24px;
}

/* Neo-Pop Hard Offset Shadows */
.pop-card {
  border: 2px solid #09090b;
  box-shadow: 5px 5px 0px 0px #09090b;
}

.dark .pop-card {
  border: 2px solid #3f3f46;
  box-shadow: 5px 5px 0px 0px #d4ff00;
}

.pop-card-sm {
  border: 2px solid #09090b;
  box-shadow: 3px 3px 0px 0px #09090b;
}

.dark .pop-card-sm {
  border: 2px solid #3f3f46;
  box-shadow: 3px 3px 0px 0px #d4ff00;
}

.pop-btn {
  border: 2px solid #09090b;
  box-shadow: 3px 3px 0px 0px #09090b;
  transition:
    transform 150ms cubic-bezier(0.16, 1, 0.3, 1),
    box-shadow 150ms cubic-bezier(0.16, 1, 0.3, 1),
    background-color 150ms ease;
}

.pop-btn:hover:not(:disabled) {
  transform: translate(-1.5px, -1.5px);
  box-shadow: 4.5px 4.5px 0px 0px #09090b;
}

.pop-btn:active:not(:disabled) {
  transform: translate(1.5px, 1.5px);
  box-shadow: 1.5px 1.5px 0px 0px #09090b;
}

.dark .pop-btn {
  border: 2px solid #27272a;
  box-shadow: 3px 3px 0px 0px #d4ff00;
}

.dark .pop-btn:hover:not(:disabled) {
  box-shadow: 4.5px 4.5px 0px 0px #d4ff00;
}

.dark .pop-btn:active:not(:disabled) {
  box-shadow: 1.5px 1.5px 0px 0px #d4ff00;
}
```

### 2.5 Required Keyframes & Motion Utilities (`src/index.css`)
- `@keyframes marquee`: `0% { transform: translateX(0%); }` to `100% { transform: translateX(-50%); }`, applied via `.animate-marquee` (`display: flex; width: max-content; animation: marquee 25s linear infinite;`, paused on `:hover`).
- `@keyframes slideDown`: `opacity 0 -> 1`, `translateY(-10px -> 0)`, `.animate-slideDown` (`0.25s cubic-bezier(0.16, 1, 0.3, 1)`).
- `@keyframes scaleUp`: `scale(0.95) -> scale(1)`, `.animate-scaleUp` (`0.2s cubic-bezier(0.16, 1, 0.3, 1)`).
- `@keyframes scan`: `0%, 100% { transform: translateY(0); opacity: 0.35; } 50% { transform: translateY(220px); opacity: 1; }`, `.animate-scan` (`3.5s ease-in-out infinite`).
- Logo group hover animations: `.logo-brackets-group` (`logo-brackets 2s ease-in-out infinite`), `.logo-center-group` (`logo-center 2s ease-in-out infinite`), `.logo-dot-tl` / `.logo-dot-tr` / `.logo-dot-bl`, `.logo-scanner-line`.
- `@media (prefers-reduced-motion: reduce)`: resets `scroll-behavior: auto` and disables infinite animations (`animation: none`).

---

## 3. Color Palette & Token Reference

| Role | Light Mode Token | Dark Mode Token | Notes |
| --- | --- | --- | --- |
| **Page Background** | `#FAF9F5` | `bg-zinc-950` (`#09090b`) | Always paired with `.bg-genz-grid` |
| **Secondary Surface / Tab Track** | `#F2F0E8` | `bg-zinc-950` | Input containers & tab switchers |
| **Card Surface** | `#ffffff` (`bg-white`) | `bg-zinc-900` (`#18181b`) | Combined with `.pop-card` or `.pop-card-sm` |
| **Primary Text** | `text-zinc-950` / `text-zinc-900` | `text-white` / `text-zinc-100` | High contrast editorial ink |
| **Muted / Helper Text** | `text-zinc-600` / `text-zinc-500` | `text-zinc-400` | Never faint washed-out gray |
| **Primary Pop Accent** | `#d4ff00` (Acid Lime) | `#d4ff00` (Acid Lime) | Active tabs, primary buttons, sticker highlight, dark mode shadows |
| **Secondary Pop Accent** | `violet-600` (`#7c3aed`) | `#d4ff00` (text) / `violet-600` (btn) | Eyebrows, brand suffix (`PAY`), Share button, hero CTA |
| **Tertiary Pop Accent** | `#ff4d6d` (Hot Coral) | `#ff4d6d` | Step `03`, Card `06` icon box, Rose announcement banner |
| **Success State** | `bg-emerald-400 text-zinc-950` | `bg-emerald-400 text-zinc-950` | `Copied!`, `Pro Active`, QR bottom-right bracket |
| **Error State** | `border-rose-500 text-rose-600` | `border-rose-500 text-rose-400` | `bg-rose-50 dark:bg-rose-950/40` alert banners |
| **Scroll Progress Bar** | `bg-gradient-to-r from-[#d4ff00] via-violet-500 to-[#ff4d6d]` | Same | `fixed top-0 left-0 w-full h-1 z-[100]` |

---

## 4. QR Card Themes & Canvas Standee Export (`src/utils.ts`)

Keep all 10 `theme.id` keys unchanged (`emerald`, `blue`, `rose`, `amber`, `dark`, `minimal`, `gold-luxe`, `midnight-royal`, `emerald-carbon`, `crimson-velvet`) so saved URLs (`?t=...`) and Admin Firestore settings remain 100% compatible.

### 4.1 `qrThemes` Array (`src/utils.ts`)

| `id` | Display `name` | `bgGradient` (Tailwind) | `primaryColor` | `textColor` | `qrColor` | `isPro` | Light Card Text (`isLightThemeCard`)? | Canvas Export LinearGradient Stops (`0 -> 1100px`) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `emerald` | `Acid Lime` | `from-[#D4FF00] via-lime-300 to-emerald-400` | `#84cc16` | `#09090b` | `#09090b` | `false` | **Yes (`#09090b`)** | `0: #d4ff00`, `0.55: #bef264`, `1: #34d399` |
| `blue` | `Hyper Cobalt` | `from-violet-600 via-indigo-600 to-blue-600` | `#4f46e5` | `#ffffff` | `#1e1b4b` | `false` | No (`#ffffff`) | `0: #7c3aed`, `0.5: #4f46e5`, `1: #2563eb` |
| `rose` | `Bubblegum Pop` | `from-pink-500 via-rose-500 to-orange-400` | `#f43f5e` | `#ffffff` | `#881337` | `false` | No (`#ffffff`) | `0: #ec4899`, `0.5: #f43f5e`, `1: #fb923c` |
| `amber` | `Solar Tangerine` | `from-amber-400 via-orange-500 to-rose-500` | `#f97316` | `#ffffff` | `#7c2d12` | `false` | No (`#ffffff`) | `0: #fbbf24`, `0.5: #f97316`, `1: #f43f5e` |
| `dark` | `Obsidian Club` | `from-zinc-900 via-neutral-900 to-zinc-950` | `#27272a` | `#ffffff` | `#09090b` | `false` | No (`#ffffff`) | `0: #18181b`, `1: #09090b` |
| `minimal` | `Clean Paper` | `from-[#FAF9F5] to-zinc-100 border-2 border-zinc-950` | `#09090b` | `#09090b` | `#09090b` | `false` | **Yes (`#09090b`)** | Solid `#FAF9F5` fill + `16px` stroke `#09090b` (`8, 8, W-16, H-16`) |
| `gold-luxe` | `24K Drip` | `from-yellow-300 via-amber-400 to-orange-500` | `#d97706` | `#09090b` | `#451a03` | `true` | **Yes (`#09090b`)** | `0: #fde047`, `0.5: #fbbf24`, `1: #f97316` |
| `midnight-royal` | `Ultraviolet` | `from-fuchsia-600 via-purple-700 to-indigo-950` | `#9333ea` | `#ffffff` | `#3b0764` | `true` | No (`#ffffff`) | `0: #c026d3`, `0.5: #7e22ce`, `1: #1e1b4b` |
| `emerald-carbon` | `Cyber Mint` | `from-zinc-950 via-emerald-900 to-teal-700` | `#10b981` | `#ffffff` | `#064e3b` | `true` | No (`#ffffff`) | `0: #09090b`, `0.5: #064e3b`, `1: #0f766e` |
| `crimson-velvet` | `Cherry Bomb` | `from-rose-600 via-red-700 to-zinc-950` | `#e11d48` | `#ffffff` | `#881337` | `true` | No (`#ffffff`) | `0: #e11d48`, `0.5: #b91c1c`, `1: #09090b` |

### 4.2 Canvas Typography (`downloadStyledQR`)
- Header (`EXACT PAY`): `800 44px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`
- Subtitle (`SCAN & PAY WITH ANY UPI APP`): `700 22px "Plus Jakarta Sans", sans-serif`
- Payee Name: `800 36px` (auto-shrinks to `22px`) `"Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`
- UPI ID / Masked Account: `600 24px` (auto-shrinks to `15px`) `"JetBrains Mono", monospace`
- Amount (`₹...`): `800 48px` (auto-shrinks to `28px`) `"Bricolage Grotesque", sans-serif`
- Note: `italic 22px` (auto-shrinks to `15px`) `"Plus Jakarta Sans", sans-serif`
- Watermark (`by Exact Pay`): `700 20px "Bricolage Grotesque", "Plus Jakarta Sans", sans-serif`

---

## 5. Layout & Component Styling Specification

### 5.1 Root Shell & Top Announcement Banner (`src/App.tsx`)
- Root wrapper:
  `min-h-screen bg-[#FAF9F5] dark:bg-zinc-950 bg-genz-grid text-zinc-900 dark:text-zinc-100 font-sans transition-colors duration-200 relative overflow-x-hidden`
- Top Banner tones (`bannerToneClasses`):
  - `emerald`: `bg-[#d4ff00] text-zinc-950 border-b-2 border-zinc-950`
  - `amber`: `bg-amber-400 text-zinc-950 border-b-2 border-zinc-950`
  - `rose`: `bg-[#ff4d6d] text-white border-b-2 border-zinc-950`
  - `slate`: `bg-zinc-950 text-[#d4ff00] border-b-2 border-zinc-800`
  - Banner CTA button: `px-2.5 py-0.5 rounded-lg bg-zinc-950 text-[#d4ff00] font-extrabold text-[11px]`

### 5.2 Sticky 3-Zone Header (`src/App.tsx`)
- Bar: `sticky top-0 z-50 w-full bg-[#FAF9F5]/90 dark:bg-zinc-950/90 backdrop-blur-md border-b-2 border-zinc-950 dark:border-zinc-800`
- Inner container: `max-w-7xl mx-auto px-4 sm:px-6 h-[68px] flex items-center justify-between gap-8`
- **Zone 1 (Brand):**
  - Icon box: `w-9 h-9 rounded-xl bg-[#d4ff00] border-2 border-zinc-950 shadow-[2px_2px_0px_0px_#09090b] p-1 group-hover:-rotate-3`
  - Inner SVG: black brackets/squares (`text-zinc-950 stroke-current`), center white circle with `stroke-violet-600` checkmark.
  - Wordmark: `font-display font-extrabold text-xl tracking-tight text-zinc-950 dark:text-white` -> `EXACT ` + `<span className="text-violet-600 dark:text-[#d4ff00]">PAY</span>`
- **Zone 2 (Center Nav, `hidden md:flex items-center gap-7`):**
  - Links (`Generator`, `Why Exact Pay`, `How It Works`, `FAQ`): `text-sm font-semibold text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-[#d4ff00] underline-offset-4 hover:underline decoration-2 decoration-[#d4ff00] whitespace-nowrap shrink-0`
- **Zone 3 (Right Actions):**
  - Pro button: `pop-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-extrabold text-xs` (`bg-[#d4ff00] text-zinc-950 hover:bg-[#e1ff4d]`, or `bg-emerald-400 text-zinc-950` when `isPro`)
  - `ThemeToggle`: `w-10 h-10 rounded-xl border-2 border-zinc-950 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-950 dark:text-[#d4ff00] shadow-[2px_2px_0px_0px_#09090b] dark:shadow-[2px_2px_0px_0px_#d4ff00]`
  - Mobile menu drawer (`md:hidden`): `border-t-2 border-zinc-950 dark:border-zinc-800 bg-[#FAF9F5] dark:bg-zinc-950 px-4 py-5 animate-slideDown`, 2-col button grid (`Go Pro` + `Restore Pro`).

### 5.3 Hero Section (`src/App.tsx`)
- Container: `max-w-7xl mx-auto px-4 sm:px-6 pt-10 sm:pt-14 pb-10 sm:pb-12 text-center`
- Unboxed Metadata Eyebrow (`<p>`): `text-xs sm:text-sm font-semibold text-zinc-600 dark:text-zinc-400 tracking-tight mb-4` with `text-violet-600 dark:text-[#d4ff00]` middle dots (`·`).
- Headline (`<h1>`):
  - `font-display font-extrabold text-zinc-950 dark:text-white tracking-tight leading-[1.12] text-balance`
  - Fluid size: `style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.85rem)' }}`
  - Copy: `Drop Instant UPI QRs` + tilted Acid Lime sticker `<span className="inline-block bg-[#d4ff00] text-zinc-950 px-3 sm:px-4 py-0.5 sm:py-1 rounded-2xl border-2 border-zinc-950 shadow-[4px_4px_0px_0px_#09090b] -rotate-1 mt-1.5 sm:mt-0 whitespace-nowrap">& Payment Links</span>`
- Subtitle: `mt-5 text-zinc-600 dark:text-zinc-400 text-base sm:text-lg max-w-2xl mx-auto leading-relaxed`
- Utility CTAs (`mt-6 flex flex-wrap items-center justify-center gap-3`):
  - Primary CTA (`Create QR Now`): `pop-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm`
  - Secondary CTA (`Restore Pro (UTR)`): `pop-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 font-bold text-sm` with `text-violet-600 dark:text-[#d4ff00]` icon.

### 5.4 Main Generator Workspace (`lg:grid-cols-12 gap-8 items-start`)

#### Left Column (`lg:col-span-7` — `GeneratorForm.tsx`)
- Card: `bg-white dark:bg-zinc-900 rounded-3xl pop-card p-6 md:p-8`
- Header: `font-display text-xl sm:text-2xl font-extrabold text-zinc-950 dark:text-white tracking-tight` (`Build Your Pay Drop`) + `text-xs text-zinc-500 dark:text-zinc-400` (`Live local rendering · Zero server storage`)
- Tab Switcher track: `flex p-1.5 bg-[#F2F0E8] dark:bg-zinc-950 rounded-2xl border-2 border-zinc-950 dark:border-zinc-800 mb-7 gap-1.5`
  - Active tab: `bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 shadow-[2px_2px_0px_0px_#09090b]`
  - Inactive tab: `text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-white border-2 border-transparent`
- Form Inputs:
  - Labels: `block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2`
  - Input box: `w-full pl-11 pr-4 py-3.5 bg-[#FAF9F5] dark:bg-zinc-950 border-2 rounded-2xl text-zinc-950 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-600 text-sm focus:outline-none focus:ring-4` (`font-mono` for `upiId`, `accountNo`, `ifsc`, `amount`; `tabular-nums` for `amount`)
  - Normal border/focus: `border-zinc-950 dark:border-zinc-700 focus:border-violet-600 dark:focus:border-[#d4ff00] focus:ring-[#d4ff00]/30`
  - Error border/focus: `border-rose-500 focus:ring-rose-500/20`
- Quick-Tap Amount Chips (`₹50`, `₹100`, `₹500`, `₹1000`, `₹2000`):
  - Selected: `bg-[#d4ff00] text-zinc-950 border-zinc-950`
  - Unselected: `bg-[#FAF9F5] dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300 border-zinc-300 dark:border-zinc-700 hover:border-zinc-950 dark:hover:border-[#d4ff00]`

#### Right Column (`lg:col-span-5` — `QRResult.tsx`)
- Sticky wrapper: `lg:sticky lg:top-24 flex flex-col gap-5`
- Live QR Preview Card: `rounded-3xl p-6 md:p-7 pop-card`, gradient per active theme, text `text-zinc-950` when `isLightThemeCard` (`emerald`, `minimal`, `gold-luxe`), else `text-white`.
- White QR Frame: `w-full max-w-[248px] aspect-square bg-white rounded-2xl p-3.5 border-2 border-zinc-950 shadow-[4px_4px_0px_0px_#09090b]`
  - Corner scan brackets (`w-7 h-7 border-4`): TL `border-rose-500 rounded-tl-xl`, TR `border-violet-600 rounded-tr-xl`, BL `border-amber-500 rounded-bl-xl`, BR `border-emerald-500 rounded-br-xl`.
  - Sweeping scan line: `h-[3px] bg-gradient-to-r from-transparent via-[#d4ff00] to-transparent shadow-[0_0_10px_rgba(212,255,0,0.9)] animate-scan`.
  - Empty state icon container: `w-14 h-14 rounded-2xl bg-[#F2F0E8] border-2 border-zinc-950` + `Landmark` icon.
- Theme Picker Container: `bg-white dark:bg-zinc-900 pop-card-sm p-5 rounded-2xl space-y-4`
  - Header label: `Vibe Check: {activeTheme.name}` with `Palette` icon (`text-violet-600 dark:text-[#d4ff00]`)
  - Swatches: `w-9 h-9 rounded-xl border-2 border-zinc-950 dark:border-zinc-700`, selected gets `ring-2 ring-violet-600 dark:ring-[#d4ff00] ring-offset-2 dark:ring-offset-zinc-900 scale-105`. Locked Pro swatches show `w-4 h-4 rounded-md bg-zinc-950/85 text-[#d4ff00]` lock badge.
  - Pro Upsell Row: `rounded-xl bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 hover:bg-[#d4ff00]/25`, Acid Lime icon box + `bg-violet-600 text-white` price tag.
- 3 Primary Action Buttons (`grid-cols-1 sm:grid-cols-3 gap-3`):
  - `Copy Link`: `pop-btn bg-white dark:bg-zinc-900 text-zinc-950 dark:text-white` (when copied: `bg-emerald-400 text-zinc-950`)
  - `Download QR`: `pop-btn bg-[#d4ff00] text-zinc-950`
  - `Share`: `pop-btn bg-violet-600 text-white` (fallback copied: `bg-emerald-400 text-zinc-950`)
  - Disabled state: `bg-zinc-200 dark:bg-zinc-900 border-2 border-zinc-300 dark:border-zinc-800 text-zinc-400 cursor-not-allowed`

### 5.5 Brand Marquee (`Marquee.tsx`)
- Full-width band: `w-full py-7 bg-white dark:bg-zinc-900 border-y-2 border-zinc-950 dark:border-zinc-800 overflow-hidden`
- Label: `Works across every UPI app you already live in` (`text-xs font-extrabold tracking-wide text-zinc-600 dark:text-zinc-400`)
- Edge fade masks: `from-white dark:from-zinc-900 to-transparent`

### 5.6 Asymmetric Gen-Z Bento Grid (`WhyExactPay.tsx`)
- Section header: `Built different · Zero bloat` eyebrow (`text-violet-600 dark:text-[#d4ff00]`), H2 `Why Creators & Squads Pick` + `<span className="bg-[#d4ff00] text-zinc-950 px-2.5 py-0.5 rounded-xl border-2 border-zinc-950 inline-block">Exact Pay</span>`
- `grid-cols-1 md:grid-cols-3 gap-6`:
  - **Card 1 (`md:col-span-2`, `01 / Instant`):** `rounded-3xl bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 shadow-[5px_5px_0px_0px_#09090b]`, icon box `bg-zinc-950 text-[#d4ff00]`.
  - **Card 2 (`02 / Free`):** `rounded-3xl bg-zinc-950 text-white border-2 border-zinc-950 dark:border-zinc-700 shadow-[5px_5px_0px_0px_#7c3aed]`, index text `text-[#d4ff00]`, icon box `bg-violet-600 text-white`.
  - **Card 3 (`03 / Privacy`):** `rounded-3xl bg-white dark:bg-zinc-900 pop-card`, icon box `bg-[#FAF9F5] dark:bg-zinc-800 border-2 border-zinc-950 dark:border-zinc-700 text-zinc-950 dark:text-[#d4ff00]`.
  - **Card 4 (`04 / Direct`):** `rounded-3xl bg-violet-600 text-white border-2 border-zinc-950 shadow-[5px_5px_0px_0px_#09090b] dark:shadow-[5px_5px_0px_0px_#d4ff00]`, index text `text-[#d4ff00]`, icon box `bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950`.
  - **Card 5 (`05 / NPCI`):** Same surface as Card 3 (`bg-white dark:bg-zinc-900 pop-card`).
  - **Card 6 (`md:col-span-3`, `06 / Print & Share`):** `bg-white dark:bg-zinc-900 pop-card`, icon box `bg-[#ff4d6d] border-2 border-zinc-950 text-white shadow-[2px_2px_0px_0px_#09090b]`, right CTA `pop-btn bg-[#d4ff00] text-zinc-950` (`Try the Studio`).

### 5.7 Three-Step How It Works (`HowToGenerate.tsx`)
- Full-bleed section contrast surface: `py-20 px-4 md:px-6 bg-white dark:bg-zinc-900 border-y-2 border-zinc-950 dark:border-zinc-800`
- H2 accent: `<span className="underline decoration-4 decoration-[#d4ff00] underline-offset-4">Instant Pay</span>`
- 3 cards (`grid-cols-1 lg:grid-cols-3 gap-8`): `p-7 rounded-3xl bg-[#FAF9F5] dark:bg-zinc-950 pop-card hover:-translate-y-1`
- Tilted number stickers (`px-3 py-1 rounded-xl border-2 border-zinc-950 font-mono text-sm font-extrabold shadow-[2px_2px_0px_0px_#09090b]`):
  - `01`: `bg-[#d4ff00] text-zinc-950 -rotate-2`
  - `02`: `bg-violet-600 text-white rotate-2`
  - `03`: `bg-[#ff4d6d] text-white -rotate-1`

### 5.8 FAQ Accordion (`FaqAccordion.tsx`)
- Item container: `rounded-2xl bg-white dark:bg-zinc-900 pop-card-sm overflow-hidden`
- Chevron badge: `w-8 h-8 rounded-xl border-2 border-zinc-950 dark:border-zinc-700`, open = `bg-[#d4ff00] text-zinc-950`, closed = `bg-[#FAF9F5] dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300`
- Answer drawer: `border-t-2 border-zinc-950 dark:border-zinc-800 bg-[#FAF9F5] dark:bg-zinc-950/60`

### 5.9 Footer (`Footer.tsx`)
- Container: `bg-zinc-950 text-zinc-400 pt-16 pb-12 px-4 md:px-6 border-t-2 border-zinc-950 dark:border-zinc-800`
- Logo badge: `w-10 h-10 rounded-xl bg-[#d4ff00] border-2 border-[#d4ff00]` + `EXACT <span className="text-[#d4ff00]">PAY</span>`
- Action row:
  - `Unlock Pro`: `bg-[#d4ff00] hover:bg-[#e1ff4d] text-zinc-950 border-2 border-[#d4ff00] rounded-xl font-extrabold text-xs`
  - `Restore Pro (UTR)`: `bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border-2 border-zinc-700 rounded-xl font-bold text-xs`
  - `GitHub`: `w-9 h-9 rounded-xl bg-zinc-900 hover:bg-[#d4ff00] hover:text-zinc-950 border-2 border-zinc-700 text-zinc-300`
- Quick Links heading: `font-display font-extrabold text-sm text-[#d4ff00]`, hover links `hover:text-[#d4ff00]`.

### 5.10 Modals, Secondary Pages & Utility States
- **`UpiPaymentModal.tsx`:**
  - Backdrop: `bg-zinc-950/75 backdrop-blur-sm`
  - Sheet/Modal: `bg-white dark:bg-zinc-900 rounded-t-3xl sm:rounded-3xl pop-card`
  - Tab switcher: `bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 rounded-xl`, active tab `bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 font-extrabold`
  - Inputs: `bg-[#FAF9F5] dark:bg-zinc-950 border-2 border-zinc-950 dark:border-zinc-700 rounded-xl focus:border-violet-600 dark:focus:border-[#d4ff00]`
  - Primary submit/check buttons: `pop-btn bg-[#d4ff00] text-zinc-950 font-extrabold`
- **`PayPage.tsx`, `AboutPage.tsx`, `LegalPage.tsx`:**
  - Full-page backdrop `bg-[#FAF9F5] dark:bg-zinc-950 bg-genz-grid`
  - Sticky header `bg-[#FAF9F5]/95 dark:bg-zinc-950/95 backdrop-blur-md border-b-2 border-zinc-950 dark:border-zinc-800`
  - Content wrapper: `bg-white dark:bg-zinc-900 pop-card rounded-3xl` with `divide-y-2 divide-zinc-200 dark:divide-zinc-800`
  - Segmented nav switcher (`About` / `Privacy Policy` / `Terms of Service`): `bg-white dark:bg-zinc-900 rounded-xl border-2 border-zinc-950 dark:border-zinc-700`, active tab `bg-[#d4ff00] text-zinc-950 border-2 border-zinc-950 font-extrabold`
- **`OfflineIndicator.tsx`:**
  - `fixed bottom-4 left-4 z-[110] rounded-xl bg-[#d4ff00] text-zinc-950 px-3.5 py-2 text-xs font-extrabold border-2 border-zinc-950 shadow-[3px_3px_0px_0px_#09090b]`
- **`ErrorBoundary.tsx` & Maintenance Screen (`App.tsx`):**
  - Centered `max-w-md w-full bg-white dark:bg-zinc-900 pop-card rounded-3xl` on `bg-[#FAF9F5] dark:bg-zinc-950 bg-genz-grid`, with `#d4ff00` primary action button.
- **`AdminDashboard.tsx` (Auth Gate & Top Header):**
  - Auth gate card: `bg-white dark:bg-zinc-900 rounded-3xl pop-card p-7 sm:p-8` on `bg-[#FAF9F5] dark:bg-zinc-950 bg-genz-grid`, `w-14 h-14 rounded-2xl bg-[#d4ff00] border-2 border-zinc-950`, `pop-btn bg-[#d4ff00] text-zinc-950` Google Sign-In button.
  - Admin top header: `sticky top-0 z-40 bg-[#FAF9F5]/95 dark:bg-zinc-950/95 backdrop-blur-md border-b-2 border-zinc-950 dark:border-zinc-800`, `pop-btn` back button, `Exact Pay Admin · Live Control` display title.

---

## 6. Strict Design Guardrails (Checklist for Zero Drift)

- **DO NOT** revert to soft emerald gradients (`emerald-600`, `slate-50`, `slate-950`) or blurry colored glows (`shadow-emerald-500/20`) on the landing page, generator, modals, or secondary pages.
- **DO NOT** use rounded-full pill badges for eyebrow metadata or hero subtitles.
- **DO** ensure every button, active tab, and card uses `border-2` (`#09090b` light / `zinc-700` or `zinc-800` dark) and crisp hard offset shadows (`.pop-card`, `.pop-card-sm`, `.pop-btn`).
- **DO** verify light/dark text contrast on all QR card previews (`isLightThemeCard` is strictly `emerald`, `minimal`, `gold-luxe` -> `text-zinc-950`; all other themes -> `text-white`).
- **DO** preserve `whitespace-nowrap shrink-0` on nav links, header buttons, and inline CTA pills so labels never wrap awkwardly on desktop or mobile.
