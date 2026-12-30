import '../sales.css';
export const metadata = { title: 'Privacy | Bio-Oil offer', alternates: { canonical: '/privacy' }, robots: { index: true, follow: true } };
export default function Privacy() {
  return <div className="lp"><section><h1>Privacy</h1>
    <p>When you order, we collect your name, phone numbers, email (if given) and delivery address to confirm and deliver your order. Our sales staff and delivery agents see what they need for this.</p>
    <p>Orders are stored with our database provider (Supabase), with a backup copy in Google Sheets.</p>
    <p>We use the Meta Pixel to measure our adverts. It uses cookies, and when an order is paid we send Meta the amount and a scrambled (hashed) form of your phone number.</p>
    <p>We also use Google Analytics, which uses cookies, to count visits and orders. If you give an email address, we send order updates through Resend.</p>
    <p>To see, correct or delete your details, contact us using the number we call you from.</p><p><a href="/">Back to the offer</a></p></section></div>;
}
