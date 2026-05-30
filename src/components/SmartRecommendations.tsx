/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { SmartAlternative } from '../types';
import { Sparkles, TrendingDown, ShieldAlert, Award, Compass } from 'lucide-react';

interface SmartRecommendationsProps {
  alternatives: SmartAlternative[];
  onSearchProduct: (query: string) => void;
}

export default function SmartRecommendations({ alternatives, onSearchProduct }: SmartRecommendationsProps) {
  if (!alternatives || alternatives.length === 0) {
    return null;
  }

  // Get icons matching recommendation reasoning type
  const getReasonStyles = (type: string) => {
    switch (type) {
      case 'cheapest':
        return {
          icon: <TrendingDown size={14} className="text-emerald-400" />,
          bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
          cardBorder: 'hover:border-emerald-500/20'
        };
      case 'premium':
        return {
          icon: <Award size={14} className="text-purple-400" />,
          bg: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
          cardBorder: 'hover:border-purple-500/20'
        };
      case 'value':
      case 'rated':
      case 'trusted':
      default:
        return {
          icon: <Sparkles size={14} className="text-[#0A84FF]" />,
          bg: 'bg-blue-500/10 text-[#0A84FF] border-blue-500/20',
          cardBorder: 'hover:border-blue-500/25'
        };
    }
  };

  return (
    <div id="smart-recommends-root" className="space-y-4">
      <div className="flex items-center gap-2.5">
        <Compass size={18} className="text-[#0A84FF]" />
        <h3 className="font-sans font-bold text-white tracking-tight">AI Smart Alternative Shopping Analysis</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {alternatives.map((alt, index) => {
          const style = getReasonStyles(alt.reasonType);

          return (
            <div
              key={index}
              id={`alt-card-${index}`}
              className={`bg-gray-900/45 rounded-2xl border border-gray-800 p-5 flex flex-col justify-between gap-4 transition-all hover:bg-gray-900/60 duration-300 ${style.cardBorder}`}
            >
              <div className="space-y-3">
                {/* Reason Pills */}
                <div className="flex items-center justify-between">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border flex items-center gap-1.5 ${style.bg}`}>
                    {style.icon}
                    {alt.reasonLabel}
                  </span>
                  
                  {alt.rating > 0 && (
                    <span className="text-[11px] font-sans font-bold text-amber-400 flex items-center gap-0.5 bg-amber-500/5 px-2 py-0.5 rounded-full border border-amber-500/10">
                      ★ {alt.rating.toFixed(1)}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <h4 className="font-sans font-semibold text-white leading-tight group-hover:text-[#0A84FF] transition-colors">{alt.name}</h4>
                  <p className="text-xs text-gray-400 font-sans">{alt.brand}</p>
                </div>

                <p className="text-xs text-gray-500 font-sans leading-relaxed">
                  {alt.description}
                </p>
              </div>

              {/* Price Tag & Query helper trigger */}
              <div className="flex items-center justify-between border-t border-gray-850 pt-3.5 mt-2">
                <div className="space-y-0.5">
                  <span className="text-[9px] uppercase tracking-wide text-gray-500 font-sans">Avg Cost</span>
                  <div className="text-base font-bold font-sans text-white">₹{alt.price.toLocaleString('en-IN')}</div>
                </div>

                <button
                  onClick={() => onSearchProduct(`${alt.brand} ${alt.name}`)}
                  className="px-3.5 py-1.5 rounded-xl text-[11px] bg-gray-800 hover:bg-gray-700 font-sans font-semibold text-gray-300 hover:text-white transition-colors cursor-pointer"
                >
                  Compare This
                </button>
              </div>

            </div>
          );
        })}
      </div>
    </div>
  );
}
