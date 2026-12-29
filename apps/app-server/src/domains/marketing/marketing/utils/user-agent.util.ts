export interface ClickDevice {
  device: 'mobile' | 'tablet' | 'desktop';
  os: string | null;
  inApp: string | null;
  bot: boolean;
  botName: string | null;
}

const BOTS: [RegExp, string][] = [
  [/facebookexternalhit|facebookcatalog|meta-externalagent/i, 'facebook'],
  [/whatsapp/i, 'whatsapp'],
  [/telegrambot/i, 'telegram'],
  [/twitterbot/i, 'x'],
  [/linkedinbot/i, 'linkedin'],
  [/slackbot|slack-imgproxy/i, 'slack'],
  [/discordbot/i, 'discord'],
  [/skypeuripreview/i, 'skype'],
  [/googlebot|google-inspectiontool|adsbot-google|mediapartners-google|apis-google/i, 'google'],
  [/bingbot|bingpreview/i, 'bing'],
  [/yandex/i, 'yandex'],
  [/baiduspider/i, 'baidu'],
  [/applebot/i, 'apple'],
  [/bytespider|tiktokspider/i, 'bytedance'],
  [/snapchat.*preview|snap url preview/i, 'snapchat'],
  [/curl\/|wget\/|python-requests|python-urllib|go-http-client|okhttp|axios\/|node-fetch|headlesschrome|phantomjs|bot\b|crawler|spider/i, 'other'],
];

const IN_APP: [RegExp, string][] = [
  [/instagram/i, 'instagram'],
  [/fban|fbav|fb_iab|fbios/i, 'facebook'],
  [/musical_ly|bytedancewebview|tiktok/i, 'tiktok'],
  [/snapchat/i, 'snapchat'],
  [/linkedinapp/i, 'linkedin'],
  [/\btelegram/i, 'telegram'],
  [/; wv\)/i, 'webview'],
];

export function readClickDevice(userAgent: string | null | undefined): ClickDevice {
  const ua = (userAgent ?? '').slice(0, 600);
  if (!ua.trim()) return { device: 'desktop', os: null, inApp: null, bot: true, botName: 'empty' };

  const bot = BOTS.find(([pattern]) => pattern.test(ua));
  const os = /android/i.test(ua)
    ? 'android'
    : /iphone|ipad|ipod/i.test(ua)
      ? 'ios'
      : /windows/i.test(ua)
        ? 'windows'
        : /mac os x|macintosh/i.test(ua)
          ? 'macos'
          : /linux/i.test(ua)
            ? 'linux'
            : null;
  const tablet = /ipad|tablet|(android(?!.*mobile))/i.test(ua);
  const mobile = !tablet && /mobi|iphone|ipod|android/i.test(ua);

  return {
    device: tablet ? 'tablet' : mobile ? 'mobile' : 'desktop',
    os,
    inApp: IN_APP.find(([pattern]) => pattern.test(ua))?.[1] ?? null,
    bot: Boolean(bot),
    botName: bot?.[1] ?? null,
  };
}
