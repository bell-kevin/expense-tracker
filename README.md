<a name="readme-top"></a>

# Expense Tracker

Open it here: <https://bell-kevin.github.io/expense-tracker/>

Write down what you spend, and see what it comes to. Three things per expense: how much, what for, and which day.

It runs in the browser on any phone, tablet or computer. There's nothing to install, no account, no ads and no tracking, and it's free and open source.

<p>
  <img src="screenshots/recent.png" width="24%" alt="The last 7 days: a large total, an Add button, and the expenses of each day printed like a receipt">
  <img src="screenshots/add.png" width="24%" alt="Adding an expense: an amount, what it was for, and the day">
  <img src="screenshots/all.png" width="24%" alt="All expenses in dark mode, month by month, each month with its own total">
  <img src="screenshots/backup.png" width="24%" alt="Saving a backup, and bringing one back">
</p>

The expenses in the pictures are made up.

## What it does

- **Two totals:** the last 7 days, day by day, and everything so far, month by month.
- **Quick to add:** the amount comes first with the number keys open, and the day is today unless you change it.
- **Easy to fix:** tap an expense to change or delete it. A delete can be undone.
- **Backup:** one file with every expense. It's a plain table that opens in any spreadsheet, and the site reads it back.
- **Light and dark:** it follows your phone.
- **No signal needed:** after the first visit it also opens offline, and your browser can add it to your home screen.

Amounts are in US dollars.

## Where the expenses are

In your browser, on your device, and nowhere else. Nothing you type is sent to anyone: the site has no server and no database, and the page isn't allowed to talk to any address but its own.

That also means nobody can get them back for you. **Clearing the browser's data erases them**, so save a backup now and then. The same file moves them to another phone or computer. Opening it twice doesn't add anything twice.

## Running it yourself

You need Node.js 22.18 or newer.

```bash
npm ci          # install exactly what package-lock.json lists
npm run dev     # start a local server with live reload
npm test        # run the tests of the amounts, the days and the backup
npm run build   # type check, then build the site into dist/
```

After a build, `npm run test:browser` uses the site in the engines of Chrome, Safari and Firefox, at phone and desktop sizes and with letters up to twice as large. It needs `npx playwright install` once. Every pull request does the same. Every push to `main` runs the tests and publishes the site to GitHub Pages. A fork publishes to its own address once its Pages source is set to GitHub Actions.

### How the code is laid out

- `src/core`: the rules, with no browser code. Money is counted in whole cents, days are plain dates with no time zone, and `backup.ts` writes and reads the table.
- `src/store`: the list, kept in the browser's local storage.
- `src/screens` and `src/ui`: one file per screen, and the parts they share.
- `src/sw.js`: the offline copy. The build fills in its file list.
- `tests` and `browser-tests`: the rules with Node's own test runner, and the site in real browsers.

Built with React, TypeScript and Vite. The typeface is [Atkinson Hyperlegible](src/fonts/LICENSE.txt), made by the Braille Institute to be easy to read.

This repository was called expenseTrackerApp and held a React Native phone app that followed [Academind's course](https://github.com/academind/react-native-practical-guide-code). It's still in the history, before version 2.0.

## Contributing

Bug reports and pull requests are welcome. Please run `npm run lint`, `npm test` and `npm run build` before you open a pull request.

## License

[AGPL-3.0](LICENSE). You can use, change and share it, and a changed version that you offer to others has to stay open too.


== We're Using GitHub Under Protest ==

This project is currently hosted on GitHub.  This is not ideal; GitHub is a
proprietary, trade-secret system that is not Free and Open Source Software
(FOSS).  We are deeply concerned about using a proprietary system like GitHub
to develop our FOSS project. I have a [website](https://bell-kevin.github.io/) where the
project contributors are actively discussing how we can move away from GitHub
in the long term.  We urge you to read about the [Give up GitHub](https://GiveUpGitHub.org) campaign 
from [the Software Freedom Conservancy](https://sfconservancy.org) to understand some of the reasons why GitHub is not 
a good place to host FOSS projects.

If you are a contributor who personally has already quit using GitHub, please
email me at **bellKevin@pm.me** for how to send us contributions without
using GitHub directly.

Any use of this project's code by GitHub Copilot, past or present, is done
without our permission.  We do not consent to GitHub's use of this project's
code in Copilot.

![Logo of the GiveUpGitHub campaign](https://sfconservancy.org/img/GiveUpGitHub.png)

<p align="right">(<a href="#readme-top">back to top</a>)</p>
