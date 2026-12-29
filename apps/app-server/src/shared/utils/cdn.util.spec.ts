import { storageEndpoint } from './cdn.util';

describe('storageEndpoint', () => {
  it.each([
    ['http://localhost:4566', 'http://127.0.0.1:4566'],
    ['http://LOCALHOST:4566/', 'http://127.0.0.1:4566/'],
    ['http://localhost', 'http://127.0.0.1'],
    ['https://localhost/path', 'https://127.0.0.1/path'],
  ])('%s ← %s', (raw, expected) => {
    expect(storageEndpoint(raw)).toBe(expected);
  });

  it.each(['http://127.0.0.1:4566', 'https://s3.eu-central-1.amazonaws.com', 'http://localhost.example.com:9000', 'http://minio:9000', 'https://cdn.academyos.example'])(
    'مابيتلمسش: %s',
    (raw) => {
      expect(storageEndpoint(raw)).toBe(raw);
    },
  );

  it('الفاضي ← undefined', () => {
    expect(storageEndpoint('  ')).toBeUndefined();
    expect(storageEndpoint(undefined)).toBeUndefined();
  });
});
