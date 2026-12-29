"use client";

import { useAdmin } from "@/components/providers/components/admin.provider";
import { useFetch } from "@/hooks/core/use-fetch";
import { LANDING_URL } from "@/lib/constants/site.constant";

const SCOPE_OF: Record<string, "BLOG_READ" | "BLOG_WRITE"> = {
  PLATFORM_BLOG_READ: "BLOG_READ",
  PLATFORM_BLOG_WRITE: "BLOG_WRITE",
  PLATFORM_BLOG_PUBLISH: "BLOG_WRITE",
};

export function useBlogScope() {
  const { can } = useAdmin();
  return {
    subdomain: "site",
    can: (action: string) => can(SCOPE_OF[action] ?? "BLOG_READ"),
    platform: { url: LANDING_URL },
  };
}

export const blogPath = (path: string): string => path;

export function useBlogImageUpload() {
  const fetchQuery = useFetch();
  return async (file: File): Promise<{ ref: string; url: string }> => {
    const data = await fetchQuery<{ createAdminBlogImageUpload: { uploadUrl: string; ref: string; url: string } }>({
      query: `mutation CreateAdminBlogImageUpload($input: AdminBlogImageUploadInput!) { createAdminBlogImageUpload(input: $input) { uploadUrl ref url } }`,
      variables: { input: { mimetype: file.type, sizeInBytes: file.size } },
    });
    const upload = data.createAdminBlogImageUpload;
    const response = await fetch(upload.uploadUrl, { method: "PUT", body: file, headers: { "content-type": file.type } });
    if (!response.ok) throw new Error("تعذّر رفع الصورة. يُرجى المحاولة مرة أخرى.");
    return { ref: upload.ref, url: upload.url };
  };
}
