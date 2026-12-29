import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { assetUrl } from 'src/shared/utils/cdn.util';
import { MongooseModule } from '@nestjs/mongoose';
import { Country, CountrySchema } from './schemas/country.schema';
import {
  FindAllCountriesService,
  FindCountryByIdService,
  FindCountryByCodeService,
  FindCountriesByIdsService,
} from './services';

const services = [
  FindAllCountriesService,
  FindCountryByIdService,
  FindCountryByCodeService,
  FindCountriesByIdsService,
];

@Module({
  imports: [
    MongooseModule.forFeatureAsync([
      {
        name: Country.name,
        inject: [ConfigService],
        useFactory: (config: ConfigService) => {
          const schema = CountrySchema;
          const cdn = config.get<string>('cdn');

          const imageSchema = (schema.path('image') as any).schema;
          imageSchema.virtual('imageUrl').get(function (this: any) {
            return assetUrl(cdn, 'system/assets', this.image);
          });

          return schema;
        },
      },
    ]),
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})

export class CountriesModule {}
