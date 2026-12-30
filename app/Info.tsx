import './sales.css';
export default function Info({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return <div className="lp info">
    <header><a href="/">← Back to the offer</a><h1>{title}</h1><p>{lead}</p></header>
    <main>{children}</main>
    <footer><a href="/delivery">Delivery and payment</a> · <a href="/privacy">Privacy</a></footer>
  </div>;
}
