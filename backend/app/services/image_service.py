import uuid
import io
from pathlib import Path
from PIL import Image as PILImage
from PIL.ExifTags import TAGS, GPSTAGS
import exifread
import magic

from app.config import UPLOAD_DIR, THUMBNAILS_DIR, THUMBNAIL_SIZE, ALLOWED_MIME_TYPES


class ImageService:
    @staticmethod
    def generate_id() -> str:
        return str(uuid.uuid4())
    
    @staticmethod
    def validate_mime_type(content: bytes) -> tuple[bool, str]:
        """Validate file is an allowed image type"""
        mime = magic.from_buffer(content, mime=True)
        return mime in ALLOWED_MIME_TYPES, mime
    
    @staticmethod
    def get_image_dimensions(content: bytes) -> tuple[int, int]:
        """Get image width and height"""
        with PILImage.open(io.BytesIO(content)) as img:
            return img.width, img.height
    
    @staticmethod
    def save_image(image_id: str, content: bytes, extension: str) -> str:
        """Save original image to disk"""
        filename = f"{image_id}{extension}"
        filepath = UPLOAD_DIR / filename
        filepath.write_bytes(content)
        return filename
    
    @staticmethod
    def create_thumbnail(image_id: str, content: bytes, extension: str) -> str:
        """Create and save thumbnail"""
        thumbnail_filename = f"{image_id}_thumb{extension}"
        thumbnail_path = THUMBNAILS_DIR / thumbnail_filename
        
        with PILImage.open(io.BytesIO(content)) as img:
            # Handle orientation from EXIF
            try:
                exif = img._getexif()
                if exif:
                    for tag, value in exif.items():
                        if TAGS.get(tag) == 'Orientation':
                            if value == 3:
                                img = img.rotate(180, expand=True)
                            elif value == 6:
                                img = img.rotate(270, expand=True)
                            elif value == 8:
                                img = img.rotate(90, expand=True)
                            break
            except (AttributeError, KeyError, IndexError):
                pass
            
            # Convert to RGB if necessary (for PNG with transparency)
            if img.mode in ('RGBA', 'LA', 'P'):
                background = PILImage.new('RGB', img.size, (18, 18, 18))
                if img.mode == 'P':
                    img = img.convert('RGBA')
                background.paste(img, mask=img.split()[-1] if img.mode == 'RGBA' else None)
                img = background
            elif img.mode != 'RGB':
                img = img.convert('RGB')
            
            img.thumbnail(THUMBNAIL_SIZE, PILImage.Resampling.LANCZOS)
            
            # Save as JPEG for smaller thumbnails
            thumbnail_filename = f"{image_id}_thumb.jpg"
            thumbnail_path = THUMBNAILS_DIR / thumbnail_filename
            img.save(thumbnail_path, 'JPEG', quality=85, optimize=True)
        
        return thumbnail_filename
    
    @staticmethod
    def extract_exif(content: bytes) -> dict | None:
        """Extract EXIF metadata from image"""
        try:
            tags = exifread.process_file(io.BytesIO(content), details=False)
            if not tags:
                return None
            
            exif_data = {}
            
            # Map common EXIF tags to readable format
            tag_mapping = {
                'Image Make': 'camera_make',
                'Image Model': 'camera_model',
                'EXIF LensModel': 'lens',
                'EXIF FocalLength': 'focal_length',
                'EXIF FNumber': 'aperture',
                'EXIF ExposureTime': 'shutter_speed',
                'EXIF ISOSpeedRatings': 'iso',
                'EXIF DateTimeOriginal': 'date_taken',
                'Image Orientation': 'orientation',
                'Image Software': 'software',
                'Image Copyright': 'copyright',
                'Image Artist': 'artist',
                'EXIF ExposureProgram': 'exposure_program',
                'EXIF MeteringMode': 'metering_mode',
                'EXIF Flash': 'flash',
                'EXIF WhiteBalance': 'white_balance',
                'EXIF ColorSpace': 'color_space',
            }
            
            for tag, key in tag_mapping.items():
                if tag in tags:
                    value = str(tags[tag])
                    if value and value != '0':
                        exif_data[key] = value
            
            # Extract GPS coordinates if available
            gps_data = ImageService._extract_gps(tags)
            if gps_data:
                exif_data.update(gps_data)
            
            return exif_data if exif_data else None
            
        except Exception:
            return None
    
    @staticmethod
    def _extract_gps(tags: dict) -> dict | None:
        """Extract GPS coordinates from EXIF tags"""
        try:
            gps_latitude = tags.get('GPS GPSLatitude')
            gps_latitude_ref = tags.get('GPS GPSLatitudeRef')
            gps_longitude = tags.get('GPS GPSLongitude')
            gps_longitude_ref = tags.get('GPS GPSLongitudeRef')
            
            if not all([gps_latitude, gps_latitude_ref, gps_longitude, gps_longitude_ref]):
                return None
            
            def convert_to_degrees(value):
                d = float(value.values[0].num) / float(value.values[0].den)
                m = float(value.values[1].num) / float(value.values[1].den)
                s = float(value.values[2].num) / float(value.values[2].den)
                return d + (m / 60.0) + (s / 3600.0)
            
            lat = convert_to_degrees(gps_latitude)
            if str(gps_latitude_ref) != 'N':
                lat = -lat
            
            lon = convert_to_degrees(gps_longitude)
            if str(gps_longitude_ref) != 'E':
                lon = -lon
            
            return {
                'gps_latitude': lat,
                'gps_longitude': lon,
            }
        except Exception:
            return None
    
    @staticmethod
    def delete_image_files(filename: str, image_id: str):
        """Delete image and thumbnail files"""
        # Delete original
        original_path = UPLOAD_DIR / filename
        if original_path.exists():
            original_path.unlink()
        
        # Delete thumbnail
        thumbnail_path = THUMBNAILS_DIR / f"{image_id}_thumb.jpg"
        if thumbnail_path.exists():
            thumbnail_path.unlink()
    
    @staticmethod
    def get_image_path(filename: str) -> Path | None:
        """Get path to original image"""
        path = UPLOAD_DIR / filename
        return path if path.exists() else None
    
    @staticmethod
    def get_thumbnail_path(image_id: str) -> Path | None:
        """Get path to thumbnail"""
        path = THUMBNAILS_DIR / f"{image_id}_thumb.jpg"
        return path if path.exists() else None

