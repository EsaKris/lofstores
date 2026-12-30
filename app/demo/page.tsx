import Sales from '../Sales';
export const revalidate = 60;
export const metadata = { title: 'Demo', robots: { index: false, follow: false } };
export default function Demo() { return <Sales demo />; }
