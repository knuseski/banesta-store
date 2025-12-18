# Tailwind CSS v4 + PrimeReact Configuration Guide

This guide shows how to set up Tailwind CSS v4 with PrimeReact in a React + Vite + TypeScript project, based on the configuration from nca-3dss-admin-ui.

## Table of Contents
- [Prerequisites](#prerequisites)
- [Step 1: Install Dependencies](#step-1-install-dependencies)
- [Step 2: Configure Vite](#step-2-configure-vite)
- [Step 3: Create Global Styles](#step-3-create-global-styles)
- [Step 4: Import Styles in Main Entry](#step-4-import-styles-in-main-entry)
- [Step 5: Optional - Custom Theme](#step-5-optional---custom-theme)
- [Step 6: Test Setup (for Vitest)](#step-6-test-setup-for-vitest)
- [Usage Examples](#usage-examples)

---

## Prerequisites

- Node.js 18+ installed
- A React + Vite + TypeScript project initialized
- Basic understanding of React and CSS

---

## Step 1: Install Dependencies

### Production Dependencies

```bash
npm install --save \
  @tailwindcss/vite@^4.1.14 \
  primereact@^10.9.7 \
  primeflex@^4.0.0 \
  primeicons@^7.0.0
```

### Dev Dependencies

```bash
npm install --save-dev \
  tailwindcss@^4.1.14 \
  postcss@^8.5.6 \
  autoprefixer@^10.4.21
```

### Dependency Breakdown:
- **@tailwindcss/vite** - Vite plugin for Tailwind CSS v4 (optimized for Vite)
- **tailwindcss** - Core Tailwind CSS framework
- **primereact** - PrimeReact component library
- **primeflex** - Utility classes for PrimeReact (optional but recommended)
- **primeicons** - Icon library for PrimeReact
- **postcss** - CSS transformation tool
- **autoprefixer** - PostCSS plugin for vendor prefixes

---

## Step 2: Configure Vite

Update your `vite.config.ts` to include the Tailwind CSS plugin:

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'url';

export default defineConfig({
  base: '/',
  publicDir: './public',
  plugins: [
    react(),
    tailwindcss(),  // Add Tailwind CSS plugin
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 3000,
  },
  preview: {
    port: 3000,
  },
});
```

**Key Points:**
- Import `tailwindcss` from `@tailwindcss/vite`
- Add `tailwindcss()` to the plugins array
- Optional: Configure path aliases for cleaner imports

---

## Step 3: Create Global Styles

Create a `styles/index.css` file in your project root (or `src/styles/index.css`):

```css
/* global.css (Tailwind v4, no tailwind.config.js needed) */

/* 1) Scan paths - tells Tailwind where to look for class names */
@source "./index.html" "./src/**/*.{ts,tsx,js,jsx}";

/* 2) Layer order: base -> primereact -> utilities */
@layer base, primereact, utilities;

/* 3) Prime icons */
@import 'primeicons/primeicons.css';

/* 4) PrimeReact theme in its own layer (styled mode) */
@import 'primereact/resources/themes/lara-light-cyan/theme.css' layer(primereact);

/* 5) Tailwind v4 core */
@import 'tailwindcss';

/* 6) Optional: Define custom colors in @theme block */
@theme {
  /* Custom primary colors */
  --color-primary-50: #f6f5ff;
  --color-primary-100: #d5d4ff;
  --color-primary-200: #9993ff;
  --color-primary-300: #695cff;
  --color-primary-400: #3b33ff;
  --color-primary-500: #140aff;
  --color-primary-600: #0900dd;
  --color-primary-700: #0700b1;
  --color-primary-800: #050085;
  --color-primary-900: #040066;
  --color-primary-950: #020035;

  /* Custom neutral colors */
  --color-neutral-50: #f7f8f9;
  --color-neutral-100: #e8e8e8;
  --color-neutral-200: #d1d1d1;
  --color-neutral-300: #b9b9b9;
  --color-neutral-400: #a2a2a2;
  --color-neutral-500: #8b8b8b;
  --color-neutral-600: #747474;
  --color-neutral-700: #5d5d5d;
  --color-neutral-800: #464646;
  --color-neutral-900: #2e2e2e;
  --color-neutral-950: #171717;
}
```

**Important Notes:**

### `@source` Directive
Tells Tailwind CSS where to scan for class names. This replaces the old `content` config in `tailwind.config.js`.

### `@layer` Directive
Defines the CSS cascade order:
1. **base** - Tailwind base styles
2. **primereact** - PrimeReact component styles
3. **utilities** - Tailwind utility classes

This ensures PrimeReact styles don't conflict with Tailwind utilities.

### `@theme` Block
Tailwind v4's new way to define custom design tokens (replaces `theme.extend` in config files). You can define:
- Custom colors (e.g., `--color-primary-500`)
- Custom spacing, fonts, etc.

These are automatically available as Tailwind classes:
```tsx
<div className="bg-primary-500 text-neutral-100">Hello</div>
```

### PrimeReact Theme Options
Replace `lara-light-cyan/theme.css` with your preferred theme:
- `lara-light-blue`
- `lara-light-indigo`
- `lara-dark-cyan`
- `material-light`
- `bootstrap4-light-blue`
- Or use a custom theme package like `nca-primereact-themes`

---

## Step 4: Import Styles in Main Entry

Update your `src/main.tsx` to import the global styles:

```typescript
import { createRoot } from 'react-dom/client';
import './styles/index.css'; // Or '@/../styles/index.css' with path alias
import App from './App.tsx';

createRoot(document.getElementById('root')!).render(<App />);
```

**Path Options:**
- If `styles/` is in project root: `'@/../styles/index.css'` (requires alias)
- If `styles/` is in `src/`: `'./styles/index.css'`

---

## Step 5: Optional - Custom Theme

If you want to use a custom PrimeReact theme (like `nca-primereact-themes`):

### Option A: Use a Custom Theme Package

```bash
# If you have access to the custom theme package
npm install nca-primereact-themes@^10.6.4-6-SNAPSHOT
```

Update `styles/index.css`:
```css
/* Replace step 4 with: */
@import 'nca-primereact-themes/dist/themes/gnd-light/theme.css' layer(primereact);
```

### Option B: Create Your Own Theme

1. Use PrimeReact Theme Designer: https://designer.primereact.org/
2. Export the theme CSS
3. Place it in `src/themes/custom-theme.css`
4. Import it in your global styles:

```css
@import './themes/custom-theme.css' layer(primereact);
```

---

## Step 6: Test Setup (for Vitest)

If using Vitest for testing, create `src/test/setupTests.ts`:

```typescript
import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import 'primereact/resources/themes/lara-light-cyan/theme.css';
import 'primereact/resources/primereact.min.css';
import 'primeicons/primeicons.css';
import '@testing-library/jest-dom/vitest';

// Cleanup after each test
afterEach(() => {
  cleanup();
});
```

Update `vitest.config.ts`:

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';
import { fileURLToPath } from 'url';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test/setupTests.ts',
    css: true, // Enable CSS processing in tests
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
```

---

## Usage Examples

### Example 1: Using Tailwind + PrimeReact Components

```tsx
import { Button } from 'primereact/button';
import { Card } from 'primereact/card';

export default function MyComponent() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-neutral-50">
      <Card className="shadow-lg p-6 max-w-md">
        <h1 className="text-2xl font-bold text-primary-700 mb-4">
          Welcome to Tailwind + PrimeReact
        </h1>
        <p className="text-neutral-600 mb-6">
          This combines Tailwind utility classes with PrimeReact components.
        </p>
        <Button
          label="Click Me"
          icon="pi pi-check"
          className="w-full"
        />
      </Card>
    </div>
  );
}
```

### Example 2: Custom Styled PrimeReact Component

```tsx
import { DataTable } from 'primereact/datatable';
import { Column } from 'primereact/column';

export default function MyTable() {
  const data = [
    { id: 1, name: 'Product 1', price: '$100' },
    { id: 2, name: 'Product 2', price: '$200' },
  ];

  return (
    <div className="p-6 bg-white rounded-lg shadow-md">
      <h2 className="text-xl font-semibold mb-4 text-primary-600">
        Products
      </h2>
      <DataTable
        value={data}
        className="border border-neutral-200"
        stripedRows
      >
        <Column field="id" header="ID" />
        <Column field="name" header="Name" />
        <Column field="price" header="Price" />
      </DataTable>
    </div>
  );
}
```

### Example 3: Using PrimeFlex Utilities

```tsx
import { InputText } from 'primereact/inputtext';
import { Button } from 'primereact/button';

export default function LoginForm() {
  return (
    <div className="flex align-items-center justify-content-center min-h-screen">
      <div className="surface-card p-4 shadow-2 border-round w-full lg:w-6">
        <div className="text-center mb-5">
          <div className="text-900 text-3xl font-medium mb-3">Welcome Back</div>
        </div>

        <div className="flex flex-column gap-3">
          <InputText
            type="email"
            placeholder="Email"
            className="w-full"
          />
          <InputText
            type="password"
            placeholder="Password"
            className="w-full"
          />
          <Button
            label="Sign In"
            className="w-full"
          />
        </div>
      </div>
    </div>
  );
}
```

---

## Key Differences from Tailwind v3

### No `tailwind.config.js` Required
Tailwind v4 uses inline configuration in CSS via `@source`, `@layer`, and `@theme` directives.

### `@theme` Block Instead of `theme.extend`
**Old (v3):**
```javascript
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      colors: {
        primary: '#140aff',
      },
    },
  },
};
```

**New (v4):**
```css
@theme {
  --color-primary: #140aff;
}
```

### Vite Plugin
Use `@tailwindcss/vite` instead of PostCSS configuration for optimal performance.

---

## Troubleshooting

### Issue: Tailwind classes not working
**Solution:** Verify `@source` paths match your project structure.

### Issue: PrimeReact styles overriding Tailwind
**Solution:** Ensure layer order is `@layer base, primereact, utilities;`

### Issue: Icons not showing
**Solution:** Confirm `primeicons/primeicons.css` is imported in global styles.

### Issue: Custom colors not available
**Solution:** Check `@theme` block syntax and use double dash prefix `--color-*`

---

## Additional Resources

- [Tailwind CSS v4 Documentation](https://tailwindcss.com/docs)
- [PrimeReact Documentation](https://primereact.org/)
- [PrimeFlex Utility Classes](https://primeflex.org/)
- [PrimeReact Theme Designer](https://designer.primereact.org/)
- [Vite Configuration](https://vitejs.dev/config/)

---

## Summary Checklist

- [ ] Install Tailwind CSS v4 dependencies
- [ ] Install PrimeReact, PrimeFlex, and PrimeIcons
- [ ] Add `@tailwindcss/vite` plugin to `vite.config.ts`
- [ ] Create `styles/index.css` with `@source`, `@layer`, and theme imports
- [ ] Import global styles in `src/main.tsx`
- [ ] (Optional) Configure custom theme
- [ ] (Optional) Set up test environment with Vitest
- [ ] Start using Tailwind utilities with PrimeReact components

---

**Configuration based on:** nca-3dss-admin-ui project
**Tailwind Version:** 4.1.14
**PrimeReact Version:** 10.9.7
**Last Updated:** 2025-12-18