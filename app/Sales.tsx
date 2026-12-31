
import './sales.css';
import { db } from '@/lib/db';
import { naira } from '@/lib/config';
import { Countdown, Toasts, OfferAndForm, type Sale } from './Shop';
import Pixel from './Pixel';
import Analytics from './Analytics';
import { getSettings, type Packs } from '@/lib/settings';

export const title = 'Buy Original Bio-Oil 200ml in Nigeria | Special Bundle Offers';

export const describe = (PACKAGES: Packs) =>
  `Get Original Bio-Oil Skincare Oil 200ml in Nigeria. Buy one bottle for ${naira(PACKAGES.single.price)} or enjoy Buy 2 Get 1 Free for ${naira(PACKAGES.starter.price)} and Buy 4 Get 2 Free for ${naira(PACKAGES.popular.price)}.`;

// Add only genuine reviews, with the customer's permission.
const REVIEWS: {
  name: string;
  text: string;
  date: string;
  verified?: boolean;
  photo?: string;
}[] = [];

const PAINS = [
  ['Stretch marks', 'Marks on your tummy, hips or thighs can be on your mind when you dress. Bio-Oil helps improve their appearance.'],
  ['Scars', 'Old marks can stay noticeable long after healing. Regular use helps improve how scars look.'],
  ['Uneven skin tone', 'Patchy-looking areas can be frustrating. Bio-Oil helps improve the appearance of uneven tone.'],
  ['Dry, rough skin', 'Skin that feels tight or rough needs moisture. Bio-Oil helps leave it soft and smooth.']
];

const faq = (PACKAGES: Packs) => [
  ['What is Bio-Oil used for?', 'It helps improve the appearance of scars, stretch marks and uneven skin tone, and moisturises dry skin.'],
  ['Can I buy just one bottle?', `Yes. One bottle is ${naira(PACKAGES.single.price)}.`],
  ['How many bottles do I get in each offer?', 'One, three or six bottles.'],
  ['How much is one bottle?', naira(PACKAGES.single.price)],
  ['What is Buy 2 Get 1 Free?', `You receive 3 bottles for ${naira(PACKAGES.starter.price)}.`],
  ['What is Buy 4 Get 2 Free?', `You receive 6 bottles for ${naira(PACKAGES.popular.price)}.`],
  ['Can it completely remove stretch marks?', 'No. It helps improve their appearance but does not permanently remove them.'],
  ['Can I use it on my face?', 'It can be used on face and body. Follow the pack instructions, patch test first and avoid broken skin.'],
  ['How long before I see results?', 'It varies from person to person. Apply twice daily for three months or more.'],
  ['How do I order?', 'Fill the order form. A representative calls to confirm.'],
  ['Do you deliver outside Lagos?', 'Yes, to all 36 states and FCT Abuja.'],
  ['How do I pay?', 'Pay on delivery.']
];

const SEEN = [
  ['Light feel', 'Reviewers on Purplle often describe it as non-greasy and quick to absorb.', 'https://www.purplle.com/product/bio-oil-200-ml-specialist-skin-care-oil-scars-stretch-mark-ageing-uneven-skin-tone-94-12/reviews'],
  ['Scars and stretch marks', 'Walmart’s review summary mentions a visible improvement and a mild scent.', 'https://walmart.com/reviews/product/22374240'],
  ['Results vary', 'Reviews on ProductReview.com.au are mixed, and some report face irritation. Patch test first.', 'https://www.productreview.com.au/listings/bio-oil']
];

// Drop the real file into public/images and it covers the placeholder.
const Slot = ({
  file,
  label
}: {
  file: string;
  label: string;
}) => (
  <div className="slot">
    <span>{label}<br />(placeholder)</span>
    <i style={{ backgroundImage: `url(/images/${file}.jpg)` }} />
  </div>
);

export default async function Sales({ demo = false }: { demo?: boolean }) {
  const s = await getSettings();
  const PACKAGES = s.packages;
  const FAQ = faq(PACKAGES);
  const description = describe(PACKAGES);

  const { data: c } = await db
    .from('campaign')
    .select('*')
    .maybeSingle();

  let sales: Sale[] = demo
    ? [
        { state: 'Lagos', package: 'starter' },
        { state: 'FCT Abuja', package: 'popular' },
        { state: 'Benue', package: 'single' }
      ]
    : [];

  if (!demo && c?.notifications) {
    // Real confirmed orders only; no names, phones or addresses.
    const { data } = await db
      .from('orders')
      .select('state,package')
      .in('status', ['confirmed', 'with_agent', 'delivered_paid'])
      .gte(
        'created_at',
        new Date(Date.now() - 7 * 864e5).toISOString()
      )
      .order('created_at', { ascending: false })
      .limit(15);

    sales = (data || []) as Sale[];
  }

  const reviews =
    REVIEWS.length || !demo
      ? REVIEWS
      : Array.from({ length: 12 }, (_, i) => ({
          name: `Sample customer ${i + 1}`,
          text: 'Sample placeholder. Replace with a genuine review, photo or video.',
          date: 'Sample'
        }));

  const endsAt = c?.ends_at || null;

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: 'Bio-Oil Skincare Oil 200ml',
    description,
    image: `${process.env.SITE_URL || ''}/images/bio-oil.png`,
    brand: {
      '@type': 'Brand',
      name: 'Bio-Oil'
    },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'NGN',
      lowPrice: PACKAGES.single.price,
      highPrice: PACKAGES.popular.price,
      offerCount: 3,
      offers: Object.values(PACKAGES).map(p => ({
        '@type': 'Offer',
        name: `${p.qty} x 200ml`,
        price: p.price,
        priceCurrency: 'NGN',
        url: process.env.SITE_URL || '/'
      }))
    }
  };

  const cta = (
    <>
      <a className="cta" href="#order">Order your Bio-Oil now</a>
      <a className="cta alt" href="#offers">View special offers</a>
    </>
  );

  return (
    <div className="lp">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />

      <link
        rel="stylesheet"
        precedence="default"
        href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;500;600;700&family=Source+Sans+3:wght@400;600;700&display=swap"
      />

      {!demo && (
        <>
          <Pixel id={s.pixel} />
          <Analytics id={s.ga} />
        </>
      )}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQ.map(([name, text]) => ({
              '@type': 'Question',
              name,
              acceptedAnswer: {
                '@type': 'Answer',
                text
              }
            }))
          })
        }}
      />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(ld)
        }}
      />

      <div className="bar">{s.banner}</div>

      <img
        className="wide"
        src="/images/banner.jpg"
        alt="Bio-Oil multipurpose skincare oil, dermatologist recommended"
      />

      <section>
        <h1>{s.headline}</h1>

        <p className="mid">
          <span className="tag">
            Pay on delivery: no payment until your order reaches you
          </span>
        </p>

        <div className="cols">
          <img
            className="shot"
            src="/images/bio-oil.png"
            alt="Original Bio-Oil Skincare Oil 200ml bottle and box"
          />

          <div className="mid">
            <p>{s.intro}</p>
            <s>{naira(PACKAGES.single.was)}</s>
            <div className="price">
              From {naira(PACKAGES.single.price)}
            </div>
            <span className="tag">Buy 4, get 2 free</span>
            <Countdown endsAt={endsAt} />
            {cta}
          </div>
        </div>
      </section>

      <section>
        <h2>Does this sound like you?</h2>

        <div className="cols">
          {PAINS.map(([h, t]) => (
            <div className="box" key={h}>
              <h3>{h}</h3>
              <p>{t}</p>
            </div>
          ))}
        </div>

        <img
          className="wide"
          src="/images/concerns.jpg"
          alt="Bio-Oil for stretch marks, scars, uneven skin tone and dehydrated skin"
          loading="lazy"
        />
      </section>

      <section>
        <h2>Meet your new skincare routine essential</h2>

        <div className="cols">
          <img
            className="shot"
            src="/images/bio-oil.png"
            alt="Bio-Oil Skincare Oil 200ml"
            loading="lazy"
          />

          <ul>
            {[
              'Helps improve the appearance of scars',
              'Helps improve the appearance of stretch marks',
              'Helps improve the appearance of uneven skin tone',
              'Moisturises dry skin',
              'Leaves skin feeling soft and smooth',
              'Easy to add to your daily routine'
            ].map(b => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      </section>

      <section>
        <h2>Three simple steps</h2>

        <div className="cols">
          {[
            'Apply a few drops to your fingers or directly to the skin.',
            'Massage in for 30 seconds or more until absorbed.',
            'Apply twice daily for three months or more.'
          ].map((t, n) => (
            <img
              key={n}
              className="wide"
              src={`/images/step-${n + 1}.jpg`}
              alt={`Step ${n + 1}: ${t}`}
              loading="lazy"
            />
          ))}
        </div>
      </section>

      <section>
        <img
          className="wide"
          src="/images/free-from.jpg"
          alt="Vegan friendly, recyclable package, cruelty free. Free from parabens, phthalates, preservatives and steroids"
          loading="lazy"
        />
      </section>

      {/* UPDATED: Actual before-and-after images */}
      <section>
        <h2>Before and after</h2>

        <div className="pairs">
          {['ba1', 'ba2', 'ba3', 'ba4'].map(file => (
            <div className="slot" key={file}>
              <img
                src={`/images/${file}.jpeg`}
                alt={`Bio-Oil before and after comparison ${file}`}
                loading="lazy"
              />
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2>Orders on WhatsApp</h2>

        <div className="pairs">
          {[1, 2, 3, 4].map(n => (
            <Slot
              key={n}
              file={`whatsapp-${n}`}
              label="WhatsApp order screenshot"
            />
          ))}
        </div>
      </section>

      <section>
        <h2>What reviewers on other websites say</h2>

        <p className="mid">
          Summaries of public reviews of Bio-Oil, not of orders from this store.
        </p>

        <div className="cols">
          {SEEN.map(([h, t, u]) => (
            <div className="box" key={h}>
              <h3>{h}</h3>
              <p>{t}</p>
              <a
                href={u}
                target="_blank"
                rel="noopener noreferrer nofollow"
              >
                Read the reviews
              </a>
            </div>
          ))}
        </div>
      </section>

      {reviews.length > 0 && (
        <section>
          <h2>What customers say</h2>

          <div className="cols">
            {reviews.map((r: any) => (
              <div className="box" key={r.name + r.date}>
                {r.photo && (
                  <img
                    src={r.photo}
                    alt={`Photo from ${r.name}`}
                    loading="lazy"
                    style={{ width: '100%' }}
                  />
                )}

                <p>{r.text}</p>
                <b>{r.name}</b>{' '}
                <small>
                  {r.date}
                  {r.verified ? ' · Verified purchase' : ''}
                </small>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h2>Why order from us?</h2>

        <div className="cols">
          {[
            'Original Bio-Oil product',
            'Buy one bottle or a bundle',
            'Delivery to all 36 states and FCT',
            'We call to confirm before dispatch'
          ].map(t => (
            <div className="box mid" key={t}>
              <b>{t}</b>
            </div>
          ))}
        </div>
      </section>

      <OfferAndForm packages={PACKAGES} />

      <section>
        <h2>Questions and answers</h2>

        {FAQ.map(([q, a]) => (
          <details key={q}>
            <summary>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </section>

      <section className="mid">
        <h2>Your skincare routine deserves the best!</h2>
        <p>
          Choose your preferred Bio-Oil package and enjoy our special promotional prices.
        </p>

        <Countdown endsAt={endsAt} />

        <a className="cta" href="#order">Order now</a>
      </section>

      <p className="mid">
        {s.whatsapp && (
          <>
            <a
              href={`https://wa.me/${s.whatsapp.replace(/^\+/, '').replace(/^0/, '234')}`}
            >
              Chat with us on WhatsApp
            </a>
            {' · '}
          </>
        )}

        <a href="/delivery">Delivery and payment</a>
        {' · '}
        <a href="/privacy">Privacy</a>
      </p>

      <div className="sticky">
        <span>
          Bio-Oil 200ml from <b>{naira(PACKAGES.single.price)}</b>
        </span>
        <a href="#order">Order now</a>
      </div>

      <Toasts sales={sales} demo={demo} />
    </div>
  );
}
