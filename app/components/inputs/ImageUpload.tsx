"use client";

import Image from "next/image";
import { useCallback, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { TbPhotoPlus, TbTrash, TbStar } from "react-icons/tb";

interface ImageUploadProps {
  value: string[];
  onChange: (value: string[]) => void;
  maxFiles?: number;
}

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "zo0hap2o";
const UPLOAD_PRESET = "perfect-stays";

const ImageUpload: React.FC<ImageUploadProps> = ({
  value = [],
  onChange,
  maxFiles = 12,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const uploadFiles = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter((file) =>
        file.type.startsWith("image/")
      );

      if (!files.length) {
        toast.error("Please select valid image files.");
        return;
      }

      const remainingSlots = maxFiles - value.length;
      if (remainingSlots <= 0) {
        toast.error("Maximum of " + maxFiles + " photos allowed.");
        return;
      }

      const filesToUpload = files.slice(0, remainingSlots);
      if (files.length > remainingSlots) {
        toast("Uploading first " + remainingSlots + " photo(s).");
      }

      setIsUploading(true);
      const uploadedUrls: string[] = [];

      try {
        for (const file of filesToUpload) {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("upload_preset", UPLOAD_PRESET);

          const res = await fetch(
            "https://api.cloudinary.com/v1_1/" + CLOUD_NAME + "/image/upload",
            {
              method: "POST",
              body: formData,
            }
          );

          if (!res.ok) {
            throw new Error("Upload failed for " + file.name);
          }

          const data = await res.json();
          if (data.secure_url) {
            uploadedUrls.push(data.secure_url);
          }
        }

        if (uploadedUrls.length > 0) {
          onChange([...value, ...uploadedUrls]);
          toast.success("Uploaded " + uploadedUrls.length + " photo(s)");
        }
      } catch (err: any) {
        toast.error(err?.message || "Failed to upload one or more photos.");
      } finally {
        setIsUploading(false);
      }
    },
    [maxFiles, onChange, value]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);

      if (e.dataTransfer?.files?.length) {
        uploadFiles(e.dataTransfer.files);
      }
    },
    [uploadFiles]
  );

  const handleRemove = (indexToRemove: number, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = value.filter((_, idx) => idx !== indexToRemove);
    onChange(updated);
  };

  const handleSetCover = (indexToPromote: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (indexToPromote === 0) return;
    const selected = value[indexToPromote];
    const rest = value.filter((_, idx) => idx !== indexToPromote);
    onChange([selected, ...rest]);
    toast.success("Cover photo updated");
  };

  return (
    <div className="flex flex-col gap-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            uploadFiles(e.target.files);
            e.target.value = "";
          }
        }}
      />

      <div
        onClick={() => !isUploading && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!isDragging) setIsDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
        }}
        onDrop={handleDrop}
        className={
          "relative cursor-pointer transition border-dashed border-2 p-10 flex flex-col justify-center items-center gap-3 rounded-xl " +
          (isDragging
            ? "border-accent-500 bg-accent-50 text-accent-600"
            : "border-neutral-300 hover:opacity-80 text-neutral-600")
        }
      >
        <TbPhotoPlus size={44} />
        <div className="font-semibold text-base text-center">
          {isUploading
            ? "Uploading photos to gallery..."
            : "Drag & drop photos here, or click to select multiple"}
        </div>
        <div className="text-xs text-neutral-400">
          PNG, JPG, WEBP up to 12 photos · First photo is your cover
        </div>
      </div>

      {value.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
          {value.map((url, idx) => (
            <div
              key={url + "-" + idx}
              className="relative aspect-square rounded-lg overflow-hidden border border-neutral-200 group"
            >
              <Image
                fill
                sizes="(max-width: 768px) 50vw, 33vw"
                style={{ objectFit: "cover" }}
                src={url}
                alt={"Listing photo " + (idx + 1)}
              />
              {idx === 0 && (
                <span className="absolute top-2 left-2 bg-black/75 text-white text-[11px] font-semibold px-2 py-0.5 rounded-md">
                  Cover
                </span>
              )}
              <div className="absolute top-2 right-2 flex gap-1.5">
                {idx !== 0 && (
                  <button
                    type="button"
                    title="Make cover photo"
                    onClick={(e) => handleSetCover(idx, e)}
                    className="p-1.5 rounded-full bg-white/90 text-neutral-800 hover:bg-white shadow"
                  >
                    <TbStar size={14} />
                  </button>
                )}
                <button
                  type="button"
                  title="Remove photo"
                  onClick={(e) => handleRemove(idx, e)}
                  className="p-1.5 rounded-full bg-neutral-800 text-white hover:bg-neutral-700 shadow"
                >
                  <TbTrash size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageUpload;
