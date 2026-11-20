export interface GameSearchResult {
  externalId: number;
  name: string;
  summary: string;
  coverUrl: string;
  firstReleaseDate: Date | null;
  rating: number | null;
  platforms: string[];
  genres: string[];
  screenshotUrls: string[];
}
