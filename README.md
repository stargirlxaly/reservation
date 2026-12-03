# Restaurant Reservation Manager

Open this folder in VS Code. Open index.html in Chrome or Edge, or use a local server (python -m http.server 8000, then http://localhost:8000). Staff name: any name; demo PIN: 1234.

## Files
- index.html: page structure and forms
- style.css: visual layout and responsive styles
- script.js: booking logic, table allocation, local storage and exports

## Configuration
The tables, bar and chains arrays in script.js define the floor plan and permitted adjacent table combinations. Each indoor table is assumed to seat two; five bar seats are assumed. Default duration is 100 minutes. Verify physical table combinations before use.

## Limitations
This is a local browser prototype, not a secure multi-user website. The PIN is a screen lock only. Customer data is stored in browser localStorage, not a shared database. Export backups regularly. Do not deploy publicly with real customer data without server-side authentication, access controls and a database. Browser storage may differ by origin. No automatic synchronization.
