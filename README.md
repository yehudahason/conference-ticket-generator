# Frontend Mentor – Conference ticket generator

This is a solution to the [Conference ticket generator challenge on Frontend Mentor](https://www.frontendmentor.io/challenges/conference-ticket-generator-oq5gFIU12w).

## Overview

### The challenge

Users should be able to:

- Enter their name, email address and GitHub username.
- Upload a JPG or PNG avatar up to 500 KB using drag and drop or a native file input.
- Change or remove their uploaded image.
- Receive validation feedback for missing or invalid fields and unsupported, oversized or corrupt images.
- Navigate the complete application using a keyboard and screen reader.
- Generate a personalized conference ticket and create another one without reloading the page.
- View an appropriate layout on desktop, tablet and mobile devices.

### Screenshot

![Conference ticket generator screenshot](./screenshot.png)

### Links

- [Live site](https://yehudahason.github.io/conference-ticket-generator/)
- [Frontend Mentor challenge](https://www.frontendmentor.io/challenges/conference-ticket-generator-oq5gFIU12w)
- [GitHub repository](https://github.com/yehudahason/conference-ticket-generator)

## My process

### Built with

- React 19
- TypeScript
- Vite
- Tailwind CSS 4 and custom CSS
- Mobile-first responsive design
- Vitest, React Testing Library and JSDOM
- Playwright and axe-core

### Implementation highlights

- Reusable components and a separate ticket model with strict TypeScript checking.
- A single native file input supporting keyboard interaction and drag-and-drop uploads.
- Image decoding validation and protection against stale asynchronous uploads.
- Accessible form labels, field error descriptions, live alerts and upload status announcements.
- Automatic focus management, visible focus indicators, forced-colors support and reduced-motion styles.

This is a frontend-only demo. Registration details and the avatar stay in the browser's memory. Ticket numbers are generated locally and are not guaranteed to be unique. No emails are sent.

## Getting started

Use Node.js 24 or newer.

```bash
npm ci
npm run dev
```

### Testing

```bash
npm test
npm run lint
npm run build
```

To run the browser and automated accessibility tests:

```bash
npx playwright install chromium
npm run test:browser
```

The project includes 13 unit and DOM tests and 9 browser tests covering validation, image uploads, keyboard navigation, focus management, responsive layouts, forced colors and automated WCAG A/AA checks.

Automated accessibility checks complement, but do not replace, manual screen-reader testing.

### Project structure

```text
src/
  components/       Reusable user interface components
  features/ticket/  Registration model, validation and avatar handling
  styles/           Layout, form and ticket styles
  App.tsx           Registration and ticket stages
tests/
  unit/             Validation and ticket number tests
  dom/              Component and accessibility tests
  browser/          Playwright and axe-core tests
public/images/      Design assets
```

## Author

Coded by [Yehuda Hason](https://github.com/yehudahason).

- [Frontend Mentor](https://www.frontendmentor.io/profile/yehudahason)
- [GitHub](https://github.com/yehudahason)
