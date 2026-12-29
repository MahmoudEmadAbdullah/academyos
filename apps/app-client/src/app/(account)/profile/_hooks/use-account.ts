"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { useFetch } from "@/hooks/core/use-fetch";
import type {
  AuthUser,
  ChangePasswordResult,
  UpdateProfileInput,
} from "@/lib/types/auth";

import CHANGE_PASSWORD from "../_graphql/mutations/change-password";
import CONFIRM_AVATAR_UPLOAD from "../_graphql/mutations/confirm-avatar-upload";
import CREATE_AVATAR_UPLOAD from "../_graphql/mutations/create-avatar-upload";
import UPDATE_PROFILE from "../_graphql/mutations/update-profile";

export {
  USER_AVATAR_MAX_BYTES as AVATAR_MAX_BYTES,
  USER_AVATAR_MIMES as AVATAR_TYPES,
} from "@academyos/constants";

type ChangePasswordInput = { currentPassword: string; newPassword: string };

export function useChangePassword() {
  const fetchQuery = useFetch();

  return useMutation({
    mutationFn: (input: ChangePasswordInput) =>
      fetchQuery<{ changePassword: ChangePasswordResult }>({
        query: CHANGE_PASSWORD,
        variables: { input },
      }).then(
        (data) => data.changePassword,
      ),
  });
}

export function useUpdateProfile() {
  const fetchQuery = useFetch();
  const router = useRouter();

  return useMutation({
    mutationFn: (input: UpdateProfileInput) =>
      fetchQuery<{
        updateProfile: { success: boolean; message: string; user: AuthUser };
      }>({ query: UPDATE_PROFILE, variables: { input } }).then(
        (data) => data.updateProfile,
      ),
    onSuccess: () => router.refresh(),
  });
}

export function useUploadAvatar() {
  const fetchQuery = useFetch();
  const router = useRouter();

  return useMutation({
    mutationFn: async (file: File) => {
      const { createAvatarUpload: slot } = await fetchQuery<{
        createAvatarUpload: { uploadUrl: string; key: string };
      }>({
        query: CREATE_AVATAR_UPLOAD,
        variables: { input: { mimetype: file.type, sizeInBytes: file.size } },
      });

      const uploaded = await fetch(slot.uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      }).catch(() => null);
      if (!uploaded?.ok) throw new Error("UPLOAD_FAILED");

      const { confirmAvatarUpload } = await fetchQuery<{
        confirmAvatarUpload: { success: boolean; user: Pick<AuthUser, "_id" | "avatar" | "avatarUrl"> };
      }>({ query: CONFIRM_AVATAR_UPLOAD, variables: { input: { key: slot.key } } });
      return confirmAvatarUpload.user;
    },
    onSuccess: () => router.refresh(),
  });
}
