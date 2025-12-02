from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, desc
from pathlib import Path

from app.database import get_db
from app.models import Image
from app.schemas import (
    ImageResponse, 
    ImageListResponse, 
    ImageUploadResponse, 
    ImageUpdateRequest
)
from app.services.image_service import ImageService
from app.config import MAX_UPLOAD_SIZE, ALLOWED_EXTENSIONS

router = APIRouter(prefix="/api/images", tags=["images"])


def create_image_response(image: Image, base_url: str = "") -> ImageResponse:
    """Create ImageResponse with URLs"""
    return ImageResponse(
        id=image.id,
        filename=image.filename,
        original_filename=image.original_filename,
        mime_type=image.mime_type,
        file_size=image.file_size,
        width=image.width,
        height=image.height,
        description=image.description,
        exif_data=image.exif_data,
        created_at=image.created_at,
        thumbnail_url=f"/api/images/{image.id}/thumbnail",
        image_url=f"/api/images/{image.id}/file",
    )


@router.post("/upload", response_model=ImageUploadResponse)
async def upload_image(
    file: UploadFile = File(...),
    description: str | None = Query(None),
    db: AsyncSession = Depends(get_db)
):
    """Upload a new image"""
    # Validate file extension
    if not file.filename:
        raise HTTPException(status_code=400, detail="No filename provided")
    
    extension = Path(file.filename).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400, 
            detail=f"File type not allowed. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )
    
    # Read file content
    content = await file.read()
    
    # Validate file size
    if len(content) > MAX_UPLOAD_SIZE:
        raise HTTPException(
            status_code=400, 
            detail=f"File too large. Maximum size: {MAX_UPLOAD_SIZE // (1024*1024)}MB"
        )
    
    # Validate MIME type
    is_valid, mime_type = ImageService.validate_mime_type(content)
    if not is_valid:
        raise HTTPException(status_code=400, detail="Invalid image file")
    
    # Generate unique ID
    image_id = ImageService.generate_id()
    
    # Get image dimensions
    try:
        width, height = ImageService.get_image_dimensions(content)
    except Exception as e:
        raise HTTPException(status_code=400, detail="Could not process image")
    
    # Save original image
    filename = ImageService.save_image(image_id, content, extension)
    
    # Create thumbnail
    ImageService.create_thumbnail(image_id, content, extension)
    
    # Extract EXIF data
    exif_data = ImageService.extract_exif(content)
    
    # Create database record
    image = Image(
        id=image_id,
        filename=filename,
        original_filename=file.filename,
        mime_type=mime_type,
        file_size=len(content),
        width=width,
        height=height,
        description=description,
        exif_data=exif_data,
    )
    
    db.add(image)
    await db.commit()
    
    return ImageUploadResponse(id=image_id, message="Image uploaded successfully")


@router.get("", response_model=ImageListResponse)
async def list_images(
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=100),
    search: str | None = Query(None),
    db: AsyncSession = Depends(get_db)
):
    """List all images with pagination"""
    # Base query
    query = select(Image)
    count_query = select(func.count(Image.id))
    
    # Apply search filter
    if search:
        search_filter = Image.original_filename.ilike(f"%{search}%") | \
                       Image.description.ilike(f"%{search}%")
        query = query.where(search_filter)
        count_query = count_query.where(search_filter)
    
    # Get total count
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0
    
    # Calculate pagination
    total_pages = (total + per_page - 1) // per_page
    offset = (page - 1) * per_page
    
    # Get images
    query = query.order_by(desc(Image.created_at)).offset(offset).limit(per_page)
    result = await db.execute(query)
    images = result.scalars().all()
    
    return ImageListResponse(
        images=[create_image_response(img) for img in images],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=total_pages,
    )


@router.get("/{image_id}", response_model=ImageResponse)
async def get_image(image_id: str, db: AsyncSession = Depends(get_db)):
    """Get image details by ID"""
    result = await db.execute(select(Image).where(Image.id == image_id))
    image = result.scalar_one_or_none()
    
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")
    
    return create_image_response(image)


@router.get("/{image_id}/file")
async def get_image_file(image_id: str, db: AsyncSession = Depends(get_db)):
    """Get original image file"""
    result = await db.execute(select(Image).where(Image.id == image_id))
    image = result.scalar_one_or_none()
    
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")
    
    file_path = ImageService.get_image_path(image.filename)
    if not file_path:
        raise HTTPException(status_code=404, detail="Image file not found")
    
    return FileResponse(
        file_path,
        media_type=image.mime_type,
        filename=image.original_filename,
    )


@router.get("/{image_id}/thumbnail")
async def get_thumbnail(image_id: str, db: AsyncSession = Depends(get_db)):
    """Get image thumbnail"""
    result = await db.execute(select(Image).where(Image.id == image_id))
    image = result.scalar_one_or_none()
    
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")
    
    thumbnail_path = ImageService.get_thumbnail_path(image_id)
    if not thumbnail_path:
        raise HTTPException(status_code=404, detail="Thumbnail not found")
    
    return FileResponse(thumbnail_path, media_type="image/jpeg")


@router.patch("/{image_id}", response_model=ImageResponse)
async def update_image(
    image_id: str, 
    update: ImageUpdateRequest,
    db: AsyncSession = Depends(get_db)
):
    """Update image description"""
    result = await db.execute(select(Image).where(Image.id == image_id))
    image = result.scalar_one_or_none()
    
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")
    
    if update.description is not None:
        image.description = update.description
    
    await db.commit()
    await db.refresh(image)
    
    return create_image_response(image)


@router.delete("/{image_id}")
async def delete_image(image_id: str, db: AsyncSession = Depends(get_db)):
    """Delete an image"""
    result = await db.execute(select(Image).where(Image.id == image_id))
    image = result.scalar_one_or_none()
    
    if not image:
        raise HTTPException(status_code=404, detail="Image not found")
    
    # Delete files
    ImageService.delete_image_files(image.filename, image_id)
    
    # Delete database record
    await db.delete(image)
    await db.commit()
    
    return {"message": "Image deleted successfully"}

