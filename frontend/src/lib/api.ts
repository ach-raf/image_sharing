import { ImageData, ImageListResponse, UploadResponse } from "@/types/image";

//const API_BASE = "http://localhost:8000/api";
//const API_BASE = "https://imgback.nakrad.org/api";

const DEFAULT_API_BASE = "http://localhost:8000/api";
const API_BASE =
  window.ENV?.API_URL || import.meta.env.VITE_API_URL || DEFAULT_API_BASE;

class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const error = await response
      .json()
      .catch(() => ({ detail: "Unknown error" }));
    throw new ApiError(response.status, error.detail || "Request failed");
  }
  return response.json();
}

export const api = {
  async getImages(
    page = 1,
    perPage = 20,
    search?: string
  ): Promise<ImageListResponse> {
    const params = new URLSearchParams({
      page: page.toString(),
      per_page: perPage.toString(),
    });
    if (search) params.set("search", search);

    const response = await fetch(`${API_BASE}/images?${params}`);
    return handleResponse<ImageListResponse>(response);
  },

  async getImage(id: string): Promise<ImageData> {
    const response = await fetch(`${API_BASE}/images/${id}`);
    return handleResponse<ImageData>(response);
  },

  async uploadImage(
    file: File,
    description?: string,
    onProgress?: (progress: number) => void
  ): Promise<UploadResponse> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      const formData = new FormData();
      formData.append("file", file);

      xhr.upload.addEventListener("progress", (e) => {
        if (e.lengthComputable && onProgress) {
          onProgress((e.loaded / e.total) * 100);
        }
      });

      xhr.addEventListener("load", () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(JSON.parse(xhr.responseText));
        } else {
          try {
            const error = JSON.parse(xhr.responseText);
            reject(new ApiError(xhr.status, error.detail || "Upload failed"));
          } catch {
            reject(new ApiError(xhr.status, "Upload failed"));
          }
        }
      });

      xhr.addEventListener("error", () => {
        reject(new ApiError(0, "Network error"));
      });

      const url = description
        ? `${API_BASE}/images/upload?description=${encodeURIComponent(
            description
          )}`
        : `${API_BASE}/images/upload`;

      xhr.open("POST", url);
      xhr.send(formData);
    });
  },

  async updateImage(id: string, description: string): Promise<ImageData> {
    const response = await fetch(`${API_BASE}/images/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description }),
    });
    return handleResponse<ImageData>(response);
  },

  async deleteImage(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/images/${id}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      throw new ApiError(response.status, "Failed to delete image");
    }
  },

  getImageUrl(id: string): string {
    return `${API_BASE}/images/${id}/file`;
  },

  getThumbnailUrl(id: string): string {
    return `${API_BASE}/images/${id}/thumbnail`;
  },
};
