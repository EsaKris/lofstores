import './sales.css';
export default function Info({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return <div className="lp info">
    <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Source+Sans+3:wght@400;600;700&display=swap" />
    <header><a href="/">← Back to the offer</a><h1>{title}</h1><p>{lead}</p></header>
    <main>{children}</main>
    <footer><a href="/delivery">Delivery and payment</a> · <a href="/privacy">Privacy</a></footer>
  </div>;
}
