// Where the app's own pictures are. They are files of their own, fetched when shown and kept for use without internet.
export const ART = `${import.meta.env.BASE_URL}art/`;
export const drawn = (id: string): string => `${ART}habits/${id}.svg`;
/** At the top of the first page of an area. Decoration only. */
export const Banner = ({ name }: { name: 'money' | 'body' | 'mind' }) => <img class="banner" src={`${ART}banners/${name}.svg`} alt="" width={390} height={132} draggable={false} />;
