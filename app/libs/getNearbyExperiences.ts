export interface ExperienceHint {
  id: string;
  kind: "Taxi / Transfer" | "Local Guide" | "Nearby Spot";
  title: string;
  note: string;
  coords?: [number, number];
}

export interface CityLocationProfile {
  center: [number, number];
  hints: ExperienceHint[];
}

const CITY_PROFILES: Record<string, CityLocationProfile> = {
  mombasa: {
    center: [-4.0435, 39.6682],
    hints: [
      {
        id: "mba-taxi",
        kind: "Taxi / Transfer",
        title: "Vetted coastal taxi & SGR/airport pickup",
        note: "Pre-arranged ride between Nyali/Bamburi/Diani and your stay",
        coords: [-4.0196, 39.7114],
      },
      {
        id: "mba-guide",
        kind: "Local Guide",
        title: "Old Town & Fort Jesus local walking guide",
        note: "Flexible morning or late-afternoon pace around Mombasa Island",
        coords: [-4.0619, 39.6776],
      },
      {
        id: "mba-spot",
        kind: "Nearby Spot",
        title: "Haller Park & beachfront dining",
        note: "Easy daytime outing close to the north coast corridor",
        coords: [-4.0056, 39.7267],
      },
    ],
  },
  nairobi: {
    center: [-1.2921, 36.8219],
    hints: [
      {
        id: "nbo-taxi",
        kind: "Taxi / Transfer",
        title: "Reliable JKIA / Wilson transfer & city cab",
        note: "Helpful when arriving tired or moving between neighborhoods",
        coords: [-1.3192, 36.9278],
      },
      {
        id: "nbo-guide",
        kind: "Local Guide",
        title: "Half-day Nairobi park & craft guide",
        note: "Tailored around traffic windows and rest breaks",
        coords: [-1.3733, 36.858],
      },
      {
        id: "nbo-spot",
        kind: "Nearby Spot",
        title: "Karura Forest & local cafes",
        note: "Calm greenery and coffee stops within the city",
        coords: [-1.2427, 36.8325],
      },
    ],
  },
  kisumu: {
    center: [-0.0917, 34.768],
    hints: [
      {
        id: "ksm-taxi",
        kind: "Taxi / Transfer",
        title: "Kisumu airport & lakeside local ride",
        note: "Direct point-to-point transport around Kisumu town",
        coords: [-0.0861, 34.7289],
      },
      {
        id: "ksm-guide",
        kind: "Local Guide",
        title: "Lake Victoria shoreline & local host guide",
        note: "Relaxed sunset or morning walk near the waterfront",
        coords: [-0.1045, 34.7492],
      },
      {
        id: "ksm-spot",
        kind: "Nearby Spot",
        title: "Dunga Hill Camp & lakeside dining",
        note: "Popular local spot along Lake Victoria in Kisumu",
        coords: [-0.1232, 34.7398],
      },
    ],
  },
  geneva: {
    center: [46.2044, 6.1432],
    hints: [
      {
        id: "gva-taxi",
        kind: "Taxi / Transfer",
        title: "Geneva station / airport transfer",
        note: "Direct door-to-door transfer to your Geneva stay",
        coords: [46.2381, 6.1089],
      },
      {
        id: "gva-guide",
        kind: "Local Guide",
        title: "Old Town & Lake Geneva local guide",
        note: "Unrushed stroll around Vieille Ville and the lakefront",
        coords: [46.2007, 6.1489],
      },
      {
        id: "gva-spot",
        kind: "Nearby Spot",
        title: "Parc des Bastions & lakeside promenade",
        note: "Quiet walkable spots right in Geneva",
        coords: [46.1986, 6.1456],
      },
    ],
  },
};

export function getCityProfile(locationValue?: string | null): CityLocationProfile | null {
  if (!locationValue) return null;
  const normalized = locationValue.toLowerCase();
  const matchedKey = Object.keys(CITY_PROFILES).find((city) =>
    normalized.includes(city)
  );
  return matchedKey ? CITY_PROFILES[matchedKey] : null;
}

export function getNearbyExperiences(locationValue?: string | null): ExperienceHint[] {
  if (!locationValue) return [];

  const profile = getCityProfile(locationValue);
  if (profile) {
    return profile.hints;
  }

  return [
    {
      id: "loc-taxi",
      kind: "Taxi / Transfer",
      title: `Local ride & arrival pickup in ${locationValue}`,
      note: "Coordinate timing with your host once settled",
    },
    {
      id: "loc-guide",
      kind: "Local Guide",
      title: `Local guide options around ${locationValue}`,
      note: "Explore at your own pace after resting",
    },
    {
      id: "loc-spot",
      kind: "Nearby Spot",
      title: `Popular spots & dining near ${locationValue}`,
      note: "Curated gently after booking so checkout stays simple",
    },
  ];
}
