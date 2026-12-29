# VP Fitness Studio — ₹29 Zumba Demo Landing Page

High-converting, responsive React + TypeScript + Tailwind CSS landing page built from the Stitch Zumba Demo design system.

**No online payment gateways are integrated.** Visitors submit their preferred date, batch time, name, WhatsApp number, and optional email to generate a pre-filled WhatsApp Click-to-Chat message and trigger Resend email notifications (admin alert + customer confirmation).

## Tech Stack
- **React 18 + TypeScript + Vite**
- **Tailwind CSS** (custom Stitch palette: `#F7FCEE`, `#ecffb6`, `#d6fb00`, `#00545f`, `#00363D`, `#2A5C63`)
- **Framer Motion** (smooth reveal animations & accordion transitions)
- **Lucide React** (clean iconography)
- **Resend API** (serverless endpoint at `/api/book-demo.ts`)
- **WhatsApp Click-to-Chat** (`wa.me` pre-filled booking message)

## Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```env
# Server-side only (NEVER expose in frontend code)
RESEND_API_KEY=
ADMIN_EMAIL=
FROM_EMAIL=VP Fitness Studio <onboarding@resend.dev>
STUDIO_WHATSAPP_NUMBER=

# Public client-side WhatsApp number (digits only with country code, e.g. 919876543210)
VITE_STUDIO_WHATSAPP_NUMBER=
```

## Scripts

```bash
npm install
npm run dev       # Start Vite dev server
npm run build     # Type-check & build for production
npm run lint      # Run ESLint
npm run preview   # Preview production build
```

## Serverless Email Endpoint (`/api/book-demo`)
The endpoint at `api/book-demo.ts` is ready for Vercel / Node serverless deployment. It reads `RESEND_API_KEY` and `ADMIN_EMAIL` strictly on the server and never exposes secrets to the browser.

