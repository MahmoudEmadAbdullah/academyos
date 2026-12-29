import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { id, toMajor } from '../tool.helpers';
import { OfferScope, PlatformAction } from '@academyos/enums';

type Titled = { title?: string } | null | undefined;

export const listOffersTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_OFFERS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listOffers',
      description:
        'يعرض عروض الأسعار: اسم العرض، بيفتح إيه (كورس واحد · باقة كورسات · كل الكورسات)، السعر، ومدّة الوصول بالأيام. استخدمها لـ«أسعاري»، «العروض»، «الباقات»، «سعر كورس كذا».',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const offers = await ctx.services.findPlatformOffers.execute(
        ctx.platformId,
      );
      return {
        offers: offers.map((offer) => {
          const single = (offer.course as unknown as Titled)?.title;
          const bundle = (offer.courses as unknown as Titled[])
            .map((course) => course?.title)
            .filter(Boolean);
          return {
            id: id(offer._id),
            title: offer.title,
            scope: offer.scope,
            courses:
              offer.scope === OfferScope.COURSE
                ? single
                  ? [single]
                  : []
                : bundle,
            price: toMajor(offer.priceMinor),
            currency: ctx.currency,
            durationDays: offer.durationDays ?? null,
            active: offer.active,
          };
        }),
        currency: ctx.currency,
      };
    } catch (error) {
      return toolFailure('list_offers_failed', error);
    }
  },
};
