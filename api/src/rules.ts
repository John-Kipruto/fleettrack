export function canAdvance(old: string, next: string) {
  return (
    (old === "ASSIGNED" && next === "IN_TRANSIT") ||
    (old === "IN_TRANSIT" && next === "DELIVERED")
  );
}
export function validCoordinates(lat: number, lon: number) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lon) <= 180
  );
}
