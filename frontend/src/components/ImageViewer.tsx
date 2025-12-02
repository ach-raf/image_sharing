import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import {
  X,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Trash2,
  Maximize2,
  Info,
  Camera,
  Aperture,
  Clock,
  Calendar,
  MapPin,
  Layers,
  FileImage,
  ChevronRight,
} from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ImageData } from "@/types/image";
import { api } from "@/lib/api";
import {
  formatFileSize,
  formatDate,
  formatDimensions,
  formatMegapixels,
} from "@/lib/format";
import { cn } from "@/lib/utils";

interface ImageViewerProps {
  image: ImageData | null;
  open: boolean;
  onClose: () => void;
  onDelete?: (image: ImageData) => void;
}

export function ImageViewer({ image, open, onClose, onDelete }: ImageViewerProps) {
  const [showInfo, setShowInfo] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setImageLoaded(false);
    setShowInfo(false);
  }, [image?.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        document.exitFullscreen();
      }
      if (e.key === "i" && open) {
        setShowInfo((prev) => !prev);
      }
    };

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [open, isFullscreen]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  };

  const handleDownload = () => {
    if (!image) return;
    const link = document.createElement("a");
    link.href = api.getImageUrl(image.id);
    link.download = image.original_filename;
    link.click();
  };

  if (!image) return null;

  const exif = image.exif_data;
  const hasExif = exif && Object.keys(exif).length > 0;

  return (
    <Dialog open={open} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-full max-h-full w-full h-full p-0 bg-background/95 border-border overflow-hidden rounded-none md:max-w-[95vw] md:max-h-[95vh] md:rounded-lg">
        <div className="relative w-full h-full flex">
          {/* Main image area */}
          <div
            className={cn(
              "flex-1 relative flex items-center justify-center transition-all duration-300",
              showInfo ? "lg:mr-80" : ""
            )}
          >
            {/* Loading skeleton */}
            <AnimatePresence>
              {!imageLoaded && (
                <motion.div
                  initial={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 flex items-center justify-center"
                >
                  <div className="w-16 h-16 rounded-full border-4 border-muted border-t-cyan-500 animate-spin" />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Zoomable image */}
            <div
              className="w-full h-full"
              onWheel={(e) => {
                // Prevent page scroll when zooming
                e.stopPropagation();
              }}
            >
              <TransformWrapper
                initialScale={1}
                minScale={0.5}
                maxScale={10}
                centerOnInit
                limitToBounds={false}
                wheel={{
                  step: 0.08,
                  smoothStep: 0.004,
                }}
                panning={{
                  velocityDisabled: true,
                }}
                doubleClick={{
                  mode: "reset",
                }}
                velocityAnimation={{
                  disabled: true,
                }}
                alignmentAnimation={{
                  disabled: true,
                }}
              >
                {({ zoomIn, zoomOut, resetTransform }) => (
                  <>
                    <TransformComponent
                      wrapperStyle={{
                        width: "100%",
                        height: "100%",
                      }}
                      contentStyle={{
                        width: "100%",
                        height: "100%",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                    <motion.img
                      src={api.getImageUrl(image.id)}
                      alt={image.original_filename}
                      className={cn(
                        "max-w-full max-h-full object-contain select-none transition-opacity duration-300",
                        imageLoaded ? "opacity-100" : "opacity-0"
                      )}
                      onLoad={() => setImageLoaded(true)}
                      draggable={false}
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: imageLoaded ? 1 : 0 }}
                      transition={{ duration: 0.2 }}
                    />
                  </TransformComponent>

                  {/* Toolbar */}
                  <motion.div
                    className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-1.5 rounded-full bg-background/90 border border-border backdrop-blur-sm z-40 max-w-[calc(100%-2rem)] overflow-x-auto scrollbar-hide"
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.2 }}
                  >
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 rounded-full hover:bg-accent"
                      onClick={() => zoomOut()}
                    >
                      <ZoomOut className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 rounded-full hover:bg-accent"
                      onClick={() => zoomIn()}
                    >
                      <ZoomIn className="w-4 h-4" />
                    </Button>
                    <Separator orientation="vertical" className="h-6 mx-1" />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 rounded-full hover:bg-accent"
                      onClick={() => resetTransform()}
                    >
                      <RotateCcw className="w-4 h-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 rounded-full hover:bg-accent"
                      onClick={toggleFullscreen}
                    >
                      <Maximize2 className="w-4 h-4" />
                    </Button>
                    <Separator orientation="vertical" className="h-6 mx-1" />
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-9 w-9 rounded-full hover:bg-accent"
                      onClick={handleDownload}
                    >
                      <Download className="w-4 h-4" />
                    </Button>
                    {onDelete && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-9 w-9 rounded-full hover:bg-destructive/20 text-destructive hover:text-destructive"
                        onClick={() => onDelete(image)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                    <Button
                      size="icon"
                      variant="ghost"
                      className={cn(
                        "h-9 w-9 rounded-full",
                        showInfo
                          ? "bg-cyan-500/20 text-cyan-400"
                          : "hover:bg-accent"
                      )}
                      onClick={() => setShowInfo(!showInfo)}
                    >
                      <Info className="w-4 h-4" />
                    </Button>
                  </motion.div>
                </>
              )}
              </TransformWrapper>
            </div>

            {/* Close button */}
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-4 left-4 h-10 w-10 rounded-full bg-background/80 hover:bg-accent border border-border z-40"
              onClick={onClose}
            >
              <X className="w-5 h-5" />
            </Button>
          </div>

          {/* Info sidebar */}
          <AnimatePresence>
            {showInfo && (
              <motion.div
                initial={{ x: "100%", opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: "100%", opacity: 0 }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="absolute right-0 top-0 bottom-0 w-full lg:w-80 bg-background/95 border-l border-border backdrop-blur-sm z-50"
              >
                <ScrollArea className="h-full">
                  <div className="p-5 space-y-6">
                    {/* Header */}
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-foreground truncate">
                          {image.original_filename}
                        </h3>
                        <p className="text-sm text-muted-foreground mt-1">
                          {formatDate(image.created_at)}
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-8 w-8 -mr-2"
                        onClick={() => setShowInfo(false)}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>

                    <Separator className="bg-border" />

                    {/* File info */}
                    <div className="space-y-4">
                      <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                        File Information
                      </h4>
                      <div className="grid grid-cols-2 gap-3">
                        <InfoItem
                          icon={FileImage}
                          label="Format"
                          value={image.mime_type.split("/")[1].toUpperCase()}
                        />
                        <InfoItem
                          icon={Layers}
                          label="Size"
                          value={formatFileSize(image.file_size)}
                        />
                        <InfoItem
                          icon={Maximize2}
                          label="Dimensions"
                          value={formatDimensions(image.width, image.height)}
                        />
                        <InfoItem
                          icon={Layers}
                          label="Resolution"
                          value={formatMegapixels(image.width, image.height)}
                        />
                      </div>
                    </div>

                    {/* Camera info */}
                    {hasExif && (exif.camera_make || exif.camera_model) && (
                      <>
                        <Separator className="bg-border" />
                        <div className="space-y-4">
                          <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                            Camera
                          </h4>
                          <div className="space-y-3">
                            {(exif.camera_make || exif.camera_model) && (
                              <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-muted">
                                  <Camera className="w-4 h-4 text-muted-foreground" />
                                </div>
                                <div>
                                  <p className="text-sm text-foreground">
                                    {exif.camera_model || exif.camera_make}
                                  </p>
                                  {exif.camera_make && exif.camera_model && (
                                    <p className="text-xs text-muted-foreground">
                                      {exif.camera_make}
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}
                            {exif.lens && (
                              <div className="flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-muted">
                                  <Aperture className="w-4 h-4 text-muted-foreground" />
                                </div>
                                <p className="text-sm text-foreground">
                                  {exif.lens}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>
                      </>
                    )}

                    {/* Shooting info */}
                    {hasExif &&
                      (exif.aperture ||
                        exif.shutter_speed ||
                        exif.iso ||
                        exif.focal_length) && (
                        <>
                          <Separator className="bg-border" />
                          <div className="space-y-4">
                            <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                              Exposure
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {exif.aperture && (
                                <Badge
                                  variant="secondary"
                                  className="bg-muted text-foreground hover:bg-accent"
                                >
                                  ƒ/{exif.aperture}
                                </Badge>
                              )}
                              {exif.shutter_speed && (
                                <Badge
                                  variant="secondary"
                                  className="bg-muted text-foreground hover:bg-accent"
                                >
                                  {exif.shutter_speed}s
                                </Badge>
                              )}
                              {exif.iso && (
                                <Badge
                                  variant="secondary"
                                  className="bg-muted text-foreground hover:bg-accent"
                                >
                                  ISO {exif.iso}
                                </Badge>
                              )}
                              {exif.focal_length && (
                                <Badge
                                  variant="secondary"
                                  className="bg-muted text-foreground hover:bg-accent"
                                >
                                  {exif.focal_length}mm
                                </Badge>
                              )}
                            </div>
                          </div>
                        </>
                      )}

                    {/* Date taken */}
                    {hasExif && exif.date_taken && (
                      <>
                        <Separator className="bg-border" />
                        <div className="flex items-center gap-3">
                          <div className="p-2 rounded-lg bg-muted">
                            <Calendar className="w-4 h-4 text-muted-foreground" />
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">Date Taken</p>
                            <p className="text-sm text-foreground">
                              {exif.date_taken}
                            </p>
                          </div>
                        </div>
                      </>
                    )}

                    {/* GPS */}
                    {hasExif &&
                      exif.gps_latitude &&
                      exif.gps_longitude && (
                        <>
                          <Separator className="bg-border" />
                          <div className="space-y-3">
                            <div className="flex items-center gap-3">
                              <div className="p-2 rounded-lg bg-muted">
                                <MapPin className="w-4 h-4 text-muted-foreground" />
                              </div>
                              <div>
                                <p className="text-xs text-muted-foreground">Location</p>
                                <p className="text-sm text-foreground">
                                  {exif.gps_latitude.toFixed(6)},{" "}
                                  {exif.gps_longitude.toFixed(6)}
                                </p>
                              </div>
                            </div>
                            <a
                              href={`https://www.google.com/maps?q=${exif.gps_latitude},${exif.gps_longitude}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="block"
                            >
                              <Button
                                variant="outline"
                                size="sm"
                                className="w-full border-border hover:bg-accent"
                              >
                                View on Map
                              </Button>
                            </a>
                          </div>
                        </>
                      )}

                    {/* Description */}
                    {image.description && (
                      <>
                        <Separator className="bg-border" />
                        <div className="space-y-2">
                          <h4 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                            Description
                          </h4>
                          <p className="text-sm text-foreground">
                            {image.description}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </ScrollArea>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon className="w-4 h-4 text-muted-foreground" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm text-foreground">{value}</p>
      </div>
    </div>
  );
}

