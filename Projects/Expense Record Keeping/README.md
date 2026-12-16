# Income & Expense Tracker (Version 1)

> **Version 1** is built with HTML, CSS and JavaScript. **Version 2** is planned as a rebuild with the MERN stack to remove the current limitations.

A web app for recording daily income and expenses, setting monthly limits per category and comparing spending with income. Amounts are in Nepali rupees (NPR).

## Features
- Add, edit and delete income and expense entries
- Dashboard: totals, savings rate, category chart, 6-month chart, limit usage
- Alerts from 80% of a category limit
- Reports: all expenses, totals by category (highest first), by date, over limit, income, and search
- Add, rename and delete categories
- Monthly repeating entries (rent, salary)
- CSV download and import
- Bikram Sambat dates shown beside English dates
- Phone layout for one-handed use, light and dark themes

## Files
| File | Purpose |
| --- | --- |
| `index.html` | Page structure |
| `styles.css` | Design and layout |
| `app.js` | Application logic |

## Run it
Open `index.html` in a browser, or serve the folder:

    python3 -m http.server 8000

Then visit http://localhost:8000. An internet connection is needed for the [nepali-date-converter](https://www.npmjs.com/package/nepali-date-converter) library (loaded from jsDelivr).

**Important:** saving uses the database that Claude's published pages provide (`window.claude`). When run anywhere else, data is **not saved** and the CSV download button is hidden.

## How it works
1. `app.js` asks for the database and the signed-in user's ID.
2. Records are stored privately under `data/users/<id>/`.
3. A live listener loads them, and the page redraws totals, reports and charts.

| Document | Contents |
| --- | --- |
| one per entry | `type`, `date`, `amount`, `desc`, `cat`, `pay` |
| `settings` | `cats`: name and monthly limit |
| `recurring` | `rules`: repeating entries and the last month added |

Repeating entries are created when the app is opened on or after their due day.

## Limitations
- Limits and monthly totals follow English (AD) months.
- CSV does not include category limits or repeating rules.
- Testing on real devices is still in progress.

## Version 2 plan (MERN stack)
| Layer | Technology | Role |
| --- | --- | --- |
| Database | MongoDB | users, entries, categories, recurring rules |
| Server | Express and Node.js | REST API, login, reports |
| Frontend | React | screens and dashboard |

| Version 1 limitation | Version 2 goal |
| --- | --- |
| Saves only on Claude's page | Own MongoDB database and user login |
| Limits follow English months only | Option for Nepali (BS) months |
| CSV omits limits and repeating rules | Full backup and restore |
| Repeating entries need the app to be opened | Scheduled job on the server |
| No installable app | Installable web app, or Android app later |
