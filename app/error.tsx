'use client';
export default function Error({ reset }: { reset: () => void }) { return <main style={{ textAlign: 'center', padding: 40, fontFamily: 'system-ui' }}><h1>Something went wrong</h1><p>Please try again.</p><button onClick={reset}>Try again</button></main>; }
