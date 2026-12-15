export declare function calculateDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number;
export declare function isWithinGeofence(userLat: number, userLng: number, targetLat: number, targetLng: number, radiusMeters: number): {
    inside: boolean;
    distanceMeters: number;
};
