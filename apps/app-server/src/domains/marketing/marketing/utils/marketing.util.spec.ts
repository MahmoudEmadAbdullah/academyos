import { canonicalSource, normalizeAttribution, normalizePath, normalizeTag, referrerHost } from './attribution.util';
import { allowedDestination } from './marketing-code.util';
import { readClickDevice } from './user-agent.util';
import { allocateCost, deriveMetrics, EMPTY_FUNNEL } from './marketing-metrics.util';

describe('normalizeTag', () => {
  it('lowercases every field and folds source aliases', () => {
    expect(normalizeTag({ utm_source: 'FB', utm_medium: 'Paid', utm_campaign: 'Spring_Sale', utm_content: 'Video-A' })).toEqual({
      source: 'facebook',
      medium: 'paid',
      campaign: 'spring_sale',
      content: 'video-a',
      term: null,
    });
  });

  it('accepts bare keys like the cookie writes them', () => {
    expect(normalizeTag({ source: 'tiktok', campaign: 'r7m2k' })?.campaign).toBe('r7m2k');
  });

  it('drops placeholder values and unfilled ad-platform macros', () => {
    expect(normalizeTag({ utm_source: '(not set)', utm_campaign: '{{campaign.name}}' })).toBeNull();
    expect(normalizeTag({ utm_source: 'google', utm_campaign: 'null' })).toEqual(expect.objectContaining({ source: 'google', campaign: null }));
  });

  it('needs a source or a campaign — content alone is not attribution', () => {
    expect(normalizeTag({ utm_content: 'video' })).toBeNull();
  });

  it('drops markup instead of trimming it into a fake value', () => {
    expect(normalizeTag({ utm_source: '<script>', utm_campaign: '"x"' })).toBeNull();
  });

  it('caps the length', () => {
    expect(normalizeTag({ utm_source: 'meta', utm_campaign: 'x'.repeat(300) })?.campaign?.length).toBeLessThanOrEqual(120);
  });

  it('decodes percent-encoded Arabic once', () => {
    expect(normalizeTag({ utm_source: 'meta', utm_campaign: '%D8%B1%D9%85%D8%B6%D8%A7%D9%86' })?.campaign).toBe('رمضان');
  });
});

describe('canonicalSource', () => {
  it('matches subdomains of known hosts', () => {
    expect(canonicalSource('m.facebook.com')).toBe('facebook');
    expect(canonicalSource('l.instagram.com')).toBe('instagram');
    expect(canonicalSource('newsletter')).toBe('newsletter');
  });
});

describe('normalizeAttribution', () => {
  it('keeps first unknown instead of copying last', () => {
    const result = normalizeAttribution({ last: { utm_source: 'meta', utm_campaign: 'r7m2k' } });
    expect(result.last?.source).toBe('meta');
    expect(result.first).toBeNull();
  });

  it('keeps the raw values next to the cleaned ones', () => {
    const result = normalizeAttribution({ last: { utm_source: 'FB' } });
    expect(result.raw.last?.source).toBe('FB');
    expect(result.last?.source).toBe('facebook');
  });

  it('accepts only a 24-hex click id', () => {
    expect(normalizeAttribution({ click: '65a1b2c3d4e5f6a7b8c9d0e1' }).click).toBe('65a1b2c3d4e5f6a7b8c9d0e1');
    expect(normalizeAttribution({ click: '{"$ne":null}' }).click).toBeNull();
  });

  it('keeps only known ad click ids', () => {
    const result = normalizeAttribution({
      adIds: [
        { key: 'FBCLID', value: 'IwAR3x_y-Z' },
        { key: 'evil', value: 'x' },
        { key: 'gclid', value: '<b>' },
      ],
    });
    expect(result.adIds).toEqual({ fbclid: 'IwAR3x_y-Z' });
  });

  it('validates the closed survey lists', () => {
    const result = normalizeAttribution({ heardFrom: 'colleague', segment: 'center', students: 'gt_1000', subject: '  رياضيات  ' });
    expect(result).toEqual(expect.objectContaining({ heardFrom: 'colleague', segment: 'center', students: 'gt_1000', subject: 'رياضيات' }));
    expect(normalizeAttribution({ heardFrom: 'hacker', segment: 1 }).heardFrom).toBeNull();
  });

  it('never throws on garbage', () => {
    expect(() => normalizeAttribution(null)).not.toThrow();
    expect(() => normalizeAttribution({ last: 5 as never, page: 'x' as never, adIds: 'x' as never })).not.toThrow();
  });

  it('cleans the page and its button', () => {
    expect(normalizeAttribution({ page: { kind: 'landing', slug: '/pricing/', cta: 'Plan-Kayan' } }).page).toEqual({
      kind: 'landing',
      slug: 'pricing',
      cta: 'plan-kayan',
    });
    expect(normalizeAttribution({ page: { kind: 'other', slug: 'x' } }).page).toBeNull();
  });
});

describe('normalizePath / referrerHost', () => {
  it('keeps a relative path without the query', () => {
    expect(normalizePath('/ar/pricing?utm_source=x')).toBe('/ar/pricing');
    expect(normalizePath('https://academyos.example/ar?x=1')).toBe('/ar');
    expect(normalizePath('javascript:alert(1)')).toBeNull();
  });

  it('keeps only the host of the referrer', () => {
    expect(referrerHost('https://www.google.com/search?q=secret')).toBe('google.com');
    expect(referrerHost('nonsense')).toBeNull();
  });
});

describe('deriveMetrics', () => {
  it('returns null, not zero, when dividing by nothing', () => {
    const metrics = deriveMetrics(EMPTY_FUNNEL, 0);
    expect(metrics.cacMinor).toBeNull();
    expect(metrics.roas).toBeNull();
    expect(metrics.signupRate).toBeNull();
    expect(metrics.lowSample).toBe(true);
  });

  it('computes CAC, CPL and both ROAS figures', () => {
    const metrics = deriveMetrics(
      { ...EMPTY_FUNNEL, visitors: 400, signups: 40, customers: 4, firstRevenueMinor: 200_000, laterRevenueMinor: 100_000, matured: 20 },
      100_000,
    );
    expect(metrics.signupRate).toBe(0.1);
    expect(metrics.cplMinor).toBe(2_500);
    expect(metrics.cacMinor).toBe(25_000);
    expect(metrics.roas).toBe(2);
    expect(metrics.roasToDate).toBe(3);
    expect(metrics.maturity).toBe(0.5);
    expect(metrics.lowSample).toBe(false);
  });
});

describe('allocateCost', () => {
  it('splits a span proportionally across the report range', () => {
    expect(allocateCost([{ from: '2026-10-01', to: '2026-10-10', amountMinor: 10_000 }], { from: '2026-10-06', to: '2026-10-20' })).toBe(5_000);
  });

  it('ignores spans outside the range and broken spans', () => {
    expect(
      allocateCost(
        [
          { from: '2026-09-01', to: '2026-09-30', amountMinor: 9_000 },
          { from: '2026-10-05', to: '2026-10-01', amountMinor: 9_000 },
          { from: 'bad', to: '2026-10-01', amountMinor: 9_000 },
        ],
        { from: '2026-10-01', to: '2026-10-31' },
      ),
    ).toBe(0);
  });
});


describe('readClickDevice', () => {
  it('flags link-preview bots', () => {
    expect(readClickDevice('facebookexternalhit/1.1').bot).toBe(true);
    expect(readClickDevice('WhatsApp/2.23.20.0').botName).toBe('whatsapp');
    expect(readClickDevice('').bot).toBe(true);
  });

  it('spots the Instagram in-app browser on iOS', () => {
    const device = readClickDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Instagram 300.0');
    expect(device).toEqual(expect.objectContaining({ device: 'mobile', os: 'ios', inApp: 'instagram', bot: false }));
  });

  it('reads a desktop browser', () => {
    expect(readClickDevice('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36')).toEqual(
      expect.objectContaining({ device: 'desktop', os: 'windows', inApp: null, bot: false }),
    );
  });
});

describe('allowedDestination', () => {
  const hosts = ['academyos.example', 'localhost'];
  it('accepts our https hosts and their subdomains', () => {
    expect(allowedDestination('https://academyos.example/ar/pricing', hosts)).not.toBeNull();
    expect(allowedDestination('https://app.academyos.example/register', hosts)).not.toBeNull();
    expect(allowedDestination('http://localhost:3200/ar', hosts)).not.toBeNull();
  });

  it('refuses other hosts, look-alikes and plain http', () => {
    expect(allowedDestination('https://evil.com/?x=academyos.example', hosts)).toBeNull();
    expect(allowedDestination('https://academyos.example.evil.com', hosts)).toBeNull();
    expect(allowedDestination('http://academyos.example', hosts)).toBeNull();
    expect(allowedDestination('javascript:alert(1)', hosts)).toBeNull();
    expect(allowedDestination('https://user:pass@academyos.example', hosts)).toBeNull();
  });
});
