import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, X, CheckCircle, AlertCircle, Image as ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useUploadImage } from "@/hooks/useImages";
import { formatFileSize } from "@/lib/format";
import { cn } from "@/lib/utils";

interface UploadFile {
  file: File;
  id: string;
  progress: number;
  status: "pending" | "uploading" | "success" | "error";
  error?: string;
  preview?: string;
}

interface UploadZoneProps {
  onUploadComplete?: () => void;
}

export function UploadZone({ onUploadComplete }: UploadZoneProps) {
  const [files, setFiles] = useState<UploadFile[]>([]);
  const uploadMutation = useUploadImage();

  const updateFile = (id: string, updates: Partial<UploadFile>) => {
    setFiles((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...updates } : f))
    );
  };

  const uploadFile = async (uploadFile: UploadFile) => {
    updateFile(uploadFile.id, { status: "uploading", progress: 0 });

    try {
      await uploadMutation.mutateAsync({
        file: uploadFile.file,
        onProgress: (progress) => {
          updateFile(uploadFile.id, { progress });
        },
      });
      updateFile(uploadFile.id, { status: "success", progress: 100 });
      onUploadComplete?.();
    } catch (error) {
      updateFile(uploadFile.id, {
        status: "error",
        error: error instanceof Error ? error.message : "Upload failed",
      });
    }
  };

  const onDrop = useCallback((acceptedFiles: File[]) => {
    const newFiles: UploadFile[] = acceptedFiles.map((file) => ({
      file,
      id: crypto.randomUUID(),
      progress: 0,
      status: "pending" as const,
      preview: URL.createObjectURL(file),
    }));

    setFiles((prev) => [...prev, ...newFiles]);

    // Start uploads
    newFiles.forEach((file) => uploadFile(file));
  }, []);

  const removeFile = (id: string) => {
    setFiles((prev) => {
      const file = prev.find((f) => f.id === id);
      if (file?.preview) URL.revokeObjectURL(file.preview);
      return prev.filter((f) => f.id !== id);
    });
  };

  const clearCompleted = () => {
    setFiles((prev) => {
      prev
        .filter((f) => f.status === "success")
        .forEach((f) => f.preview && URL.revokeObjectURL(f.preview));
      return prev.filter((f) => f.status !== "success");
    });
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".tiff", ".tif"],
    },
    maxSize: 50 * 1024 * 1024,
  });

  const hasCompleted = files.some((f) => f.status === "success");

  return (
    <div className="space-y-4 overflow-hidden">
      <motion.div
        {...getRootProps()}
        className={cn(
          "relative border-2 border-dashed rounded-xl p-6 sm:p-8 text-center cursor-pointer transition-all duration-200",
          isDragActive
            ? "border-cyan-500 bg-cyan-500/10"
            : "border-border hover:border-primary/50 hover:bg-accent/50"
        )}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
      >
        <input {...getInputProps()} />
        <motion.div
          className="flex flex-col items-center gap-2 sm:gap-3"
          animate={{ y: isDragActive ? -5 : 0 }}
        >
          <div
            className={cn(
              "p-3 sm:p-4 rounded-full transition-colors",
              isDragActive ? "bg-cyan-500/20" : "bg-muted"
            )}
          >
            <Upload
              className={cn(
                "w-6 h-6 sm:w-8 sm:h-8 transition-colors",
                isDragActive ? "text-cyan-400" : "text-muted-foreground"
              )}
            />
          </div>
          <div>
            <p className="text-base sm:text-lg font-medium text-foreground">
              {isDragActive ? "Drop images here" : "Drag & drop images"}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              or click to browse • Max 50MB per file
            </p>
          </div>
        </motion.div>
      </motion.div>

      <AnimatePresence mode="popLayout">
        {files.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="space-y-2"
          >
                  {hasCompleted && (
              <div className="flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearCompleted}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Clear completed
                </Button>
              </div>
            )}

            {files.map((file) => (
                <motion.div
                  key={file.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -100 }}
                  className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-card border border-border"
                >
                <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-md overflow-hidden bg-muted flex-shrink-0">
                  {file.preview ? (
                    <img
                      src={file.preview}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5 text-muted-foreground" />
                    </div>
                  )}
                </div>

                <div className="flex-1 min-w-0 overflow-hidden">
                  <p className="text-xs sm:text-sm font-medium text-foreground truncate">
                    {file.file.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(file.file.size)}
                  </p>

                  {file.status === "uploading" && (
                    <Progress value={file.progress} className="h-1 mt-2" />
                  )}

                  {file.status === "error" && (
                    <p className="text-xs text-red-400 mt-1 truncate">{file.error}</p>
                  )}
                </div>

                <div className="flex-shrink-0 flex items-center">
                  {file.status === "uploading" && (
                    <span className="text-xs text-muted-foreground">
                      {Math.round(file.progress)}%
                    </span>
                  )}
                  {file.status === "success" && (
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                  )}
                  {file.status === "error" && (
                    <AlertCircle className="w-5 h-5 text-red-500" />
                  )}
                  {(file.status === "pending" || file.status === "error") && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => removeFile(file.id)}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

