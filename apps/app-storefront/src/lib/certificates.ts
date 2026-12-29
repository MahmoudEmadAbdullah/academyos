import 'server-only';
import { cache } from 'react';
import { ApiError, gql } from './api';
import { resolveHost } from './host';
import { CERTIFICATE, MY_CERTIFICATES } from './queries';
import { studentRequest } from './student-session';

export interface Certificate {
  code: string;
  rawCode: string;
  studentNameAr: string;
  studentNameEn: string;
  courseTitle: string;
  platformName: string;
  issuedAt: string;
}

export const getCertificate = cache(async (code: string): Promise<Certificate | null> => {
  try {
    const data = await gql<{ certificate: { certificate: Certificate } }>(CERTIFICATE, {
      variables: { code },
      revalidate: 60,
    });
    return data.certificate.certificate;
  } catch (error) {
    if (error instanceof ApiError && (error.statusCode === 404 || error.code === 'NOT_FOUND')) return null;
    throw error;
  }
});

export async function getMyCertificates(): Promise<Certificate[]> {
  try {
    const data = await studentRequest<{ myCertificates: { certificates: Certificate[] } }>(MY_CERTIFICATES, {
      host: await resolveHost(),
    });
    return data.myCertificates.certificates;
  } catch {
    return [];
  }
}

export const formatIssued = (iso: string, lang: 'ar' | 'en'): string =>
  new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
