/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ComparisonResult } from '../types';
import { ArrowUpRight, ShieldCheck, Truck, Percent, Star, Sparkles, SlidersHorizontal, AlertCircle } from 'lucide-react';

interface ComparisonTableProps {
  comparisons: ComparisonResult[];
}

type SortCriteria = 'price' | 'trust' | 'speed' | 'best';

export default function ComparisonTable({ comparisons }: ComparisonTableProps) {
  const [activeSort, setActiveSort] = useState<SortCriteria>('best');

  if (!comparisons || comparisons.length === 0) {
    return (
      <div id="no-comparisons-card" className="p-8 text-center bg-gray-900/40 rounded-2xl border border-gray-800">
        <AlertCircle id="no-deals-icon" className="mx-auto h-8 w-8 text-gray-500 mb-2" />
        <p className="text-gray-400 text-sm font-sans">No live marketplace listings found of this specific variant. Try making a wider text query.</p>
      </div>
    );
  }

  // Get sorting parameters
  const sortedComparisons = [...comparisons].sort((a, b) => {
    switch (activeSort) {
      case 'price':
        return a.price - b.price;
      case 'trust':
        return b.sellerTrust - a.sellerTrust;
      case 'speed':
        // Move "tomorrow" or "1 day" values to the top
        const aFast = a.deliveryTime.toLowerCase().includes('tomorrow') || a.deliveryTime.toLowerCase().includes('1');
        const bFast = b.deliveryTime.toLowerCase().includes('tomorrow') || b.deliveryTime.toLowerCase().includes('1');
        if (aFast && !bFast) return -1;
        if (!aFast && bFast) return 1;
        return a.price - b.price;
      case 'best':
      default:
        // Weighted sorting: SellerTrust (40%) and Low Price (60%)
        const aWeight = (a.sellerTrust * 1000) - a.price;
        const bWeight = (b.sellerTrust * 1000) - b.price;
        return bWeight - aWeight;
    }
  });

  // Get brand colors for Indian stores
  const getStoreStyles = (website: string) => {
    const name = website.toLowerCase();
    if (name.includes('amazon')) {
      return { bg: 'bg-[#FF9900]/10 text-[#FF9900] border-[#FF9900]/25', logoColor: '#FF9900' };
    }
    if (name.includes('flipkart')) {
      return { bg: 'bg-[#2874F0]/10 text-[#2874F0] border-[#2874F0]/25', logoColor: '#2874F0' };
    }
    if (name.includes('meesho')) {
      return { bg: 'bg-[#F43397]/10 text-[#F43397] border-[#F43397]/25', logoColor: '#F43397' };
    }
    if (name.includes('myntra')) {
      return { bg: 'bg-[#FF3E6C]/10 text-[#FF3E6C] border-[#FF3E6C]/25', logoColor: '#FF3E6C' };
    }
    if (name.includes('nykaa')) {
      return { bg: 'bg-[#FC2779]/10 text-[#FC2779] border-[#FC2779]/25', logoColor: '#FC2779' };
    }
    if (name.includes('croma')) {
      return { bg: 'bg-[#00E5C9]/10 text-[#12C2B9] border-[#00E5C9]/25', logoColor: '#00E5C9' };
    }
    if (name.includes('reliance')) {
      return { bg: 'bg-[#E22E21]/10 text-[#E22E21] border-[#E22E21]/25', logoColor: '#E22E21' };
    }
    return { bg: 'bg-gray-800 text-gray-300 border-gray-700', logoColor: '#6B7280' };
  };

  return (
    <div id="comparison-section-root" className="space-y-4">
      {/* Sorting Control Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-900/60 p-3.5 rounded-2xl border border-gray-800">
        <div className="flex items-center gap-2">
          <SlidersHorizontal size={14} className="text-gray-400" />
          <span className="text-xs font-sans font-semibold text-gray-300 uppercase tracking-wide">
            Rank Listings By:
          </span>
        </div>
        
        <div id="sort-filter-tabs" className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setActiveSort('best')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold tracking-tight transition-all cursor-pointer ${
              activeSort === 'best'
                ? 'bg-[#0A84FF] text-white shadow-md'
                : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            ⭐ Best Value
          </button>
          <button
            onClick={() => setActiveSort('price')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold tracking-tight transition-all cursor-pointer ${
              activeSort === 'price'
                ? 'bg-[#0A84FF] text-white shadow-md'
                : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            ₹ Lowest Price
          </button>
          <button
            onClick={() => setActiveSort('trust')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold tracking-tight transition-all cursor-pointer ${
              activeSort === 'trust'
                ? 'bg-[#0A84FF] text-white shadow-md'
                : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            🛡️ Seller Trust
          </button>
          <button
            onClick={() => setActiveSort('speed')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold tracking-tight transition-all cursor-pointer ${
              activeSort === 'speed'
                ? 'bg-[#0A84FF] text-white shadow-md'
                : 'bg-gray-800 text-gray-400 hover:text-white hover:bg-gray-700'
            }`}
          >
            ⚡ Fast Delivery
          </button>
        </div>
      </div>

      {/* Comparisons Desktop Table & Mobile Card Stack */}
      <div id="listing-items-stack" className="space-y-3">
        {sortedComparisons.map((item) => {
          const style = getStoreStyles(item.website);
          
          return (
            <div
              key={item.id}
              id={`listing-item-${item.id}`}
              className={`relative bg-gray-900/30 rounded-2xl border p-4 sm:p-5 transition-all hover:translate-x-1 duration-200 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                item.isBestValue && activeSort === 'best'
                  ? 'border-[#0A84FF]/60 shadow-[0_0_15px_rgba(10,132,255,0.06)] bg-gradient-to-r from-gray-950 to-gray-900/50'
                  : 'border-gray-800/80 hover:border-gray-700'
              }`}
            >
              {/* Badges corner decorations */}
              {item.isCheapest && (
                <span className="absolute -top-2.5 left-4 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 text-[9px] uppercase font-bold tracking-wider flex items-center gap-1">
                  <Percent size={10} /> Cheapest Store
                </span>
              )}

              {item.isBestValue && !item.isCheapest && (
                <span className="absolute -top-2.5 left-4 px-2 py-0.5 rounded-full bg-[#0A84FF]/10 text-[#0A84FF] border border-[#0A84FF]/25 text-[9px] uppercase font-bold tracking-wider flex items-center gap-1">
                  <Sparkles size={10} /> Highly Recommended
                </span>
              )}

              {/* Company Info column */}
              <div className="flex items-start gap-3.5">
                <div className={`px-4 py-2 rounded-xl text-base font-black tracking-tighter uppercase font-mono border ${style.bg}`}>
                  {item.website}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-sans font-semibold text-white">{item.website}</span>
                    <span className="text-gray-500 text-xs">•</span>
                    <span className={`text-xs font-medium font-sans ${item.availability === 'In Stock' ? 'text-emerald-400' : 'text-amber-500'}`}>
                      {item.availability}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {/* Rating stars */}
                    {item.rating > 0 && (
                      <div className="flex items-center gap-0.5 bg-gray-800 px-1.5 py-0.5 rounded text-[11px] text-amber-400 font-sans font-semibold">
                        <Star size={11} className="fill-amber-400 text-amber-400" />
                        {item.rating.toFixed(1)}
                      </div>
                    )}
                    {item.reviewsCount && (
                      <span className="text-[11px] text-gray-500 font-sans font-medium">({item.reviewsCount.toLocaleString()} reviews)</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Delivery and Trust Specs Grid */}
              <div className="grid grid-cols-2 md:grid-cols-2 lg:flex lg:items-center gap-4 lg:gap-8 bg-gray-950/40 p-3 rounded-xl md:bg-transparent md:p-0">
                {/* Delivery */}
                <div className="space-y-0.5 min-w-[120px]">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wide font-sans font-semibold flex items-center gap-1">
                    <Truck size={11} /> Shipment Time
                  </span>
                  <div className="text-xs text-gray-200 font-sans font-semibold leading-tight">
                    {item.deliveryTime}
                  </div>
                  <div className="text-[10px] text-[#0A84FF] font-sans font-medium">
                    {item.deliveryFee === 0 ? 'FREE Standard Delivery' : `+ ₹${item.deliveryFee} Shipping`}
                  </div>
                </div>

                {/* Trust score */}
                <div className="space-y-1 min-w-[100px]">
                  <span className="text-[10px] text-gray-500 uppercase tracking-wide font-sans font-semibold flex items-center gap-1">
                    <ShieldCheck size={11} /> Seller Safety
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-200 font-sans font-mono font-bold">
                      {item.sellerTrust}/10
                    </span>
                    {/* Safety visual progress bar */}
                    <div className="w-14 h-1.5 rounded-full bg-gray-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.sellerTrust >= 9 ? 'bg-emerald-500' : item.sellerTrust >= 7 ? 'bg-indigo-500' : 'bg-amber-500'
                        }`}
                        style={{ width: `${item.sellerTrust * 10}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-[9px] text-gray-400 font-sans leading-none">
                    {item.returnPolicy}
                  </div>
                </div>
              </div>

              {/* Price and Action Button column */}
              <div className="flex items-center justify-between md:justify-end gap-5 border-t border-gray-900 pt-3 md:pt-0 md:border-0">
                <div className="text-left md:text-right space-y-0.5">
                  <div className="flex items-baseline gap-1.5 md:justify-end">
                    <span className="text-xl font-bold font-sans text-white">
                      ₹{item.price.toLocaleString('en-IN')}
                    </span>
                    {item.originalPrice && item.originalPrice > item.price && (
                      <span className="text-xs line-through text-gray-500 font-sans font-medium">
                        ₹{item.originalPrice.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                  {item.discount && (
                    <div className="text-[11px] text-emerald-400 font-semibold font-sans">
                      {item.discount} saving value
                    </div>
                  )}
                </div>

                <a
                  href={item.skuLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 px-4 py-2.5 rounded-xl bg-[#0A84FF] text-white text-xs font-bold font-sans hover:bg-opacity-95 active:scale-95 transition-all shadow-md shadow-blue-500/10"
                >
                  Go to Store
                  <ArrowUpRight size={14} />
                </a>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
