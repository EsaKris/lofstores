import { getSettings } from '@/lib/settings';
import Sales, { title, describe } from './Sales';
export const revalidate = 60;   // served from a saved copy, refreshed every minute
export async function generateMetadata() {
  const description = describe((await getSettings()).packages);
  return { verification: { google: process.env.GOOGLE_SITE_VERIFICATION }, metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'), title, description, alternates: { canonical: '/' }, robots: { index: true, follow: true }, openGraph: { title, description, type: 'website', url: '/', locale: 'en_NG', siteName: 'Bio-Oil Offer', images: [{ url: '/images/share.jpg', width: 1200, height: 630, alt: 'Bio-Oil 200ml, pay on delivery' }] }, twitter: { card: 'summary_large_image', title, description, images: ['/images/share.jpg'] } };
}
export default function Home() { return <Sales />; }
