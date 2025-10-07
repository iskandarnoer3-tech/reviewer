export interface ArticleImage {
  base64: string;
  mimeType: string;
}

export interface ReviewItem {
  id: string; // Client-side unique ID
  text: string;
  quote: string;
}

export interface Review {
  strengths: ReviewItem[];
  weaknesses: ReviewItem[];
  suggestions: ReviewItem[];
}