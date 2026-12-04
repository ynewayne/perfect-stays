"use client";

import axios from "axios";
import { useState } from "react";
import { toast } from "react-hot-toast";
import { useRouter } from "next/navigation";
import { AiFillStar, AiOutlineStar } from "react-icons/ai";

import { SafeReview, SafeUser } from "@/app/types";
import useLoginModal from "@/app/hooks/useLoginModal";
import Avatar from "../Avatar";
import Button from "../Button";

interface ListingReviewsProps {
  listingId: string;
  reviews?: SafeReview[];
  currentUser?: SafeUser | null;
  canReview: boolean;
}

const ListingReviews: React.FC<ListingReviewsProps> = ({
  listingId,
  reviews = [],
  currentUser,
  canReview,
}) => {
  const router = useRouter();
  const loginModal = useLoginModal();

  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const averageRating =
    reviews.length > 0
      ? (
          reviews.reduce((acc, item) => acc + item.rating, 0) / reviews.length
        ).toFixed(1)
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser) {
      loginModal.onOpen();
      return;
    }

    if (!comment.trim()) {
      toast.error("Please write a short review before submitting.");
      return;
    }

    setIsSubmitting(true);
    try {
      await axios.post("/api/reviews", {
        listingId,
        rating,
        comment: comment.trim(),
      });

      toast.success("Thank you for sharing your stay.");
      setComment("");
      setRating(5);
      router.refresh();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Could not submit review.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pt-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 text-xl font-semibold">
          <AiFillStar className="text-accent-500" size={22} />
          <span>
            {averageRating ? `${averageRating} · ${reviews.length} review${reviews.length === 1 ? "" : "s"}` : "No reviews yet"}
          </span>
        </div>
      </div>

      {canReview ? <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 p-4 border border-neutral-200 rounded-xl bg-neutral-50/50"
      >
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-sm font-medium text-neutral-700">
            Share a note about your completed stay
          </span>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((starValue) => {
              const filled = starValue <= rating;
              return (
                <button
                  key={starValue}
                  type="button"
                  aria-label={`Rate ${starValue} star${starValue === 1 ? "" : "s"}`}
                  onClick={() => setRating(starValue)}
                  className="flex min-h-10 min-w-10 items-center justify-center rounded-full cursor-pointer transition hover:bg-accent-50"
                >
                  {filled ? (
                    <AiFillStar className="text-accent-500" size={22} />
                  ) : (
                    <AiOutlineStar className="text-neutral-400" size={22} />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <textarea
          rows={3}
          disabled={isSubmitting}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder={
            currentUser
              ? "What stood out about the home, your arrival, or your host?"
              : "Log in to share a note about your stay."
          }
          className="
            w-full
            p-3
            rounded-lg
            border
            border-neutral-300
            bg-white
            text-sm
            outline-none
            focus:border-neutral-800
            transition
          "
        />

        <div className="w-full sm:w-44 self-end">
          <Button
            disabled={isSubmitting}
            label={isSubmitting ? "Posting..." : "Submit review"}
            onClick={() => {}}
          />
        </div>
      </form> : (
        <p className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 text-sm leading-relaxed text-neutral-600">
          {currentUser
            ? "Guest reviews are available after a completed, paid stay."
            : "Sign in after your stay to share a guest review."}
        </p>
      )}

      {reviews.length > 0 && (
        <div className="flex flex-col gap-5">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="flex flex-col gap-2 pb-5 border-b border-neutral-200 last:border-b-0"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Avatar src={review.user?.image} />
                  <div>
                    <div className="text-sm font-semibold">
                      {review.user?.name || "Guest"}
                    </div>
                    <div className="text-xs text-neutral-400">
                      {new Date(review.createdAt).toLocaleDateString("en-KE", {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-0.5 text-accent-500">
                  {Array.from({ length: review.rating }).map((_, idx) => (
                    <AiFillStar key={idx} size={15} />
                  ))}
                </div>
              </div>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {review.comment}
              </p>
            </div>
          ))}
        </div>
      )}
      {reviews.length === 0 && (
        <p className="text-sm leading-relaxed text-neutral-600">
          No guest notes yet. Reviews are shared by guests after their stay.
        </p>
      )}
    </div>
  );
};

export default ListingReviews;
