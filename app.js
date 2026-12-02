// ==========================================
// Sci-M.5 Knowledge Hub: Main React Application
// Senior Full-Stack SPA Architecture
// ==========================================

function App() {
  // Data Sources (from window globals)
  const allLessons = window.LESSONS_DATA || [];
  const allQuizzes = window.QUIZZES_DATA || [];

  // Navigation State
  const [activeTab, setActiveTab] = React.useState('lessons'); // 'lessons' | 'quizzes' | 'progress' | 'about'
  const [selectedSemester, setSelectedSemester] = React.useState('all'); // 'all' | '1' | '2'
  const [selectedSubject, setSelectedSubject] = React.useState('all'); // 'all' | 'biology' | 'chemistry' | 'physics' | 'earth-space'
  const [searchQuery, setSearchQuery] = React.useState('');

  // Modal States
  const [modalLesson, setModalLesson] = React.useState(null);
  const [activeQuizLessonId, setActiveQuizLessonId] = React.useState(null);
  const [shareToast, setShareToast] = React.useState('');
  const [showShareGuide, setShowShareGuide] = React.useState(false);

  // LocalStorage Persistent States
  const [theme, setTheme] = React.useState(() => {
    try {
      const savedTheme = localStorage.getItem('sci_m5_theme');
      if (savedTheme) return savedTheme;
      return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    } catch (e) {
      return 'light';
    }
  });

  const [readLessons, setReadLessons] = React.useState(() => {
    try {
      const saved = localStorage.getItem('sci_m5_read_lessons');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const [quizScores, setQuizScores] = React.useState(() => {
    try {
      const saved = localStorage.getItem('sci_m5_quiz_scores');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  // Sync Theme with DOM
  React.useEffect(() => {
    try {
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      localStorage.setItem('sci_m5_theme', theme);
    } catch (e) {}
  }, [theme]);

  // Sync Read Lessons with LocalStorage
  React.useEffect(() => {
    try {
      localStorage.setItem('sci_m5_read_lessons', JSON.stringify(readLessons));
    } catch (e) {}
  }, [readLessons]);

  // Sync Quiz Scores with LocalStorage
  React.useEffect(() => {
    try {
      localStorage.setItem('sci_m5_quiz_scores', JSON.stringify(quizScores));
    } catch (e) {}
  }, [quizScores]);

  // Sync URL Hash for Deep-Linking (#lesson=id, #quiz=id, #tab=...)
  React.useEffect(() => {
    const applyHash = () => {
      try {
        const hash = window.location.hash || '';
        const params = new URLSearchParams(hash.replace(/^#/, ''));
        const lessonId = params.get('lesson');
        const quizId = params.get('quiz');
        const tab = params.get('tab');

        if (lessonId) {
          const found = allLessons.find(l => l.id === lessonId);
          if (found) {
            setModalLesson(found);
            setActiveQuizLessonId(null);
            return;
          }
        }
        if (quizId) {
          const found = allLessons.find(l => l.id === quizId);
          if (found) {
            setActiveQuizLessonId(quizId);
            setModalLesson(null);
            return;
          }
        }
        if (tab && ['lessons', 'quizzes', 'progress', 'about'].includes(tab)) {
          setActiveTab(tab);
        }
      } catch (e) {}
    };

    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, [allLessons]);

  const updateUrlHash = (nextHash) => {
    try {
      const target = nextHash ? `#${nextHash}` : window.location.pathname + window.location.search;
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', target);
      } else if (nextHash) {
        window.location.hash = nextHash;
      }
    } catch (e) {}
  };

  // Share Link Handler
  const handleShare = async (lesson) => {
    const isLocalFile = window.location.protocol === 'file:';
    if (isLocalFile) {
      setShowShareGuide(true);
      return;
    }

    const baseUrl = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    const shareHash = lesson ? `#lesson=${lesson.id}` : (activeTab !== 'lessons' ? `#tab=${activeTab}` : '');
    const shareUrl = `${baseUrl}${shareHash}`;
    const shareTitle = lesson ? `${lesson.title} | Sci-M.5 Knowledge Hub` : 'Sci-M.5 Knowledge Hub | ศูนย์รวมความรู้วิทยาศาสตร์ ม.5';
    const shareText = lesson ? `มาอ่านสรุปบทเรียน "${lesson.title}" (${lesson.subjectName}) กัน!` : 'ศูนย์รวมความรู้วิทยาศาสตร์ ม.5 ครบ 27 บทเรียน พร้อมแบบทดสอบ 135 ข้อ';

    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      } catch (e) {
        if (e && e.name === 'AbortError') return;
      }
    }

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setShareToast(lesson ? `คัดลอกลิงก์บทเรียน "${lesson.title}" แล้ว!` : 'คัดลอกลิงก์เว็บไซต์แล้ว! ส่งให้เพื่อนได้เลย');
      setTimeout(() => setShareToast(''), 3200);
    } catch (e) {
      window.prompt('คัดลอกลิงก์ด้านล่างเพื่อแชร์:', shareUrl);
    }
  };

  // Handlers
  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const toggleReadLesson = (lessonId) => {
    setReadLessons(prev => {
      if (prev.includes(lessonId)) {
        return prev.filter(id => id !== lessonId);
      } else {
        return [...prev, lessonId];
      }
    });
  };

  const handleSaveQuizResult = (lessonId, result) => {
    setQuizScores(prev => ({
      ...prev,
      [lessonId]: result
    }));
  };

  const handleResetProgress = () => {
    setReadLessons([]);
    setQuizScores({});
    try {
      localStorage.removeItem('sci_m5_read_lessons');
      localStorage.removeItem('sci_m5_quiz_scores');
    } catch (e) {}
  };

  const handleStartQuiz = (lessonId) => {
    setActiveQuizLessonId(lessonId);
    updateUrlHash(`quiz=${lessonId}`);
  };

  const handleCloseQuiz = () => {
    setActiveQuizLessonId(null);
    updateUrlHash(activeTab !== 'lessons' ? `tab=${activeTab}` : '');
  };

  const handleOpenLessonModal = (lesson) => {
    setModalLesson(lesson);
    updateUrlHash(`lesson=${lesson.id}`);
  };

  const handleCloseLessonModal = () => {
    setModalLesson(null);
    updateUrlHash(activeTab !== 'lessons' ? `tab=${activeTab}` : '');
  };

  // Filter lessons based on current state
  const matchingLessons = React.useMemo(() => {
    if (typeof window.filterLessons === 'function') {
      return window.filterLessons(selectedSemester, selectedSubject, searchQuery);
    }
    return allLessons;
  }, [allLessons, selectedSemester, selectedSubject, searchQuery]);

  // Stats for navbar badge
  const progressStats = {
    completedCount: readLessons.length,
    totalCount: allLessons.length
  };

  // Active quiz session lesson and questions
  const activeQuizLesson = activeQuizLessonId ? allLessons.find(l => l.id === activeQuizLessonId) : null;
  const activeQuizQuestions = activeQuizLessonId && typeof window.getQuizzesByLessonId === 'function'
    ? window.getQuizzesByLessonId(activeQuizLessonId)
    : [];

  return React.createElement('div', {
    className: 'relative min-h-screen text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200'
  }, [
    // 0. Interactive Rainbow Pixel Background
    window.RainbowPixelBg && React.createElement(window.RainbowPixelBg, { key: 'rainbow-bg' }),

    // 1. Navbar
    React.createElement(Navbar, {
      key: 'navbar',
      activeTab,
      setActiveTab,
      selectedSemester,
      setSelectedSemester,
      theme,
      toggleTheme,
      progressStats,
      onShare: handleShare
    }),

    // 2. Main View Content Router
    React.createElement('main', {
      key: 'main-content',
      className: 'relative z-10 flex-1'
    }, [
      // View: Lessons (Home)
      activeTab === 'lessons' && React.createElement(React.Fragment, { key: 'view-lessons' }, [
        React.createElement(Hero, {
          searchQuery,
          setSearchQuery,
          onExploreClick: () => {
            const el = document.getElementById('lessons-section');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          },
          onTakeQuizClick: () => {
            setActiveTab('quizzes');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          },
          stats: window.getHubStats ? window.getHubStats() : {}
        }),

        React.createElement(SubjectFilter, {
          selectedSubject,
          setSelectedSubject,
          selectedSemester,
          setSelectedSemester,
          totalMatchingLessons: matchingLessons.length,
          onResetFilters: () => {
            setSelectedSubject('all');
            setSelectedSemester('all');
            setSearchQuery('');
          }
        }),

        // Lessons Grid Section
        React.createElement('section', {
          key: 'lessons-grid-sec',
          className: 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16'
        }, [
          matchingLessons.length > 0 ? (
            React.createElement('div', {
              className: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            }, matchingLessons.map(lesson => React.createElement(LessonCard, {
              key: lesson.id,
              lesson,
              isRead: readLessons.includes(lesson.id),
              onOpenModal: handleOpenLessonModal,
              onStartQuiz: handleStartQuiz
            })))
          ) : (
            // Empty State
            React.createElement('div', {
              className: 'text-center py-16 px-4 bg-white dark:bg-slate-800/80 rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 max-w-xl mx-auto'
            }, [
              React.createElement(Icons.Search, { size: 48, className: 'mx-auto text-slate-400 mb-4' }),
              React.createElement('h3', {
                className: 'font-heading font-bold text-lg text-slate-800 dark:text-white mb-2'
              }, 'ไม่พบบทเรียนที่ตรงกับคำค้นหา'),
              React.createElement('p', {
                className: 'text-sm text-slate-500 dark:text-slate-400 mb-6'
              }, `ไม่พบบทเรียนที่ตรงกับ "${searchQuery}" ในตัวกรองปัจจุบัน ลองค้นหาด้วยคำสำคัญอื่น หรือรีเซ็ตตัวกรอง`),
              React.createElement('button', {
                onClick: () => {
                  setSearchQuery('');
                  setSelectedSubject('all');
                  setSelectedSemester('all');
                },
                className: 'px-5 py-2.5 rounded-xl bg-blue-600 text-white font-heading text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm'
              }, 'ล้างการค้นหาและตัวกรองทั้งหมด')
            ])
          )
        ])
      ]),

      // View: Quizzes Center
      activeTab === 'quizzes' && React.createElement(QuizCenter, {
        key: 'view-quizzes',
        allLessons,
        allQuizzes,
        quizScores,
        onStartQuiz: handleStartQuiz
      }),

      // View: Progress Dashboard
      activeTab === 'progress' && React.createElement(ProgressDashboard, {
        key: 'view-progress',
        allLessons,
        readLessons,
        quizScores,
        onResetProgress: handleResetProgress,
        onSelectLesson: handleOpenLessonModal,
        onStartQuiz: handleStartQuiz
      }),

      // View: About Section
      activeTab === 'about' && React.createElement(AboutSection, {
        key: 'view-about'
      })
    ]),

    // 3. Footer
    React.createElement(Footer, {
      key: 'footer',
      setActiveTab,
      setSelectedSemester,
      setSelectedSubject
    }),

    // 4. Modals (Overlays)
    modalLesson && React.createElement(LessonModal, {
      key: 'modal-lesson-view',
      lesson: modalLesson,
      isOpen: !!modalLesson,
      onClose: handleCloseLessonModal,
      isRead: readLessons.includes(modalLesson.id),
      onToggleRead: toggleReadLesson,
      onStartQuiz: handleStartQuiz,
      onSelectLesson: handleOpenLessonModal,
      allLessons,
      onShare: handleShare
    }),

    activeQuizLesson && React.createElement(QuizActiveModal, {
      key: 'modal-quiz-active',
      isOpen: !!activeQuizLesson,
      onClose: handleCloseQuiz,
      lesson: activeQuizLesson,
      quizzes: activeQuizQuestions,
      onSaveQuizResult: handleSaveQuizResult
    }),

    // Share Toast Notification
    shareToast && React.createElement('div', {
      key: 'share-toast',
      className: 'fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-gradient-to-r from-pink-500 to-sky-500 text-white font-heading text-sm font-semibold shadow-xl flex items-center gap-2 animate-fade-in'
    }, [
      React.createElement(Icons.CheckCircle, { key: 'st-icon', size: 18 }),
      React.createElement('span', { key: 'st-txt' }, shareToast)
    ]),

    // Local File Share Guide Modal
    showShareGuide && React.createElement('div', {
      key: 'share-guide-modal',
      className: 'fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in'
    }, React.createElement('div', {
      className: 'bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-pink-200 dark:border-slate-700 space-y-4'
    }, [
      React.createElement('div', { key: 'sg-head', className: 'flex items-center justify-between' }, [
        React.createElement('h3', { className: 'font-heading font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2' }, [
          React.createElement(Icons.Share2, { size: 20, className: 'text-pink-500' }),
          React.createElement('span', null, 'วิธีแชร์เป็นลิงก์ออนไลน์ (ฟรี)')
        ]),
        React.createElement('button', {
          onClick: () => setShowShareGuide(false),
          className: 'p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
        }, React.createElement(Icons.X, { size: 18 }))
      ]),
      React.createElement('p', { key: 'sg-desc', className: 'text-sm text-slate-600 dark:text-slate-300 leading-relaxed' },
        'ตอนนี้เว็บเปิดจากไฟล์ในเครื่อง (file://) จึงยังไม่มีลิงก์ https:// สำหรับส่งให้คนอื่น หากต้องการลิงก์แชร์ใน 10 วินาที ทำตามนี้ได้เลยครับ:'
      ),
      React.createElement('ol', { key: 'sg-steps', className: 'text-sm text-slate-700 dark:text-slate-200 space-y-2 bg-gradient-to-br from-pink-50/70 to-sky-50/70 dark:from-slate-800 dark:to-slate-800/80 p-4 rounded-2xl border border-pink-100 dark:border-slate-700' }, [
        React.createElement('li', { key: 's1' }, '1. กดปุ่มเปิดเว็บ Netlify Drop ด้านล่าง'),
        React.createElement('li', { key: 's2' }, '2. ลากโฟลเดอร์โปรเจกต์นี้ (หรือไฟล์ index.html) ไปวางในหน้าเว็บ'),
        React.createElement('li', { key: 's3' }, '3. จะได้ลิงก์ https://... ทันที กดปุ่ม "แชร์ลิงก์" บนเว็บใหม่เพื่อส่งให้เพื่อนและครูได้เลย!')
      ]),
      React.createElement('div', { key: 'sg-actions', className: 'flex items-center justify-end gap-2 pt-1' }, [
        React.createElement('button', {
          onClick: () => setShowShareGuide(false),
          className: 'px-4 py-2 rounded-xl text-sm font-heading font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }, 'ปิด'),
        React.createElement('a', {
          href: 'https://app.netlify.com/drop',
          target: '_blank',
          rel: 'noopener noreferrer',
          className: 'px-4 py-2 rounded-xl text-sm font-heading font-semibold bg-gradient-to-r from-pink-500 to-sky-500 text-white shadow-md hover:opacity-95 flex items-center gap-1.5'
        }, [
          React.createElement('span', null, 'เปิด Netlify Drop'),
          React.createElement(Icons.ExternalLink, { size: 15 })
        ])
      ])
    ]))
  ]);
}

// Mount React Root
document.addEventListener('DOMContentLoaded', () => {
  const container = document.getElementById('root');
  if (container && typeof ReactDOM !== 'undefined') {
    const root = ReactDOM.createRoot(container);
    root.render(React.createElement(App));
  }
});

if (typeof window !== 'undefined') {
  window.App = App;
}
