// Where the app's own pictures are. They are files of their own, fetched when shown and kept for use without internet.
export const ART = `${import.meta.env.BASE_URL}art/`;
export const drawn = (id: string): string => `${ART}habits/${id}.svg`;
