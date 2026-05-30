/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Camera, Upload, Search, Heart, History, TrendingDown, 
  Sparkles, User, Bell, RefreshCw, BarChart2, CheckCircle2, 
  Bookmark, ArrowRight, Gift, HelpCircle, Flame, ArrowUpRight 
} from 'lucide-react';

import { 
  ProductDetails, ComparisonResult, SmartAlternative, 
  PriceComparisonSession, SavedProduct, SearchHistoryItem 
} from './types';

import Logo from './components/Logo';
import CameraModal from './components/CameraModal';
import ComparisonTable from './components/ComparisonTable';
import SmartRecommendations from './components/SmartRecommendations';
import ChatAssistant from './components/ChatAssistant';

import { 
  auth, db, handleFirestoreError, OperationType 
} from './firebase';
import { 
  onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut 
} from 'firebase/auth';
import { 
  collection, doc, getDocs, setDoc, deleteDoc, onSnapshot 
} from 'firebase/firestore';

export default function App() {
  // Navigation
  const [activeTab, setActiveTab] = useState<'home' | 'compare' | 'trending' | 'saved' | 'profile'>('home');

  // Comparison State
  const [activeSession, setActiveSession] = useState<PriceComparisonSession | null>(null);
  const [isComparing, setIsComparing] = useState<boolean>(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  
  // Searching parameters
  const [searchText, setSearchText] = useState<string>('');
  const [isDragging, setIsDragging] = useState<boolean>(false);

  // Camera Modal state
  const [showCamera, setShowCamera] = useState<boolean>(false);

  // Saved / History state (Initialized from localStorage if exists)
  const [savedProducts, setSavedProducts] = useState<SavedProduct[]>([]);
  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>([]);

  // User Profile Info
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string>('hrc.dmtrainer7@gmail.com');
  const [userName, setUserName] = useState<string>('Developer Trainee');

  // Pre-seed some mock trending deals for visual excellence
  const trendingDeals = [
    {
      id: 't1',
      name: 'Sony WH-1000XM4 Noise Canceling Headphones',
      brand: 'Sony',
      imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=300',
      currentPrice: 19990,
      lowestEver: 17990,
      highestEver: 24990,
      discountLabel: '20% OFF TODAY',
      store: 'Amazon India',
      rating: 4.6,
      historyPrices: [24990, 23500, 21900, 19990], // Sparkline visualization values
    },
    {
      id: 't2',
      name: 'Apple iPhone 15 (128GB, Black)',
      brand: 'Apple',
      imageUrl: 'https://images.unsplash.com/photo-1510557880182-3d4d3cba35a5?auto=format&fit=crop&q=80&w=300',
      currentPrice: 71900,
      lowestEver: 69999,
      highestEver: 79900,
      discountLabel: '10% OFF EXTRA',
      store: 'Flipkart',
      rating: 4.5,
      historyPrices: [79900, 77500, 74900, 71900],
    },
    {
      id: 't3',
      name: 'Nike Air Max Pulse Lifestyle Sneakers',
      brand: 'Nike',
      imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=300',
      currentPrice: 11895,
      lowestEver: 11495,
      highestEver: 13995,
      discountLabel: '15% DROP NOW',
      store: 'Myntra',
      rating: 4.4,
      historyPrices: [13995, 12995, 12200, 11895],
    }
  ];

  // Load and sync from/to Firebase/localStorage
  useEffect(() => {
    let unsubscribeSaved: (() => void) | null = null;
    let unsubscribeHistory: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (user) {
        setIsLoggedIn(true);
        setUserEmail(user.email || 'user@example.com');
        setUserName(user.displayName || 'Authorized User');

        if (unsubscribeSaved) unsubscribeSaved();
        if (unsubscribeHistory) unsubscribeHistory();

        // 1. Listen for saved wishlist in Firestore
        const savedRef = collection(db, 'users', user.uid, 'saved');
        unsubscribeSaved = onSnapshot(savedRef, (snapshot) => {
          const items: SavedProduct[] = [];
          snapshot.forEach((doc) => {
            items.push(doc.data() as SavedProduct);
          });
          items.sort((a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime());
          setSavedProducts(items);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}/saved`);
        });

        // 2. Listen for search history in Firestore
        const historyRef = collection(db, 'users', user.uid, 'history');
        unsubscribeHistory = onSnapshot(historyRef, (snapshot) => {
          const items: SearchHistoryItem[] = [];
          snapshot.forEach((doc) => {
            items.push(doc.data() as SearchHistoryItem);
          });
          items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          setSearchHistory(items);
        }, (err) => {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}/history`);
        });

      } else {
        setIsLoggedIn(false);
        setUserEmail('hrc.dmtrainer7@gmail.com');
        setUserName('Developer Trainee');

        if (unsubscribeSaved) { unsubscribeSaved(); unsubscribeSaved = null; }
        if (unsubscribeHistory) { unsubscribeHistory(); unsubscribeHistory = null; }

        // Local Storage Fallback
        try {
          const storedSaved = localStorage.getItem('pricecheck_saved');
          if (storedSaved) setSavedProducts(JSON.parse(storedSaved));
          else setSavedProducts([]);

          const storedHistory = localStorage.getItem('pricecheck_history');
          if (storedHistory) setSearchHistory(JSON.parse(storedHistory));
          else setSearchHistory([]);
        } catch (err) {
          console.warn("Storage reading failed:", err);
        }
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeSaved) unsubscribeSaved();
      if (unsubscribeHistory) unsubscribeHistory();
    };
  }, []);

  // Save via Firestore or Local Storage
  const updateSavedProducts = async (updated: SavedProduct[]) => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        if (updated.length === 0) {
          const savedRef = collection(db, 'users', currentUser.uid, 'saved');
          const snap = await getDocs(savedRef);
          for (const docRef of snap.docs) {
            await deleteDoc(docRef.ref);
          }
        } else if (updated.length > savedProducts.length) {
          const newItem = updated.find(item => !savedProducts.some(p => p.id === item.id));
          if (newItem) {
            await setDoc(doc(db, 'users', currentUser.uid, 'saved', newItem.id), { ...newItem, userId: currentUser.uid });
          }
        } else if (updated.length < savedProducts.length) {
          const deletedItem = savedProducts.find(item => !updated.some(p => p.id === item.id));
          if (deletedItem) {
            await deleteDoc(doc(db, 'users', currentUser.uid, 'saved', deletedItem.id));
          }
        } else {
          for (const item of updated) {
            const original = savedProducts.find(p => p.id === item.id);
            if (original && JSON.stringify(original) !== JSON.stringify(item)) {
              await setDoc(doc(db, 'users', currentUser.uid, 'saved', item.id), { ...item, userId: currentUser.uid });
            }
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/saved`);
      }
    } else {
      setSavedProducts(updated);
      try {
        localStorage.setItem('pricecheck_saved', JSON.stringify(updated));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const updateSearchHistory = async (updated: SearchHistoryItem[]) => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        if (updated.length === 0) {
          const historyRef = collection(db, 'users', currentUser.uid, 'history');
          const snap = await getDocs(historyRef);
          for (const docRef of snap.docs) {
            await deleteDoc(docRef.ref);
          }
        } else if (updated.length > searchHistory.length) {
          const newItem = updated.find(item => !searchHistory.some(p => p.id === item.id));
          if (newItem) {
            await setDoc(doc(db, 'users', currentUser.uid, 'history', newItem.id), { ...newItem, userId: currentUser.uid });
          }
        } else if (updated.length < searchHistory.length) {
          const deletedItem = searchHistory.find(item => !updated.some(p => p.id === item.id));
          if (deletedItem) {
            await deleteDoc(doc(db, 'users', currentUser.uid, 'history', deletedItem.id));
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/history`);
      }
    } else {
      setSearchHistory(updated);
      try {
        localStorage.setItem('pricecheck_history', JSON.stringify(updated));
      } catch (err) {
        console.error(err);
      }
    }
  };

  // 1. Text Search query workflow
  const handleTextSearch = async (queryToSearch: string) => {
    if (!queryToSearch.trim()) return;
    setIsComparing(true);
    setCompareError(null);
    setActiveTab('compare');
    setActiveSession(null);

    // Save search history
    const newHistoryItem: SearchHistoryItem = {
      id: `h-${Date.now()}`,
      query: queryToSearch,
      timestamp: new Date().toLocaleString('en-IN', { hour12: true }),
      hasImage: false
    };
    updateSearchHistory([newHistoryItem, ...searchHistory.slice(0, 19)]);

    try {
      const res = await fetch('/api/compare/text', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: queryToSearch })
      });

      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }

      const data = await res.json();
      setActiveSession(data);
    } catch (err: any) {
      console.error("Text search fail:", err);
      setCompareError(err.message || "Failed to search Indian merchant prices. Check network parameters.");
    } finally {
      setIsComparing(false);
    }
  };

  // 2. Camera Capture upload workflow
  const handleCameraCapture = async (base64Data: string) => {
    setShowCamera(false);
    setIsComparing(true);
    setCompareError(null);
    setActiveTab('compare');
    setActiveSession(null);

    // Save history
    const newHistoryItem: SearchHistoryItem = {
      id: `h-${Date.now()}`,
      query: "Camera Vision Scan",
      timestamp: new Date().toLocaleString('en-IN', { hour12: true }),
      hasImage: true
    };
    updateSearchHistory([newHistoryItem, ...searchHistory.slice(0, 19)]);

    try {
      const res = await fetch('/api/compare/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: base64Data })
      });

      if (!res.ok) {
        throw new Error(`Server returned visual error HTTP ${res.status}`);
      }

      const data = await res.json();
      setActiveSession({
        ...data,
        imageUrl: base64Data
      });
    } catch (err: any) {
      console.error("Vision scan failed:", err);
      setCompareError(err.message || "Failed to identify product from snapshot. Try taking an aligned photo with solid lighting.");
    } finally {
      setIsComparing(false);
    }
  };

  // 3. File Chooser upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processImageFile(file);
  };

  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert("Invalid format: Please load an image file.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        handleCameraCapture(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Drag & drop handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processImageFile(file);
    }
  };

  // Wishlist actions
  const isProductSaved = (name: string) => {
    return savedProducts.some(p => p.productName.toLowerCase() === name.toLowerCase());
  };

  const handleToggleSave = () => {
    if (!activeSession) return;
    const prod = activeSession.product;
    const cheapestPrice = activeSession.comparisons[0]?.price || 0;

    if (isProductSaved(prod.name)) {
      const updated = savedProducts.filter(p => p.productName.toLowerCase() !== prod.name.toLowerCase());
      updateSavedProducts(updated);
    } else {
      const newItem: SavedProduct = {
        id: `s-${Date.now()}`,
        productName: prod.name,
        brand: prod.brand,
        lowPrice: cheapestPrice,
        imageUrl: activeSession.imageUrl,
        sitesCount: activeSession.comparisons.length,
        savedAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        priceAlertEnabled: true
      };
      updateSavedProducts([newItem, ...savedProducts]);
    }
  };

  // SVG Sparkline creator for visual trend drops
  const renderSparkline = (prices: number[]) => {
    if (prices.length < 2) return null;
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const range = max - min || 1;
    const points = prices.map((price, i) => {
      const x = (i / (prices.length - 1)) * 120;
      const y = 35 - ((price - min) / range) * 25;
      return `${x},${y}`;
    }).join(' ');

    return (
      <svg className="w-24 h-9" viewBox="0 0 120 40">
        <polyline
          fill="none"
          stroke="#00C9A7"
          strokeWidth="2.5"
          points={points}
        />
        {/* Draw latest node */}
        <circle
          cx="120"
          cy={35 - ((prices[prices.length - 1] - min) / range) * 25}
          r="3"
          fill="#00C9A7"
        />
      </svg>
    );
  };

  return (
    <div id="pricecheck-root" className="min-h-screen bg-gray-950 text-gray-100 flex flex-col font-sans relative selection:bg-[#0A84FF]/30 selection:text-[#0A84FF] overflow-x-hidden">
      
      {/* Dynamic Background vector graphics */}
      <div className="absolute top-0 left-1/4 w-[400px] h-[400px] bg-blue-600/5 rounded-full blur-[120px] pointer-events-none select-none" />
      <div className="absolute bottom-10 right-10 w-[500px] h-[500px] bg-purple-600/5 rounded-full blur-[140px] pointer-events-none select-none" />

      {/* Modern Blurred Sticky Navbar */}
      <nav id="pricecheck-navbar" className="sticky top-0 z-30 border-b border-gray-900 bg-gray-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-18">
            
            {/* Logo */}
            <div className="cursor-pointer" onClick={() => setActiveTab('home')}>
              <Logo />
            </div>

            {/* Desktop Tabs */}
            <div id="desktop-nav-tabs" className="hidden md:flex gap-5">
              <button
                onClick={() => setActiveTab('home')}
                className={`text-xs uppercase tracking-wider font-bold transition-all px-3 py-2 rounded-xl cursor-pointer ${
                  activeTab === 'home' ? 'text-white bg-gray-900 border border-gray-800' : 'text-gray-400 hover:text-white'
                }`}
              >
                Home
              </button>
              <button
                onClick={() => setActiveTab('compare')}
                className={`text-xs uppercase tracking-wider font-bold transition-all px-3 py-2 rounded-xl cursor-pointer ${
                  activeTab === 'compare' ? 'text-white bg-gray-900 border border-gray-800' : 'text-gray-400 hover:text-white'
                }`}
              >
                Compare {activeSession && <span className="ml-1 w-1.5 h-1.5 inline-block rounded-full bg-[#0A84FF] animate-ping" />}
              </button>
              <button
                onClick={() => setActiveTab('trending')}
                className={`text-xs uppercase tracking-wider font-bold transition-all px-3 py-2 rounded-xl flex items-center gap-1 cursor-pointer ${
                  activeTab === 'trending' ? 'text-white bg-gray-900 border border-gray-800' : 'text-gray-400 hover:text-white'
                }`}
              >
                <Flame size={12} className="text-amber-500 animate-pulse" />
                Trending Deals
              </button>
              <button
                onClick={() => setActiveTab('saved')}
                className={`text-xs uppercase tracking-wider font-bold transition-all px-3 py-2 rounded-xl cursor-pointer ${
                  activeTab === 'saved' ? 'text-white bg-gray-900 border border-gray-800' : 'text-gray-400 hover:text-white'
                }`}
              >
                Saved & Logs {savedProducts.length > 0 && (
                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-[#0A10FF]/20 text-[#0A84FF] text-[8px]">
                    {savedProducts.length}
                  </span>
                )}
              </button>
            </div>

            {/* Profile Button */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('profile')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                  activeTab === 'profile' 
                    ? 'border-[#0A84FF] bg-[#0A84FF]/10 text-[#0A84FF]' 
                    : 'border-gray-800 text-gray-400 hover:text-white hover:bg-gray-900'
                }`}
              >
                <User size={14} />
                <span className="text-[11px] font-sans font-bold uppercase tracking-wider hidden sm:inline">
                  {isLoggedIn ? "Trader Tier" : "Access"}
                </span>
              </button>
            </div>

          </div>
        </div>
      </nav>

      {/* Main Container Area */}
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 md:py-10 z-10">
        
        {/* ==================================================
             1. HOME TAB
           ================================================== */}
        {activeTab === 'home' && (
          <div id="home-dashboard" className="space-y-12">
            
            {/* Expanded elegant Hero */}
            <div className="text-center max-w-3xl mx-auto space-y-5 py-8">
              <div className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border border-blue-500/15 text-[10px] font-bold text-[#0A84FF] tracking-wider uppercase select-none animate-pulse">
                <Sparkles size={11} /> Next-Gen AI price auditing inside India
              </div>
              <h1 className="font-sans text-4xl sm:text-6xl font-black tracking-tight text-white leading-none">
                Find the Best Price <br />
                <span className="bg-gradient-to-r from-[#0A84FF] to-blue-400 bg-clip-text text-transparent">Anywhere in Seconds</span>
              </h1>
              <p className="font-sans text-sm sm:text-base text-gray-400 leading-relaxed max-w-2xl mx-auto font-medium">
                Upload a product photo, capture real-life boxes with your frame camera, or type models. Our AI identifies product configurations and instantly checks India's top marketplaces.
              </p>
            </div>

            {/* Core Action hub with Drag-Drop and search bar combo */}
            <div className="max-w-2xl mx-auto bg-gray-900/40 border border-gray-800/80 p-5 rounded-3xl space-y-5 shadow-2xl">
              
              {/* Text Search Inputs */}
              <div className="relative">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleTextSearch(searchText);
                  }}
                  className="flex items-center gap-2 bg-gray-950 p-1.5 rounded-2xl border border-gray-800 focus-within:border-[#0A84FF]/80 transition-colors"
                >
                  <div className="pl-3 text-gray-500">
                    <Search size={18} />
                  </div>
                  <input
                    type="text"
                    value={searchText}
                    onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Compare OnePlus CE4 Lite, Nike Air Max, cosmetics..."
                    className="flex-grow bg-transparent px-2 py-2 text-sm focus:outline-none placeholder-gray-500 font-medium text-white"
                  />
                  <button
                    type="submit"
                    disabled={!searchText.trim()}
                    className="px-5 py-2 rounded-xl text-xs font-bold bg-[#0A84FF] text-white hover:bg-opacity-95 disabled:opacity-40 disabled:pointer-events-none transition-all cursor-pointer"
                  >
                    Compare
                  </button>
                </form>
              </div>

              {/* Or divider */}
              <div className="flex items-center justify-center gap-3">
                <div className="h-[1px] flex-grow bg-gray-850" />
                <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider font-mono">OR MULTIMODAL LENS</span>
                <div className="h-[1px] flex-grow bg-gray-850" />
              </div>

              {/* File upload zone and camera scanner trigger */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Camera Scanner Trigger */}
                <button
                  onClick={() => setShowCamera(true)}
                  className="flex flex-col items-center justify-center p-6 bg-gray-950/40 rounded-2xl border border-gray-850 hover:border-[#0A84FF]/25 hover:bg-gray-900/30 transition-all cursor-pointer group text-center gap-2.5 shadow-sm"
                >
                  <div className="p-3 bg-[#0A84FF]/10 text-[#0A84FF] rounded-full group-hover:scale-110 transition-transform">
                    <Camera size={20} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Open Live Camera</h4>
                    <p className="text-[11px] text-gray-500 leading-normal mt-0.5">Capture products instantly</p>
                  </div>
                </button>

                {/* Upload File Box */}
                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center p-6 rounded-2xl border text-center gap-2.5 transition-all relative ${
                    isDragging 
                      ? 'border-[#0A84FF] bg-[#0A84FF]/5' 
                      : 'border-gray-805 bg-gray-950/20 hover:bg-gray-900/20 hover:border-gray-700'
                  }`}
                >
                  <input
                    type="file"
                    id="file-upload-input"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                  />
                  <div className="p-3 bg-gray-850 text-gray-400 rounded-full">
                    <Upload size={18} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Upload Product image</h4>
                    <p className="text-[11px] text-gray-500 leading-normal mt-0.5">Drag/Drop or click to browse</p>
                  </div>
                </div>

              </div>
            </div>

            {/* Elegant features section */}
            <div id="features-grid-section" className="space-y-4">
              <h3 className="font-sans font-bold text-lg text-white text-center">Smart PriceCheck Highlights</h3>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                
                <div className="p-5 bg-gray-900/25 border border-gray-850 rounded-2xl text-center space-y-2">
                  <div className="mx-auto w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center text-xs font-bold select-none">1</div>
                  <h4 className="text-xs font-bold text-gray-200">AI recognition</h4>
                  <p className="text-[11px] text-gray-500 font-sans leading-relaxed">Vision models dissect physical products, colors, and variant tags quickly.</p>
                </div>

                <div className="p-5 bg-gray-900/25 border border-gray-850 rounded-2xl text-center space-y-2">
                  <div className="mx-auto w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center text-xs font-bold select-none">2</div>
                  <h4 className="text-xs font-bold text-gray-200">Active Aggregation</h4>
                  <p className="text-[11px] text-gray-500 font-sans leading-relaxed">Google Search grounding sweeps prices across major Indian marketplaces.</p>
                </div>

                <div className="p-5 bg-gray-900/25 border border-gray-850 rounded-2xl text-center space-y-2">
                  <div className="mx-auto w-8 h-8 rounded-lg bg-purple-500/10 text-purple-400 flex items-center justify-center text-xs font-bold select-none">3</div>
                  <h4 className="text-xs font-bold text-gray-200">Value Alternatives</h4>
                  <p className="text-[11px] text-gray-500 font-sans leading-relaxed">Get curated budget choices and competitor alternatives automatically.</p>
                </div>

                <div className="p-5 bg-gray-900/25 border border-gray-850 rounded-2xl text-center space-y-2">
                  <div className="mx-auto w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center text-xs font-bold select-none">4</div>
                  <h4 className="text-xs font-bold text-gray-200">Speed Audit</h4>
                  <p className="text-[11px] text-gray-500 font-sans leading-relaxed">Tracks shipping timelines, delivery costs, and return constraints instantly.</p>
                </div>

                <div className="p-5 bg-gray-900/25 border border-gray-850 rounded-2xl text-center space-y-2">
                  <div className="mx-auto w-8 h-8 rounded-lg bg-red-500/10 text-red-400 flex items-center justify-center text-xs font-bold select-none">5</div>
                  <h4 className="text-xs font-bold text-gray-200">Trusted Score</h4>
                  <p className="text-[11px] text-gray-500 font-sans leading-relaxed">Guards your transactions by validating seller review matrices.</p>
                </div>

              </div>
            </div>

          </div>
        )}

        {/* ==================================================
             2. COMPARE TAB
           ================================================== */}
        {activeTab === 'compare' && (
          <div id="compare-dashboard" className="space-y-8">
            
            {/* A. If Loading active query comparison */}
            {isComparing && (
              <div id="comparing-loader" className="max-w-2xl mx-auto py-16 text-center space-y-6">
                <div className="relative inline-flex items-center justify-center">
                  <RefreshCw className="h-10 w-10 text-[#0A84FF] animate-spin" />
                  <span className="absolute text-[10px] uppercase font-bold text-gray-500 font-mono animate-ping">AI</span>
                </div>
                <div className="space-y-2 max-w-sm mx-auto">
                  <h3 className="font-sans font-bold text-white text-base">Sweeping marketplaces...</h3>
                  <div className="w-full bg-gray-900 rounded-full h-1.5 overflow-hidden">
                    <div className="bg-[#0A84FF] h-full rounded-full animate-[shimmer_2s_infinite]" style={{ width: '60%' }} />
                  </div>
                  <p className="text-xs text-gray-500 font-sans leading-relaxed">
                    Analyzing configurations, matching serial tags, and fetching active deals from India's online portals using Google Search grounding...
                  </p>
                </div>
              </div>
            )}

            {/* B. Error UI block */}
            {!isComparing && compareError && (
              <div className="max-w-md mx-auto p-6 bg-red-950/15 border border-red-900/30 rounded-2xl text-center space-y-3">
                <p className="text-sm font-sans font-bold text-red-400">{compareError}</p>
                <button
                  onClick={() => setActiveTab('home')}
                  className="px-4 py-2 rounded-xl text-xs bg-red-900/20 text-white hover:bg-red-900/40 font-ans transition-all cursor-pointer"
                >
                  Return to Home
                </button>
              </div>
            )}

            {/* C. Empty state wrapper */}
            {!isComparing && !compareError && !activeSession && (
              <div className="max-w-md mx-auto py-16 text-center space-y-5">
                <Bookmark className="mx-auto text-gray-600 h-12 w-12 stroke-1" />
                <div className="space-y-1">
                  <h3 className="text-white text-sm font-sans font-bold">No Active product comparison</h3>
                  <p className="text-xs text-gray-400 font-sans leading-relaxed">
                    Compare cards are generated on search or visual upload. Let's trace an item to begin saving money.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab('home')}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#0A84FF] text-white hover:bg-opacity-95 transition-all shadow-md shadow-blue-500/10 cursor-pointer"
                >
                  Configure Search
                </button>
              </div>
            )}

            {/* D. Loaded comparison screens */}
            {!isComparing && !compareError && activeSession && (
              <div id="session-reports-panel" className="space-y-8 animate-fade-in duration-300">
                
                {/* Active Info block: Header with confidence, bookmark toggle, summary */}
                <div className="flex flex-col lg:flex-row gap-6 bg-gray-900/40 p-5 rounded-3xl border border-gray-800">
                  
                  {/* Left: Product Thumbnail if uploaded */}
                  {activeSession.imageUrl ? (
                    <div className="w-full lg:w-48 aspect-square rounded-2xl overflow-hidden bg-gray-950 relative border border-gray-800 shrink-0">
                      <img
                        src={activeSession.imageUrl}
                        alt="Scanned product image representation"
                        className="w-full h-full object-cover select-none"
                        referrerPolicy="no-referrer"
                      />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-md bg-black/80 backdrop-blur-md text-[9px] uppercase font-bold text-gray-400 font-sans uppercase border border-gray-800">
                        Camera Scan
                      </span>
                    </div>
                  ) : (
                    <div className="w-full lg:w-48 aspect-square rounded-2xl bg-gray-950/60 border border-gray-850 flex items-center justify-center shrink-0">
                      <Gift className="h-10 w-10 text-gray-700" />
                    </div>
                  )}

                  {/* Product Metadata details and summary */}
                  <div className="flex-grow space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-850 pb-3">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-gray-500">{activeSession.product.brand}</span>
                          <span className="text-gray-700 text-xs">•</span>
                          <span className="text-[10px] font-sans font-bold bg-blue-500/10 text-[#0A84FF] px-2 py-0.5 rounded-full uppercase tracking-wider">{activeSession.product.category}</span>
                        </div>
                        <h2 className="text-xl sm:text-2xl font-sans font-black text-white tracking-tight mt-0.5">{activeSession.product.name}</h2>
                        <p className="text-xs text-gray-400 font-sans font-medium mt-1">Model variant: {activeSession.product.model}</p>
                      </div>

                      {/* Wishlist Bookmark triggers */}
                      <button
                        onClick={handleToggleSave}
                        className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                          isProductSaved(activeSession.product.name)
                            ? 'bg-red-500/10 text-red-400 border-red-500/25 shadow-md'
                            : 'bg-gray-950 border-gray-850 text-gray-300 hover:bg-gray-850'
                        }`}
                      >
                        <Heart size={14} className={isProductSaved(activeSession.product.name) ? "fill-red-400" : ""} />
                        {isProductSaved(activeSession.product.name) ? "Wishlisted" : "Save Product"}
                      </button>
                    </div>

                    {/* Bullet description */}
                    <p className="text-xs text-gray-400 font-sans leading-relaxed">
                      {activeSession.product.description}
                    </p>

                    {/* Specifications key values */}
                    {activeSession.product.specifications && Object.keys(activeSession.product.specifications).length > 0 && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                        {Object.entries(activeSession.product.specifications).map(([key, value]) => (
                          <div key={key} className="bg-gray-950/60 p-2.5 rounded-xl border border-gray-850">
                            <span className="block text-[8px] uppercase tracking-wide text-gray-500 font-sans font-bold truncate">{key}</span>
                            <span className="block text-xs font-semibold text-gray-200 mt-0.5 font-sans truncate">{value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                </div>

                {/* Verdict alert card */}
                {activeSession.verdict && (
                  <div className="bg-gradient-to-r from-blue-950/20 to-indigo-950/20 rounded-2xl border border-[#0A84FF]/20 p-4.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 select-text">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-blue-400">
                        <Sparkles size={14} />
                        AI Shopping Verdict : <span className="text-emerald-400">{activeSession.verdict.dealRating} Deal Offer</span>
                      </div>
                      <p className="text-xs text-gray-300 font-sans leading-relaxed">{activeSession.verdict.summary}</p>
                    </div>
                    {activeSession.verdict.bestValueWebsite && (
                      <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-4 py-2 rounded-xl text-center shrink-0">
                        <span className="block text-[8px] uppercase tracking-wider font-bold">Recommended Vendor</span>
                        <span className="font-sans font-bold text-xs">{activeSession.verdict.bestValueWebsite}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Comparisons listings component */}
                <ComparisonTable comparisons={activeSession.comparisons} />

                {/* Smart recommendations alternatives */}
                <SmartRecommendations
                  alternatives={activeSession.alternatives} 
                  onSearchProduct={handleTextSearch}
                />

              </div>
            )}

          </div>
        )}

        {/* ==================================================
             3. TRENDING DEALS TAB
           ================================================== */}
        {activeTab === 'trending' && (
          <div id="trending-deals" className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl font-black font-sans text-white tracking-tight">Today's Trending Smart Deals</h2>
              <p className="text-xs text-gray-400 font-sans max-w-xl">
                We monitor India's top retail catalogs in the background to bring you massive price drop alerts and trend sparklines.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {trendingDeals.map((deal) => (
                <div key={deal.id} className="bg-gray-901/45 border border-gray-800 rounded-3xl overflow-hidden hover:border-gray-700 transition-all flex flex-col justify-between">
                  
                  {/* Photo area with absolute discount pill */}
                  <div className="relative aspect-[16/10] bg-gray-950">
                    <img
                      src={deal.imageUrl}
                      alt={deal.name}
                      className="w-full h-full object-cover opacity-80"
                      referrerPolicy="no-referrer"
                    />
                    <span className="absolute top-3 left-3 bg-red-600 text-white text-[9px] font-black tracking-widest uppercase px-2.5 py-1 rounded-full shadow-lg">
                      {deal.discountLabel}
                    </span>
                    <span className="absolute bottom-3 right-3 bg-black/70 backdrop-blur-md text-amber-400 text-xs font-bold px-2 py-0.5 rounded-lg border border-gray-800">
                      ★ {deal.rating.toFixed(1)}
                    </span>
                  </div>

                  <div className="p-5 space-y-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-sans font-bold text-[#0A84FF] uppercase tracking-wide">{deal.brand}</span>
                      <h3 className="font-sans font-extrabold text-sm text-gray-200 leading-snug line-clamp-1">{deal.name}</h3>
                      <p className="text-[10px] text-gray-500 font-sans">Cheapest currently at: {deal.store}</p>
                    </div>

                    {/* Historical pricing chart sparkline */}
                    <div className="flex items-center justify-between bg-gray-950/80 p-3 rounded-2xl border border-gray-850">
                      <div className="space-y-0.5">
                        <span className="text-[8px] uppercase tracking-wider text-gray-500 font-bold font-sans">Price drop trend</span>
                        <div className="text-[10px] text-emerald-400 font-bold font-mono">₹{deal.lowestEver.toLocaleString('en-IN')} is lowest</div>
                      </div>
                      
                      {/* Interactive Sparkline graph */}
                      <div>
                        {renderSparkline(deal.historyPrices)}
                      </div>
                    </div>

                    {/* Purchase details and quick comparison link */}
                    <div className="flex items-center justify-between border-t border-gray-900 pt-4">
                      <div>
                        <span className="text-[9px] uppercase tracking-wide text-gray-500 font-sans">Deal Price</span>
                        <div className="text-base font-black font-sans text-white">₹{deal.currentPrice.toLocaleString('en-IN')}</div>
                      </div>
                      
                      <button
                        onClick={() => handleTextSearch(`${deal.brand} ${deal.name}`)}
                        className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0A84FF] hover:bg-opacity-95 text-white transition-all cursor-pointer"
                      >
                        Find All Stores
                        <ArrowRight size={14} />
                      </button>
                    </div>

                  </div>

                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================================================
             4. SAVED & HISTORY TAB
           ================================================== */}
        {activeTab === 'saved' && (
          <div id="saved-dashboard" className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Wishlist Block */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between h-8">
                <h3 className="font-sans font-bold text-lg text-white flex items-center gap-2">
                  <Heart size={18} className="text-red-500 fill-red-500" />
                  Wishlist Monitor ({savedProducts.length})
                </h3>
                {savedProducts.length > 0 && (
                  <button
                    onClick={() => updateSavedProducts([])}
                    className="text-xs text-red-400 hover:text-red-300 font-sans hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {savedProducts.length === 0 ? (
                <div className="p-8 text-center bg-gray-905/30 border border-gray-800 rounded-3xl space-y-3">
                  <Bookmark className="mx-auto h-8 w-8 text-gray-600 stroke-1" />
                  <p className="text-gray-400 text-xs font-sans leading-relaxed">
                    Wishlist is empty. Tap "Save Product" on compare page to easily analyze specific items.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {savedProducts.map((item) => (
                    <div key={item.id} className="bg-gray-900/30 rounded-2xl border border-gray-805/80 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:border-gray-700 transition-all select-text">
                      
                      <div className="flex items-center gap-3.5">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.productName}
                            className="w-12 h-12 rounded-xl object-cover border border-gray-850 shrink-0 select-none"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-gray-950 flex items-center justify-center shrink-0 border border-gray-850 text-gray-650 font-sans text-xs">
                            Pc
                          </div>
                        )}

                        <div className="space-y-0.5">
                          <span className="text-[9px] uppercase tracking-wide text-[#0A84FF] font-bold font-sans">{item.brand}</span>
                          <h4 className="font-sans font-extrabold text-xs text-white leading-snug">{item.productName}</h4>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[10px] text-gray-500 font-sans">Searched on: {item.savedAt}</span>
                            <span className="text-gray-700 text-xs">•</span>
                            <span className="text-[10px] text-emerald-400 font-sans">{item.sitesCount} portals logged</span>
                          </div>
                        </div>
                      </div>

                      {/* Right actions: Alert setup and search trigger */}
                      <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-5 pt-3 sm:pt-0 border-t sm:border-0 border-gray-900">
                        <div className="text-left sm:text-right">
                          <span className="block text-[8px] uppercase tracking-wide text-gray-500 font-sans">Lowest found</span>
                          <span className="text-sm font-black font-sans text-white">₹{item.lowPrice.toLocaleString('en-IN')}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {/* Alert Toggle */}
                          <button
                            onClick={() => {
                              const updated = savedProducts.map(p => p.id === item.id ? { ...p, priceAlertEnabled: !p.priceAlertEnabled } : p);
                              updateSavedProducts(updated);
                            }}
                            title={item.priceAlertEnabled ? "Mute price alert notify" : "Unmute price alert notify"}
                            className={`p-2 rounded-xl border cursor-pointer ${
                              item.priceAlertEnabled 
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' 
                                : 'bg-gray-900 border-gray-850 text-gray-500'
                            }`}
                          >
                            <Bell size={14} />
                          </button>

                          <button
                            onClick={() => handleTextSearch(`${item.brand} ${item.productName}`)}
                            className="px-3.5 py-1.5 rounded-xl bg-gray-805 hover:bg-gray-700 text-xs text-white font-sans font-semibold transition-colors cursor-pointer"
                          >
                            Auditing Rates
                          </button>
                        </div>
                      </div>

                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Search History Panel */}
            <div className="space-y-4">
              <div className="flex items-center justify-between h-8">
                <h3 className="font-sans font-bold text-lg text-white flex items-center gap-2">
                  <History size={18} className="text-blue-400" />
                  Recent search history
                </h3>
                {searchHistory.length > 0 && (
                  <button
                    onClick={() => updateSearchHistory([])}
                    className="text-xs text-gray-500 hover:text-white font-sans hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                )}
              </div>

              {searchHistory.length === 0 ? (
                <div className="p-8 text-center bg-gray-905/20 border border-gray-800 rounded-3xl text-gray-500 text-xs font-sans">
                  Search logs are currently empty. Check products above.
                </div>
              ) : (
                <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
                  {searchHistory.map((log) => (
                    <div
                      key={log.id}
                      onClick={() => {
                        if (!log.hasImage) {
                          handleTextSearch(log.query);
                        }
                      }}
                      className={`p-3 rounded-2xl bg-gray-900/35 border border-gray-850 hover:border-[#0A84FF]/25 hover:bg-gray-900/50 transition-all text-left flex items-center justify-between gap-3 select-none ${
                        log.hasImage ? 'pointer-events-none' : 'cursor-pointer'
                      }`}
                    >
                      <div className="space-y-0.5 truncate">
                        <span className="block text-[11px] font-sans font-semibold text-gray-200 truncate pr-2">
                          {log.hasImage ? "📸 Visual analysis scan" : log.query}
                        </span>
                        <span className="block text-[9px] text-gray-500 font-sans">{log.timestamp}</span>
                      </div>
                      
                      {!log.hasImage && (
                        <ArrowUpRight size={13} className="text-gray-600 shrink-0" />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

        {/* ==================================================
             5. PROFILE / LOGIN TAB
           ================================================== */}
        {activeTab === 'profile' && (
          <div id="profile-dashboard" className="max-w-md mx-auto space-y-6">
            
            <div className="bg-gray-900/35 border border-gray-800 p-6 rounded-3xl text-center space-y-5 shadow-xl select-text">
              <div className="mx-auto h-16 w-16 rounded-full bg-[#0A84FF]/10 text-[#0A84FF] border border-[#0A84FF]/20 flex items-center justify-center font-sans font-bold text-xl select-none">
                {isLoggedIn ? userName.charAt(0) : "G"}
              </div>

              <div className="space-y-1">
                <h3 className="font-sans font-extrabold text-lg text-white">
                  {isLoggedIn ? userName : "Guest Shopper Member"}
                </h3>
                <span className="inline-block px-3 py-0.5 rounded-full bg-blue-500/10 text-[#0A84FF] border border-blue-500/15 text-[9px] uppercase font-bold tracking-wider">
                  {isLoggedIn ? "Premium Member Tier" : "Limited Guest Plan"}
                </span>
                <p className="text-xs text-gray-500 font-mono mt-1">{userEmail}</p>
              </div>

              <div className="border-t border-gray-850 pt-5 space-y-3.5">
                <div className="flex justify-between items-center text-xs font-sans">
                  <span className="text-gray-400">Shopping location defaults</span>
                  <span className="text-white font-semibold">India Portal Aggregations</span>
                </div>
                <div className="flex justify-between items-center text-xs font-sans">
                  <span className="text-gray-400">Total Wishlist monitored</span>
                  <span className="text-white font-semibold">{savedProducts.length} items active</span>
                </div>
                <div className="flex justify-between items-center text-xs font-sans">
                  <span className="text-gray-400">PriceAlert notify rules</span>
                  <span className="text-emerald-400 font-semibold">Active email triggers</span>
                </div>
              </div>

              {/* Login actions */}
              <div className="pt-2">
                {isLoggedIn ? (
                  <button
                    onClick={async () => {
                      try {
                        await signOut(auth);
                      } catch (err) {
                        console.error("Sign out failed, releasing local session:", err);
                        setIsLoggedIn(false);
                        setUserName("Guest Shopper Member");
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-gray-800 hover:text-white hover:bg-gray-700 text-xs font-bold transition-all cursor-pointer text-gray-300"
                  >
                    Logout Session Account
                  </button>
                ) : (
                  <div className="space-y-2">
                    <button
                      onClick={async () => {
                        try {
                          const provider = new GoogleAuthProvider();
                          provider.setCustomParameters({ prompt: 'select_account' });
                          await signInWithPopup(auth, provider);
                        } catch (err) {
                          console.error("Google Popup Auth failed:", err);
                        }
                      }}
                      className="w-full py-2.5 rounded-xl bg-[#0A84FF] hover:bg-opacity-95 text-xs text-white font-bold tracking-wide transition-all shadow-md shadow-blue-500/10 cursor-pointer flex items-center justify-center gap-2"
                    >
                      <span>Sign In with Google</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        setIsLoggedIn(true);
                        setUserName("Sandbox Tester (Offline)");
                        setUserEmail("tester@firebase-viewai.com");
                      }}
                      className="w-full py-2.5 rounded-xl bg-gray-900 border border-gray-800 hover:bg-gray-850 text-xs text-gray-400 font-bold transition-all cursor-pointer"
                    >
                      Bypass to Sandbox Demo
                    </button>
                  </div>
                )}
              </div>

            </div>

            {/* Instruction Panel */}
            <div className="p-5 bg-gray-950/40 rounded-2xl border border-gray-805 text-xs text-gray-400 leading-relaxed space-y-2 select-text">
              <h4 className="font-sans font-bold text-gray-200">How visual detection works?</h4>
              <p>
                PriceCheck sends camera snapshots or uploads server side using Gemini 3.5-Flash multimodal lens logic. The vision configuration extracts precise serial model numbers, color profiles, specs and instantly sweeps live portals using active search grounding metadata.
              </p>
              <p className="text-[10px] text-gray-500 font-mono">
                Running Session: Cloud Ingress PORT 3000 Active.
              </p>
            </div>

          </div>
        )}

      </main>

      {/* Modern Futuristic Camera View Overlay */}
      {showCamera && (
        <CameraModal
          onCapture={handleCameraCapture}
          onClose={() => setShowCamera(false)}
        />
      )}

      {/* Fixed Sticky AI Chat assistant floating widget */}
      <ChatAssistant activeProduct={activeSession ? activeSession.product : null} />

      {/* Clean elegant humbler startup footnote */}
      <footer id="pricecheck-footnote" className="py-6 border-t border-gray-900 bg-gray-950/70 select-none text-center">
        <span className="text-[10px] uppercase tracking-wider text-gray-600 font-bold font-sans">
          © 2026 PriceCheck India • AI Powered Retail Aggregations
        </span>
      </footer>

    </div>
  );
}
