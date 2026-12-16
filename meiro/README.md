# Dashboard banners

These HTML fragments mirror the four Meiro Engage creatives for the Web SDK source. They sit outside the Netlify publish folder. Edit the corresponding creative in Engage to change what the SDK serves, then sync the fragment here.

All four use the inline anchor `bank-message` on `/app/home.html`, with up to five impressions per banner per session. Every lower row excludes the audiences above it.

| Priority | Creative | Realtime audience | Demo action |
| --- | --- | --- | --- |
| 1000 | care | Detractors | Submit a rating of 1–3 in the mobile app. Open Maria from the dashboard to see Customer Care. |
| 900 | mortgage | Mortgage Simulation Abandoners | Save a simulation and return home. Starting an application suppresses the reminder for the 30-day audience window. |
| 800 | member | Web · Gold customers (app and web) | Sign in as Alex and open Priority benefits. |
| 700 | upgrade | Priority Banking Candidates | A non-Gold profile with more than $50,000 of transfers in 30 days can request a callback. |

Use the same fictional customer on both devices. Allow profile processing before reloading the dashboard. A profile outside these audiences gets no banner. The SDK handles impression and click events. The site handles handoff, mortgage application and callback events. The care creative suppresses promotions and the pager. The home page fills the greeting and first name in each SDK iframe. Keep the data attributes and lead-actions container when editing the four HTML fragments. The shared editorial.css file is hosted on the demo site.

The realtime Sample Bank · Demo preferences attribute supplies fictional 30-day café visits, card payments and savings APY for the three demo IDs. Local defaults in data.js mirror these when the profile is unavailable. The extra interest estimate is the current balance times the difference between the 12-month deposit APY and the demo savings APY. Hiding the balance also hides the estimate.
