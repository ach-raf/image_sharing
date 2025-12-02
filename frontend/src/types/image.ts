export interface ImageData {
  id: string;
  filename: string;
  original_filename: string;
  mime_type: string;
  file_size: number;
  width: number;
  height: number;
  description: string | null;
  exif_data: ExifData | null;
  created_at: string;
  thumbnail_url: string;
  image_url: string;
}

export interface ExifData {
  camera_make?: string;
  camera_model?: string;
  lens?: string;
  focal_length?: string;
  aperture?: string;
  shutter_speed?: string;
  iso?: string;
  date_taken?: string;
  gps_latitude?: number;
  gps_longitude?: number;
  orientation?: number;
  software?: string;
  copyright?: string;
  artist?: string;
  exposure_program?: string;
  metering_mode?: string;
  flash?: string;
  white_balance?: string;
  color_space?: string;
}

export interface ImageListResponse {
  images: ImageData[];
  total: number;
  page: number;
  per_page: number;
  total_pages: number;
}

export interface UploadResponse {
  id: string;
  message: string;
}

