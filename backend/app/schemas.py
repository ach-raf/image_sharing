from datetime import datetime
from pydantic import BaseModel


class ImageResponse(BaseModel):
    id: str
    filename: str
    original_filename: str
    mime_type: str
    file_size: int
    width: int
    height: int
    description: str | None
    exif_data: dict | None
    created_at: datetime
    thumbnail_url: str
    image_url: str

    class Config:
        from_attributes = True


class ImageListResponse(BaseModel):
    images: list[ImageResponse]
    total: int
    page: int
    per_page: int
    total_pages: int


class ImageUploadResponse(BaseModel):
    id: str
    message: str


class ImageUpdateRequest(BaseModel):
    description: str | None = None


class ExifDataResponse(BaseModel):
    camera_make: str | None = None
    camera_model: str | None = None
    lens: str | None = None
    focal_length: str | None = None
    aperture: str | None = None
    shutter_speed: str | None = None
    iso: str | None = None
    date_taken: str | None = None
    gps_latitude: float | None = None
    gps_longitude: float | None = None
    orientation: int | None = None
    software: str | None = None
    copyright: str | None = None
    artist: str | None = None
    raw_exif: dict | None = None

