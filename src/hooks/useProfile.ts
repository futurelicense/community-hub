import { clearSessionCache } from "@/lib/session-cache";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const AVATAR_BUCKET = "avatars";
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

function profileQueryKey(userId: string) {
  return ["profile", userId] as const;
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (input: {
      full_name?: string | null;
      phone?: string | null;
      avatar_url?: string | null;
    }) => {
      if (!user) throw new Error("Not signed in");
      const { error } = await supabase.from("profiles").update(input).eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      clearSessionCache("profile:");
      if (user) qc.invalidateQueries({ queryKey: profileQueryKey(user.id) });
    },
  });
}

export function useUploadAvatar() {
  const qc = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (file: File) => {
      if (!user) throw new Error("Not signed in");
      if (!ALLOWED_TYPES.has(file.type)) {
        throw new Error("Use a JPG, PNG, or WebP image");
      }
      if (file.size > MAX_AVATAR_BYTES) {
        throw new Error("Image must be under 2 MB");
      }

      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const path = `${user.id}/avatar.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, file, { upsert: true, contentType: file.type, cacheControl: "3600" });
      if (uploadErr) throw uploadErr;

      const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
      const avatarUrl = `${data.publicUrl}?v=${Date.now()}`;

      const { error } = await supabase
        .from("profiles")
        .update({ avatar_url: avatarUrl })
        .eq("id", user.id);
      if (error) throw error;

      return avatarUrl;
    },
    onSuccess: () => {
      clearSessionCache("profile:");
      if (user) qc.invalidateQueries({ queryKey: profileQueryKey(user.id) });
    },
  });
}

export function useUpdatePassword() {
  return useMutation({
    mutationFn: async (password: string) => {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
    },
  });
}
