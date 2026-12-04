"use client";

import { useRouter } from "next/navigation";
import { TbBuildingCommunity } from "react-icons/tb";

const Logo = () => {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push("/")}
      className="flex shrink-0 items-center gap-1.5 cursor-pointer text-accent-500 md:gap-2"
    >
      <TbBuildingCommunity size={28} className="md:h-8 md:w-8" />
      <span className="whitespace-nowrap text-sm font-bold tracking-tight sm:text-base md:text-xl">Perfect Stays</span>
    </div>
  );
};

export default Logo;
