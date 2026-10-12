import './globals.css'

export const metadata = {
  title: 'QA app: Next.js',
  description: 'Example repository published with the Next.js template.',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
