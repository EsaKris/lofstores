import Info from '../Info';
export const metadata = { title: 'Your Privacy Matters | Bio-Oil offer', description: 'What we collect when you order, how we use it and how we keep it safe.', alternates: { canonical: '/privacy' }, robots: { index: true, follow: true } };
export default function Privacy() {
  return <Info title="Your Privacy Matters" lead="Your trust means everything to us. When you place an order with us, we collect only the information needed to process your request, confirm your details and get your order safely to you.">
    <article className="box"><h2>The information we collect</h2><p>When placing an order, you may be asked to provide your:</p>
      <ul className="chips2">{['Name', 'Phone number', 'Email address', 'Delivery address'].map(x => <li key={x}>{x}</li>)}</ul></article>
    <article className="box"><h2>How we use your information</h2><p>Your details help us to:</p>
      <ul className="ticks">{['Contact you to confirm your order.', 'Arrange and complete your delivery.', 'Keep you updated about your order when necessary.', 'Improve your shopping experience and our services.'].map(x => <li key={x}>{x}</li>)}</ul></article>
    <article className="box"><h2>Keeping your information safe</h2><p>We take reasonable steps to protect your personal information and ensure it is only accessed by authorised people who need it to process and deliver your order.</p><p><b>We do not sell your personal information to third parties.</b></p></article>
    <article className="box"><h2>Services that help us</h2><p>Order details are stored with Supabase and backed up in Google Sheets, and order emails are sent through Resend. We use Meta Pixel and Google Analytics, which use cookies, to measure visits and adverts. When an order is paid, we send Meta its value and a scrambled (hashed) form of your phone number.</p></article>
    <aside className="band"><h2>Have a question or need assistance?</h2><p>If you would like to access, correct or request the deletion of your personal information, please contact our customer support team through the phone number used to reach you about your order.</p></aside>
    <p className="mid">Thank you for choosing us. We appreciate your trust.</p>
  </Info>;
}
