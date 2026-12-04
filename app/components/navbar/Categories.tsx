"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { TbBeach, TbMountain, TbPool } from "react-icons/tb";
import {
  GiBarn,
  GiBoatFishing,
  GiCactus,
  GiCastle,
  GiCaveEntrance,
  GiForestCamp,
  GiIsland,
  GiWindmill,
} from "react-icons/gi";
import { FaSkiing } from "react-icons/fa";
import { BsSnow } from "react-icons/bs";
import { IoDiamond } from "react-icons/io5";
import { MdOutlineVilla } from "react-icons/md";

import CategoryBox from "../CategoryBox";
import Container from "../Container";

export const categories = [
  {
    label: "Beach",
    icon: TbBeach,
    description: "Coastal homes for salt air and slower days.",
  },
  {
    label: "Windmills",
    icon: GiWindmill,
    description: "Quiet stays among open fields and wide skies.",
  },
  {
    label: "Modern",
    icon: MdOutlineVilla,
    description: "Considered spaces with clean, contemporary lines.",
  },
  {
    label: "Countryside",
    icon: TbMountain,
    description: "Country homes with room to settle in.",
  },
  {
    label: "Pools",
    icon: TbPool,
    description: "A private pool for unhurried afternoons.",
  },
  {
    label: "Islands",
    icon: GiIsland,
    description: "Island retreats shaped by the water around them.",
  },
  {
    label: "Lake",
    icon: GiBoatFishing,
    description: "Lakeside stays close to the water.",
  },
  {
    label: "Skiing",
    icon: FaSkiing,
    description: "Mountain stays near the slopes.",
  },
  {
    label: "Castles",
    icon: GiCastle,
    description: "Distinctive historic homes with a sense of place.",
  },
  {
    label: "Caves",
    icon: GiCaveEntrance,
    description: "Unusual stays carved into the landscape.",
  },
  {
    label: "Camping",
    icon: GiForestCamp,
    description: "Simple stays close to the outdoors.",
  },
  {
    label: "Arctic",
    icon: BsSnow,
    description: "Remote retreats in crisp northern landscapes.",
  },
  {
    label: "Desert",
    icon: GiCactus,
    description: "Desert stays beneath open skies.",
  },
  {
    label: "Barns",
    icon: GiBarn,
    description: "Restored rural homes with original character.",
  },
  {
    label: "Lux",
    icon: IoDiamond,
    description: "Exceptional homes, thoughtfully appointed.",
  },
];

const Categories = () => {
  const params = useSearchParams();
  const category = params?.get("category");
  const pathname = usePathname();
  const isMainPage = pathname === "/";

  if (!isMainPage) {
    return null;
  }

  return (
    <Container>
      <div
        className="
          pt-4
          flex 
          flex-row 
          items-center 
          justify-start
          gap-6
          overflow-x-auto
          overscroll-x-contain
        "
      >
        {categories.map((item) => (
          <CategoryBox
            key={item.label}
            label={item.label}
            icon={item.icon}
            selected={category === item.label}
          />
        ))}
      </div>
    </Container>
  );
};

export default Categories;
