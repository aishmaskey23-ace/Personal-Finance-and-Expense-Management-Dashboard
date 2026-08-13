# Finance Dashboard

A personal finance and expense management dashboard built with vanilla HTML, CSS, and JavaScript. Track income and expenses, visualize spending by category, and convert between currencies using a live exchange-rate API — all with zero frameworks or build tools.

**Live demo:** https://personal-finance-and-expense-manage.vercel.app/

![Finance Dashboard screenshot](./screenshot.png)
![alt text](<Screenshot 2026-08-13 123655.png>)
![alt text](<Screenshot 2026-08-13 145426-1.png>)
![alt text](<Screenshot 2026-08-13 145436.png>)

## Features

### Dashboard
- Total income, total expenses, current balance, and this-month spending at a glance
- Spending-by-category breakdown with an interactive Chart.js pie chart
- Recent transactions list

### Transaction Management
- Add, edit, and delete income/expense entries
- Search transactions by title
- Filter by type and category
- Sort by date or amount (ascending/descending)

### Data Persistence
- All data is saved to `localStorage` — nothing is lost on refresh
- Theme preference (dark/light) also persists across sessions

### Currency Converter
- Live exchange rates via [exchangerate-api.com](https://www.exchangerate-api.com/)
- Built with `fetch()`, `async/await`, and `try/catch`
- Loading state while the request is in flight
- Graceful error handling if the API call fails or a rate is unavailable

### UI/UX
- Fully responsive layout (desktop, tablet, mobile)
- Dark/light mode toggle
- Modal-based add/edit form with validation and inline error messages
- Empty states for no transactions / no category data
- Smooth CSS transitions and hover states throughout
- Custom design system: `Fraunces` + `Inter` + `IBM Plex Mono` typography, with tabular-figure alignment on all monetary values

## Tech Stack

- **HTML5** — semantic structure
- **CSS3** — custom properties (CSS variables) for theming, Grid/Flexbox layout, responsive breakpoints
- **JavaScript (ES6+)** — DOM manipulation, array methods (`filter`, `reduce`, `sort`), event delegation, `localStorage` API
- **[Chart.js](https://www.chartjs.org/)** — category spending visualization
- **[ExchangeRate-API](https://www.exchangerate-api.com/)** — live currency conversion

## Running Locally

No build step required — this is a static site.

```bash
git clone https://github.com/<your-username>/personal-finance-and-expense-management-dashboard.git
cd personal-finance-and-expense-management-dashboard
```

Then just open `index.html` in your browser, or serve it locally:

```bash
# using VS Code Live Server extension, or:
npx serve .
```

## Project Structure

```
finance-dashboard/
├── index.html      # Page structure and content
├── style.css       # Design system, layout, responsive rules, animations
├── script.js       # State, rendering, CRUD logic, API integration
└── README.md
```

## What I Learned

Building this project helped me get hands-on with:
- Managing application state in vanilla JS without a framework, using a single source-of-truth array pattern
- Handling asynchronous API calls properly — loading states, error boundaries, and `try/catch` around `fetch()`
- Event delegation for dynamically rendered elements (edit/delete buttons that don't exist on page load)
- Designing a cohesive visual identity with CSS custom properties instead of hardcoded values, making dark mode a single class toggle

## Future Improvements

- Budget limits per category with progress indicators
- Export transactions to CSV
- Recurring transactions

## Author

**Ace** — Final-year Computer Systems Engineering student, University of Sunderland

