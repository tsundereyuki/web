type Activity = {
  name?: string;
  type?: string;
  details?: string | null;
  state?: string | null;
  icon?: string | null;
  timestamps?: { start?: number | null; end?: number | null } | null;
};
export type DiscordProfile = {
  username?: string;
  displayName?: string;
  globalName?: string;
  avatar?: string;
  banner?: string;
  accentColor?: string;
  badges?: string[];
  status?: string;
  customStatus?:
    | string
    | { text?: string; state?: string; emoji?: { name?: string } }
    | null;
  activities?: Activity[];
  mobile?: boolean;
  desktop?: boolean;
  web?: boolean;
  guildName?: string;
  /** The Server Tag shown beside the name (Discord's "primary guild"). */
  serverTag?: ServerTag;
};
export type ServerTag = {
  /** The tag's letters, e.g. "暁山瑞希". */
  tag: string;
  /** The tag's badge icon on Discord's CDN, 32px. */
  badge?: string;
};
export type SpotifyView = {
  isPlaying: boolean;
  title: string;
  artist: string;
  primaryArtist?: string;
  primaryArtistUrl?: string;
  album: string;
  artwork: string;
  progress: number;
  duration: number;
  url: string;
  device: { name: string; type: string } | null;
};
