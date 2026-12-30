import { ApolloDriver, type ApolloDriverConfig } from '@nestjs/apollo';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { formatGatewayError } from './format-error';

const IS_PRODUCTION = process.env.NODE_ENV === 'production';

export const EXPOSE_SCHEMA =
  !IS_PRODUCTION || process.env.GRAPHQL_INTROSPECTION === 'true';

export const sharedGraphqlConfig: ApolloDriverConfig = {
  driver: ApolloDriver,
  sortSchema: true,
  introspection: EXPOSE_SCHEMA,
  playground: false,
  formatError: formatGatewayError(EXPOSE_SCHEMA),
  plugins: EXPOSE_SCHEMA
    ? [ApolloServerPluginLandingPageLocalDefault({ embed: true })]
    : [],
};
