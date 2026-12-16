/* Static demo content. Personas, accounts and offers match the Sample Bank mobile app (BankSession.swift and in-app messages). */
window.SB = window.SB || {};

SB.PERSONAS = [
  { id: "CUST-1001203", first: "Alex", full: "Alex Morgan", email: "alex.morgan@samplebank-demo.com", phone: "+447700900203",
    segment: "Gold", story: "Business owner, large transfers", account: "4410 2231 8890", balance: 148750, initials: "AM" },
  { id: "CUST-1001455", first: "Sarah", full: "Sarah Chen", email: "sarah.chen@samplebank-demo.com", phone: "+447700900455",
    segment: "Standard", interest: "mortgage", story: "Looking at a mortgage and a credit card", account: "4410 2232 1145", balance: 12420.50, initials: "SC" },
  { id: "CUST-1001690", first: "Ben", full: "Ben Carter", email: "ben.carter@samplebank-demo.com", phone: "+447700900690",
    segment: "Standard", story: "Pays every day with QR and wallets", account: "4410 2233 6690", balance: 2215.30, initials: "BC" }
];

// Offline equivalents of Meiro's Sample Bank · Demo preferences.
SB.DEMO_PREFERENCES = {
  "CUST-1001203": { cafe_visits_30d: 6, card_payments_30d: 14, savings_apy_pct: 0.5 },
  "CUST-1001455": { cafe_visits_30d: 3, card_payments_30d: 19, savings_apy_pct: 0.75 },
  "CUST-1001690": { cafe_visits_30d: 11, card_payments_30d: 8, savings_apy_pct: 0.5 }
};
SB.DEPOSIT_APY = 4.5;

/* Seed transactions, in hours before "now" (same as the mobile app). */
SB.SEED_TX = {
  "Alex": [
    { title: "Instant transfer", sub: "Maple Trading Ltd · Northwind Bank", amount: -9800, hours: 20, icon: "transfer" },
    { title: "Incoming payment", sub: "Oakline Supplies", amount: 32000, hours: 30, icon: "down" },
    { title: "Electricity", sub: "Account 5320 1188", amount: -184, hours: 52, icon: "bolt" }
  ],
  "Sarah": [
    { title: "Salary", sub: "Brightline Digital Ltd", amount: 4850, hours: 26, icon: "down" },
    { title: "QuickPay top-up", sub: "Wallet ••4455", amount: -150, hours: 40, icon: "wallet" },
    { title: "Health insurance", sub: "October premium", amount: -180, hours: 70, icon: "shield" }
  ],
  "Ben": [
    { title: "QR · Corner Coffee", sub: "High Street", amount: -4.80, hours: 3, icon: "qr" },
    { title: "QR · FreshMart", sub: "Market Square", amount: -36.40, hours: 22, icon: "qr" },
    { title: "WalletOne top-up", sub: "Wallet ••6690", amount: -50, hours: 48, icon: "wallet" }
  ]
};

/* In-app offers, same wording as the mobile app's in-app messages. */
SB.OFFERS = [
  { id: "card", tag: "Credit card", title: "No annual fee. Ever.", benefit: "10% cashback on your first purchase. Decision in 5 minutes.", cta: "Apply now", href: "#" },
  { id: "mortgage", tag: "Home loans", title: "Your mortgage is pre-approved", benefit: "No origination fee and 4.25% fixed for 3 years on loans above $300,000.", cta: "Talk to a relationship manager", href: "#" },
  { id: "deposit", tag: "Savings", title: "4.50% APY term deposit", benefit: "Open from $500, right in the app. Your deposit is insured.", cta: "Open deposit", href: "#" },
  { id: "qr", tag: "QR Pay", title: "20% cashback at selected stores", benefit: "On QR payments up to $5 per day.", cta: "See stores", href: "#" },
  { id: "priority", tag: "Priority Banking", title: "You qualify for Priority", benefit: "Free transfers and your own relationship manager.", cta: "Learn more", href: "#" }
];

/* Public product list for the presentation site. */
SB.PRODUCTS = [
  { tag: "Accounts", title: "Everyday current account", text: "Balances, bills and transfers in one place. Free transfers on Priority Banking.", rate: "Instant transfers from $1", href: "products.html#accounts" },
  { tag: "Cards", title: "Credit card with no annual fee", text: "Cashback on your first purchase and a decision in five minutes.", rate: "10% cashback", href: "products.html#cards" },
  { tag: "Home loans", title: "Mortgages with a clear path", text: "See your monthly figure in the app, then continue where you left off.", rate: "4.25% fixed for 3 years", href: "products.html#home" },
  { tag: "Savings", title: "Term deposits", text: "Open a term deposit from $500, right in the app. Deposit insured.", rate: "4.50% APY", href: "products.html#savings" },
  { tag: "Payments", title: "QR Pay and wallets", text: "Pay at the till with your phone and earn cashback at selected stores.", rate: "20% cashback", href: "products.html#payments" },
  { tag: "Help", title: "Maria, your assistant", text: "Ask Maria about your balance, a transfer or a product, any time of day.", rate: "Always on", href: "products.html#maria" }
];

/* Icons: simple 24px outline paths. */
SB.ICON = {
  transfer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h12l-3-3M17 17H5l3 3"/></svg>',
  bills: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
  card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19"/></svg>',
  home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/></svg>',
  percent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 5L5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg>',
  qr: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h5v5H4zM15 4h5v5h-5zM4 15h5v5H4z"/><path d="M15 15h2v2h-2zM19 19h1v1h-1zM15 19h2M19 15v2"/></svg>',
  tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.2"/></svg>',
  person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4.5-6 8-6s7 2 8 6"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>',
  wallet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="14" rx="2.5"/><path d="M3 10h18M16 15h2"/></svg>',
  shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/></svg>',
  down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 7L7 17M7 9v8h8"/></svg>',
  sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  logo: '<svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg"><path fill="#00b693" d="M1 17 10 3h25l-9 14z"/><path fill="#00685f" d="M1 33 10 19h25l-9 14z"/></svg>'
};

SB.fmt = function (value) {
  const abs = Math.abs(value);
  const digits = Number.isInteger(value) ? 0 : 2;
  const s = abs.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return (value < 0 ? "-$" : "$") + s;
};
SB.fmtAbs = function (value) { return SB.fmt(Math.abs(value)).replace("-", ""); };

/* Payment lists, matching the mobile app (PaymentViews.swift). */
SB.BANKS = ["Sample Bank", "Northwind Bank", "Oakline Bank", "Maple Savings"];
SB.BILLERS = [
  { name: "Electricity", icon: "bolt", amount: 184, due: "5 Jan" },
  { name: "Gas", icon: "bills", amount: 62, due: "9 Jan" },
  { name: "Health insurance", icon: "shield", amount: 180, due: "12 Jan" },
  { name: "Mobile phone", icon: "card", amount: 40, due: "15 Jan" },
  { name: "Water", icon: "bills", amount: 45, due: "18 Jan" },
  { name: "Internet & TV", icon: "wallet", amount: 70, due: "20 Jan" }
];
SB.PAYEES = [
  { name: "Maple Trading Ltd", bank: "Northwind Bank" },
  { name: "Oakline Supplies", bank: "Oakline Bank" },
  { name: "Sarah Chen", bank: "Sample Bank" }
];
SB.MERCHANTS = [
  { name: "Corner Coffee", place: "High Street" },
  { name: "FreshMart", place: "Market Square" },
  { name: "City Deli", place: "Station Road" },
  { name: "Book Nook", place: "Old Town" }
];

/* Product names for product_viewed and product_application_started (the same values as the mobile app). */
SB.PRODUCT_MAP = {
  card: { product: "credit_card", name: "Sample Bank Platinum" },
  mortgage: { product: "mortgage", name: "Home Loan" },
  deposit: { product: "term_deposit", name: "Online Term Deposit" },
  priority: { product: "priority_banking", name: "Priority Banking" },
  qr: { product: "qr_pay", name: "QR Pay" }
};
