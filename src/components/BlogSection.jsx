import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  ArrowRight,
  ArrowLeft,
  X,
  Plus,
  Share2,
  Check,
  Sparkles,
  MessageCircle,
  Copy,
  Trash2,
  FileCode2
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { initialBlogs } from '../data/blogs';

const STORAGE_KEY = 'hotel_daksh_custom_blogs_v1';

const PRESET_IMAGES = [
  { label: 'Shyam Baba Darshan', url: '/shyam-baba.jpg' },
  { label: 'Deluxe Double Room', url: '/rooms/deluxe-double.jpg' },
  { label: 'Triple Room', url: '/rooms/triple-room.jpg' },
  { label: 'Deluxe Family Room', url: '/rooms/deluxe-family.jpg' }
];

function createSlug(text) {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-')
      .slice(0, 72) || `khatu-guide-${Date.now()}`
  );
}

function parseContentToSections(rawContent) {
  const blocks = rawContent
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  const sections = [];
  let currentHeading = { en: 'Pilgrim Guide Details', hi: 'यात्रा विवरण' };

  blocks.forEach((block) => {
    if (block.startsWith('## ')) {
      const title = block.replace(/^##\s+/, '').trim();
      currentHeading = { en: title, hi: title };
    } else {
      sections.push({
        heading: currentHeading,
        body: { en: block, hi: block }
      });
      currentHeading = { en: '', hi: '' };
    }
  });

  if (sections.length === 0 && rawContent.trim()) {
    sections.push({
      heading: { en: 'Overview', hi: 'मुख्य विवरण' },
      body: { en: rawContent.trim(), hi: rawContent.trim() }
    });
  }

  return sections;
}

const BlogSection = ({
  onOpenBooking,
  isStandalonePage = false,
  activeSlug = null,
  onNavigate
}) => {
  const { t, isHindi } = useLanguage();
  const [customBlogs, setCustomBlogs] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [activeCategory, setActiveCategory] = useState('all');
  const [isPublisherOpen, setIsPublisherOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Publisher Form State
  const [titleEn, setTitleEn] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [category, setCategory] = useState('Stay Guide');
  const [imageUrl, setImageUrl] = useState('/shyam-baba.jpg');
  const [keywords, setKeywords] = useState(
    'Hotel Daksh Khatu Shyamji, best hotel near khatu mandir, 500m from temple'
  );
  const [summaryEn, setSummaryEn] = useState('');
  const [contentRaw, setContentRaw] = useState('');

  const allBlogs = useMemo(() => [...customBlogs, ...initialBlogs], [customBlogs]);

  const activeArticle = useMemo(() => {
    if (!activeSlug) return null;
    return allBlogs.find((b) => b.slug === activeSlug) || null;
  }, [activeSlug, allBlogs]);

  const categories = [
    { id: 'all', en: 'All Guides', hi: 'सभी लेख' },
    { id: 'Stay Guide', en: 'Stay Guide', hi: 'आवास मार्गदर्शिका' },
    { id: 'Darshan & Aarti', en: 'Darshan & Aarti', hi: 'दर्शन एवं आरती' },
    { id: 'Travel & Routes', en: 'Travel & Routes', hi: 'यात्रा मार्गदर्शिका' },
    { id: 'Family & Groups', en: 'Family & Groups', hi: 'परिवार व ग्रुप यात्रा' }
  ];

  const filteredBlogs =
    activeCategory === 'all'
      ? allBlogs
      : allBlogs.filter((b) => b.category === activeCategory);

  // Persist custom blogs
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customBlogs));
    } catch {
      // Ignore storage quota errors
    }
  }, [customBlogs]);

  // Inject dynamic SEO meta + BlogPosting JSON-LD when on /blog or /blog/:slug
  useEffect(() => {
    const defaultTitle =
      'Hotel Daksh Khatu Shyamji | 500m Walk to Mandir & Free Gated Parking';
    const existingScript = document.getElementById('dynamic-blog-jsonld');
    if (existingScript) existingScript.remove();

    if (!isStandalonePage) {
      document.title = defaultTitle;
      return;
    }

    if (!activeArticle) {
      document.title = 'Khatu Shyamji Yatra Blog & Pilgrim Guides | Hotel Daksh';
      return;
    }

    const articleTitle = isHindi ? activeArticle.title.hi : activeArticle.title.en;
    const articleDesc = isHindi ? activeArticle.excerpt.hi : activeArticle.excerpt.en;
    document.title = `${articleTitle} | Hotel Daksh Khatu Shyamji`;

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', articleDesc);

    const schemaScript = document.createElement('script');
    schemaScript.id = 'dynamic-blog-jsonld';
    schemaScript.type = 'application/ld+json';
    schemaScript.text = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: activeArticle.title.en,
      alternativeHeadline: activeArticle.title.hi,
      description: activeArticle.aiSummary?.en || activeArticle.excerpt.en,
      image: `https://www.hoteldaksh.in${activeArticle.image}`,
      datePublished: activeArticle.date,
      dateModified: activeArticle.date,
      keywords: activeArticle.keywords,
      author: {
        '@type': 'Organization',
        name: 'Hotel Daksh Khatu Shyamji',
        url: 'https://www.hoteldaksh.in/'
      },
      publisher: {
        '@type': 'Hotel',
        name: 'Hotel Daksh',
        url: 'https://www.hoteldaksh.in/'
      },
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': `https://www.hoteldaksh.in/blog/${activeArticle.slug}`
      }
    });
    document.head.appendChild(schemaScript);

    return () => {
      const s = document.getElementById('dynamic-blog-jsonld');
      if (s) s.remove();
      document.title = defaultTitle;
    };
  }, [isStandalonePage, activeArticle, isHindi]);

  const goToBlogList = () => {
    if (onNavigate) onNavigate('/blog');
  };

  const goToArticle = (slug) => {
    if (onNavigate) onNavigate(`/blog/${slug}`);
  };

  const goToHome = () => {
    if (onNavigate) onNavigate('/');
  };

  const handlePublishBlog = (e) => {
    e.preventDefault();
    if (!titleEn.trim() || !contentRaw.trim()) return;

    const slug = createSlug(titleEn);
    const catMeta = categories.find((c) => c.id === category) || categories[1];
    const wordCount = contentRaw.trim().split(/\s+/).length;
    const minutes = Math.max(2, Math.ceil(wordCount / 160));
    const cleanSummary =
      summaryEn.trim() || contentRaw.trim().slice(0, 175).replace(/\n/g, ' ') + '...';

    const newPost = {
      id: `${slug}-${Date.now()}`,
      slug,
      isCustom: true,
      category: catMeta.id,
      categoryHi: catMeta.hi,
      date: new Date().toISOString().split('T')[0],
      readTime: `${minutes} min read`,
      readTimeHi: `${minutes} मिनट पठन`,
      image: imageUrl.trim() || '/shyam-baba.jpg',
      author: 'Hotel Daksh Concierge',
      keywords: keywords.trim(),
      title: {
        en: titleEn.trim(),
        hi: titleHi.trim() || titleEn.trim()
      },
      excerpt: {
        en: cleanSummary,
        hi: cleanSummary
      },
      aiSummary: {
        en: cleanSummary,
        hi: cleanSummary
      },
      sections: parseContentToSections(contentRaw)
    };

    setCustomBlogs((prev) => [newPost, ...prev]);
    setTitleEn('');
    setTitleHi('');
    setSummaryEn('');
    setContentRaw('');
    setIsPublisherOpen(false);
    goToArticle(newPost.slug);
  };

  const handleDeleteCustomBlog = (id) => {
    setCustomBlogs((prev) => prev.filter((b) => b.id !== id));
    if (activeArticle?.id === id) goToBlogList();
  };

  const handleCopy = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getShareUrl = (slug) => `https://www.hoteldaksh.in/blog/${slug}`;

  const generateSeoBundle = (blog) => {
    const sitemapEntry = `  <url>\n    <loc>https://www.hoteldaksh.in/blog/${blog.slug}</loc>\n    <lastmod>${blog.date}</lastmod>\n    <changefreq>monthly</changefreq>\n    <priority>0.85</priority>\n  </url>`;
    const llmsEntry = `### ${blog.title.en}\n- URL: https://www.hoteldaksh.in/blog/${blog.slug}\n- Summary: ${blog.aiSummary.en}\n- Direct Booking: +91 81040 53931`;
    return `${sitemapEntry}\n\n--- LLMS.TXT ENTRY ---\n${llmsEntry}\n\n--- BLOG JSON ---\n${JSON.stringify(blog, null, 2)}`;
  };

  // Dedicated Full-Page Article View (/blog/:slug)
  if (isStandalonePage && activeArticle) {
    const relatedArticles = allBlogs
      .filter((b) => b.slug !== activeArticle.slug)
      .slice(0, 2);

    return (
      <section className="py-10 sm:py-16 bg-[#faf8f5] text-[#2c221e] min-h-[80vh]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          {/* Breadcrumb & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-amber-600/15">
            <div className="flex items-center gap-2 text-xs font-bold text-[#6c5a4d]">
              <button
                onClick={goToHome}
                className="hover:text-amber-800 transition-colors cursor-pointer"
              >
                {t('मुख्य पृष्ठ', 'Home')}
              </button>
              <span>/</span>
              <button
                onClick={goToBlogList}
                className="hover:text-amber-800 transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                <span>{t('यात्रा ब्लॉग', 'Blog')}</span>
              </button>
              <span>/</span>
              <span className="text-amber-900">
                {isHindi ? activeArticle.categoryHi : activeArticle.category}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={goToBlogList}
                className="px-3.5 py-1.5 rounded-full bg-white border border-amber-600/25 text-xs font-bold text-[#4a3b32] hover:bg-amber-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{t('सभी ब्लॉग', 'All Articles')}</span>
              </button>
              <button
                onClick={() => handleCopy(getShareUrl(activeArticle.slug), 'share')}
                className="px-3.5 py-1.5 rounded-full bg-white border border-amber-600/25 text-xs font-bold text-amber-900 inline-flex items-center gap-1.5 hover:bg-amber-50 cursor-pointer"
              >
                {copiedId === 'share' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t('कॉपी हुआ', 'Copied')}</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{t('लिंक कॉपी करें', 'Share Link')}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Article Container */}
          <article className="bg-white rounded-[24px] sm:rounded-[32px] border border-amber-600/20 shadow-lg shadow-amber-950/5 overflow-hidden">
            <div className="aspect-[16/9] w-full overflow-hidden bg-stone-100">
              <img
                src={activeArticle.image}
                alt={isHindi ? activeArticle.title.hi : activeArticle.title.en}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="p-6 sm:p-10 space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#7c6a5d] font-semibold mb-3">
                  <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-900 border border-amber-500/25 font-bold">
                    {isHindi ? activeArticle.categoryHi : activeArticle.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-amber-700" />
                    {activeArticle.date}
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-amber-700" />
                    {isHindi ? activeArticle.readTimeHi : activeArticle.readTime}
                  </span>
                </div>

                <h1 className="font-temple text-2xl sm:text-4xl font-extrabold text-[#1c1512] leading-tight mb-2">
                  {isHindi ? activeArticle.title.hi : activeArticle.title.en}
                </h1>
                <div className="text-xs text-[#6c5a4d] font-medium">
                  By {activeArticle.author}
                </div>
              </div>

              {/* Quick Answer / AI-Friendly Key Takeaway Box */}
              {activeArticle.aiSummary && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#faf8f5] border border-amber-500/30">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-900 mb-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                    <span>{t('मुख्य सारांश (Quick Answer)', 'Quick Pilgrim Summary')}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[#3c2f27] leading-relaxed font-medium">
                    {isHindi ? activeArticle.aiSummary.hi : activeArticle.aiSummary.en}
                  </p>
                </div>
              )}

              {/* Article Sections */}
              <div className="space-y-6 pt-2">
                {activeArticle.sections.map((sec, idx) => (
                  <div key={idx} className="space-y-2">
                    {(isHindi ? sec.heading.hi : sec.heading.en) && (
                      <h2 className="font-temple text-xl sm:text-2xl font-bold text-[#1c1512]">
                        {isHindi ? sec.heading.hi : sec.heading.en}
                      </h2>
                    )}
                    <p className="text-sm sm:text-base text-[#4a3b32] leading-relaxed whitespace-pre-line">
                      {isHindi ? sec.body.hi : sec.body.en}
                    </p>
                  </div>
                ))}
              </div>

              {/* SEO / AI Export Helper for Custom Posts */}
              {activeArticle.isCustom && (
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-500/30 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                      <FileCode2 className="w-4 h-4 text-emerald-700" />
                      <span>
                        {t(
                          'Google व AI सर्च (SEO/GEO) एक्सपोर्ट कोड',
                          'Google & AI Search (SEO/GEO) Export'
                        )}
                      </span>
                    </div>
                    <button
                      onClick={() => handleCopy(generateSeoBundle(activeArticle), 'seo-bundle')}
                      className="px-3 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer hover:bg-emerald-700"
                    >
                      {copiedId === 'seo-bundle' ? (
                        <Check className="w-3 h-3" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                      <span>{copiedId === 'seo-bundle' ? 'Copied!' : 'Copy SEO Code'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-emerald-900/90 leading-relaxed">
                    {t(
                      'यह लेख आपके ब्राउज़र में लाइव है। इसे Google, ChatGPT और Gemini के लिए स्थायी रूप से इंडेक्स करने हेतु ऊपर दिए "Copy SEO Code" से कॉपी करके साइट के कोड/साइटमैप में जोड़ें।',
                      'This article is live in your browser. To make it permanently crawlable by Google, ChatGPT, and Gemini, copy the SEO bundle above and add it to the site repository.'
                    )}
                  </p>
                </div>
              )}

              {/* Direct Booking Conversion Box */}
              <div className="p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-amber-50 to-white border border-amber-500/35 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-temple text-lg font-bold text-[#1c1512]">
                    {t(
                      'होटल दक्ष में कमरा आरक्षित करें (500m मंदिर दूरी)',
                      'Stay at Hotel Daksh — 500m from Mandir'
                    )}
                  </h3>
                  <p className="text-xs text-[#5c4a3e] mt-0.5">
                    {t(
                      'फ्री गेटेड कार/बस पार्किंग • 24/7 गर्म पानी • 0% कमीशन सीधी बुकिंग',
                      'Free gated car/bus parking • 24/7 hot geyser water • 0% commission direct rates'
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    onClick={() =>
                      onOpenBooking({ roomType: 'Deluxe Double Room (2 Adults + 1 Child)' })
                    }
                    className="flex-1 sm:flex-initial btn-kesar-gold px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer shadow-sm"
                  >
                    {t('कमरा बुक करें', 'Book Room')}
                  </button>
                  <a
                    href="https://wa.me/918104053931?text=Jai%20Shree%20Shyam!%20I%20read%20your%20Khatu%20guide%20and%20want%20to%20book%20a%20room."
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2.5 rounded-full bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 hover:bg-emerald-700"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </div>
            </div>
          </article>

          {/* Related Guides */}
          {relatedArticles.length > 0 && (
            <div className="mt-12">
              <h3 className="font-temple text-xl sm:text-2xl font-bold text-[#1c1512] mb-5">
                {t('अन्य उपयोगी यात्रा गाइड्स', 'More Khatu Shyamji Pilgrim Guides')}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {relatedArticles.map((rel) => (
                  <div
                    key={rel.id}
                    onClick={() => goToArticle(rel.slug)}
                    className="bg-white rounded-2xl p-5 border border-amber-600/15 shadow-xs hover:shadow-md hover:border-amber-500/40 transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                        {isHindi ? rel.categoryHi : rel.category}
                      </span>
                      <h4 className="font-temple text-base font-bold text-[#1c1512] mt-1 mb-2 leading-snug">
                        {isHindi ? rel.title.hi : rel.title.en}
                      </h4>
                    </div>
                    <span className="text-xs font-bold text-amber-800 inline-flex items-center gap-1">
                      <span>{t('लेख पढ़ें', 'Read Guide')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // Dedicated Blog Index Page (/blog) OR Home Page Preview Section
  return (
    <section
      id="blogs"
      className={`${
        isStandalonePage ? 'py-12 sm:py-16 min-h-[80vh]' : 'py-20 sm:py-24 border-t border-amber-600/15'
      } bg-[#faf8f5] text-[#2c221e] relative overflow-hidden`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
        {isStandalonePage && (
          <div className="mb-6 flex items-center justify-between">
            <button
              onClick={goToHome}
              className="px-4 py-2 rounded-full bg-white border border-amber-600/25 text-xs font-bold text-[#4a3b32] hover:bg-amber-50 inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t('होटल मुख्य पृष्ठ पर लौटें', 'Back to Hotel Daksh Home')}</span>
            </button>
          </div>
        )}

        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
          <p className="text-[11px] font-bold tracking-[0.22em] uppercase text-amber-800/90 mb-2 font-sans">
            {t('खाटू यात्रा ज्ञान व ब्लॉग', 'Pilgrim Journal & Yatra Guides')}
          </p>
          {isStandalonePage ? (
            <h1 className="font-temple text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1c1512] mb-3">
              {t('खाटू धाम', 'Khatu Shyamji')}{' '}
              <span className="sacred-gold-text">{t('यात्रा मार्गदर्शिका', 'Travel & Stay Blog')}</span>
            </h1>
          ) : (
            <h2 className="font-temple text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1c1512] mb-3">
              {t('खाटू धाम', 'Khatu Shyamji')}{' '}
              <span className="sacred-gold-text">{t('यात्रा मार्गदर्शिका', 'Travel & Stay Blog')}</span>
            </h2>
          )}
          <p className="text-xs sm:text-sm text-[#5c4a3e] max-w-xl mx-auto leading-relaxed">
            {t(
              'मंदिर आरती समय, पार्किंग व्यवस्था, मार्ग विवरण व आरामदायक ठहराव से जुड़े उपयोगी लेख।',
              'In-depth pilgrim guides on temple Aarti schedules, traffic-free parking, travel routes, and peaceful family stays near the Mandir.'
            )}
          </p>

          {/* Category Filter Bar + Write Blog Button */}
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <div className="w-full sm:w-auto max-w-full overflow-x-auto no-scrollbar py-1 flex justify-start sm:justify-center">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#f3ede2] border border-amber-600/15 shadow-inner">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      activeCategory === cat.id
                        ? 'btn-kesar-gold text-[#1c1512] shadow-sm'
                        : 'text-[#6c5a4d] hover:text-[#1c1512]'
                    }`}
                  >
                    {isHindi ? cat.hi : cat.en}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => setIsPublisherOpen(true)}
              className="btn-sacred-outline px-4 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5 text-amber-800" />
              <span>{t('नया ब्लॉग लिखें', 'Write & Post Blog')}</span>
            </button>
          </div>
        </div>

        {/* Blog Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {(isStandalonePage ? filteredBlogs : filteredBlogs.slice(0, 4)).map((blog) => (
            <article
              key={blog.id}
              onClick={() => goToArticle(blog.slug)}
              className="bg-white rounded-[24px] overflow-hidden border border-amber-600/15 shadow-sm hover:shadow-xl hover:border-amber-500/40 transition-all duration-300 flex flex-col justify-between group cursor-pointer"
            >
              <div>
                <div className="relative aspect-[16/9] overflow-hidden bg-stone-100">
                  <img
                    src={blog.image}
                    alt={isHindi ? blog.title.hi : blog.title.en}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                  <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full text-[11px] font-bold bg-white/95 text-amber-900 border border-amber-600/20 shadow-xs">
                      {isHindi ? blog.categoryHi : blog.category}
                    </span>
                    {blog.isCustom && (
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-600 text-white shadow-xs">
                        {t('नया पोस्ट', 'Published')}
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  <div className="flex items-center gap-3 text-[11px] text-[#7c6a5d] font-medium mb-2.5">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-amber-700" />
                      {blog.date}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-700" />
                      {isHindi ? blog.readTimeHi : blog.readTime}
                    </span>
                  </div>

                  <h3 className="font-temple text-lg sm:text-xl font-bold text-[#1c1512] leading-snug mb-2.5 group-hover:text-amber-900 transition-colors">
                    {isHindi ? blog.title.hi : blog.title.en}
                  </h3>

                  <p className="text-xs sm:text-sm text-[#5c4a3e] leading-relaxed line-clamp-3">
                    {isHindi ? blog.excerpt.hi : blog.excerpt.en}
                  </p>
                </div>
              </div>

              <div className="px-5 sm:px-6 pb-5 pt-3 border-t border-amber-600/10 flex items-center justify-between">
                <span className="text-xs font-bold text-amber-800 inline-flex items-center gap-1.5 group-hover:gap-2.5 transition-all">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{t('पूरा लेख पढ़ें', 'Read Full Guide')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>

                {blog.isCustom && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteCustomBlog(blog.id);
                    }}
                    className="p-1.5 rounded-full text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    aria-label="Delete custom post"
                    title="Delete custom post"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>

        {!isStandalonePage && (
          <div className="mt-10 text-center">
            <button
              onClick={goToBlogList}
              className="btn-kesar-gold px-6 py-3 rounded-full text-xs sm:text-sm font-bold inline-flex items-center gap-2 cursor-pointer shadow-md"
            >
              <BookOpen className="w-4 h-4" />
              <span>
                {t(
                  `सभी ${allBlogs.length} यात्रा ब्लॉग देखें`,
                  `Explore All ${allBlogs.length} Khatu Guides`
                )}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Blog Publisher Studio Modal */}
      {isPublisherOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
          onClick={() => setIsPublisherOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl bg-white rounded-[24px] sm:rounded-[32px] p-5 sm:p-8 border border-amber-500/40 shadow-2xl my-auto max-h-[92vh] overflow-y-auto text-[#2c221e]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsPublisherOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-500/30 cursor-pointer"
              aria-label="Close publisher"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mb-6 pr-8">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-amber-800 mb-1">
                {t('SEO व AI रैंकिंग ब्लॉग पब्लिशर', 'SEO & AI Search Blog Studio')}
              </p>
              <h3 className="font-temple text-2xl font-extrabold text-[#1c1512]">
                {t('नया यात्रा ब्लॉग प्रकाशित करें', 'Publish a New Khatu Guide')}
              </h3>
              <p className="text-xs text-[#5c4a3e] mt-1">
                {t(
                  'Google, ChatGPT और Gemini पर रैंक करने के लिए उपयोगी जानकारी व मुख्य सारांश अवश्य भरें।',
                  'Write clear headings (use "## Heading" on a new line) and a concise summary so Google & AI assistants cite Hotel Daksh.'
                )}
              </p>
            </div>

            <form onSubmit={handlePublishBlog} className="space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-amber-900 font-bold mb-1">
                  {t('ब्लॉग शीर्षक (English Title) *', 'Article Title (English) *')}
                </label>
                <input
                  type="text"
                  required
                  value={titleEn}
                  onChange={(e) => setTitleEn(e.target.value)}
                  placeholder="e.g. Khatu Shyamji Ekadashi Darshan Tips & Parking Guide 2026"
                  className="w-full bg-[#faf8f5] border border-amber-500/30 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-amber-900 font-bold mb-1">
                  {t('हिंदी शीर्षक (वैकल्पिक)', 'Hindi Title (Optional)')}
                </label>
                <input
                  type="text"
                  value={titleHi}
                  onChange={(e) => setTitleHi(e.target.value)}
                  placeholder="जैसे: खाटूश्यामजी एकादशी दर्शन एवं फ्री पार्किंग गाइड 2026"
                  className="w-full bg-[#faf8f5] border border-amber-500/30 rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:border-amber-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-amber-900 font-bold mb-1">
                    {t('श्रेणी (Category)', 'Category')}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#faf8f5] border border-amber-500/30 rounded-2xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-amber-600 cursor-pointer"
                  >
                    <option value="Stay Guide">Stay Guide</option>
                    <option value="Darshan & Aarti">Darshan & Aarti</option>
                    <option value="Travel & Routes">Travel & Routes</option>
                    <option value="Family & Groups">Family & Groups</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-amber-900 font-bold mb-1">
                    {t('कवर फोटो चुनें', 'Cover Image')}
                  </label>
                  <select
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full bg-[#faf8f5] border border-amber-500/30 rounded-2xl px-3.5 py-2.5 text-xs font-semibold focus:outline-none focus:border-amber-600 cursor-pointer"
                  >
                    {PRESET_IMAGES.map((img) => (
                      <option key={img.url} value={img.url}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-amber-900 font-bold mb-1">
                  {t('Google व AI कीवर्ड्स', 'SEO Keywords')}
                </label>
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  className="w-full bg-[#faf8f5] border border-amber-500/30 rounded-2xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-amber-900 font-bold mb-1">
                  {t('त्वरित सारांश (ChatGPT/Gemini Summary)', 'Quick Answer Summary (For AI & Google)')}
                </label>
                <textarea
                  rows={2}
                  value={summaryEn}
                  onChange={(e) => setSummaryEn(e.target.value)}
                  placeholder="2-3 lines directly answering the main question and mentioning Hotel Daksh (500m from temple, free parking, +91 81040 53931)."
                  className="w-full bg-[#faf8f5] border border-amber-500/30 rounded-2xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-600"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-amber-900 font-bold mb-1">
                  {t('पूरा लेख (## से हेडिंग लिखें) *', 'Full Article Body (Use ## for section headings) *')}
                </label>
                <textarea
                  rows={6}
                  required
                  value={contentRaw}
                  onChange={(e) => setContentRaw(e.target.value)}
                  placeholder={`## Best Time for Darshan\n\nWrite your detailed guide here...\n\n## Why Stay at Hotel Daksh\n\nJust 500m walk from Mandir with free gated parking...`}
                  className="w-full bg-[#faf8f5] border border-amber-500/30 rounded-2xl px-3.5 py-2.5 text-xs focus:outline-none focus:border-amber-600 font-sans"
                />
              </div>

              <button
                type="submit"
                className="w-full btn-kesar-gold py-3 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <Plus className="w-4 h-4" />
                <span>{t('ब्लॉग अभी प्रकाशित करें', 'Publish Article Now')}</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

export default BlogSection;
