import { distanceMeters, type Place, type Position } from "./places";

export const OPPORTUNITY_WEIGHTS = {
  noWebsite: 40,
  noHours: 20,
  noChainTag: 15,
  distance: 25,
} as const;

export type OpportunityReason = {
  id: string;
  label: string;
  points: number;
};

export type ScoredOpportunity = {
  place: Place;
  score: number;
  distanceMeters: number | null;
  reasons: OpportunityReason[];
};

function distanceReason(meters: number | null): OpportunityReason {
  if (meters === null) return { id: "distance-unknown", label: "Distance unknown", points: 0 };
  if (meters <= 500) return { id: "distance-500m", label: "Within 500 m", points: 25 };
  if (meters <= 1000) return { id: "distance-1km", label: "Within 1 km", points: 20 };
  if (meters <= 3000) return { id: "distance-3km", label: "Within 3 km", points: 15 };
  if (meters <= 5000) return { id: "distance-5km", label: "Within 5 km", points: 10 };
  if (meters <= 10000) return { id: "distance-10km", label: "Within 10 km", points: 5 };
  return { id: "distance-far", label: "Over 10 km", points: 0 };
}

export function scoreOpportunity(place: Place, center: Position | null): ScoredOpportunity {
  const measured = center ? distanceMeters(center, place) : null;
  const meters = measured !== null && Number.isFinite(measured) ? measured : null;
  const reasons: OpportunityReason[] = [
    place.website
      ? { id: "website-listed", label: "Website listed", points: 0 }
      : { id: "no-website", label: "No website listed", points: OPPORTUNITY_WEIGHTS.noWebsite },
    place.hours.length
      ? { id: "hours-listed", label: "Hours listed", points: 0 }
      : { id: "no-hours", label: "No hours listed", points: OPPORTUNITY_WEIGHTS.noHours },
    place.chainTagged === undefined
      ? { id: "chain-unknown", label: "Chain status unknown", points: 0 }
      : place.chainTagged
        ? { id: "chain-tagged", label: "Chain tagged", points: 0 }
        : { id: "no-chain-tag", label: "No chain tag", points: OPPORTUNITY_WEIGHTS.noChainTag },
    distanceReason(meters),
  ];
  return {
    place,
    score: reasons.reduce((total, reason) => total + reason.points, 0),
    distanceMeters: meters,
    reasons,
  };
}

export function rankOpportunities(places: Place[], center: Position | null): ScoredOpportunity[] {
  return places.map((place) => scoreOpportunity(place, center)).sort((a, b) =>
    b.score - a.score
    || (a.distanceMeters ?? Number.POSITIVE_INFINITY) - (b.distanceMeters ?? Number.POSITIVE_INFINITY)
    || (a.place.id < b.place.id ? -1 : a.place.id > b.place.id ? 1 : 0));
}
