This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

Deploy this folder as the Vercel project root. Add these environment variables in
Vercel project settings before building:

- `NEXT_PUBLIC_API_URL`: deployed API URL ending in `/api`
- `NEXT_PUBLIC_SOCKET_URL`: deployed API server origin, without `/api`

The Express API and Socket.IO server in `../server` need a separate Node.js host
that supports persistent WebSocket connections. Set its `CLIENT_URL` to the
deployed Vercel site URL, and configure `MONGO_URI`, `JWT_SECRET`, and
`JWT_EXPIRES_IN` on that host. Do not commit environment files or secrets.
