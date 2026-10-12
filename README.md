# qa-nextjs-clean

Example repository for publishing a Next.js app with the platform's template. It brings
no Dockerfile of its own.

- `NEXT_PUBLIC_API_URL`: the instance's URL, read when the app is built and shown on the
  home page.
- `QA_API_KEY` (optional): a key read only when the app runs, on the server, in
  `/api/status`. That route answers whether it is set, never its value.
