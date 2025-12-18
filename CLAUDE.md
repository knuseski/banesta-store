# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a React application built with TypeScript and Vite. The project uses:
- **React 19.2.0** with TypeScript for the UI framework
- **Vite 7.2.4** as the build tool and dev server
- **Tailwind CSS v4** for utility-first styling
- **PrimeReact** for UI components
- **PrimeFlex** for additional utility classes
- **ESLint** for code linting
- **@vitejs/plugin-react** (using Babel for Fast Refresh)

## Development Commands

```bash
# Start development server with HMR
npm run dev

# Build for production (runs TypeScript compiler then Vite build)
npm run build

# Lint all files
npm run lint

# Preview production build
npm run preview
```

## Project Structure

```
src/
├── main.tsx         # Application entry point, renders App in StrictMode
├── App.tsx          # Root component
├── App.css          # App component styles
├── index.css        # Global styles
└── assets/          # Static assets (images, SVGs)
```

## Architecture

- **Entry Point**: `src/main.tsx` creates the React root and renders the `App` component wrapped in `StrictMode`
- **Build Process**: TypeScript compilation (`tsc -b`) runs before Vite build to ensure type safety
- **TypeScript Configuration**: Uses project references with separate configs for app (`tsconfig.app.json`) and Node/Vite tools (`tsconfig.node.json`)
- **HMR**: Vite provides Hot Module Replacement out of the box for fast development iteration

## TypeScript

The project uses TypeScript 5.9.3 with a project references setup:
- `tsconfig.json` - Root configuration with references
- `tsconfig.app.json` - Application code configuration
- `tsconfig.node.json` - Build tools configuration

Type checking is enforced during the build process via `tsc -b`.

## Styling - Tailwind CSS v4 + PrimeReact

The project uses **Tailwind CSS v4** with **PrimeReact** in styled mode. This setup is configured in `src/index.css` using Tailwind v4's new directives:

### Configuration (`src/index.css`)
- **`@source`** - Defines scan paths for Tailwind classes (replaces `tailwind.config.js` content)
- **`@layer base, primereact, utilities`** - CSS cascade order prevents style conflicts
- **PrimeReact theme** - Imported in its own layer: `@import 'primereact/resources/themes/lara-light-cyan/theme.css' layer(primereact);`
- **Tailwind core** - Imported after layers: `@import 'tailwindcss';`
- **Vite plugin** - Uses `@tailwindcss/vite` in `vite.config.ts` for optimal performance (no PostCSS config needed)

### Key Points
- **No `tailwind.config.js`** - Tailwind v4 uses inline CSS configuration
- **Layer ordering** - Ensures PrimeReact styles don't conflict with Tailwind utilities
- **Both libraries work together** - Use Tailwind classes (`text-red-500`, `p-8`) alongside PrimeReact components

### Available Resources
- **PrimeReact components** - Buttons, inputs, data tables, dialogs, etc.
- **PrimeIcons** - Icon library (`pi pi-check`, `pi pi-times`, etc.)
- **PrimeFlex** - Additional utility classes for responsive design
- **Tailwind utilities** - Full Tailwind v4 utility class library

### Theme
Currently using `lara-light-cyan` theme. To change, update the import in `src/index.css:13`
