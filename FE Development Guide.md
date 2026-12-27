# MarketLane — Frontend Development Guide

**Beginner-to-project handbook | React.js • Vite • Tailwind CSS • shadcn/ui • React Hook Form • Axios • React Router**

Learn by building a complete classifieds frontend, using exactly the source files from the MarketLane frontend ZIP. It connects to the Express API in the accompanying backend handbook.

### Before you begin

- Complete the backend guide through the startup and seed steps. Keep the backend running on port 4000.
- Install Node.js 24+, npm, VS Code and a browser with developer tools (F12). Use two terminals: one for BE, one for FE.
- Create a fresh `marketlane-web` folder; work there, not inside the backend or original ZIP.
- Open this file in VS Code Markdown preview (Ctrl+Shift+V). For each “Create” heading, create all parent folders and paste the complete code block into the path shown. Save every file. Do not paste Markdown fences.
- Code in practice labs is temporary. The full final entry files are included in Step 12; replace your temporary entries at that step.
- Each chapter has a syntax, concept or browser checkpoint. Full application browser verification begins after routes are assembled. The backend and frontend developer accounts must be yours.

### What you will build

| Step | Skills and screen |
|---|---|
| 01 | Vite, package.json, alias and environment |
| 02 | Tailwind and shadcn component styles |
| 03 | Reusable UI primitives and React Hook Form |
| 04 | Axios HTTP client and API debugging |
| 05 | Resource hooks, async states and session context |
| 06 | Login, registration, OTP, reset |
| 07 | Listing card, browse, filter, detail |
| 08 | Seller create/edit, multipart upload, saved ads |
| 09 | User profile and change password |
| 10 | Buyer/seller messages |
| 11 | Admin dashboard |
| 12 | React Router, layout, protected routes and full startup |
| 13 | End-to-end browser labs and build/deployment |

### Core concepts

- **Component:** a JavaScript function returning JSX. It describes UI rather than manipulating DOM manually.
- **Props:** input values supplied by a parent component; don't mutate them.
- **State:** value React remembers between renders. useState updates cause re-render.
- **Hook:** useState, useEffect, useContext or a custom use... function. Call hooks at a component's top level.
- **Effect:** runs work after render, e.g. fetch data when a resource key changes.
- **Context:** shared session values accessed through a provider and useContext.
- **SPA:** React replaces content based on the URL without reloading full HTML routes.
- **React Hook Form:** registers inputs, stores input values/validation, and invokes handleSubmit after client validation.
- **Axios:** HTTP library that sends API requests and exposes response/status/error.
- **Tailwind:** utility classes such as p-4, grid, md:grid-cols-2 for styling.
- **shadcn:** reusable component source stored in your own project (not a black-box component service). This starter uses Base UI-backed primitives where appropriate.
- **FormData:** encodes real binary files for multipart uploads.

```text
index.html -> main.jsx -> AuthState -> App (BrowserRouter)
                         -> AppRoutes -> MainLayout -> page
                         -> useResource / useAuth -> Axios -> backend
```

## Step 01 — Create the React project

Vite serves development modules and builds an optimized production bundle. The package manifest already contains the libraries used by the delivered project, so do not run a create-vite scaffold over this folder. The JavaScript alias @ points to src, and Vite proxies /api and /uploads to port 4000.

### Create `package.json`

Defines dev/build/lint/preview and the React, router, Axios, Hook Form, Tailwind and shadcn dependencies. We use JavaScript JSX, not TypeScript.

**Copy the entire block into this file.**

````json
{
  "name": "marketlane-web",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "oxlint",
    "preview": "vite preview"
  },
  "dependencies": {
    "@base-ui/react": "^1.10.0",
    "@fontsource-variable/geist": "^6.0.0",
    "@hookform/resolvers": "^7.0.29",
    "@tailwindcss/vite": "^4.3.5",
    "axios": "^1.23.0",
    "class-variance-authority": "^0.7.1",
    "cn": "^0.5.2",
    "lucide-react": "^1.96.0",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "react-hook-form": "^7.94.0",
    "react-router-dom": "^7.18.8",
    "shadcn": "^4.24.1",
    "tailwindcss": "^4.3.5",
    "tw-animate-css": "^1.5.0",
    "zod": "^4.6.7"
  },
  "devDependencies": {
    "@types/react": "^19.3.4",
    "@types/react-dom": "^19.3.0",
    "@vitejs/plugin-react": "^6.3.1",
    "oxlint": "^1.98.0",
    "vite": "^8.4.5"
  }
}
````

### Create `vite.config.js`

Registers React and Tailwind plugins, defines @ alias and proxies local API/images. The proxy avoids separate browser CORS configuration in development.

**Copy the entire block into this file.**

````javascript
import {fileURLToPath,URL} from "node:url";
import react from "@vitejs/plugin-react";
import {defineConfig} from "vite";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
 plugins:[react(),tailwindcss()],
 resolve:{alias:{"@":fileURLToPath(new URL("./src",import.meta.url))}},
 server:{proxy:{"/api":"http://localhost:4000","/uploads":"http://localhost:4000"}}
});
````

### Create `jsconfig.json`

Makes the editor aware of aliases for JavaScript import completion.

**Copy the entire block into this file.**

````json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
````

### Create `components.json`

shadcn configuration for aliases and theme; copied UI primitives use this configuration.

**Copy the entire block into this file.**

````json
{
  "$schema": "https://ui.shadcn.com/schema.json",
  "style": "base-nova",
  "rsc": false,
  "tsx": false,
  "tailwind": {
    "config": "",
    "css": "src/index.css",
    "baseColor": "neutral",
    "cssVariables": true,
    "prefix": ""
  },
  "iconLibrary": "lucide",
  "rtl": false,
  "aliases": {
    "components": "@/components",
    "utils": "@/lib/utils",
    "ui": "@/components/ui",
    "lib": "@/lib",
    "hooks": "@/hooks"
  },
  "menuColor": "default",
  "menuAccent": "subtle",
  "registries": {}
}
````

### Create `.oxlintrc.json`

Starter lint rules including React hook checks.

**Copy the entire block into this file.**

````json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "oxc"],
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
````

### Create `.gitignore`

Excludes dependencies and generated/local files.

**Copy the entire block into this file.**

````text
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?
````

### Create `.env.example`

VITE_API_URL=/api sends browser requests to the Vite proxy. VITE_ variables are public; never put server secrets here.

**Copy the entire block into this file.**

````dotenv
# Vite proxy works by default; set a full API URL for separate hosting.
VITE_API_URL=/api
````

### Create `index.html`

HTML shell includes the root div that React mounts into; script loads src/main.jsx.

**Copy the entire block into this file.**

````html
<!doctype html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width, initial-scale=1.0"/><title>MarketLane | Buy and sell locally</title></head><body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>
````

### Verify before moving on

From the frontend root, copy package-lock.json from the delivered frontend ZIP (if available), then run:

```bash
node -v
npm -v
npm ci
```

If you only have this Markdown, use `npm install` instead to generate a lockfile; dependency versions may resolve differently. Copy .env.example to .env (PowerShell: Copy-Item .env.example .env). Expected: node_modules exists, Vite and React installed. If package downloads return 403, fix network/registry access; do not skip failed dependencies.

Create **temporary** `src/main.jsx` as follows. This will be completely replaced in Step 12.

```jsx
import { createRoot } from "react-dom/client";
createRoot(document.getElementById("root")).render(<h1>Hello MarketLane</h1>);
```

Run `npm run dev` and open http://localhost:5173. Expected: Hello MarketLane. If Vite picks a different port, stop other processes or update the specified local CLIENT_ORIGIN on the backend. Stop dev server with Ctrl+C when necessary.

## Step 02 — Design tokens and Tailwind styling

Design tokens define reusable color/spacing values. Tailwind classes are mobile-first, e.g. md: applies at medium widths; CSS custom variables supply theme colors. Our design is original MarketLane styling, with a light marketplace interface.

### Create `src/lib/utils.js`

Exports cn, the helper for conditionally combining class names for shadcn components.

**Copy the entire block into this file.**

````javascript
export { cn } from "cn"
````

### Create `src/index.css`

Imports Tailwind, animation styles, shadcn theme definitions and Geist font. Includes custom panel, heading, field and cta styles.

**Copy the entire block into this file.**

````css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@import "@fontsource-variable/geist";

@custom-variant dark (&:is(.dark *));

@theme {
  --color-primary: #2563eb;
  --color-secondary: #64748b;
}

@theme inline {
  --font-heading: var(--font-sans);
  --font-sans: 'Geist Variable', sans-serif;
  --color-sidebar-ring: var(--sidebar-ring);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar: var(--sidebar);
  --color-chart-5: var(--chart-5);
  --color-chart-4: var(--chart-4);
  --color-chart-3: var(--chart-3);
  --color-chart-2: var(--chart-2);
  --color-chart-1: var(--chart-1);
  --color-ring: var(--ring);
  --color-input: var(--input);
  --color-border: var(--border);
  --color-destructive: var(--destructive);
  --color-accent-foreground: var(--accent-foreground);
  --color-accent: var(--accent);
  --color-muted-foreground: var(--muted-foreground);
  --color-muted: var(--muted);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-secondary: var(--secondary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary: var(--primary);
  --color-popover-foreground: var(--popover-foreground);
  --color-popover: var(--popover);
  --color-card-foreground: var(--card-foreground);
  --color-card: var(--card);
  --color-foreground: var(--foreground);
  --color-background: var(--background);
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --radius-2xl: calc(var(--radius) * 1.8);
  --radius-3xl: calc(var(--radius) * 2.2);
  --radius-4xl: calc(var(--radius) * 2.6);
}

:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.145 0 0);
  --card: oklch(1 0 0);
  --card-foreground: oklch(0.145 0 0);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.145 0 0);
  --primary: oklch(0.205 0 0);
  --primary-foreground: oklch(0.985 0 0);
  --secondary: oklch(0.97 0 0);
  --secondary-foreground: oklch(0.205 0 0);
  --muted: oklch(0.97 0 0);
  --muted-foreground: oklch(0.556 0 0);
  --accent: oklch(0.97 0 0);
  --accent-foreground: oklch(0.205 0 0);
  --destructive: oklch(0.577 0.245 27.325);
  --border: oklch(0.922 0 0);
  --input: oklch(0.922 0 0);
  --ring: oklch(0.708 0 0);
  --chart-1: oklch(0.87 0 0);
  --chart-2: oklch(0.556 0 0);
  --chart-3: oklch(0.439 0 0);
  --chart-4: oklch(0.371 0 0);
  --chart-5: oklch(0.269 0 0);
  --radius: 0.625rem;
  --sidebar: oklch(0.985 0 0);
  --sidebar-foreground: oklch(0.145 0 0);
  --sidebar-primary: oklch(0.205 0 0);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.97 0 0);
  --sidebar-accent-foreground: oklch(0.205 0 0);
  --sidebar-border: oklch(0.922 0 0);
  --sidebar-ring: oklch(0.708 0 0);
}

.dark {
  --background: oklch(0.145 0 0);
  --foreground: oklch(0.985 0 0);
  --card: oklch(0.205 0 0);
  --card-foreground: oklch(0.985 0 0);
  --popover: oklch(0.205 0 0);
  --popover-foreground: oklch(0.985 0 0);
  --primary: oklch(0.922 0 0);
  --primary-foreground: oklch(0.205 0 0);
  --secondary: oklch(0.269 0 0);
  --secondary-foreground: oklch(0.985 0 0);
  --muted: oklch(0.269 0 0);
  --muted-foreground: oklch(0.708 0 0);
  --accent: oklch(0.269 0 0);
  --accent-foreground: oklch(0.985 0 0);
  --destructive: oklch(0.704 0.191 22.216);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 15%);
  --ring: oklch(0.556 0 0);
  --chart-1: oklch(0.87 0 0);
  --chart-2: oklch(0.556 0 0);
  --chart-3: oklch(0.439 0 0);
  --chart-4: oklch(0.371 0 0);
  --chart-5: oklch(0.269 0 0);
  --sidebar: oklch(0.205 0 0);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.269 0 0);
  --sidebar-accent-foreground: oklch(0.985 0 0);
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: oklch(0.556 0 0);
}

@layer base {
  * {
    @apply border-border outline-ring/50;
  }
  body {
    @apply bg-background text-foreground;
  }
  html {
    @apply font-sans;
  }
}
:root {
  --background: #f6f7fb;
  --foreground: #172033;
  --primary: #4338ca;
  --primary-foreground: #fff;
  --ring: #6366f1;
  --border: #e2e8f0;
  --input: #cbd5e1;
}
@layer components {
  .panel {@apply rounded-2xl bg-white border border-slate-200 p-5 shadow-sm;}
  .heading {@apply text-2xl md:text-3xl font-extrabold tracking-tight;}
  .field {@apply w-full min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-2 focus:outline-indigo-500;}
  .cta {@apply rounded-lg bg-indigo-700 text-white px-4 py-2.5 font-semibold text-sm hover:bg-indigo-800 transition;}
}
nav a.active {color:#4338ca;text-decoration:underline;text-underline-offset:5px;}
button {cursor:pointer;}
button:disabled {cursor:not-allowed;}
````

### Verify before moving on

Edit your **temporary** main.jsx to import "./index.css" at the top and render:
```jsx
<section className="panel max-w-md mx-auto mt-8">
  <h1 className="heading">MarketLane</h1>
  <p className="text-slate-500">A local marketplace</p>
</section>
```
Expected: styled white panel, indigo/slate-themed design and padded container rather than plain browser text. Use DevTools > Elements to inspect classes and computed styles. If CSS is missing check the import and Vite Tailwind plugin.

## Step 03 — Create the shadcn primitives and learn React Hook Form

High-quality apps reuse buttons, fields and cards. Copy the source as provided; no shadcn CLI generation is required. The components below are portable building blocks. The actual feature pages mostly use Button, Input, Label and Card; the other supplied primitives are included in the final appendix.

### Create `src/components/ui/button.jsx`

Reusable button variants and sizes, accessible Base UI primitive and disabled class.

**Copy the entire block into this file.**

````jsx
import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva } from "class-variance-authority";
import { cn } from "cn"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] aria-expanded:bg-secondary aria-expanded:text-secondary-foreground",
        ghost:
          "hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30 dark:focus-visible:ring-destructive/40",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-8 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),10px)] px-2 text-xs in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] in-data-[slot=button-group]:rounded-lg has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        icon: "size-8",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),10px)] in-data-[slot=button-group]:rounded-lg [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-7 rounded-[min(var(--radius-md),12px)] in-data-[slot=button-group]:rounded-lg",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
````

### Create `src/components/ui/input.jsx`

Styled input that accepts native props such as type, placeholder, ref and aria-invalid.

**Copy the entire block into this file.**

````jsx
import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

function Input({
  className,
  type,
  ...props
}) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
````

### Create `src/components/ui/label.jsx`

Accessible form label associated with an input via htmlFor.

**Copy the entire block into this file.**

````jsx
import * as React from "react"
import { cn } from "cn"

function Label({
  className,
  ...props
}) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Label }
````

### Create `src/components/ui/card.jsx`

Composable listing card parts and design utilities.

**Copy the entire block into this file.**

````jsx
import * as React from "react"
import { cn } from "cn"

function Card({
  className,
  size = "default",
  ...props
}) {
  return (
    <div
      data-slot="card"
      data-size={size}
      className={cn(
        "group/card flex flex-col gap-(--card-spacing) overflow-hidden rounded-xl bg-card py-(--card-spacing) text-sm text-card-foreground ring-1 ring-foreground/10 [--card-spacing:--spacing(4)] has-data-[slot=card-footer]:pb-0 has-[>img:first-child]:pt-0 data-[size=sm]:[--card-spacing:--spacing(3)] data-[size=sm]:has-data-[slot=card-footer]:pb-0 *:[img:first-child]:rounded-t-xl *:[img:last-child]:rounded-b-xl",
        className
      )}
      {...props}
    />
  )
}

function CardHeader({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "group/card-header @container/card-header grid auto-rows-min items-start gap-1 rounded-t-xl px-(--card-spacing) has-data-[slot=card-action]:grid-cols-[1fr_auto] has-data-[slot=card-description]:grid-rows-[auto_auto] [.border-b]:pb-(--card-spacing)",
        className
      )}
      {...props}
    />
  )
}

function CardTitle({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-title"
      className={cn(
        "font-heading text-base leading-snug font-medium group-data-[size=sm]/card:text-sm",
        className
      )}
      {...props}
    />
  )
}

function CardDescription({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

function CardAction({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        "col-start-2 row-span-2 row-start-1 self-start justify-self-end",
        className
      )}
      {...props}
    />
  )
}

function CardContent({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-content"
      className={cn("px-(--card-spacing)", className)}
      {...props}
    />
  )
}

function CardFooter({
  className,
  ...props
}) {
  return (
    <div
      data-slot="card-footer"
      className={cn(
        "flex items-center rounded-b-xl border-t bg-muted/50 p-(--card-spacing)",
        className
      )}
      {...props}
    />
  )
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
}
````

### Create `src/components/common/Fields.jsx`

Field wraps React Hook Form register(name,rules), chooses input/select/textarea, and shows errors. Required/password rules can be reused.

**Copy the entire block into this file.**

````jsx
import { Input } from "../ui/input";
import { Label } from "../ui/label";
export function Field({name,label,form,rules,type="text",options,multiline,...props}) {
  const error=form.formState.errors[name];
  const shared={id:name,...form.register(name,rules),"aria-invalid":!!error,...props};
  return <div className="space-y-1.5"><Label htmlFor={name}>{label}</Label>{options?<select className="field" {...shared}>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:multiline?<textarea className="field min-h-24" {...shared}/>:<Input className="h-11" type={type} {...shared}/>} {error&&<p className="text-xs text-red-700">{error.message||"Check this field"}</p>}</div>;
}
export const required = {required:"Required"};
export const passwordRules = {required:"Required",minLength:{value:12,message:"At least 12 characters"},validate:v=>new TextEncoder().encode(v).length<=72||"Maximum 72 bytes"};
````

### Create `src/components/common/Feedback.jsx`

Status handles loading and errors with retry; Empty shows no data; Notice displays mutation results and Pager tracks previous/next.

**Copy the entire block into this file.**

````jsx
import { Button } from "../ui/button";
export function Status({resource,children}) {
  if(resource.loading) return <p className="panel text-slate-500" role="status">Loading…</p>;
  if(resource.error) return <div className="panel text-red-700" role="alert">{resource.error} <Button variant="outline" onClick={resource.reload}>Retry</Button></div>;
  return children;
}
export function Notice({error,success}) {
  return <>{error&&<p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800 text-sm">{error}</p>}{success&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-emerald-800 text-sm">{success}</p>}</>;
}
export function Empty({children}) { return <div className="panel text-center py-12 text-slate-500">{children}</div>; }
export function Pager({page,setPage,hasNext}) {
  return <div className="flex justify-center gap-3 items-center mt-6"><Button variant="outline" disabled={page===1} onClick={()=>setPage(page-1)}>Previous</Button><span>Page {page}</span><Button variant="outline" disabled={!hasNext} onClick={()=>setPage(page+1)}>Next</Button></div>;
}
````

### Verify before moving on

**Temporary React Hook Form lab:** replace practice-only src/main.jsx with this example before proceeding. The final source is in Step 12.

```jsx
import "./index.css";
import { createRoot } from "react-dom/client";
import { useForm } from "react-hook-form";
import { Field, required } from "./components/common/Fields";
import { Button } from "./components/ui/button";
function PracticeForm() {
  const form = useForm({ defaultValues: { title: "" } });
  const submit = values => console.log("Submitted", values);
  return (
    <form className="panel max-w-md mx-auto my-8 space-y-4"
      onSubmit={form.handleSubmit(submit)}>
      <Field name="title" label="Ad title" form={form}
        rules={{ ...required, minLength: { value: 5, message: "At least 5 characters" } }}/>
      <Button type="submit">Submit</Button>
    </form>
  );
}
createRoot(document.getElementById("root")).render(<PracticeForm/>);
```

Expected: submit empty → required error; enter abc → length error; enter Used laptop → console logs submitted values. Notice how register manages fields and handleSubmit prevents invalid submission. React Hook Form validates client input but cannot replace backend validation. Never log passwords or tokens during debugging.

## Step 04 — Connect Axios to the backend

Axios uses one configured instance to communicate with the backend. The server returns {data: value} in the JSON response; Axios itself returns a response object, so response.data.data unwraps two levels. request() selects method/path/body; query() passes query parameters. Interceptors modify requests before they are sent.

### Create `src/services/api.js`

The JWT is stored under classifieds.token in browser localStorage; Axios attaches Authorization: Bearer automatically. request extracts the response data envelope; errorMessage shows a server error or network error.

**Copy the entire block into this file.**

````javascript
import axios from "axios";
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api", timeout: 30000 });
api.interceptors.request.use(config => {
  const token = localStorage.getItem("classifieds.token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
export const request = async (method, url, data, config = {}) => (await api.request({method,url,data,...config})).data.data;
export const errorMessage = error => error?.response?.data?.error || error?.message || "Something went wrong";
export const query = (url, params) => request("get",url,undefined,{params});
````

### Create `src/services/authService.js`

Named API methods for signup/verify/resend/login and profile lookup avoid repeated URL strings in the login component.

**Copy the entire block into this file.**

````javascript
import { request } from "./api";
export const authService = {
  signup: data => request("post","/auth/signup",data),
  login: data => request("post","/auth/login",data),
  verify: data => request("post","/auth/verify",data),
  resend: data => request("post","/auth/resend",data),
  me: () => request("get","/users/me")
};
````

### Verify before moving on

Make sure backend is running and categories are seeded. In the temporary main.jsx, import `request` from "./services/api" and temporarily add the following after imports:

```javascript
request("get", "/category")
  .then(categories => console.log("Categories", categories))
  .catch(error => console.error(error.message));
```

Open browser DevTools > Console and Network, refresh. Expected: GET /api/category status 200 with a JSON data array and category names in Console. Compare browser's request URL with Vite's proxy configuration. Occasional duplicate logging during hot reload is normal. Remove the temporary logging after the exercise.

Do not hardcode tokens in source; browser localStorage provides the token for this teaching app. A production high-risk application should adopt a hardened session design.

## Step 05 — Build data-fetching and authentication state

useResource() abstracts a repeated pattern: set loading, invoke loader, set data/error, ignore abandoned response on cleanup. Change its key to fetch again; call reload after a successful mutation. AuthState provides the current user; login/logout set or remove JWT. Session hydration asks /users/me on startup instead of trusting cached role data.

### Create `src/hooks/useResource.js`

Async resource hook with data, loading, error, reload; explicit key controls effect and prevents abandoned response writes.

**Copy the entire block into this file.**

````javascript
import { useState, useEffect, useCallback } from "react";
import { errorMessage } from "../services/api";
export function useResource(load, key) {
  const [data,setData] = useState(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [version,setVersion] = useState(0);
  const reload=useCallback(()=>setVersion(v=>v+1),[]);
  useEffect(()=>{
    let active=true;
    setLoading(true);setError("");setData(null);
    Promise.resolve().then(load).then(value=>{if(active)setData(value);}).catch(e=>{if(active)setError(errorMessage(e));}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[key,version]); // key describes the request inputs
  return {data,loading,error,reload};
}
````

### Create `src/context/authContext/authContext.js`

React context object shared between provider and consumer.

**Copy the entire block into this file.**

````javascript
import { createContext } from "react";

export const AuthContext = createContext(null);
````

### Create `src/context/authContext/authState.jsx`

Auth provider tracks user/loading, restores session and exposes login/logout/setUser.

**Copy the entire block into this file.**

````jsx
import { useEffect, useState } from "react";
import { AuthContext } from "./authContext";
import { authService } from "../../services/authService";
export default function AuthState({children}) {
  const [user,setUser] = useState(null);
  const [loading,setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    if (!localStorage.getItem("classifieds.token")) { setLoading(false); return; }
    authService.me().then(value => { if (alive) setUser(value); }).catch(error => {
      if (alive && [401,403].includes(error.response?.status)) localStorage.removeItem("classifieds.token");
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive=false; };
  },[]);
  const login = async data => {
    const result = await authService.login(data);
    localStorage.setItem("classifieds.token",result.token);
    setUser(result.user);
    return result.user;
  };
  const logout = () => { localStorage.removeItem("classifieds.token"); setUser(null); };
  return <AuthContext.Provider value={{user,loading,login,logout,setUser}}>{children}</AuthContext.Provider>;
}
````

### Create `src/hooks/useAuth.js`

Reads AuthContext via useContext; call only inside the provider.

**Copy the entire block into this file.**

````javascript
import { useContext } from "react";
import { AuthContext } from "../context/authContext/authContext";
export const useAuth = () => useContext(AuthContext);
````

### Create `src/components/auth/ProtectedRoute.jsx`

If loading, displays progress; if not logged in redirects to login; optional roles block unauthorized admin route. Outlet renders nested protected pages.

**Copy the entire block into this file.**

````jsx
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
export default function ProtectedRoute({roles}){
  const {user,loading}=useAuth();const location=useLocation();
  if(loading)return <p role="status">Checking session…</p>;
  if(!user)return <Navigate to="/login" state={{from:location.pathname}} replace/>;
  if(roles&&!roles.includes(user.role))return <Navigate to="/" replace/>;
  return <Outlet/>;
}
````

### Verify before moving on

**Temporary data-hook lab** (replace your temporary src/main.jsx):
```jsx
import "./index.css";
import { createRoot } from "react-dom/client";
import { useResource } from "./hooks/useResource";
import { request } from "./services/api";
import { Status } from "./components/common/Feedback";
function PracticeCategories() {
  const result = useResource(() => request("get", "/category"), "categories");
  return <section className="panel max-w-md mx-auto m-6">
    <h1 className="heading">Categories</h1>
    <Status resource={result}>
      {(result.data || []).map(c => <p key={c._id}>{c.name}</p>)}
    </Status>
  </section>;
}
createRoot(document.getElementById("root")).render(<PracticeCategories/>);
```
Expected: category list appears when the backend is active. Stop backend temporarily and reload: error state and Retry should appear. Restart backend and use Retry. This tests asynchronous state. AuthState itself will be tested when mounted in Step 12.

## Step 06 — Registration, sign-in and password reset

A single Login page has modes for signup, verify and login. useForm registers only fields relevant to current mode. Successful login calls provider login and navigates to requested page. ResetPassword is separate, using forgot then reset endpoints. No frontend field should be trusted to change a role.

### Create `src/pages/Login.jsx`

Uses form.handleSubmit, shouldUnregister, validation, OTP resend, error/success notices and navigation. Server is the authority about valid OTP and password.

**Copy the entire block into this file.**

````jsx
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link,useLocation,useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Field, required,passwordRules } from "../components/common/Fields";
import { Notice } from "../components/common/Feedback";
import { authService } from "../services/authService";
import { errorMessage } from "../services/api";
import { useAuth } from "../hooks/useAuth";
export default function Login({initial="login"}){
  const [mode,setMode]=useState(initial),[error,setError]=useState(""),[success,setSuccess]=useState("");
  const form=useForm({shouldUnregister:true,defaultValues:{email:"",password:"",name:"",code:""}});
  const {login}=useAuth();const navigate=useNavigate();const location=useLocation();
  const change=mode=>{setMode(mode);setError("");setSuccess("");};
  const submit=async data=>{
    setError("");setSuccess("");
    try{
      if(mode==="signup"){await authService.signup({name:data.name,email:data.email,password:data.password});change("verify");setSuccess("Verification code sent. Check your email.");}
      else if(mode==="verify"){await authService.verify({email:data.email,code:data.code});change("login");setSuccess("Account verified. Sign in now.");}
      else {await login({email:data.email,password:data.password});navigate(location.state?.from||"/",{replace:true});}
    }catch(e){setError(errorMessage(e));}
  };
  const resend=async()=>{try{setError("");await authService.resend({email:form.getValues("email")});setSuccess("Code sent.");}catch(e){setError(errorMessage(e));}};
  return <section className="panel max-w-md mx-auto mt-8 space-y-5"><h1 className="heading">{mode==="signup"?"Create an account":mode==="verify"?"Verify email":"Welcome back"}</h1><form onSubmit={form.handleSubmit(submit)} className="space-y-4">{mode==="signup"&&<Field name="name" label="Full name" form={form} rules={required}/>}<Field name="email" label="Email" type="email" form={form} rules={required}/>{mode==="verify"?<Field name="code" label="Six-digit verification code" form={form} rules={{required:"Required",pattern:{value:/^\d{6}$/,message:"Enter six digits"}}}/>:<Field name="password" label="Password" type="password" form={form} rules={passwordRules}/>}<Notice error={error} success={success}/><Button type="submit" size="lg" className="w-full h-11" disabled={form.formState.isSubmitting}>{mode==="signup"?"Register":mode==="verify"?"Verify":"Sign in"}</Button></form><div className="flex flex-wrap gap-4 text-sm text-indigo-700">{mode==="verify"&&<button onClick={resend}>Resend code</button>}{mode!=="login"&&<button onClick={()=>change("login")}>Sign in</button>}{mode!=="signup"&&<button onClick={()=>change("signup")}>Create account</button>}{mode!=="verify"&&<button onClick={()=>change("verify")}>Verify email</button>}</div><Link to="/reset-password" className="block text-sm text-indigo-700">Forgot password?</Link><Link to="/ads" className="text-sm text-slate-500">Continue browsing</Link></section>;
}
````

### Create `src/pages/ResetPassword.jsx`

Requests an OTP, changes UI to reset mode, then sends email/code/new password; displays generic request success.

**Copy the entire block into this file.**

````jsx
import {useState} from "react";
import {useForm} from "react-hook-form";
import {Link,useNavigate} from "react-router-dom";
import {request,errorMessage} from "../services/api";
import {Field,required,passwordRules} from "../components/common/Fields";
import {Notice} from "../components/common/Feedback";
import {Button} from "../components/ui/button";
export default function ResetPassword(){
 const [sent,setSent]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const form=useForm(),navigate=useNavigate();
 const submit=async data=>{setError("");try{if(!sent){await request("post","/auth/forgot",{email:data.email});setSent(true);setSuccess("If your account is eligible, a code will be sent.");}else{await request("post","/auth/reset",data);navigate("/login",{replace:true});}}catch(e){setError(errorMessage(e));}};
 return <form className="panel max-w-md mx-auto space-y-4" onSubmit={form.handleSubmit(submit)}><h1 className="heading">Reset password</h1><Field name="email" label="Email" type="email" form={form} rules={required}/>{sent&&<><Field name="code" label="Verification code" form={form} rules={{required:"Required",pattern:{value:/^\d{6}$/,message:"Enter six digits"}}}/><Field name="password" label="New password" type="password" form={form} rules={passwordRules}/></>}<Notice error={error} success={success}/><Button type="submit" disabled={form.formState.isSubmitting}>{sent?"Reset password":"Send code"}</Button>{sent&&<Button type="button" variant="outline" onClick={()=>setSent(false)}>Request another code</Button>}<Link to="/login" className="block text-indigo-700 text-sm">Back to sign in</Link></form>;
}
````

### Verify before moving on

Read Login.jsx and find the mode state, form.handleSubmit, authService, and navigate(). After Step 12 open /signup and /login. Perform Lab A in Step 13. If login fails, compare the raw request with backend auth endpoint using Postman. Note the password minimum of 12 and OTP pattern of six digits.

## Step 07 — Browse listings, search/filter and details

List rendering uses .map and a stable key from the database. Search values live in URL search params; changing filters updates page 1 and triggers fetch. A listing card receives its ad as a prop. AdDetails reads route param id and uses server interactions for favorite, report and conversation. Responsive grids use sm/md/lg/xl breakpoints.

### Create `src/components/ads/AdCard.jsx`

Formats PKR money and renders ad images or a fallback, title, category, condition, city and link.

**Copy the entire block into this file.**

````jsx
import { Link } from "react-router-dom";
import { Card } from "../ui/card";
export const money=value=>new Intl.NumberFormat("en-PK",{style:"currency",currency:"PKR",maximumFractionDigits:0}).format(value);
export function AdImage({ad,className=""}) {return ad.images?.[0]?.url?<img src={ad.images[0].url} alt={ad.title} className={className} loading="lazy"/>:<div className={"flex items-center justify-center bg-slate-100 text-slate-400 "+className}>No photo</div>}
export default function AdCard({ad,children}){return <Card className="p-0 gap-0 overflow-hidden"><Link to={ad.status==="published"?"/ads/"+ad._id:"/my-ads/"+ad._id+"/edit"}><AdImage ad={ad} className="w-full h-44 object-cover"/><div className="p-4 space-y-1"><div className="text-xs uppercase text-indigo-600 font-semibold">{ad.category?.name||ad.condition}</div><h3 className="font-semibold text-base line-clamp-2">{ad.title}</h3><p className="text-xl font-black">{money(ad.price)}</p><p className="text-xs text-slate-500">{ad.city} · {ad.status==="published"?new Date(ad.createdAt).toLocaleDateString():ad.status}</p></div></Link>{children&&<div className="p-3 border-t flex flex-wrap gap-2">{children}</div>}</Card>}
````

### Create `src/pages/Ads.jsx`

Uses URL-synchronized filter form, category resource, ad query, pagination and responsive grid. A home prop optionally shows hero.

**Copy the entire block into this file.**

````jsx
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams, Link } from "react-router-dom";
import { useResource } from "../hooks/useResource";
import { query,request } from "../services/api";
import { Field } from "../components/common/Fields";
import { Status,Empty,Pager } from "../components/common/Feedback";
import { Button } from "../components/ui/button";
import AdCard from "../components/ads/AdCard";
export default function Ads({home=false}){
  const [params,setParams]=useSearchParams();const [page,setPage]=useState(1);
  const filters=Object.fromEntries(params);
  const form=useForm({values:{q:filters.q||"",city:filters.city||"",category:filters.category||"",condition:filters.condition||"",minPrice:filters.minPrice||"",maxPrice:filters.maxPrice||"",sort:filters.sort||"newest"}});
  const categories=useResource(()=>request("get","/category"),"categories");
  const ads=useResource(()=>query("/ads",{...filters,page,limit:12}),params.toString()+":"+page);
  const update=data=>{setPage(1);setParams(Object.fromEntries(Object.entries(data).filter(([,v])=>v!=="")));};
  return <div className="space-y-7">{home&&<section className="rounded-3xl bg-indigo-950 text-white p-8 md:p-12 flex flex-wrap justify-between gap-8 items-center"><div><p className="text-indigo-200 text-sm font-semibold">YOUR LOCAL MARKETPLACE</p><h1 className="text-4xl md:text-6xl font-black tracking-tight mt-3">Find your next<br/>great deal.</h1><p className="text-indigo-200 mt-4">Discover second-hand finds and new essentials near you.</p></div><Link className="cta bg-white! text-indigo-950!" to="/sell">Start selling</Link></section>}<h1 className="heading">{home?"Explore listings":"Browse classifieds"}</h1><div className="grid lg:grid-cols-[250px_1fr] gap-6"><form className="panel space-y-4 self-start" onSubmit={form.handleSubmit(update)}><h2 className="font-bold">Filters</h2><Field name="q" label="Search" form={form} placeholder="e.g. laptop"/><Field name="city" label="City" form={form} placeholder="Karachi"/><Field name="category" label="Category" form={form} options={[{value:"",label:"All categories"},...(categories.data||[]).map(c=>({value:c._id,label:c.name}))]}/><Field name="condition" label="Condition" form={form} options={[{value:"",label:"Any"},{value:"new",label:"New"},{value:"used",label:"Used"}]}/><Field name="minPrice" label="Min price" type="number" min="0" form={form}/><Field name="maxPrice" label="Max price" type="number" min="0" form={form}/><Field name="sort" label="Sort by" form={form} options={[{value:"newest",label:"Newest"},{value:"price-asc",label:"Price: low to high"},{value:"price-desc",label:"Price: high to low"}]}/><Button type="submit" className="w-full">Search</Button><Button variant="outline" type="button" className="w-full" onClick={()=>update({})}>Clear filters</Button>{categories.error&&<p className="text-red-700 text-sm">{categories.error}</p>}</form><section><Status resource={ads}>{ads.data?.length?<div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{ads.data.map(ad=><AdCard key={ad._id} ad={ad}/>)}</div>:<Empty>No listings match your search.</Empty>}<Pager page={page} setPage={setPage} hasNext={ads.data?.length===12}/></Status></section></div></div>;
}
````

### Create `src/pages/Home.jsx`

Reuses Ads with home mode to avoid duplicating browse logic.

**Copy the entire block into this file.**

````jsx
import Ads from "./Ads";
export default function Home(){return <Ads home/>}
````

### Create `src/pages/AdDetails.jsx`

Displays images/gallery, description, price and seller; authenticated actions can save, report or open messages. Unauthenticated actions redirect to login.

**Copy the entire block into this file.**

````jsx
import { useState } from "react";
import { useParams,useNavigate,Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useResource } from "../hooks/useResource";
import { useAuth } from "../hooks/useAuth";
import { request,errorMessage } from "../services/api";
import { Button } from "../components/ui/button";
import { Status,Notice } from "../components/common/Feedback";
import { Field,required } from "../components/common/Fields";
import { money } from "../components/ads/AdCard";
export default function AdDetails(){
 const {id}=useParams(),{user}=useAuth(),navigate=useNavigate(),[photo,setPhoto]=useState(0),[busy,setBusy]=useState(false),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const ad=useResource(()=>request("get","/ads/"+id),id);const form=useForm();
 const action=async fn=>{if(!user){navigate("/login",{state:{from:"/ads/"+id}});return;}setBusy(true);setError("");setSuccess("");try{await fn();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
 const a=ad.data;
 return <Status resource={ad}>{a&&<><Link to="/ads" className="text-indigo-700 text-sm">← All listings</Link><div className="grid lg:grid-cols-[1.4fr_1fr] gap-6 mt-4"><section className="space-y-4"><div className="panel p-0 overflow-hidden">{a.images?.length?<img src={(a.images[photo]||a.images[0]).url} alt={a.title} className="w-full h-[420px] object-contain bg-slate-100"/>:<p className="p-20 text-center">No photo</p>}</div><div className="flex gap-2 overflow-auto">{a.images?.map((img,i)=><button key={img.publicId} onClick={()=>setPhoto(i)} aria-label={"Photo "+(i+1)} className={"border rounded-lg overflow-hidden "+(i===photo?"ring-2 ring-indigo-600":"")}><img src={img.url} alt="" className="w-20 h-16 object-cover"/></button>)}</div><article className="panel"><h2 className="font-bold mb-3">Description</h2><p className="whitespace-pre-wrap break-words">{a.description}</p></article></section><aside className="panel space-y-5 self-start"><div className="text-sm text-indigo-600 font-semibold">{a.category?.name} · {a.condition}</div><h1 className="heading">{a.title}</h1><p className="text-4xl font-black">{money(a.price)}</p><p className="text-slate-500">{a.city}</p><hr/><p>Listed by <strong>{a.owner?.name||"Seller"}</strong></p>{user?.id!==a.owner?._id&&<Button disabled={busy} className="w-full h-11" onClick={()=>action(async()=>{const c=await request("post","/market/conversations/"+id);navigate("/messages/"+c._id);})}>Message seller</Button>}<Button variant="outline" disabled={busy} className="w-full" onClick={()=>action(async()=>{await request("put","/market/favorites/"+id);setSuccess("Saved to favorites.");})}>Save listing</Button><Notice error={error} success={success}/><form className="space-y-3" onSubmit={form.handleSubmit(data=>action(async()=>{await request("post","/market/reports/"+id,data);form.reset();setSuccess("Report submitted.");}))}><Field name="reason" label="Report a concern" form={form} multiline rules={{...required,minLength:{value:5,message:"Add more detail"}}}/><Button variant="outline" disabled={busy} type="submit">Submit report</Button></form></aside></div></>}</Status>;
}
````

### Verify before moving on

In Ads.jsx locate useSearchParams, the filter form, query("/ads",...), map and Pager. With routes wired, open /ads?q=laptop&city=Karachi. Check Network request /api/ads with those params. A seeded category alone does not create listings: public results stay empty until you create and approve one. Test detail after approval in Step 13.

## Step 08 — Seller form: create, edit, image upload and manage ads

The form uses defaults or resets from a fetched listing. Saving first creates or patches an ad; only then can the browser upload files to the returned listing ID. FormData attaches actual files under key images. The frontend guards 5 MB, 5 per batch and 8 total, but the backend validates independently.

```text
Form values -> POST /ads or PATCH /ads/:id
             -> ad._id
             -> multipart POST /ads/:id/images (if selected)
             -> POST /ads/:id/publish (if requested)
             -> /my-ads
```

### Create `src/pages/Sell.jsx`

RHF listing form, category selector, edit hydration via form.reset, uploads via FormData, image removal and draft-ID retry. Save Listing creates draft; Submit for review requests approval.

**Copy the entire block into this file.**

````jsx
import {useEffect,useState} from "react";
import {useForm} from "react-hook-form";
import {useNavigate,useParams} from "react-router-dom";
import {useResource} from "../hooks/useResource";
import {useAuth} from "../hooks/useAuth";
import {request,errorMessage} from "../services/api";
import {Field,required} from "../components/common/Fields";
import {Notice,Status} from "../components/common/Feedback";
import {Button} from "../components/ui/button";
export default function Sell(){
 const {id}=useParams(),{user}=useAuth(),navigate=useNavigate();
 const categories=useResource(()=>request("get","/category"),"categories");
 const [draftId,setDraftId]=useState(id),[images,setImages]=useState([]),[files,setFiles]=useState([]),[error,setError]=useState(""),[success,setSuccess]=useState(""),[busy,setBusy]=useState(false);
 const existing=useResource(()=>id?request("get","/ads/mine/"+id):Promise.resolve(null),id||"new");
 const form=useForm({defaultValues:{title:"",description:"",price:"",city:user.city||"",category:"",condition:"used"}});
 useEffect(()=>{if(existing.data){const a=existing.data;form.reset({title:a.title,description:a.description,price:a.price,city:a.city,category:a.category?._id||a.category||"",condition:a.condition});setImages(a.images||[]);}},[existing.data,form.reset]);
 const submit=publish=>form.handleSubmit(async data=>{
   setBusy(true);setError("");setSuccess("");
   try{
     let ad=draftId?await request("patch","/ads/"+draftId,data):await request("post","/ads",data);
     const current=ad._id;setDraftId(current);
     if(files.length){const payload=new FormData();files.forEach(f=>payload.append("images",f));ad=await request("post","/ads/"+current+"/images",payload);setFiles([]);}
     setImages(ad.images||[]);
     if(publish&&ad.status==="draft") await request("post","/ads/"+current+"/publish");
     navigate("/my-ads",{replace:true});
   }catch(e){setError(errorMessage(e));}finally{setBusy(false);}
 });
 const remove=async image=>{setBusy(true);try{const ad=await request("delete","/ads/"+draftId+"/images",{publicId:image.publicId});setImages(ad.images);}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
 return <Status resource={existing}><section className="panel max-w-2xl mx-auto space-y-6"><h1 className="heading">{id?"Edit listing":"Post a listing"}</h1><form className="space-y-4" onSubmit={submit(false)}><Field name="title" label="Ad title" form={form} rules={{...required,minLength:{value:5,message:"At least 5 characters"},maxLength:100}}/><Field name="description" label="Description" form={form} multiline rules={{...required,minLength:{value:20,message:"At least 20 characters"},maxLength:3000}}/><Field name="category" label="Category" form={form} rules={required} options={[{value:"",label:"Choose category"},...(categories.data||[]).map(c=>({value:c._id,label:c.name}))]}/><Field name="condition" label="Condition" form={form} options={[{value:"used",label:"Used"},{value:"new",label:"New"}]}/><Field name="price" label="Price (PKR)" type="number" min="1" max="1000000000" step="0.01" form={form} rules={required}/><Field name="city" label="City" form={form} rules={required}/><div className="space-y-2"><label htmlFor="images" className="font-medium text-sm">Photos (JPEG, PNG, WebP; 5 MB each; max 8 total)</label><input id="images" className="field" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{const list=Array.from(e.target.files);if(list.length>5||images.length+list.length>8||list.some(f=>f.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(f.type))){setError("Select at most 5 valid photos per upload, 8 in total.");e.target.value="";setFiles([]);return;}setError("");setFiles(list);}}/><p className="text-sm text-slate-500">{files.length} selected</p><div className="flex flex-wrap gap-3">{images.map(img=><div key={img.publicId} className="space-y-1"><img src={img.url} alt="Listing photo" className="h-24 w-24 object-cover rounded-lg"/><Button type="button" variant="outline" disabled={busy} onClick={()=>remove(img)}>Remove</Button></div>)}</div></div><Notice error={error||categories.error} success={success}/><div className="flex flex-wrap gap-3"><Button disabled={busy} type="submit" variant="outline">Save listing</Button><Button disabled={busy||categories.loading} type="button" onClick={submit(true)}>Submit for review</Button></div><p className="text-xs text-slate-500">Ads become public after moderator approval. A photo is required to submit.</p></form></section></Status>;
}
````

### Create `src/pages/MyAds.jsx`

One component handles seller listings and saved listings via a saved prop; implements paging, submit, mark sold, delete and favorite removal.

**Copy the entire block into this file.**

````jsx
import {useState} from "react";
import {Link} from "react-router-dom";
import {useResource} from "../hooks/useResource";
import {request,query,errorMessage} from "../services/api";
import {Status,Notice,Empty,Pager} from "../components/common/Feedback";
import {Button} from "../components/ui/button";
import AdCard from "../components/ads/AdCard";
export default function MyAds({saved=false}){
 const [page,setPage]=useState(1),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const resource=useResource(()=>query(saved?"/market/favorites":"/ads/mine",{page,limit:12}),saved+":"+page);
 const action=async(method,url)=>{setBusy(true);setError("");try{await request(method,url);resource.reload();}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
 return <div className="space-y-5"><div className="flex justify-between items-center"><h1 className="heading">{saved?"Saved listings":"My listings"}</h1>{!saved&&<Link to="/sell" className="cta">+ New ad</Link>}</div><Notice error={error}/><Status resource={resource}>{resource.data?.length?<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{resource.data.map(row=>{const a=saved?row.listing:row;return <AdCard key={a._id} ad={a}>{saved?<Button variant="outline" disabled={busy} onClick={()=>action("delete","/market/favorites/"+a._id)}>Remove saved</Button>:<>{["draft","pending","published","rejected"].includes(a.status)&&<Link className="cta" to={"/my-ads/"+a._id+"/edit"}>Edit</Link>}{a.status==="draft"&&<Button disabled={busy} onClick={()=>action("post","/ads/"+a._id+"/publish")}>Submit</Button>}{a.status==="published"&&<Button disabled={busy} onClick={()=>action("post","/ads/"+a._id+"/sold")}>Mark sold</Button>}<Button variant="destructive" disabled={busy} onClick={()=>{if(confirm("Delete this listing?"))action("post","/ads/"+a._id+"/delete");}}>Delete</Button></>}</AdCard>})}</div>:<Empty>No listings yet.</Empty>}<Pager page={page} setPage={setPage} hasNext={resource.data?.length===12}/></Status></div>;
}
````

### Verify before moving on

After route wiring, use /sell. Try missing title or description and observe error state; upload valid images; inspect Network > Payload for multipart images. Verify POST /api/ads happens before POST /api/ads/:id/images and the final /publish request. Do not manually add multipart Content-Type. Open /my-ads; the new draft/pending listing appears. Editing pending/published returns it to draft and requires submission again.

## Step 09 — Profile and password management

Use the session provider to display account data. The profile form and password form are separate, preventing one submit from resetting the other. Update profile through PATCH /users/me and update context; password changes invalidate existing tokens and require sign-in again.

### Create `src/pages/Profile.jsx`

Displays user name/city/phone fields, allows profile and password changes, and account deactivation. Use a disposable account for destructive testing.

**Copy the entire block into this file.**

````jsx
import {useState} from "react";
import {useForm} from "react-hook-form";
import {useNavigate} from "react-router-dom";
import {useAuth} from "../hooks/useAuth";
import {request,errorMessage} from "../services/api";
import {Field,required,passwordRules} from "../components/common/Fields";
import {Notice} from "../components/common/Feedback";
import {Button} from "../components/ui/button";
export default function Profile(){
 const {user,setUser,logout}=useAuth(),navigate=useNavigate(),[error,setError]=useState(""),[success,setSuccess]=useState("");
 const details=useForm({defaultValues:{name:user.name,city:user.city,phone:user.phone||""}}),password=useForm();
 const run=async(fn,message)=>{setError("");setSuccess("");try{await fn();setSuccess(message);}catch(e){setError(errorMessage(e));}};
 return <div className="max-w-xl mx-auto space-y-5"><h1 className="heading">My account</h1><Notice error={error} success={success}/><form className="panel space-y-4" onSubmit={details.handleSubmit(data=>run(async()=>setUser(await request("patch","/users/me",data)),"Profile updated."))}><p className="text-sm text-slate-500">{user.email} · {user.role}</p><Field name="name" label="Name" form={details} rules={required}/><Field name="city" label="City" form={details}/><Field name="phone" label="Phone" form={details}/><Button type="submit" disabled={details.formState.isSubmitting}>Save profile</Button></form><form className="panel space-y-4" onSubmit={password.handleSubmit(data=>run(async()=>{await request("patch","/users/me/password",data);password.reset();logout();navigate("/login");},"Password changed."))}><h2 className="font-bold">Change password</h2><Field name="oldPassword" type="password" label="Current password" form={password} rules={required}/><Field name="password" type="password" label="New password" form={password} rules={passwordRules}/><Button type="submit" disabled={password.formState.isSubmitting}>Update password</Button></form><div className="panel"><Button variant="destructive" onClick={()=>{if(confirm("Deactivate your account?"))run(async()=>{await request("delete","/users/me");logout();navigate("/");},"Account deactivated");}}>Deactivate account</Button></div></div>;
}
````

### Verify before moving on

After route wiring visit /profile. Change display name and city; verify PATCH /api/users/me status 200 and GET /api/users/me on later reload. Test password change in a disposable account; old token should become invalid. Never test deactivation on an account you need.

## Step 10 — Buyer–seller messages

A conversation is associated with a published listing; opening it returns the conversation ID, not the listing ID. The URL /messages/:id selects the conversation. The server verifies that only buyer or seller may read/send. Sending refreshes messages and conversations. This is HTTP chat with manual refresh, not WebSocket realtime.

### Create `src/pages/Messages.jsx`

Uses query hooks for conversations and messages, React Hook Form for text, active route ID, page navigation and refresh. The sender ID controls bubble alignment.

**Copy the entire block into this file.**

````jsx
import {useEffect,useState} from "react";
import {Link,useParams} from "react-router-dom";
import {useForm} from "react-hook-form";
import {useAuth} from "../hooks/useAuth";
import {useResource} from "../hooks/useResource";
import {request,query,errorMessage} from "../services/api";
import {Status,Notice,Empty,Pager} from "../components/common/Feedback";
import {Field,required} from "../components/common/Fields";
import {Button} from "../components/ui/button";
export default function Messages(){
 const {id}=useParams(),{user}=useAuth(),[error,setError]=useState(""),[page,setPage]=useState(1),[messagePage,setMessagePage]=useState(1);
 const form=useForm({defaultValues:{text:""}});
 const conversations=useResource(()=>query("/market/conversations",{page,limit:20}),page);
 const messages=useResource(()=>id?query("/market/conversations/"+id+"/messages",{page:messagePage,limit:50}):Promise.resolve([]),id+":"+messagePage);
 useEffect(()=>{setMessagePage(1);},[id]);
 const submit=async data=>{setError("");try{await request("post","/market/conversations/"+id+"/messages",data);form.reset();setMessagePage(1);messages.reload();conversations.reload();}catch(e){setError(errorMessage(e));}};
 return <div className="space-y-5"><h1 className="heading">Messages</h1><div className="grid md:grid-cols-[300px_1fr] gap-4"><section className="panel space-y-2"><Status resource={conversations}>{conversations.data?.length?conversations.data.map(c=><Link key={c._id} className={"block p-3 rounded-lg border "+(id===c._id?"bg-indigo-50":"")} to={"/messages/"+c._id}><strong>{c.listing?.title||"Listing"}</strong><p className="text-xs text-slate-500">{c.buyer?._id===user.id?c.seller?.name:c.buyer?.name}</p></Link>):<Empty>No conversations.</Empty>}<Pager page={page} setPage={setPage} hasNext={conversations.data?.length===20}/></Status></section><section className="panel space-y-4">{id?<><div className="flex justify-between"><h2 className="font-bold">Conversation</h2><Button variant="outline" onClick={messages.reload}>Refresh</Button></div><Status resource={messages}><div className="min-h-56 max-h-[480px] overflow-auto space-y-3">{[...(messages.data||[])].reverse().map(m=><div key={m._id} className={"flex "+(m.sender===user.id?"justify-end":"justify-start")}><div className={"rounded-xl p-3 max-w-[80%] break-words "+(m.sender===user.id?"bg-indigo-700 text-white":"bg-slate-100")}><p className="whitespace-pre-wrap">{m.text}</p><p className="text-[10px] opacity-70">{new Date(m.createdAt).toLocaleString()}</p></div></div>)}</div><Pager page={messagePage} setPage={setMessagePage} hasNext={messages.data?.length===50}/></Status><Notice error={error}/><form onSubmit={form.handleSubmit(submit)} className="space-y-2"><Field name="text" label="Message" form={form} rules={{...required,maxLength:2000}}/><Button type="submit" disabled={form.formState.isSubmitting}>Send message</Button></form></>:<Empty>Select a conversation to begin.</Empty>}</section></div></div>;
}
````

### Verify before moving on

After route wiring, sign in as a buyer, click Message seller on a published ad, and send a message. Switch to a separate seller session (incognito or different browser), open Messages and refresh. Compare GET/POST /api/market/conversations/:id/messages. Try requesting messages with an unrelated account in Postman: 404.

## Step 11 — Build the administration dashboard

Admin and moderator users review pending ads and resolve reports. Admin alone can manage categories and users. Role-based tabs improve navigation but the backend middleware must still block prohibited requests. Data mutations call run() and reload current resource on success.

### Create `src/pages/Admin.jsx`

Tab-based dashboard with pending ad approval/rejection, report resolution, category add/rename/status/delete, and role/account status editing. Forms use RHF; staff decisions invoke API.

**Copy the entire block into this file.**

````jsx
import {useState} from "react";
import {useForm} from "react-hook-form";
import {useAuth} from "../hooks/useAuth";
import {useResource} from "../hooks/useResource";
import {request,query,errorMessage} from "../services/api";
import {Status,Notice,Empty,Pager} from "../components/common/Feedback";
import {Field,required} from "../components/common/Fields";
import {Button} from "../components/ui/button";
import {AdImage,money} from "../components/ads/AdCard";
export default function Admin(){
 const {user}=useAuth(),[tab,setTab]=useState("pending"),[page,setPage]=useState(1),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 const endpoint={pending:"/market/moderation/pending",reports:"/market/moderation/reports",categories:"/category/admin",users:"/users"}[tab];
 const resource=useResource(()=>query(endpoint,{page,limit:20}),tab+":"+page);
 const form=useForm({defaultValues:{name:"",parent:""}});
 const run=async(method,url,data)=>{setError("");setBusy(true);try{await request(method,url,data);resource.reload();return true;}catch(e){setError(errorMessage(e));return false;}finally{setBusy(false);}};
 const tabs=user.role==="admin"?["pending","reports","categories","users"]:["pending","reports"];
 return <div className="space-y-5"><h1 className="heading">Marketplace administration</h1><nav className="flex flex-wrap gap-2">{tabs.map(t=><Button key={t} variant={tab===t?"default":"outline"} onClick={()=>{setTab(t);setPage(1);setError("");}}>{t}</Button>)}</nav><Notice error={error}/><Status resource={resource}>{tab==="categories"&&<form className="panel space-y-3" onSubmit={form.handleSubmit(async d=>{if(await run("post","/category",{name:d.name,parent:d.parent||null}))form.reset();})}><h2 className="font-bold">Add category</h2><Field name="name" label="Name" form={form} rules={required}/><Field name="parent" label="Parent" form={form} options={[{value:"",label:"Top-level"},...(resource.data||[]).filter(c=>!c.parent&&c.active).map(c=>({value:c._id,label:c.name}))]}/><Button disabled={busy} type="submit">Add category</Button></form>}<div className="space-y-3">{resource.data?.length?resource.data.map(row=><div key={row._id||row.id} className="panel flex flex-wrap justify-between gap-4 items-start">{tab==="pending"?<><div className="flex gap-4"><AdImage ad={row} className="w-24 h-24 object-cover rounded-lg"/><div className="space-y-1"><p className="font-bold">{row.title}</p><p>{money(row.price)} · {row.city}</p><p className="text-sm whitespace-pre-wrap break-words max-w-lg">{row.description}</p><p className="text-xs text-slate-500">{row.owner?.name} · {row.category?.name}</p><div className="flex flex-wrap gap-2">{row.images?.map(i=><a key={i.publicId} href={i.url} target="_blank" rel="noreferrer"><img src={i.url} alt="Review photo" className="w-16 h-16 object-cover rounded"/></a>)}</div></div></div><div className="flex gap-2"><Button disabled={busy} onClick={()=>run("patch","/market/moderation/ads/"+row._id,{decision:"approve"})}>Approve</Button><Button disabled={busy} variant="destructive" onClick={()=>run("patch","/market/moderation/ads/"+row._id,{decision:"reject"})}>Reject</Button></div></>:tab==="reports"?<><div><p className="font-bold">{row.listing?.title||"Deleted listing"}</p><p>{row.reason}</p><p className="text-sm text-slate-500">Reported by {row.reporter?.name}</p></div><Button disabled={busy} onClick={()=>run("patch","/market/moderation/reports/"+row._id)}>Resolve</Button></>:tab==="categories"?<><div><strong>{row.name}</strong><p className="text-xs">{row.active?"Active":"Inactive"} · {row.references} ads · {row.children} children</p></div><div className="flex flex-wrap gap-2"><Button disabled={busy} variant="outline" onClick={()=>run("patch","/category/"+row._id+"/status",{active:!row.active})}>{row.active?"Deactivate":"Activate"}</Button><Button disabled={busy} variant="outline" onClick={()=>{const name=prompt("Category name",row.name);if(name?.trim())run("patch","/category/"+row._id,{name});}}>Rename</Button><Button disabled={busy} variant="destructive" onClick={()=>{if(confirm("Delete category?"))run("delete","/category/"+row._id);}}>Delete</Button></div></>:<UserRow row={row} current={user.id} busy={busy} run={run}/>}</div>):<Empty>No records found.</Empty>}</div>{tab!=="categories"&&<Pager page={page} setPage={setPage} hasNext={resource.data?.length===20}/>}</Status></div>;
}
function UserRow({row,current,busy,run}){
 const f=useForm({defaultValues:{role:row.role,active:String(row.active)}});
 return <><div><strong>{row.name}</strong><p className="text-sm">{row.email}</p><p className="text-xs">{row.verified?"Verified":"Unverified"}</p></div><form className="flex items-end flex-wrap gap-2" onSubmit={f.handleSubmit(d=>run("patch","/users/"+row.id,{role:d.role,active:d.active==="true"}))}><Field name="role" label="Role" form={f} options={["user","moderator","admin"].map(x=>({value:x,label:x}))}/><Field name="active" label="Status" form={f} options={[{value:"true",label:"Active"},{value:"false",label:"Inactive"}]}/><Button type="submit" disabled={busy||current===row.id}>Save</Button></form></>;
}
````

### Verify before moving on

After route wiring, promote a local verified admin on the backend. Log in again and navigate to /admin. Confirm categories/users tabs only for admin; a moderator only sees pending/reports. Approve one pending ad and verify it appears on public browse. Test ordinary buyer access to /admin, then separately test 403 on backend staff endpoint.

## Step 12 — Assemble navigation, routes, and the final application

BrowserRouter observes URLs. Routes choose components; nested layout includes Outlet. ProtectedRoute uses AuthContext to choose Redirect or Outlet. Copy the final entry files now, replacing the practice-only main.jsx from earlier chapters. All imported page components now exist.

### Create `src/components/common/Navbar.jsx`

Brand link, Browse, saved/messages/account, sell call to action, login/logout, and conditional admin link.

**Copy the entire block into this file.**

````jsx
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
export default function Navbar(){
  const {user,logout}=useAuth();
  return <header className="sticky top-0 z-30 bg-white border-b border-slate-200"><div className="max-w-7xl mx-auto p-4 flex flex-wrap items-center justify-between gap-4"><Link to="/" className="flex items-center gap-2 text-2xl font-black tracking-tight"><span className="bg-indigo-700 text-white rounded-xl px-3 py-1">m.</span>MarketLane</Link><nav className="flex flex-wrap items-center gap-3 text-sm font-medium"><NavLink to="/ads">Browse</NavLink>{user?<><NavLink to="/favorites">Saved</NavLink><NavLink to="/messages">Messages</NavLink><NavLink to="/my-ads">My ads</NavLink><NavLink to="/profile">Account</NavLink>{["admin","moderator"].includes(user.role)&&<NavLink to="/admin">Admin</NavLink>}<button onClick={logout} className="text-slate-500">Sign out</button></>:<NavLink to="/login">Sign in</NavLink>}<Link to="/sell" className="cta">+ Post an ad</Link></nav></div></header>;
}
````

### Create `src/layouts/MainLayout.jsx`

Shared Navbar, responsive main container and footer; Outlet displays the active page.

**Copy the entire block into this file.**

````jsx
import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";
export default function MainLayout(){return <><Navbar/><main className="max-w-7xl mx-auto p-4 md:p-8 min-h-[75vh]"><Outlet/></main><footer className="border-t bg-white p-6 text-center text-sm text-slate-500">MarketLane · Buy and sell locally. Meet safely in public places.</footer></>}
````

### Create `src/routes/AppRoutes.jsx`

Full route definitions: public home/browse/detail/login/signup/reset; protected sell/my ads/favorites/profile/messages; staff-only admin; fallback not-found screen.

**Copy the entire block into this file.**

````jsx
import {Routes,Route,Link} from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import Home from "../pages/Home";
import Ads from "../pages/Ads";
import AdDetails from "../pages/AdDetails";
import Login from "../pages/Login";
import ResetPassword from "../pages/ResetPassword";
import Sell from "../pages/Sell";
import MyAds from "../pages/MyAds";
import Profile from "../pages/Profile";
import Messages from "../pages/Messages";
import Admin from "../pages/Admin";
export default function AppRoutes(){return <Routes><Route element={<MainLayout/>}><Route index element={<Home/>}/><Route path="ads" element={<Ads/>}/><Route path="ads/:id" element={<AdDetails/>}/><Route path="login" element={<Login/>}/><Route path="reset-password" element={<ResetPassword/>}/><Route path="signup" element={<Login initial="signup"/>}/><Route element={<ProtectedRoute/>}><Route path="sell" element={<Sell key="new"/>}/><Route path="my-ads" element={<MyAds/>}/><Route path="my-ads/:id/edit" element={<Sell key="edit"/>}/><Route path="favorites" element={<MyAds saved/>}/><Route path="profile" element={<Profile/>}/><Route path="messages" element={<Messages/>}/><Route path="messages/:id" element={<Messages/>}/></Route><Route element={<ProtectedRoute roles={["admin","moderator"]}/> }><Route path="admin" element={<Admin/>}/></Route><Route path="*" element={<div className="panel"><h1 className="heading">Page not found</h1><Link to="/" className="cta mt-4 inline-block">Back home</Link></div>}/></Route></Routes>}
````

### Create `src/App.jsx`

Wraps AppRoutes with BrowserRouter.

**Copy the entire block into this file.**

````jsx
import { BrowserRouter } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes";
export default function App(){return <BrowserRouter><AppRoutes/></BrowserRouter>}
````

### Create `src/main.jsx`

Imports Tailwind, mounts App inside AuthState and React.StrictMode. This replaces any temporary practice code.

**Copy the entire block into this file.**

````jsx
import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import AuthState from "./context/authContext/authState.jsx";
import App from "./App.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <AuthState>
      <App />
    </AuthState>
  </StrictMode>,
);
````

### Verify before moving on

```bash
npm run dev
```
Open http://localhost:5173. Expected: MarketLane navigation and home/browse page. Seeded categories populate the filter. If no approved listing exists, an empty message is correct. Verify /login, /signup, /ads, /reset-password. While logged out, open /sell and confirm redirected to login. /not-a-route displays fallback page. The backend terminal must remain running.

React StrictMode can trigger additional development effect execution; this is not an automatic indication of a bug. If you get a blank page, inspect the first Console exception and fix it before testing further.

## Step 13 — End-to-end browser verification, build and deployment

Run both dev servers and use local test seller, buyer and admin accounts. Use incognito/different browser windows or sign out before switching roles; normal tabs of the same browser profile share localStorage. Verify actual requests in DevTools Network, not just the surface UI.

### Lab A — Authentication and protected routes

1. Open /signup, register with name, email and minimum 12-character password. In local backend without SMTP read the code from the terminal.
2. Verify an incorrect code first; expect error. Enter correct code; switch to login.
3. Sign in; inspect Network: POST /api/auth/login 200, response data contains token/user.
4. Open DevTools > Application > Local Storage only for testing; key classifieds.token should exist. Do not share tokens.
5. Open /profile and reload. GET /api/users/me should hydrate session. Logout removes token; /sell redirects.
6. Test forgot password with reset code via /reset-password. Old tokens should be invalidated after reset.

### Lab B — Seller listing and image workflow

1. Sign in as seller. /sell > title Used laptop, description of at least 20 characters, category Electronics, condition used, price 45000, city Karachi.
2. Save listing without photo. New draft appears at /my-ads; public /ads must not display it.
3. Edit draft, select one valid local JPG/PNG/WebP. Test invalid extension or oversized file (expect error).
4. Submit for review. Network shows PATCH/POST /api/ads, POST /api/ads/:id/images, POST /api/ads/:id/publish. Pending status should appear.
5. Try submitting a draft with no images: 409 notice should appear. Existing draft is not lost.

### Lab C — Admin and public buyer experience

1. Sign in as local verified admin after promotion. /admin > pending; verify title, description, image(s), seller and category.
2. Approve listing. Sign out and visit /ads; listing should display publicly.
3. Search laptop, city Karachi, choose category, filter price and condition, then clear. Check URL query parameters and results.
4. Click the card to open /ads/:id. View gallery and details.
5. Resize browser to mobile width using Device Toolbar. Verify navigation, inputs, cards, gallery and action buttons remain usable.

### Lab D — Favorites, messages and reports

1. Log in as buyer, open published listing; click Save listing. /favorites lists it; Remove saved removes it.
2. Click Message seller; conversation page opens. Send "Is this still available?".
3. Sign in as seller in separate browser session, open messages; choose conversation and refresh. New text appears.
4. As buyer submit report reason of at least five characters; admin resolves it in dashboard.
5. As seller update price and save. Public listing disappears (draft). Submit and approve again; mark sold and verify public browse hides it. Delete from My ads to archive.

### Lab E — Profile and authorization checks

- Change name/city/phone, refresh and verify data persisted.
- Change password; sign out/login as needed, verify old token fails using backend API.
- Normal user must not have Admin link or protected admin page. Try backend admin endpoints directly as normal user: server must reject.
- Access user-only route while logged out. Check automatic redirect.

### API quick reference (frontend)

| UI / service | Request |
|---|---|
| Sign up and verify | POST /auth/signup, /auth/verify, /auth/resend |
| Login / hydration | POST /auth/login, GET /users/me |
| Reset password | POST /auth/forgot, /auth/reset |
| Category dropdown | GET /category |
| Browse, detail | GET /ads, GET /ads/:id |
| Seller listing | GET /ads/mine, GET /ads/mine/:id, POST /ads, PATCH /ads/:id |
| Photos | POST /ads/:id/images (form-data), DELETE /ads/:id/images |
| Listing states | POST /ads/:id/publish, /sold, /delete |
| Favorites | GET /market/favorites; PUT/DELETE /market/favorites/:listingId |
| Messages | GET /market/conversations; POST /market/conversations/:listingId; GET/POST /market/conversations/:conversationId/messages |
| Reports | POST /market/reports/:listingId |
| Profile | PATCH /users/me, PATCH /users/me/password, DELETE /users/me |
| Review ads | GET /market/moderation/pending, PATCH /market/moderation/ads/:id |
| Resolve reports | GET /market/moderation/reports; PATCH /market/moderation/reports/:id |
| Category admin | GET /category/admin, POST /category, PATCH /category/:id, PATCH /category/:id/status, DELETE /category/:id |
| User management | GET /users, PATCH /users/:id |

All request paths in this table are relative to the Axios base /api.

### Build and lint

Once all final files are present, run these commands from the frontend root:
```bash
npm run lint
npm run build
npm run preview
```
Expected: build produces dist/. Preview tells you the local URL. You need a working backend/data connection to test functional pages. The default development proxy targets port 4000; for testing production output on a different origin, set VITE_API_URL=http://localhost:4000/api before building and allow the preview origin using CLIENT_ORIGIN on the backend. Ensure production hosts implement SPA fallback to index.html; otherwise refreshing /ads/:id may return 404.

### Troubleshooting

| Issue | Where to look |
|---|---|
| Blank screen | First Console error, missing imports, malformed copied JSX |
| Vite fails to resolve @ alias | vite.config.js, jsconfig.json and exact path |
| No Tailwind styles | main.jsx imports index.css; Tailwind Vite plugin |
| Network error/502 | Backend port/process, Vite proxy, VITE_API_URL |
| No categories | npm run seed in BE; inspect GET /api/category |
| No public ads | Check approved status, active category and active/verified seller |
| 401 | Missing or expired localStorage token; sign in again |
| 403 | Normal account on admin feature |
| 404 | Listing/conversation ID wrong, private resource, SPA routing |
| 422 | Form data not matching backend validators or invalid file |
| 409 | Listing state conflict or duplicate report; check response error |
| Images broken | PUBLIC_API_ORIGIN, API uploads serving or Cloudinary URL |
| Messages not updating | Use Refresh; chat is manual HTTP polling/refresh rather than realtime |
| npm 403 | Registry/network access; use correct lockfile and retry on authorized network |

### Extra learning exercises after the baseline works

1. Explain how props differ from state by tracing the AdCard.
2. Add a non-mutating search field and use URLSearchParams. Compare with the existing city filter.
3. Add a price-range validation rule to the filter form before submitting.
4. Design loading skeletons using the supplied Skeleton primitive.
5. Add a confirmation dialog to deactivate/delete actions using the supplied Dialog primitive.
6. Create React component tests and browser automation tests on a local machine.
7. Extend messaging with authenticated websocket delivery, a stretch task beyond this project.

**Production limits:** The teaching baseline stores access tokens in localStorage. A hardened session design and strict XSS protections are advisable for production. Some pages use page-size heuristics rather than server totals. Cloudinary/SMTP, durable cleanup, shared rate limiting and database transactions need deployment testing. No payments, escrow or shipping module. See the backend handbook for server caveats.

## Appendix — Additional supplied shadcn primitives

These files are included in the original frontend starter and ZIP. The existing feature pages do not directly require most of them, but copying them keeps the full component collection available for practice. Copy the rest now if reconstructing every source file. No CLI run is required.

### Create `src/components/ui/alert.jsx`

Reusable notification/alert presentation.

**Copy the entire block into this file.**

````jsx
import * as React from "react"
import { cva } from "class-variance-authority";
import { cn } from "cn"

const alertVariants = cva(
  "group/alert relative grid w-full gap-0.5 rounded-lg border px-2.5 py-2 text-left text-sm has-data-[slot=alert-action]:relative has-data-[slot=alert-action]:pr-18 has-[>svg]:grid-cols-[auto_1fr] has-[>svg]:gap-x-2 *:[svg]:row-span-2 *:[svg]:translate-y-0.5 *:[svg]:text-current *:[svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-card text-card-foreground",
        destructive:
          "bg-card text-destructive *:data-[slot=alert-description]:text-destructive/90 *:[svg]:text-current",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Alert({
  className,
  variant,
  ...props
}) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

function AlertTitle({
  className,
  ...props
}) {
  return (
    <div
      data-slot="alert-title"
      className={cn(
        "font-medium group-has-[>svg]/alert:col-start-2 [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

function AlertDescription({
  className,
  ...props
}) {
  return (
    <div
      data-slot="alert-description"
      className={cn(
        "text-sm text-balance text-muted-foreground md:text-pretty [&_a]:underline [&_a]:underline-offset-3 [&_a]:hover:text-foreground [&_p:not(:last-child)]:mb-4",
        className
      )}
      {...props}
    />
  )
}

function AlertAction({
  className,
  ...props
}) {
  return (
    <div
      data-slot="alert-action"
      className={cn("absolute top-2 right-2", className)}
      {...props}
    />
  )
}

export { Alert, AlertTitle, AlertDescription, AlertAction }
````

### Create `src/components/ui/avatar.jsx`

Avatar image, fallback and group utilities.

**Copy the entire block into this file.**

````jsx
"use client"

import * as React from "react"
import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar"
import { cn } from "cn"

function Avatar({
  className,
  size = "default",
  ...props
}) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-size={size}
      className={cn(
        "group/avatar relative flex size-8 shrink-0 rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken data-[size=lg]:size-10 data-[size=sm]:size-6 dark:after:mix-blend-lighten",
        className
      )}
      {...props}
    />
  )
}

function AvatarImage({
  className,
  ...props
}) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn(
        "aspect-square size-full rounded-full object-cover",
        className
      )}
      {...props}
    />
  )
}

function AvatarFallback({
  className,
  ...props
}) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        "flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs",
        className
      )}
      {...props}
    />
  )
}

function AvatarBadge({
  className,
  ...props
}) {
  return (
    <span
      data-slot="avatar-badge"
      className={cn(
        "absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground bg-blend-color ring-2 ring-background select-none",
        "group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden",
        "group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2",
        "group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2",
        className
      )}
      {...props}
    />
  )
}

function AvatarGroup({
  className,
  ...props
}) {
  return (
    <div
      data-slot="avatar-group"
      className={cn(
        "group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background",
        className
      )}
      {...props}
    />
  )
}

function AvatarGroupCount({
  className,
  ...props
}) {
  return (
    <div
      data-slot="avatar-group-count"
      className={cn(
        "relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground ring-2 ring-background group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3",
        className
      )}
      {...props}
    />
  )
}

export {
  Avatar,
  AvatarImage,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  AvatarBadge,
}
````

### Create `src/components/ui/badge.jsx`

Small status labels with visual variants.

**Copy the entire block into this file.**

````jsx
import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva } from "class-variance-authority";
import { cn } from "cn"

const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-4xl border border-transparent px-2 py-0.5 text-xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a]:hover:bg-primary/80",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-secondary/80",
        destructive:
          "bg-destructive/10 text-destructive focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:focus-visible:ring-destructive/40 [a]:hover:bg-destructive/20",
        outline:
          "border-border text-foreground [a]:hover:bg-muted [a]:hover:text-muted-foreground",
        ghost:
          "hover:bg-muted hover:text-muted-foreground dark:hover:bg-muted/50",
        link: "text-primary underline-offset-4 hover:underline",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps({
      className: cn(badgeVariants({ variant }), className),
    }, props),
    render,
    state: {
      slot: "badge",
      variant,
    },
  });
}

export { Badge, badgeVariants }
````

### Create `src/components/ui/checkbox.jsx`

Base UI checkbox primitive.

**Copy the entire block into this file.**

````jsx
import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { cn } from "cn"
import { CheckIcon } from "lucide-react"

function Checkbox({
  className,
  ...props
}) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "peer relative flex size-4 shrink-0 items-center justify-center rounded-[4px] border border-input transition-colors outline-none group-has-disabled/field:opacity-50 group-has-[:focus-visible]/field-label:ring-0 group-has-[:focus-visible]/field-label:not-data-checked:border-input after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 aria-invalid:aria-checked:border-primary dark:bg-input/30 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground group-has-[:focus-visible]/field-label:data-checked:border-primary dark:data-checked:bg-primary",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator
        data-slot="checkbox-indicator"
        className="grid place-content-center text-current transition-none [&>svg]:size-3.5"
      >
        <CheckIcon
        />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
````

### Create `src/components/ui/dialog.jsx`

Accessible modal dialog composition.

**Copy the entire block into this file.**

````jsx
import * as React from "react"
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"

function Dialog({
  ...props
}) {
  return <DialogPrimitive.Root data-slot="dialog" {...props} />
}

function DialogTrigger({
  ...props
}) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />
}

function DialogPortal({
  ...props
}) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />
}

function DialogClose({
  ...props
}) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />
}

function DialogOverlay({
  className,
  ...props
}) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn(
        "fixed inset-0 isolate z-50 bg-black/10 duration-100 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0",
        className
      )}
      {...props}
    />
  )
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl bg-popover p-4 text-sm text-popover-foreground ring-1 ring-foreground/10 duration-100 outline-none sm:max-w-sm data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-2 right-2"
                size="icon-sm"
              />
            }
          >
            <XIcon
            />
            <span className="sr-only">Close</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  )
}

function DialogHeader({
  className,
  ...props
}) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("flex flex-col gap-2", className)}
      {...props}
    />
  )
}

function DialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        "-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
        className
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>
          Close
        </DialogPrimitive.Close>
      )}
    </div>
  )
}

function DialogTitle({
  className,
  ...props
}) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn(
        "font-heading text-base leading-none font-medium",
        className
      )}
      {...props}
    />
  )
}

function DialogDescription({
  className,
  ...props
}) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        "text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
}
````

### Create `src/components/ui/dropdown-menu.jsx`

Menu and submenu action primitives.

**Copy the entire block into this file.**

````jsx
import * as React from "react"
import { Menu as MenuPrimitive } from "@base-ui/react/menu"
import { cn } from "cn"
import { ChevronRightIcon, CheckIcon } from "lucide-react"

function DropdownMenu({
  ...props
}) {
  return <MenuPrimitive.Root data-slot="dropdown-menu" {...props} />
}

function DropdownMenuPortal({
  ...props
}) {
  return <MenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
}

function DropdownMenuTrigger({
  ...props
}) {
  return <MenuPrimitive.Trigger data-slot="dropdown-menu-trigger" {...props} />
}

function DropdownMenuContent({
  align = "start",
  alignOffset = 0,
  side = "bottom",
  sideOffset = 4,
  className,
  ...props
}) {
  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        className="isolate z-50 outline-none"
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
      >
        <MenuPrimitive.Popup
          data-slot="dropdown-menu-content"
          className={cn("z-50 max-h-(--available-height) w-(--anchor-width) min-w-32 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 outline-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:overflow-hidden data-closed:fade-out-0 data-closed:zoom-out-95", className )}
          {...props}
        />
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  )
}

function DropdownMenuGroup({
  ...props
}) {
  return <MenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}) {
  return (
    <MenuPrimitive.GroupLabel
      data-slot="dropdown-menu-label"
      data-inset={inset}
      className={cn(
        "px-1.5 py-1 text-xs font-medium text-muted-foreground data-inset:pl-7",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}) {
  return (
    <MenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      className={cn(
        "group/dropdown-menu-item relative flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 data-[variant=destructive]:*:[svg]:text-destructive",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuSub({
  ...props
}) {
  return <MenuPrimitive.SubmenuRoot data-slot="dropdown-menu-sub" {...props} />
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}) {
  return (
    <MenuPrimitive.SubmenuTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        "flex cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-inset:pl-7 data-popup-open:bg-accent data-popup-open:text-accent-foreground data-open:bg-accent data-open:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto" />
    </MenuPrimitive.SubmenuTrigger>
  )
}

function DropdownMenuSubContent({
  align = "start",
  alignOffset = -3,
  side = "right",
  sideOffset = 0,
  className,
  ...props
}) {
  return (
    <DropdownMenuContent
      data-slot="dropdown-menu-sub-content"
      className={cn("w-auto min-w-[96px] rounded-lg bg-popover p-1 text-popover-foreground shadow-lg ring-1 ring-foreground/10 duration-100 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", className )}
      align={align}
      alignOffset={alignOffset}
      side={side}
      sideOffset={sideOffset}
      {...props}
    />
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  inset,
  ...props
}) {
  return (
    <MenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      data-inset={inset}
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      checked={checked}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-checkbox-item-indicator"
      >
        <MenuPrimitive.CheckboxItemIndicator>
          <CheckIcon
          />
        </MenuPrimitive.CheckboxItemIndicator>
      </span>
      {children}
    </MenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioGroup({
  ...props
}) {
  return (
    <MenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
    />
  )
}

function DropdownMenuRadioItem({
  className,
  children,
  inset,
  ...props
}) {
  return (
    <MenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      data-inset={inset}
      className={cn(
        "relative flex cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground focus:**:text-accent-foreground data-inset:pl-7 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <span
        className="pointer-events-none absolute right-2 flex items-center justify-center"
        data-slot="dropdown-menu-radio-item-indicator"
      >
        <MenuPrimitive.RadioItemIndicator>
          <CheckIcon
          />
        </MenuPrimitive.RadioItemIndicator>
      </span>
      {children}
    </MenuPrimitive.RadioItem>
  )
}

function DropdownMenuSeparator({
  className,
  ...props
}) {
  return (
    <MenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

function DropdownMenuShortcut({
  className,
  ...props
}) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        "ml-auto text-xs tracking-widest text-muted-foreground group-focus/dropdown-menu-item:text-accent-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
````

### Create `src/components/ui/select.jsx`

Styled accessible select controls (the existing Field uses a native select for simple choices).

**Copy the entire block into this file.**

````jsx
"use client"

import * as React from "react"
import { Select as SelectPrimitive } from "@base-ui/react/select"
import { cn } from "cn"
import { ChevronDownIcon, CheckIcon, ChevronUpIcon } from "lucide-react"

const Select = SelectPrimitive.Root

function SelectGroup({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.Group
      data-slot="select-group"
      className={cn("scroll-my-1 p-1", className)}
      {...props}
    />
  )
}

function SelectValue({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.Value
      data-slot="select-value"
      className={cn("flex flex-1 text-left", className)}
      {...props}
    />
  )
}

function SelectTrigger({
  className,
  size = "default",
  children,
  ...props
}) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        "flex w-fit items-center justify-between gap-1.5 rounded-lg border border-input bg-transparent py-2 pr-2 pl-2.5 text-sm whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-placeholder:text-muted-foreground data-[size=default]:h-8 data-[size=sm]:h-7 data-[size=sm]:rounded-[min(var(--radius-md),10px)] *:data-[slot=select-value]:line-clamp-1 *:data-[slot=select-value]:flex *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 dark:bg-input/30 dark:hover:bg-input/50 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon
        render={
          <ChevronDownIcon className="pointer-events-none size-4 text-muted-foreground" />
        }
      />
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({
  className,
  children,
  side = "bottom",
  sideOffset = 4,
  align = "center",
  alignOffset = 0,
  alignItemWithTrigger = true,
  ...props
}) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className="isolate z-50"
      >
        <SelectPrimitive.Popup
          data-slot="select-content"
          data-align-trigger={alignItemWithTrigger}
          className={cn("relative isolate z-50 max-h-(--available-height) w-(--anchor-width) min-w-36 origin-(--transform-origin) overflow-x-hidden overflow-y-auto rounded-lg bg-popover text-popover-foreground shadow-md ring-1 ring-foreground/10 duration-100 data-[align-trigger=true]:animate-none data-[side=bottom]:slide-in-from-top-2 data-[side=inline-end]:slide-in-from-left-2 data-[side=inline-start]:slide-in-from-right-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95", className )}
          {...props}
        >
          <SelectScrollUpButton />
          <SelectPrimitive.List>{children}</SelectPrimitive.List>
          <SelectScrollDownButton />
        </SelectPrimitive.Popup>
      </SelectPrimitive.Positioner>
    </SelectPrimitive.Portal>
  )
}

function SelectLabel({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.GroupLabel
      data-slot="select-label"
      className={cn("px-1.5 py-1 text-xs text-muted-foreground", className)}
      {...props}
    />
  )
}

function SelectItem({
  className,
  children,
  ...props
}) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        "relative flex w-full cursor-default items-center gap-1.5 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground not-data-[variant=destructive]:focus:**:text-accent-foreground data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2",
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="flex flex-1 shrink-0 gap-2 whitespace-nowrap">
        {children}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator
        render={
          <span className="pointer-events-none absolute right-2 flex size-4 items-center justify-center" />
        }
      >
        <CheckIcon className="pointer-events-none" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  )
}

function SelectSeparator({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("pointer-events-none -mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

function SelectScrollUpButton({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.ScrollUpArrow
      data-slot="select-scroll-up-button"
      className={cn(
        "top-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronUpIcon
      />
    </SelectPrimitive.ScrollUpArrow>
  )
}

function SelectScrollDownButton({
  className,
  ...props
}) {
  return (
    <SelectPrimitive.ScrollDownArrow
      data-slot="select-scroll-down-button"
      className={cn(
        "bottom-0 z-10 flex w-full cursor-default items-center justify-center bg-popover py-1 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <ChevronDownIcon
      />
    </SelectPrimitive.ScrollDownArrow>
  )
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
}
````

### Create `src/components/ui/separator.jsx`

Visual horizontal/vertical separation.

**Copy the entire block into this file.**

````jsx
"use client"

import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"
import { cn } from "cn"

function Separator({
  className,
  orientation = "horizontal",
  ...props
}) {
  return (
    <SeparatorPrimitive
      data-slot="separator"
      orientation={orientation}
      className={cn(
        "shrink-0 bg-border data-horizontal:h-px data-horizontal:w-full data-vertical:w-px data-vertical:self-stretch",
        className
      )}
      {...props}
    />
  )
}

export { Separator }
````

### Create `src/components/ui/sheet.jsx`

Side panel and overlay composition.

**Copy the entire block into this file.**

````jsx
"use client"

import * as React from "react"
import { Dialog as SheetPrimitive } from "@base-ui/react/dialog"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import { XIcon } from "lucide-react"

function Sheet({
  ...props
}) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />
}

function SheetTrigger({
  ...props
}) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />
}

function SheetClose({
  ...props
}) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />
}

function SheetPortal({
  ...props
}) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />
}

function SheetOverlay({
  className,
  ...props
}) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        "fixed inset-0 z-50 bg-black/10 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-backdrop-filter:backdrop-blur-xs",
        className
      )}
      {...props}
    />
  )
}

function SheetContent({
  className,
  children,
  side = "right",
  showCloseButton = true,
  ...props
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        className={cn(
          "fixed z-50 flex flex-col gap-4 bg-popover bg-clip-padding text-sm text-popover-foreground shadow-lg transition duration-200 ease-in-out data-ending-style:opacity-0 data-starting-style:opacity-0 data-[side=bottom]:inset-x-0 data-[side=bottom]:bottom-0 data-[side=bottom]:h-auto data-[side=bottom]:border-t data-[side=bottom]:data-ending-style:translate-y-[2.5rem] data-[side=bottom]:data-starting-style:translate-y-[2.5rem] data-[side=left]:inset-y-0 data-[side=left]:left-0 data-[side=left]:h-full data-[side=left]:w-3/4 data-[side=left]:border-r data-[side=left]:data-ending-style:translate-x-[-2.5rem] data-[side=left]:data-starting-style:translate-x-[-2.5rem] data-[side=right]:inset-y-0 data-[side=right]:right-0 data-[side=right]:h-full data-[side=right]:w-3/4 data-[side=right]:border-l data-[side=right]:data-ending-style:translate-x-[2.5rem] data-[side=right]:data-starting-style:translate-x-[2.5rem] data-[side=top]:inset-x-0 data-[side=top]:top-0 data-[side=top]:h-auto data-[side=top]:border-b data-[side=top]:data-ending-style:translate-y-[-2.5rem] data-[side=top]:data-starting-style:translate-y-[-2.5rem] data-[side=left]:sm:max-w-sm data-[side=right]:sm:max-w-sm",
          className
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <SheetPrimitive.Close
            data-slot="sheet-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-3 right-3"
                size="icon-sm"
              />
            }
          >
            <XIcon
            />
            <span className="sr-only">Close</span>
          </SheetPrimitive.Close>
        )}
      </SheetPrimitive.Popup>
    </SheetPortal>
  )
}

function SheetHeader({
  className,
  ...props
}) {
  return (
    <div
      data-slot="sheet-header"
      className={cn("flex flex-col gap-0.5 p-4", className)}
      {...props}
    />
  )
}

function SheetFooter({
  className,
  ...props
}) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn("mt-auto flex flex-col gap-2 p-4", className)}
      {...props}
    />
  )
}

function SheetTitle({
  className,
  ...props
}) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        "font-heading text-base font-medium text-foreground",
        className
      )}
      {...props}
    />
  )
}

function SheetDescription({
  className,
  ...props
}) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn("text-sm text-muted-foreground", className)}
      {...props}
    />
  )
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
}
````

### Create `src/components/ui/skeleton.jsx`

Placeholder block for loading states.

**Copy the entire block into this file.**

````jsx
import { cn } from "cn"

function Skeleton({
  className,
  ...props
}) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

export { Skeleton }
````

## File coverage and source verification

This handbook contains **49 complete files** from the matching project ZIP. All code blocks were compared against the ZIP source, with only newline normalization applied. The npm-generated `package-lock.json` is deliberately not printed (copy it from the ZIP for reproducible installs or let npm generate it). The ZIP README is redundant with this guide. The ZIP and application behavior are unchanged.

Full runtime verification was not possible in the authoring environment because npm tarball downloads returned HTTP 403. The checks in each chapter are instructions and expected outcomes, not claimed execution results. Run them on your machine; do not skip a failed check.

