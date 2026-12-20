import type { Metadata } from 'next';
// @ts-expect-error Next.js handles global CSS side-effect imports.
import './globals.css';
export const metadata: Metadata = { title: 'Campus Table | Good food, better company', description: 'Find your seat at the table. A Swiggy Dineout inspired campus dining concept.', robots: { index: false, follow: false } };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
