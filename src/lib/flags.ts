/** Launch safety switch: set NEXT_PUBLIC_ROOMS_ENABLED=false to hide multiplayer. */
export const ROOMS_ENABLED = process.env.NEXT_PUBLIC_ROOMS_ENABLED !== 'false';
