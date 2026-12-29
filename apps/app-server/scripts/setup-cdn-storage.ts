import 'dotenv/config';
import {
  CreateBucketCommand,
  HeadBucketCommand,
  PutBucketCorsCommand,
  PutBucketPolicyCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { CdnVisibility } from '@academyos/enums';

async function main() {
  const bucket = process.env.AWS_S3_BUCKET;
  const region = process.env.AWS_REGION;
  const endpoint = process.env.AWS_ENDPOINT_URL_S3 || undefined;
  if (!bucket || !region || !process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    throw new Error('AWS_S3_BUCKET و AWS_REGION و AWS_ACCESS_KEY_ID و AWS_SECRET_ACCESS_KEY لازم يبقوا في .env');
  }

  const s3 = new S3Client({
    region,
    endpoint,
    forcePathStyle: Boolean(endpoint),
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });

  const exists = await s3.send(new HeadBucketCommand({ Bucket: bucket })).then(
    () => true,
    () => false,
  );
  if (!exists) {
    await s3.send(
      new CreateBucketCommand({
        Bucket: bucket,
        ...(region === 'us-east-1' ? {} : { CreateBucketConfiguration: { LocationConstraint: region as never } }),
      }),
    );
  }
  console.log(`🪣 ${bucket} ${exists ? 'موجود' : 'اتعمل'}`);

  const origins = (process.env.CORS_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const allowedOrigins = origins.length ? origins : ['http://localhost:3000'];

  await s3.send(
    new PutBucketCorsCommand({
      Bucket: bucket,
      CORSConfiguration: {
        CORSRules: [
          {
            AllowedOrigins: allowedOrigins,
            AllowedMethods: ['PUT'],
            AllowedHeaders: ['*'],
            ExposeHeaders: ['ETag'],
            MaxAgeSeconds: 3000,
          },
          { AllowedOrigins: ['*'], AllowedMethods: ['GET', 'HEAD'], AllowedHeaders: ['*'], MaxAgeSeconds: 3000 },
        ],
      },
    }),
  ).then(
    () => console.log(`🌐 CORS: رفع من ${allowedOrigins.join(' · ')}`),
    (error: Error) => {
      if (error.name !== 'NotImplemented') throw error;
      console.log('🌐 CORS: التخزين ده بيظبطه على مستوى السيرفر (MinIO) — اتساب زي ما هو');
    },
  );

  if (process.argv.includes('--no-public-read')) {
    console.log('🔒 القراءة العامة متسابة — قدّام الـbucket CloudFront');
    return;
  }

  await s3.send(
    new PutBucketPolicyCommand({
      Bucket: bucket,
      Policy: JSON.stringify({
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'PublicReadForPublicPrefix',
            Effect: 'Allow',
            Principal: '*',
            Action: 's3:GetObject',
            Resource: `arn:aws:s3:::${bucket}/${CdnVisibility.PUBLIC}/*`,
          },
        ],
      }),
    }),
  ).catch((error: Error) => {
    if (error.name === 'AccessDenied') {
      throw new Error('Block Public Access رافض السياسة العامة — حط CloudFront قدّام الـbucket وشغّل بـ --no-public-read');
    }
    throw error;
  });
  console.log(`📖 قراءة عامة على ${CdnVisibility.PUBLIC}/* بس`);
}

main().catch((error: Error) => {
  console.error(`❌ ${error.message}`);
  process.exit(1);
});
