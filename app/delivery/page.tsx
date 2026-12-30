import Info from '../Info';
export const metadata = { title: 'Delivery and Payment | Bio-Oil 200ml in Nigeria', description: 'Pay on delivery, with delivery to all 36 states and FCT Abuja.', alternates: { canonical: '/delivery' }, robots: { index: true, follow: true } };
const STEPS = [['Choose your offer', 'Browse our available packages and select the one that works best for you.'], ['Place your order', 'Fill out the simple order form with your contact and delivery details.'], ['Confirm your order', 'Our representative will call you to verify your details and arrange delivery.'], ['Receive and pay', 'Your order is delivered right to your doorstep. Simply pay when it arrives.']];
export default function Delivery() {
  return <Info title="Delivery & Payment" lead="We deliver to your doorstep.">
    <article className="box mid"><p>No matter where you are in Nigeria, getting your order is easy. We deliver across all <b>36 states and the Federal Capital Territory, Abuja.</b></p></article>
    <h2>How to order</h2>
    <ol className="steps">{STEPS.map(([h, t]) => <li key={h} className="box"><h3>{h}</h3><p>{t}</p></li>)}</ol>
    <aside className="band"><h2>Pay only when your order arrives.</h2><p>No upfront payment. No unnecessary complications. Place your order, receive it, and pay on delivery.</p><a className="cta" href="/#offers">Explore Our Offers</a></aside>
  </Info>;
}
