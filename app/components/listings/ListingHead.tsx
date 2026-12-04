"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  TbChevronLeft,
  TbChevronRight,
  TbMaximize,
  TbX,
} from "react-icons/tb";

import useCountries from "@/app/hooks/useCountries";
import { SafeUser } from "@/app/types";

import Heading from "../Heading";
import HeartButton from "../HeartButton";

interface ListingHeadProps {
  title: string;
  locationValue: string;
  imageSrc: string;
  imageUrls?: string[];
  id: string;
  currentUser?: SafeUser | null;
}

const ListingHead: React.FC<ListingHeadProps> = ({
  title,
  locationValue,
  imageSrc,
  imageUrls = [],
  id,
  currentUser,
}) => {
  const { getByValue } = useCountries();
  const location = getByValue(locationValue);

  const photos = useMemo(() => {
    const clean = (imageUrls || []).filter(Boolean);
    if (clean.length > 0) return clean;
    return imageSrc ? [imageSrc] : [];
  }, [imageSrc, imageUrls]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const safeIndex = activeIndex < photos.length ? activeIndex : 0;
  const activePhoto = photos[safeIndex] || imageSrc;

  const handlePrev = () => {
    if (photos.length <= 1) return;
    setActiveIndex((prev) => (prev === 0 ? photos.length - 1 : prev - 1));
  };

  const handleNext = () => {
    if (photos.length <= 1) return;
    setActiveIndex((prev) => (prev === photos.length - 1 ? 0 : prev + 1));
  };

  return (
    <>
      <Heading
        title={title}
        subtitle={
          location?.region && location?.label
            ? `${location.region}, ${location.label}`
            : locationValue
        }
      />

      <div className="flex flex-col gap-3">
        <div className="w-full h-[55vh] md:h-[60vh] overflow-hidden rounded-xl relative bg-neutral-100 group">
          {activePhoto && (
            <Image
              src={activePhoto}
              fill
              sizes="(max-width: 768px) 100vw, 90vw"
              className="object-cover w-full h-full transition duration-300"
              alt={`${title} photo ${safeIndex + 1}`}
            />
          )}

          <div className="absolute top-5 right-5 z-10 flex items-center gap-2">
            {photos.length > 0 && (
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="flex items-center gap-1.5 bg-white/90 hover:bg-white text-neutral-800 text-xs font-semibold px-3 py-2 rounded-lg shadow transition cursor-pointer"
              >
                <TbMaximize size={15} />
                <span>
                  {photos.length > 1
                    ? `Gallery (${safeIndex + 1}/${photos.length})`
                    : "View photo"}
                </span>
              </button>
            )}
            <HeartButton listingId={id} currentUser={currentUser} />
          </div>

          {photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={handlePrev}
                className="
                  absolute left-4 top-1/2 -translate-y-1/2 z-10
                  p-2.5 rounded-full bg-white/85 hover:bg-white text-neutral-800
                  shadow-md transition cursor-pointer
                "
              >
                <TbChevronLeft size={20} />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={handleNext}
                className="
                  absolute right-4 top-1/2 -translate-y-1/2 z-10
                  p-2.5 rounded-full bg-white/85 hover:bg-white text-neutral-800
                  shadow-md transition cursor-pointer
                "
              >
                <TbChevronRight size={20} />
              </button>
              <div className="absolute bottom-4 right-4 z-10 bg-black/70 text-white text-xs font-medium px-2.5 py-1 rounded-md">
                {safeIndex + 1} / {photos.length}
              </div>
            </>
          )}
        </div>

        {photos.length > 1 && (
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {photos.map((url, idx) => (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`
                  relative w-20 h-16 sm:w-24 sm:h-20 shrink-0 rounded-lg overflow-hidden border-2 transition cursor-pointer
                  ${
                    idx === safeIndex
                      ? "border-accent-500 ring-2 ring-accent-200"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }
                `}
              >
                <Image
                  src={url}
                  fill
                  sizes="96px"
                  className="object-cover"
                  alt={`Thumbnail ${idx + 1}`}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {isLightboxOpen && activePhoto && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-8">
          <div className="flex items-center justify-between text-white">
            <div className="text-sm font-medium">
              {title} · Photo {safeIndex + 1} of {photos.length}
            </div>
            <button
              type="button"
              aria-label="Close gallery"
              onClick={() => setIsLightboxOpen(false)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            >
              <TbX size={22} />
            </button>
          </div>

          <div className="relative flex-1 my-4 flex items-center justify-center">
            <div className="relative w-full h-full max-h-[75vh]">
              <Image
                src={activePhoto}
                fill
                sizes="100vw"
                className="object-contain"
                alt={`${title} full view ${safeIndex + 1}`}
              />
            </div>

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label="Previous photo"
                  onClick={handlePrev}
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
                >
                  <TbChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  aria-label="Next photo"
                  onClick={handleNext}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 p-3 rounded-full bg-white/15 hover:bg-white/25 text-white transition cursor-pointer"
                >
                  <TbChevronRight size={24} />
                </button>
              </>
            )}
          </div>

          {photos.length > 1 && (
            <div className="flex justify-center gap-2 overflow-x-auto py-2">
              {photos.map((url, idx) => (
                <button
                  key={`lb-${url}-${idx}`}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`
                    relative w-16 h-12 shrink-0 rounded-md overflow-hidden border-2 transition cursor-pointer
                    ${
                      idx === safeIndex
                        ? "border-accent-500"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }
                  `}
                >
                  <Image
                    src={url}
                    fill
                    sizes="64px"
                    className="object-cover"
                    alt={`Lightbox thumbnail ${idx + 1}`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
};

export default ListingHead;
