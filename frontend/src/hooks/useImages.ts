import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function useImages(page = 1, search?: string) {
  return useQuery({
    queryKey: ["images", page, search],
    queryFn: () => api.getImages(page, 20, search),
    staleTime: 30000,
  });
}

export function useImage(id: string | null) {
  return useQuery({
    queryKey: ["image", id],
    queryFn: () => api.getImage(id!),
    enabled: !!id,
  });
}

export function useUploadImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      file,
      description,
      onProgress,
    }: {
      file: File;
      description?: string;
      onProgress?: (progress: number) => void;
    }) => api.uploadImage(file, description, onProgress),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["images"] });
    },
  });
}

export function useDeleteImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.deleteImage(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["images"] });
    },
  });
}

export function useUpdateImage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, description }: { id: string; description: string }) =>
      api.updateImage(id, description),
    onSuccess: (data) => {
      queryClient.setQueryData(["image", data.id], data);
      queryClient.invalidateQueries({ queryKey: ["images"] });
    },
  });
}

