import { authedRequest } from "./graphql-client";
import type { Platform } from "@/lib/types/platforms";

const PLATFORM_FIELDS = `
  _id
  scid
  name
  description
  subdomain
  url
  status
  owner
  createdAt
  logo { _id fileUrl }
  settings {
    country { _id name code }
    currency { _id currencyCode currencySymbol }
  }
`;

const MY_PLATFORMS = `
  query MyPlatforms {
    myPlatforms {
      success
      message
      data { ${PLATFORM_FIELDS} }
    }
  }
`;

export const getMyPlatforms = () =>
  authedRequest<{ myPlatforms: { data: Platform[] } }>(MY_PLATFORMS, undefined, {
    platform: null,
  }).then((data) => data.myPlatforms.data);

