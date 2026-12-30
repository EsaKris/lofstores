export default function sitemap() { const site = process.env.SITE_URL || 'http://localhost:3000'; return ['', '/delivery', '/privacy'].map(p => ({ url: site + p })); }
