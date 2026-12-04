"use client";

import axios from "axios";
import { toast } from "react-hot-toast";
import { FieldValues, SubmitHandler, useForm } from "react-hook-form";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

import useRentModal from "@/app/hooks/useRentModal";

import Modal from "./Modal";
import Counter from "../inputs/Counter";
import CategoryInput from "../inputs/CategoryInput";
import CountrySelect from "../inputs/CountrySelect";
import { categories } from "../navbar/Categories";
import ImageUpload from "../inputs/ImageUpload";
import Input from "../inputs/Input";
import Heading from "../Heading";

enum STEPS {
  CATEGORY = 0,
  LOCATION = 1,
  INFO = 2,
  IMAGES = 3,
  DETAILS = 4,
  DESCRIPTION = 5,
  PRICE = 6,
}

const RentModal = () => {
  const router = useRouter();
  const rentModal = useRentModal();

  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState(STEPS.CATEGORY);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<FieldValues>({
    defaultValues: {
      category: "",
      location: null,
      guestCount: 1,
      roomCount: 1,
      bathroomCount: 1,
      imageSrc: "",
      imageUrls: [] as string[],
      price: 1,
      title: "",
      description: "",
      amenities: [] as string[],
      houseRules: [] as string[],
      instantBook: true,
    },
  });

  const category = watch("category");
  const location = watch("location");
  const guestCount = watch("guestCount");
  const roomCount = watch("roomCount");
  const bathroomCount = watch("bathroomCount");
  const imageSrc = watch("imageSrc");
  const imageUrls: string[] = watch("imageUrls") || [];
  const amenities: string[] = watch("amenities") || [];
  const houseRules: string[] = watch("houseRules") || [];
  const instantBook: boolean = watch("instantBook") ?? true;

  const Map = useMemo(
    () =>
      dynamic(() => import("../Map"), {
        ssr: false,
      }),
    [location]
  );

  const setCustomValue = (id: string, value: any) => {
    setValue(id, value, {
      shouldDirty: true,
      shouldTouch: true,
      shouldValidate: true,
    });
  };

  const onBack = () => {
    setStep((value) => value - 1);
  };

  const onNext = () => {
    setStep((value) => value + 1);
  };

  const onSubmit: SubmitHandler<FieldValues> = (data) => {
    const urls: string[] = Array.isArray(data.imageUrls) && data.imageUrls.length > 0
      ? data.imageUrls
      : data.imageSrc
      ? [data.imageSrc]
      : [];

    if ((step === STEPS.IMAGES || step === STEPS.PRICE) && urls.length === 0) {
      toast.error("Please upload at least one photo.");
      return;
    }

    if (step !== STEPS.PRICE) {
      return onNext();
    }

    data.imageUrls = urls;
    data.imageSrc = urls[0];

    setIsLoading(true);

    axios
      .post("/api/listings", data)
      .then(() => {
        toast.success("Listing created!");
        router.refresh();
        reset();
        setStep(STEPS.CATEGORY);
        rentModal.onClose();
      })
      .catch(() => {
        toast.error("Something went wrong.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  const actionLabel = useMemo(() => {
    if (step === STEPS.PRICE) {
      return "Create";
    }

    return "Next";
  }, [step]);

  const secondaryActionLabel = useMemo(() => {
    if (step === STEPS.CATEGORY) {
      return undefined;
    }

    return "Back";
  }, [step]);

  let bodyContent = (
    <div className="flex flex-col gap-8">
      <Heading
        title="Which of these best describes your place?"
        subtitle="Pick a category"
      />
      <div
        className="
          grid 
          grid-cols-1 
          md:grid-cols-2 
          gap-3 
          max-h-[50vh] 
          overflow-y-auto
        "
      >
        {categories.map((item) => (
          <div key={item.label} className="col-span-1">
            <CategoryInput
              onClick={(cat) => setCustomValue("category", cat)}
              selected={category === item.label}
              label={item.label}
              icon={item.icon}
            />
          </div>
        ))}
      </div>
    </div>
  );

  if (step === STEPS.LOCATION) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="Where is your place located?"
          subtitle="Add a location so guests can find your residence."
        />
        <CountrySelect
          value={location}
          onChange={(val) => setCustomValue("location", val)}
        />
      </div>
    );
  }

  if (step === STEPS.INFO) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="Share some basics about your place"
          subtitle="Share the details guests will want to know."
        />
        <Counter
          onChange={(val) => setCustomValue("guestCount", val)}
          value={guestCount}
          title="Guests"
          subtitle="How many guests do you allow?"
        />
        <hr />
        <Counter
          onChange={(val) => setCustomValue("roomCount", val)}
          value={roomCount}
          title="Rooms"
          subtitle="How many rooms do you have?"
        />
        <hr />
        <Counter
          onChange={(val) => setCustomValue("bathroomCount", val)}
          value={bathroomCount}
          title="Bathrooms"
          subtitle="How many bathrooms do you have?"
        />
      </div>
    );
  }

  if (step === STEPS.IMAGES) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="Add a photo of your place"
          subtitle="Choose clear photos that give a feel for the space."
        />
        <ImageUpload
          value={imageUrls}
          onChange={(urls) => {
            setCustomValue("imageUrls", urls);
            setCustomValue("imageSrc", urls[0] || "");
          }}
        />
      </div>
    );
  }

  if (step === STEPS.DETAILS) {
    const amenityOptions = [
      "Wi-Fi",
      "Backup Power (Inverter / Generator)",
      "24/7 Security / Gated Compound",
      "Air Conditioning",
      "Free Parking",
      "Equipped Kitchen",
      "Swimming Pool",
      "Workspace",
    ];
    const ruleOptions = [
      "No Smoking Indoors",
      "No Parties or Events",
      "Quiet Hours After 10 PM",
      "Pets Allowed",
      "Check-In ID Required",
    ];

    const toggleItem = (field: "amenities" | "houseRules", item: string) => {
      const current: string[] = field === "amenities" ? amenities : houseRules;
      const next = current.includes(item)
        ? current.filter((x) => x !== item)
        : [...current, item];
      setCustomValue(field, next);
    };

    bodyContent = (
      <div className="flex flex-col gap-6 max-h-[60vh] overflow-y-auto pr-1">
        <Heading
          title="Amenities, house rules & booking mode"
          subtitle="Help travelers know what to expect before they book"
        />

        <div className="flex flex-col gap-2">
          <div className="text-sm font-semibold text-neutral-800">Amenities</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {amenityOptions.map((item) => {
              const selected = amenities.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem("amenities", item)}
                  className={
                    "text-left px-3 py-2.5 rounded-lg border text-xs font-medium transition cursor-pointer " +
                    (selected
                      ? "border-accent-500 bg-accent-500 text-white"
                      : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500")
                  }
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-sm font-semibold text-neutral-800">House Rules</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ruleOptions.map((item) => {
              const selected = houseRules.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleItem("houseRules", item)}
                  className={
                    "text-left px-3 py-2.5 rounded-lg border text-xs font-medium transition cursor-pointer " +
                    (selected
                      ? "border-accent-500 bg-accent-500 text-white"
                      : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500")
                  }
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between p-3.5 rounded-xl border border-neutral-200 bg-neutral-50">
          <div>
            <div className="text-sm font-semibold text-neutral-800">Instant Book</div>
            <div className="text-xs text-neutral-500">
              Allow guests to confirm available dates immediately
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCustomValue("instantBook", !instantBook)}
            className={
              "px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer " +
              (instantBook
                ? "bg-accent-500 text-white"
                : "bg-neutral-200 text-neutral-700")
            }
          >
            {instantBook ? "Enabled" : "Request Only"}
          </button>
        </div>
      </div>
    );
  }

  if (step === STEPS.DESCRIPTION) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="How would you describe your place?"
          subtitle="Short and sweet works best!"
        />
        <Input
          id="title"
          label="Title"
          disabled={isLoading}
          register={register}
          errors={errors}
          required
        />
        <hr />
        <Input
          id="description"
          label="Description"
          disabled={isLoading}
          register={register}
          errors={errors}
          required
        />
      </div>
    );
  }

  if (step === STEPS.PRICE) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="Now, set your price"
          subtitle="How much do you charge per night?"
        />
        <Input
          id="price"
          label="Price"
          formatPrice
          type="number"
          disabled={isLoading}
          register={register}
          errors={errors}
          required
        />
      </div>
    );
  }

  return (
    <Modal
      disabled={isLoading}
      isOpen={rentModal.isOpen}
      onClose={rentModal.onClose}
      onSubmit={handleSubmit(onSubmit)}
      actionLabel={actionLabel}
      secondaryActionLabel={secondaryActionLabel}
      secondaryAction={step === STEPS.CATEGORY ? undefined : onBack}
      title="List your stay with Perfect Stays"
      body={bodyContent}
    />
  );
};

export default RentModal;
