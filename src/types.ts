/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface ProductDetails {
  name: string;
  brand: string;
  model: string;
  category: string;
  specifications: Record<string, string>;
  colors: string[];
  variants: string[];
  confidence: number;
  description: string;
}

export interface ComparisonResult {
  id: string;
  website: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  deliveryFee: number;
  deliveryTime: string;
  rating: number;
  reviewsCount?: number;
  sellerTrust: number; // 1-10
  returnPolicy: string;
  availability: 'In Stock' | 'Out of Stock' | 'Limited Stock';
  skuLink: string;
  isCheapest: boolean;
  isFastest: boolean;
  isBestValue: boolean;
}

export interface SmartAlternative {
  name: string;
  brand: string;
  rating: number;
  price: number;
  reasonType: 'value' | 'cheapest' | 'premium' | 'rated' | 'trusted';
  reasonLabel: string;
  description: string;
}

export interface OverallVerdict {
  summary: string;
  dealRating: 'Excellent' | 'Good' | 'Fair' | 'Poor';
  bestValueWebsite: string;
}

export interface PriceComparisonSession {
  product: ProductDetails;
  comparisons: ComparisonResult[];
  alternatives: SmartAlternative[];
  verdict: OverallVerdict;
  imageUrl?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface SavedProduct {
  id: string;
  productName: string;
  brand: string;
  lowPrice: number;
  imageUrl?: string;
  sitesCount: number;
  savedAt: string;
  priceAlertEnabled: boolean;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  timestamp: string;
  hasImage: boolean;
}
