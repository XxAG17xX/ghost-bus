import { FROZEN_SECONDS } from "./analysis";

export const STAMPS: Record<string, string> = {
  ghost: "VERIFIED GHOST", came: "BUS CAME", late: "LATE, NOT A GHOST", unclear: "UNCLEAR",
};

type Evidence = {
  passage: string | null;
  vehicle: { id: string; age: number; away: number } | null;
  atStop: boolean;
  noBusReason: string;
};

// both the real board and the practice stop use these checks
export function judgeTrip({ passage, vehicle, atStop, noBusReason }: Evidence) {
  if (passage) return { verdict: "came", reason: passage };
  if (vehicle) {
    if (vehicle.age > FROZEN_SECONDS) {
      return { verdict: "unclear", reason: `Bus ${vehicle.id} is on this trip, but its last position is ${Math.round(vehicle.age / 60)} min old.` };
    }
    const away = vehicle.away < 1000 ? `${vehicle.away} m` : `${(vehicle.away / 1000).toFixed(1)} km`;
    return { verdict: "late", reason: `Bus ${vehicle.id} is running this trip, ${away} away.` };
  }
  if (atStop) return { verdict: "ghost", reason: noBusReason };
  return { verdict: "unclear", reason: "No bus ran this trip, but your phone wasn't at the stop, so this can't be confirmed." };
}
