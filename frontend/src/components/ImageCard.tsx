import { useState } from "react";
import { motion } from "framer-motion";
import { Eye, Download, Trash2, Camera, Calendar } from "lucide-react";
import { ImageData } from "@/types/image";
import { api } from "@/lib/api";
import { formatFileSize, formatRelativeDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface ImageCardProps {
  image: ImageData;
  onClick: () => void;
  onDelete: () => void;
}

export function ImageCard({ image, onClick, onDelete }: ImageCardProps) {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    const link = document.createElement("a");
    link.href = api.getImageUrl(image.id);
    link.download = image.original_filename;
    link.click();
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete();
  };

  const hasCamera = image.exif_data?.camera_make || image.exif_data?.camera_model;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      whileHover={{ y: -4 }}
      className="group relative rounded-xl overflow-hidden bg-card border border-border hover:border-primary/50 transition-all cursor-pointer"
      onClick={onClick}
    >
      {/* Image container with aspect ratio */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {!loaded && !error && (
          <Skeleton className="absolute inset-0 bg-muted" />
        )}
        
        {error ? (
          <div className="absolute inset-0 flex items-center justify-center bg-card">
            <span className="text-muted-foreground text-sm">Failed to load</span>
          </div>
        ) : (
          <img
            src={api.getThumbnailUrl(image.id)}
            alt={image.original_filename}
            className={cn(
              "w-full h-full object-cover transition-all duration-300",
              loaded ? "opacity-100 scale-100" : "opacity-0 scale-105",
              "group-hover:scale-105"
            )}
            onLoad={() => setLoaded(true)}
            onError={() => setError(true)}
            loading="lazy"
          />
        )}

        {/* Overlay on hover */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
          <div className="absolute bottom-0 left-0 right-0 p-3">
            <p className="text-white text-sm font-medium truncate">
              {image.original_filename}
            </p>
            <div className="flex items-center gap-3 mt-1 text-xs text-zinc-400">
              <span>{formatFileSize(image.file_size)}</span>
              <span>{image.width} × {image.height}</span>
            </div>
          </div>
        </div>

        {/* Action buttons */}
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="secondary"
                className="h-8 w-8 bg-black/60 hover:bg-black/80 border-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onClick();
                }}
              >
                <Eye className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>View</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="secondary"
                className="h-8 w-8 bg-black/60 hover:bg-black/80 border-0"
                onClick={handleDownload}
              >
                <Download className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Download</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="icon"
                variant="secondary"
                className="h-8 w-8 bg-black/60 hover:bg-red-600/80 border-0"
                onClick={handleDelete}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Delete</TooltipContent>
          </Tooltip>
        </div>

        {/* Camera badge */}
        {hasCamera && (
          <div className="absolute top-2 left-2 px-2 py-1 rounded-full bg-black/60 text-xs text-white/80 flex items-center gap-1">
            <Camera className="w-3 h-3" />
            <span className="truncate max-w-[100px]">
              {image.exif_data?.camera_model || image.exif_data?.camera_make}
            </span>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-border/50">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" />
          <span>{formatRelativeDate(image.created_at)}</span>
        </div>
      </div>
    </motion.div>
  );
}

export function ImageCardSkeleton() {
  return (
    <div className="rounded-xl overflow-hidden bg-card border border-border">
      <Skeleton className="aspect-[4/3] bg-muted" />
      <div className="p-3 border-t border-border/50">
        <Skeleton className="h-4 w-24 bg-muted" />
      </div>
    </div>
  );
}

