import { useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { Upload, FileText, X, Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  onFileUpload: (file: File) => void;
  accept?: string;
  tips?: string;
  multiple?: boolean;
  maxSize?: number;
  label?: string;
}

export default function FileUpload({
  onFileUpload,
  accept,
  tips = "支持拖拽或点击上传文件",
  multiple = false,
  maxSize,
  label,
}: FileUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<{ file: File; status: "uploading" | "done" | "error" }[]>([]);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const validateAndUpload = (file: File) => {
    if (maxSize && file.size > maxSize) {
      setUploadedFiles((prev) => [...prev, { file, status: "error" }]);
      return;
    }

    setUploadedFiles((prev) => [...prev, { file, status: "uploading" }]);
    onFileUpload(file);

    setTimeout(() => {
      setUploadedFiles((prev) =>
        prev.map((item) =>
          item.file.name === file.name && item.file.size === file.size
            ? { ...item, status: "done" }
            : item
        )
      );
    }, 500);
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const fileList = Array.from(files);
    fileList.forEach((file) => validateAndUpload(file));
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  const removeFile = (index: number) => {
    setUploadedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const getFileExt = (name: string) => {
    const ext = name.split(".").pop();
    return ext ? ext.toUpperCase() : "";
  };

  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-medium text-dark-100 mb-2">
          {label}
        </label>
      )}

      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={cn(
          "relative w-full min-h-[160px] rounded-xl cursor-pointer",
          "border-2 border-dashed transition-all duration-200",
          "flex flex-col items-center justify-center gap-3 px-4 py-6",
          isDragging
            ? "border-primary-500 bg-primary-500/10 shadow-glow"
            : "border-dark-500 hover:border-primary-500/60 hover:bg-dark-700/40"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={handleChange}
          className="hidden"
        />

        <div
          className={cn(
            "w-14 h-14 rounded-xl flex items-center justify-center transition-colors duration-200",
            isDragging ? "bg-primary-500/20" : "bg-dark-600/60"
          )}
        >
          <Upload
            className={cn(
              "w-7 h-7 transition-colors duration-200",
              isDragging ? "text-primary-400" : "text-dark-300"
            )}
          />
        </div>

        <div className="text-center">
          <div
            className={cn(
              "text-sm font-medium transition-colors duration-200",
              isDragging ? "text-primary-400" : "text-dark-100"
            )}
          >
            {isDragging ? "释放鼠标上传文件" : "点击或拖拽文件到此处"}
          </div>
          <div className="text-xs text-dark-400 mt-1">{tips}</div>
        </div>
      </div>

      {uploadedFiles.length > 0 && (
        <div className="mt-4 space-y-2">
          {uploadedFiles.map((item, index) => (
            <div
              key={index}
              className={cn(
                "flex items-center gap-3 p-3 rounded-lg",
                "bg-dark-700/60 border border-dark-600"
              )}
            >
              <div className="w-10 h-10 rounded-lg bg-primary-500/15 border border-primary-500/30 flex items-center justify-center flex-shrink-0">
                <FileText className="w-5 h-5 text-primary-400" />
              </div>

              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-white truncate">
                  {item.file.name}
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-dark-400">
                    {formatSize(item.file.size)}
                  </span>
                  <span className="text-xs px-1.5 py-0.5 rounded bg-dark-600 text-dark-200">
                    {getFileExt(item.file.name)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                {item.status === "done" && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-success-500/15 text-success-400 text-xs">
                    <Check className="w-3 h-3" />
                    已上传
                  </span>
                )}
                {item.status === "uploading" && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-primary-500/15 text-primary-400 text-xs">
                    <span className="w-3 h-3 border-2 border-primary-500/30 border-t-primary-400 rounded-full animate-spin" />
                    上传中
                  </span>
                )}
                {item.status === "error" && (
                  <span className="px-2 py-1 rounded-md bg-danger-500/15 text-danger-400 text-xs">
                    文件过大
                  </span>
                )}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFile(index);
                  }}
                  className="w-7 h-7 rounded-md flex items-center justify-center text-dark-300 hover:text-white hover:bg-dark-600 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
