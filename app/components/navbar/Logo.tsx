"use client";

import { useRouter } from "next/navigation";
import { TbBuildingCommunity } from "react-icons/tb";

const Logo = () => {
  const router = useRouter();

  return (
    <div
      onClick={() => router.push("/")}
      className="hidden md:flex items-center gap-2 cursor-pointer text-rose-500"
    >
      <TbBuildingCommunity size={32} />
      <span className="font-bold text-xl tracking-tight">Perfect Stays</span>
    </div>
  );
};

export default Logo;
