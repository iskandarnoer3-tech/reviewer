import React, { useState, useCallback } from 'react';
import ReactDOM from 'react-dom';
import InputPanel from './components/InputPanel.tsx';
import ReviewSidebar from './components/ReviewPanel.tsx';
import { ArticleImage, Review, ReviewItem } from './types.ts';
import { generateReview } from './services/geminiService.ts';

function App() {
  const [review, setReview] = useState<Review | null>(null);
  const [originalArticle, setOriginalArticle] = useState<{ text: string; image: ArticleImage | null; }>({ text: '', image: null });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoveredHighlightId, setHoveredHighlightId] = useState<string | null>(null);
  const [selectedHighlightId, setSelectedHighlightId] = useState<string | null>(null);
  const [scrollTarget, setScrollTarget] = useState<{panel: 'review' | 'article', id: string} | null>(null);
  const [activePopoverId, setActivePopoverId] = useState<string | null>(null);
  const [isArticleEditModalOpen, setArticleEditModalOpen] = useState(false);
  const [isReviewSidebarOpen, setReviewSidebarOpen] = useState(false);


  const handleGenerate = async (articleText: string, articleImage: ArticleImage | null) => {
    setIsLoading(true);
    setError(null);
    setReview(null);
    try {
      const result = await generateReview(articleText, articleImage);
      setReview(result);
      setOriginalArticle({ text: articleText, image: articleImage });
    } catch (e: any) {
      setError(e.message || "An unknown error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setReview(null);
    setOriginalArticle({ text: '', image: null });
    setError(null);
    setIsLoading(false);
    setHoveredHighlightId(null);
    setSelectedHighlightId(null);
    setScrollTarget(null);
    setActivePopoverId(null);
    setArticleEditModalOpen(false);
    setReviewSidebarOpen(false);
  };

  const handleItemTextChange = useCallback((section: keyof Review, id: string, newText: string) => {
    setReview(currentReview => {
        if (!currentReview) return null;
        const updatedSection = currentReview[section].map(item => 
            item.id === id ? { ...item, text: newText } : item
        );
        return { ...currentReview, [section]: updatedSection };
    });
  }, []);

  const handleItemQuoteChange = useCallback((section: keyof Review, id: string, newQuote: string) => {
      setReview(currentReview => {
          if (!currentReview) return null;
          const updatedSection = currentReview[section].map(item => 
              item.id === id ? { ...item, quote: newQuote } : item
          );
          return { ...currentReview, [section]: updatedSection };
      });
  }, []);

  const handleItemDelete = useCallback((section: keyof Review, id: string) => {
      setReview(currentReview => {
          if (!currentReview) return null;
          const updatedSection = currentReview[section].filter(item => item.id !== id);
          return { ...currentReview, [section]: updatedSection };
      });
  }, []);
  
  const handleArticleTextChange = useCallback((newText: string) => {
    setOriginalArticle(prev => ({...prev, text: newText}));
  }, []);

  const handleItemSelect = (id: string) => {
    const newSelectedId = selectedHighlightId === id ? null : id;
    setSelectedHighlightId(newSelectedId);
    // Open popover on selection, close if deselected
    setActivePopoverId(newSelectedId); 
  };
  
  const onScrollComplete = useCallback(() => {
    setScrollTarget(null);
  }, []);

  const formatReviewAsText = (reviewData: Review, articleText: string): string => {
    let content = `======================================\n`;
    content += `        ORIGINAL ARTICLE (EDITED)\n`;
    content += `======================================\n\n`;
    content += `${articleText}\n\n\n`;
    
    content += `======================================\n`;
    content += `   AI SCIENTIFIC ARTICLE REVIEW\n`;
    content += `======================================\n\n`;
    
    const formatSection = (title: string, items: ReviewItem[]) => {
      content += `${title.toUpperCase()}\n--------------------------------------\n`;
      if (items.length > 0) {
        content += items.map((item, index) => 
          `${index + 1}. Review: ${item.text}\n   Quote: "${item.quote}"`
        ).join('\n\n');
      } else {
        content += "(No items in this section)";
      }
      content += `\n\n`;
    };
    
    formatSection('Kekuatan', reviewData.strengths);
    formatSection('Kelemahan', reviewData.weaknesses);
    formatSection('Saran', reviewData.suggestions);
    return content;
  };

  const handleDownload = () => {
    if (!review) return;
    const textContent = formatReviewAsText(review, originalArticle.text);
    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'scientific_review_edited.txt';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const isReviewGenerated = review !== null;

  return (
    <div className="bg-slate-50 dark:bg-slate-900 min-h-screen font-sans text-slate-900 dark:text-slate-200">
      <header className="bg-white dark:bg-slate-800/50 shadow-sm sticky top-0 z-20 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-teal-600 dark:text-teal-400">AI Scientific Reviewer</h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">
              {isReviewGenerated 
                ? "Reviewing your article. Click on highlights to edit."
                : "Get an instant, interactive review for your scientific article using Gemini."
              }
            </p>
          </div>
          {isReviewGenerated && !isLoading && !error && (
              <div className="flex items-center space-x-2">
                  <button onClick={handleReset} className="inline-flex items-center rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 px-3 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-200 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-600">New Review</button>
                  <button onClick={handleDownload} className="inline-flex items-center rounded-md border border-transparent bg-teal-600 py-1.5 px-3 text-sm font-medium text-white shadow-sm hover:bg-teal-700" aria-label="Download review as text file">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                      Download
                  </button>
              </div>
          )}
        </div>
      </header>
      <main className="container mx-auto p-4">
        <div className="bg-white dark:bg-slate-800/50 p-6 rounded-lg shadow-md flex flex-col relative">
          <InputPanel 
            onGenerate={handleGenerate} 
            isLoading={isLoading}
            error={error}
            onReset={handleReset}
            isReviewGenerated={isReviewGenerated}
            originalArticle={originalArticle}
            onArticleTextChange={handleArticleTextChange}
            review={review}
            onItemTextChange={handleItemTextChange}
            onItemQuoteChange={handleItemQuoteChange}
            onItemDelete={handleItemDelete}
            hoveredHighlightId={hoveredHighlightId}
            setHoveredHighlightId={setHoveredHighlightId}
            selectedHighlightId={selectedHighlightId}
            onItemSelect={handleItemSelect}
            onHighlightClick={(id) => {
                setScrollTarget({ panel: 'review', id });
                handleItemSelect(id);
            }}
            scrollTarget={scrollTarget}
            onScrollComplete={onScrollComplete}
            activePopoverId={activePopoverId}
            setActivePopoverId={setActivePopoverId}
            isArticleEditModalOpen={isArticleEditModalOpen}
            setArticleEditModalOpen={setArticleEditModalOpen}
            setReviewSidebarOpen={setReviewSidebarOpen}
          />
        </div>
      </main>
      
      {isReviewGenerated && (
         <ReviewSidebar
            isOpen={isReviewSidebarOpen}
            onClose={() => setReviewSidebarOpen(false)}
            review={review} 
            onItemTextChange={handleItemTextChange}
            onItemQuoteChange={handleItemQuoteChange}
            onItemDelete={handleItemDelete}
            hoveredHighlightId={hoveredHighlightId}
            setHoveredHighlightId={setHoveredHighlightId}
            selectedHighlightId={selectedHighlightId}
            onItemClick={(id) => {
                setScrollTarget({ panel: 'article', id });
                handleItemSelect(id);
                setReviewSidebarOpen(false); // Close sidebar on item click to scroll
            }}
            scrollTarget={scrollTarget}
            onScrollComplete={onScrollComplete}
          />
      )}
    </div>
  );
}

export default App;