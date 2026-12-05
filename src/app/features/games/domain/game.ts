export interface Game {
  id: string;
  title: string;
  description: string;
  coverImageUrl: string;
  releaseDate: Date;
  platforms: string[];
  genres: string[];
  screenshotUrls: string[];
}
