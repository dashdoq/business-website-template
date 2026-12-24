/** Stored images have a storage key; bundled ones already are a path like "/images/…". */
export const mediaUrl = (key: string) => (key.startsWith("/") ? key : `/media/${key}`);
