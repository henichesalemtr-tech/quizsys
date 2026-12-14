/**
 * Seed Exam #2 (Operating Systems & File Systems) and 100 questions
 * Units:
 *  - os_intro: مدخل إلى نظام التشغيل
 *  - file_system: نظام الملفات ومراحل ترجمة البرنامج والتخزين
 */

const { osExtraQuestions } = require('./seed_os_extra');

const osExam = {
  id: 2,
  title: 'اختبار أنظمة التشغيل ونظام الملفات',
  instructions:
    '• يتكون الاختبار من 20 سؤالاً تُختار من بنك يضم 100 سؤال موزعة على وحدتي: مدخل إلى نظام التشغيل، ونظام الملفات ومراحل ترجمة البرنامج والتخزين (HDD/SSD)، وتشمل أسئلة عن حالات التسابق (Race Conditions) والتزامن.\n' +
    '• بوابة التدريب الحر (/test) تعرض جميع الأسئلة النشطة (100 سؤال) مع التصحيح النموذجي.\n' +
    '• ممنوع الخروج من صفحة الاختبار أو فتح نوافذ أخرى أثناء الامتحان.\n' +
    '• لكل سؤال علامة واحدة (الإجمالي 20 نقطة).',
  total_questions: 20,
  total_points: 20,
  time_limit_minutes: 0,
  violation_penalty: 1,
  violation_timeout_seconds: 5,
  allow_retry: 1,
  show_answers_after: 1,
  is_active: 1,
};

const osQuestions = [
  // ════════════════════════════════════════════════════════
  // UNIT 1: os_intro (مدخل إلى نظام التشغيل) — 20 questions
  // 6 easy, 10 medium, 4 hard
  // ════════════════════════════════════════════════════════

  // --- EASY (6) ---
  {
    program: 'os_intro', difficulty: 'easy', type: 'mcq',
    question_text: 'ما هو التعريف الأدق لنظام التشغيل (Operating System)؟',
    options: [
      { id: 'a', text: 'برنامج نظام يدير عتاد الحاسوب وموارده ويوفر واجهة بين المستخدم والعتاد' },
      { id: 'b', text: 'مكون مادي مسؤول عن معالجة البيانات الحسابية فقط' },
      { id: 'c', text: 'تطبيق مكتبي يُستخدم لكتابة المستندات والجداول' },
      { id: 'd', text: 'متصفح إنترنت مدمج داخل اللوحة الأم' },
    ],
    correct_answer: 'a',
    explanation: 'نظام التشغيل هو برمجية النظام الأساسية التي تدير موارد الحاسوب (المعالج، الذاكرة، التخزين، الإدخال/الإخراج) وتعمل كوسيط بين المستخدم والعتاد.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'truefalse',
    question_text: 'يُعدّ نظام Linux من أنظمة التشغيل مفتوحة المصدر (Open Source) التي تتيح الاطلاع على شيفرتها المصدرية وتعديلها.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'نواة Linux وتوزيعاتها مبنية على فلسفة البرمجيات الحرة ومفتوحة المصدر وفق رخصة GPL.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'mcq',
    question_text: 'أي من أنظمة التشغيل التالية طوّرته شركة Apple ويعمل حصرياً بشكل رسمي على أجهزة Mac؟',
    options: [
      { id: 'a', text: 'Windows' },
      { id: 'b', text: 'Ubuntu' },
      { id: 'c', text: 'macOS' },
      { id: 'd', text: 'MS-DOS' },
    ],
    correct_answer: 'c',
    explanation: 'macOS هو نظام التشغيل الخاص بأجهزة حواسيب Mac من شركة Apple.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'truefalse',
    question_text: 'في أنظمة المعالجة الدفعية (Batch Systems) القديمة، كان المستخدم يتفاعل مباشرة مع البرنامج أثناء تنفيذه لحظة بلحظة.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'false',
    explanation: 'في أنظمة المعالجة الدفعية تُجمع المهام المتشابهة في دفعات وتُنفذ دون تفاعل مباشر من المستخدم أثناء التشغيل.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'mcq',
    question_text: 'ما الميزة الأساسية لنظام التشغيل Windows التي جعلته الأكثر انتشاراً على الحواسيب الشخصية؟',
    options: [
      { id: 'a', text: 'توافقه الواسع مع البرامج والألعاب وتعريفات الأجهزة وسهولة واجهته الرسومية' },
      { id: 'b', text: 'كونه مفتوح المصدر ومجانياً بالكامل' },
      { id: 'c', text: 'عدم احتوائه على واجهة رسومية إطلاقاً' },
      { id: 'd', text: 'عمله فقط على الخوادم العملاقة دون الحواسيب المنزلية' },
    ],
    correct_answer: 'a',
    explanation: 'يتميز Windows بدعم واسع جداً للبرمجيات التجارية والألعاب والعتاد المتنوع مع واجهة رسومية مألوفة.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'short',
    question_text: 'ما الاختصار الإنجليزي لنظام التشغيل بالزمن الحقيقي (Real-Time Operating System)؟',
    options: null,
    correct_answer: ['rtos'],
    explanation: 'RTOS هو اختصار Real-Time Operating System.',
  },

  // --- MEDIUM (10) ---
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'في أي جيل من أجيال أنظمة التشغيل ظهرت أنظمة المشاركة الزمنية (Time-Sharing) لتقاسم وقت المعالج بين عدة مستخدمين؟',
    options: [
      { id: 'a', text: 'الجيل الأول (قبل أنظمة التشغيل، الصمامات المفرغة)' },
      { id: 'b', text: 'الجيل الثاني (الأنظمة الدفعية البسيطة)' },
      { id: 'c', text: 'الجيل الثالث (الدوائر المتكاملة وتعدد البرمجة والمشاركة الزمنية)' },
      { id: 'd', text: 'الجيل الخامس (الهواتف الذكية فقط)' },
    ],
    correct_answer: 'c',
    explanation: 'ظهر تعدد البرمجة والمشاركة الزمنية في الجيل الثالث (ستينيات القرن العشرين) مع الدوائر المتكاملة.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'multi',
    question_text: 'اختر جميع الوظائف الأساسية التي يقوم بها نظام التشغيل:',
    options: [
      { id: 'a', text: 'إدارة العمليات والمعالج (Process & CPU Management)' },
      { id: 'b', text: 'إدارة الذاكرة الرئيسية (Memory Management)' },
      { id: 'c', text: 'إدارة الملفات وأجهزة التخزين (File & Storage Management)' },
      { id: 'd', text: 'تصميم الدوائر الإلكترونية داخل المعالج فيزيائياً' },
      { id: 'e', text: 'إدارة أجهزة الإدخال والإخراج (I/O Management)' },
    ],
    correct_answer: ['a', 'b', 'c', 'e'],
    explanation: 'نظام التشغيل يدير المعالج والذاكرة والملفات وأجهزة الإدخال/الإخراج، ولا يصمم العتاد فيزيائياً.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'أي نوع من أنظمة التشغيل يضمن استجابة حتمية ضمن مهلة زمنية صارمة جداً (مثل أنظمة التحكم في الطائرات أو الأجهزة الطبية)؟',
    options: [
      { id: 'a', text: 'نظام المعالجة الدفعية (Batch OS)' },
      { id: 'b', text: 'نظام التشغيل بالزمن الحقيقي (Real-Time OS)' },
      { id: 'c', text: 'نظام التشغيل المكتبي أحادي المستخدم' },
      { id: 'd', text: 'نظام المحاكاة الافتراضية فقط' },
    ],
    correct_answer: 'b',
    explanation: 'أنظمة الزمن الحقيقي (RTOS) تلتزم بمهل زمنية دقيقة وحتمية (Hard/Soft Real-Time).',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'match',
    question_text: 'طابق كل نظام تشغيل بالسمة أو العائلة الصحيحة التي ينتمي إليها:',
    options: {
      items: [
        { id: '1', text: 'Windows' },
        { id: '2', text: 'Linux' },
        { id: '3', text: 'macOS' },
        { id: '4', text: 'FreeRTOS' },
      ],
      matches: [
        { id: 'a', text: 'مبني على نواة Unix/Darwin ومخصص لأجهزة Apple' },
        { id: 'b', text: 'نظام تشغيل بالزمن الحقيقي للأنظمة المدمجة' },
        { id: 'c', text: 'نظام تجاري مغلق المصدر من Microsoft' },
        { id: 'd', text: 'نواة مفتوحة المصدر شبيهة بـ Unix وتنتشر في الخوادم' },
      ],
    },
    correct_answer: { '1': 'c', '2': 'd', '3': 'a', '4': 'b' },
    explanation: 'Windows من Microsoft ومغلق المصدر، Linux مفتوح المصدر، macOS مبني على Darwin/Unix من Apple، وFreeRTOS للأنظمة المدمجة بالزمن الحقيقي.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'ما السلبية الأبرز لنظام التشغيل Windows مقارنةً بـ Linux في بيئات العمل الحساسة أو الخوادم؟',
    options: [
      { id: 'a', text: 'عدم دعمه للواجهات الرسومية' },
      { id: 'b', text: 'استهلاكه الأعلى للموارد وتكلفة التراخيص وكونه هدفاً أكبر للبرمجيات الخبيثة' },
      { id: 'c', text: 'عدم قدرته على تشغيل المتصفحات' },
      { id: 'd', text: 'عدم وجود نظام ملفات خاص به' },
    ],
    correct_answer: 'b',
    explanation: 'من سلبيات Windows مقارنة بـ Linux تكلفة التراخيص، استهلاك الموارد الأعلى نسبياً، وانتشار الفيروسات المستهدفة له.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'في معماريات أنظمة التشغيل، ما الفرق الرئيسي بين النواة الأحادية (Monolithic Kernel) والنواة المصغرة (Microkernel)؟',
    options: [
      { id: 'a', text: 'النواة الأحادية تضع معظم خدمات النظام داخل فضاء النواة، بينما المصغرة تبقي الحد الأدنى في النواة وتنقل البقية لفضاء المستخدم' },
      { id: 'b', text: 'النواة المصغرة لا تدعم إدارة الذاكرة إطلاقاً' },
      { id: 'c', text: 'النواة الأحادية تعمل فقط على الهواتف الذكية' },
      { id: 'd', text: 'لا يوجد فرق بينهما سوى اسم الشركة المصنعة' },
    ],
    correct_answer: 'a',
    explanation: 'في Monolithic Kernel تعمل الخدمات الأساسية (كأنظمة الملفات والتعريفات) في Kernel Space لسرعة الأداء، بينما في Microkernel تُعزل الخدمات في User Space لزيادة الاستقرار والأمان.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'truefalse',
    question_text: 'يُصنف نظام macOS (بنواة XNU) ونظام Windows NT ضمن أنظمة التشغيل ذات النواة الهجينة (Hybrid Kernel).',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'يجمع كل من XNU (macOS) وWindows NT بين خصائص النواة الأحادية والنواة المصغرة فيما يُعرف بالنواة الهجينة.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'order',
    question_text: 'رتّب المراحل التاريخية لتطور أنظمة التشغيل من الأقدم إلى الأحدث:',
    options: [
      { id: '1', text: 'الحواسيب بدون نظام تشغيل (البرمجة المباشرة بالصمامات المفرغة)' },
      { id: '2', text: 'أنظمة المشاركة الزمنية وتعدد البرمجة (Time-Sharing & Multiprogramming)' },
      { id: '3', text: 'أنظمة المعالجة الدفعية (Batch Processing Systems)' },
      { id: '4', text: 'أنظمة الحواسيب الشخصية والهواتف الذكية والحوسبة السحابية' },
    ],
    correct_answer: ['1', '3', '2', '4'],
    explanation: 'بدأ الحاسوب دون نظام تشغيل، ثم ظهرت المعالجة الدفعية، تلاها تعدد البرمجة والمشاركة الزمنية، ثم الحواسيب الشخصية والأنظمة الحديثة.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'scenario',
    question_text: 'تحتاج شركة إلى خوادم ويب عالية الاستقرار، مجانية الترخيص، وتُدار غالباً عبر سطر الأوامر عن بُعد مع إمكانية تخصيص النواة. ما النظام الأنسب؟',
    options: [
      { id: 'a', text: 'توزيعة Linux مثل Ubuntu Server أو Debian' },
      { id: 'b', text: 'MS-DOS' },
      { id: 'c', text: 'Windows 98' },
      { id: 'd', text: 'نظام مدمج لآلة غسيل' },
    ],
    correct_answer: 'a',
    explanation: 'توزيعات Linux الخادمية توفر استقراراً عالياً، مجانية مفتوحة المصدر، وإدارة قوية عبر سطر الأوامر.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'من سلبيات نظام macOS مقارنةً بـ Windows وLinux:',
    options: [
      { id: 'a', text: 'ضعف الأمان مقارنة ببقية الأنظمة' },
      { id: 'b', text: 'ارتباطه الحصري بأجهزة Apple المرتفعة التكلفة ومحدودية دعم الألعاب' },
      { id: 'c', text: 'عدم احتوائه على طرفية (Terminal)' },
      { id: 'd', text: 'عدم دعمه للغة العربية' },
    ],
    correct_answer: 'b',
    explanation: 'أبرز سلبيات macOS هي ارتفاع تكلفة أجهزة Apple المحدودة للتخصيص العتادي وقلة الألعاب المتوافقة مقارنة بـ Windows.',
  },

  // --- HARD (4) ---
  {
    program: 'os_intro', difficulty: 'hard', type: 'mcq',
    question_text: 'ما الميزة الجوهرية في المعمارية الطبقية (Layered Architecture) لأنظمة التشغيل؟',
    options: [
      { id: 'a', text: 'كل طبقة تستدعي خدمات الطبقة التي أسفلها فقط، مما يسهل التصحيح والتعديل والعزل' },
      { id: 'b', text: 'تسمح لأي برنامج بالكتابة مباشرة على العتاد دون المرور بالنواة' },
      { id: 'c', text: 'تلغي الحاجة إلى استدعاءات النظام (System Calls)' },
      { id: 'd', text: 'تدمج جميع المهام في دالة واحدة لتقليل عدد الملفات' },
    ],
    correct_answer: 'a',
    explanation: 'في المعمارية الطبقية تُنظم الوظائف في طبقات متدرجة حيث تعتمد كل طبقة على الطبقة الأدنى منها فقط، ما يسهل الصيانة والتجريد.',
  },
  {
    program: 'os_intro', difficulty: 'hard', type: 'multi',
    question_text: 'عند مقارنة أنظمة Windows وLinux وmacOS من حيث البنية والملفات، أي العبارات التالية صحيحة؟',
    options: [
      { id: 'a', text: 'يستخدم Windows أحرف الأقراص (مثل C:\\ و D:\\) كجذور مستقلة' },
      { id: 'b', text: 'يعتمد Linux وmacOS على شجرة ملفات موحدة تبدأ بالجذر (/) ' },
      { id: 'c', text: 'النظام الافتراضي الحديث في macOS هو APFS وفي Windows هو NTFS' },
      { id: 'd', text: 'أسماء الملفات في Windows حساسة لحالة الأحرف (Case-Sensitive) افتراضياً مثل Linux' },
    ],
    correct_answer: ['a', 'b', 'c'],
    explanation: 'Windows يستخدم أحرف الأقراص وNTFS وغير حساس لحالة الأحرف افتراضياً، بينما Linux وmacOS يعتمدان شجرة موحدة تبدأ بـ /، ويستخدم macOS نظام APFS.',
  },
  {
    program: 'os_intro', difficulty: 'hard', type: 'mcq',
    question_text: 'ما دور استدعاءات النظام (System Calls) في معمارية نظام التشغيل؟',
    options: [
      { id: 'a', text: 'نقطة العبور الآمنة التي تطلب عبرها برامج فضاء المستخدم خدمات من النواة (Kernel)' },
      { id: 'b', text: 'أداة لتسريع سرعة دوران القرص الصلب فيزيائياً' },
      { id: 'c', text: 'واجهة لتصميم الصفحات على الويب فقط' },
      { id: 'd', text: 'بروتوكول لإرسال رسائل البريد الإلكتروني' },
    ],
    correct_answer: 'a',
    explanation: 'تنتقل العملية من وضع المستخدم (User Mode) إلى وضع النواة (Kernel Mode) عبر System Calls لطلب خدمات مثل فتح ملف أو إنشاء عملية.',
  },
  {
    program: 'os_intro', difficulty: 'hard', type: 'scenario',
    question_text: 'في نظام يعتمد النواة المصغرة (Microkernel)، تعطل برنامج تعريف الطابعة (Printer Driver) الموجود في فضاء المستخدم. ما النتيجة المتوقعة؟',
    options: [
      { id: 'a', text: 'ينهار نظام التشغيل بالكامل فوراً بشاشة زرقاء' },
      { id: 'b', text: 'يتعطل تعريف الطابعة فقط دون انهيار النواة، ويمكن إعادة تشغيل الخدمة' },
      { id: 'c', text: 'تتلف جميع الملفات على القرص الصلب' },
      { id: 'd', text: 'يتوقف المعالج عن تنفيذ أي تعليمة نهائياً' },
    ],
    correct_answer: 'b',
    explanation: 'ميزة النواة المصغرة هي عزل التعريفات والخدمات في فضاء المستخدم، بحيث لا يؤدي تعطل أحدها إلى انهيار النواة كاملة.',
  },

  // ════════════════════════════════════════════════════════
  // UNIT 2: file_system (نظام الملفات والترجمة والتخزين) — 20 questions
  // 6 easy, 10 medium, 4 hard
  // ════════════════════════════════════════════════════════

  // --- EASY (6) ---
  {
    program: 'file_system', difficulty: 'easy', type: 'mcq',
    question_text: 'ما وظيفة المترجم (Compiler) في مراحل ترجمة البرنامج؟',
    options: [
      { id: 'a', text: 'تحويل الشيفرة المصدرية المكتوبة بلغة عالية المستوى إلى شيفرة آلة أو لغة تجميع' },
      { id: 'b', text: 'تجزئة القرص الصلب إلى أقسام' },
      { id: 'c', text: 'تنظيف الذاكرة المخبئية بعد إغلاق الحاسوب' },
      { id: 'd', text: 'تشغيل الألعاب بدون معالج' },
    ],
    correct_answer: 'a',
    explanation: 'المترجم (Compiler) يترجم البرنامج المكتوب بلغة عالية المستوى (مثل C أو C++) إلى شيفرة منخفضة المستوى.',
  },
  {
    program: 'file_system', difficulty: 'easy', type: 'truefalse',
    question_text: 'تحتوي أقراص HDD الميكانيكية على أطباق مغناطيسية دوّارة ورأس قراءة وكتابة متحرك، بينما تعتمد أقراص SSD على شرائح ذاكرة وميضية (NAND Flash) بدون أجزاء متحركة.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'هذا هو الفرق البنيوي الأساسي بين HDD الميكانيكي وSSD الإلكتروني.',
  },
  {
    program: 'file_system', difficulty: 'easy', type: 'mcq',
    question_text: 'ما هي المهمة الرئيسية لنظام الملفات (File System) في نظام التشغيل؟',
    options: [
      { id: 'a', text: 'تنظيم كيفية تخزين الملفات والمجلدات والوصول إليها وإدارة مساحاتها على وسائط التخزين' },
      { id: 'b', text: 'تبريد المعالج أثناء الضغط العالي' },
      { id: 'c', text: 'تحويل الشاشة من دقة عالية إلى منخفضة' },
      { id: 'd', text: 'زيادة تردد ذاكرة الوصول العشوائي RAM' },
    ],
    correct_answer: 'a',
    explanation: 'نظام الملفات يحدد بنية تخزين البيانات والبيانات الوصفية (Metadata) وآليات استرجاعها على القرص.',
  },
  {
    program: 'file_system', difficulty: 'easy', type: 'mcq',
    question_text: 'أي من الأنظمة التالية يُعدّ نظام الملفات الافتراضي الحديث في نظام Windows؟',
    options: [
      { id: 'a', text: 'ext4' },
      { id: 'b', text: 'NTFS' },
      { id: 'c', text: 'APFS' },
      { id: 'd', text: 'HFS+' },
    ],
    correct_answer: 'b',
    explanation: 'NTFS (New Technology File System) هو نظام الملفات الافتراضي والأساسي في أنظمة Windows الحديثة.',
  },
  {
    program: 'file_system', difficulty: 'easy', type: 'truefalse',
    question_text: 'أقراص SSD أسرع بكثير من أقراص HDD وأكثر مقاومة للصدمات لعدم وجود أجزاء ميكانيكية متحركة بداخلها.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'انعدام الأجزاء الميكانيكية في SSD يلغي زمن البحث الميكانيكي ويجعلها أسرع وأكثر تحملاً للاهتزازات.',
  },
  {
    program: 'file_system', difficulty: 'easy', type: 'short',
    question_text: 'ما اسم الأمر/التقنية التي يرسلها نظام التشغيل لقرص SSD لإبلاغه بأن الكتل المحذوفة لم تعد مستخدمة ويمكن مسحها مسبقاً؟',
    options: null,
    correct_answer: ['trim'],
    explanation: 'تقنية TRIM تتيح لنظام التشغيل إعلام SSD بالكتل غير المستخدمة للحفاظ على سرعة الكتابة.',
  },

  // --- MEDIUM (10) ---
  {
    program: 'file_system', difficulty: 'medium', type: 'order',
    question_text: 'رتّب مراحل ترجمة البرنامج وتنفيذه (مثال لغة C) بالترتيب الزمني الصحيح:',
    options: [
      { id: '1', text: 'المعالج المسبق (Preprocessor) لمعالجة التوجيهات مثل #include' },
      { id: '2', text: 'الرابط (Linker) لدمج ملفات الكائنات والمكتبات في ملف تنفيذي' },
      { id: '3', text: 'المترجم والمجمّع (Compiler & Assembler) لإنتاج ملف الكائن (Object File)' },
      { id: '4', text: 'المحمّل (Loader) لتحميل الملف التنفيذي في الذاكرة وبدء التنفيذ' },
    ],
    correct_answer: ['1', '3', '2', '4'],
    explanation: 'يمر البرنامج بالمعالج المسبق، ثم الترجمة والتجميع إلى Object File، ثم الرابط (Linker) لإنتاج التنفيذي، وأخيراً المحمّل (Loader) إلى الذاكرة.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما الوظيفة الأساسية للرابط (Linker) في سلسلة ترجمة البرنامج؟',
    options: [
      { id: 'a', text: 'ربط ملفات الكائنات (Object Files) والمكتبات الخارجية معاً لإنتاج ملف تنفيذي واحد' },
      { id: 'b', text: 'فحص أخطاء التهجئة في تعليقات المبرمج' },
      { id: 'c', text: 'تخزين الكود المصدري على السحابة' },
      { id: 'd', text: 'تقسيم القرص الصلب إلى قطاعات' },
    ],
    correct_answer: 'a',
    explanation: 'الرابط يجمع ملفات الكائنات ويحل مراجع الدوال والمكتبات لتوليد ملف تنفيذي قابل للتشغيل.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'في بنية نظام الملفات في أنظمة Unix/Linux (مثل ext4)، ما هو الـ inode؟',
    options: [
      { id: 'a', text: 'بنية بيانات تخزن معلومات الملف الوصفية (الحجم، الصلاحيات، التواريخ، ومؤشرات كتل البيانات) دون اسم الملف' },
      { id: 'b', text: 'برنامج لضغط الصور فقط' },
      { id: 'c', text: 'كابل توصيل القرص الصلب باللوحة الأم' },
      { id: 'd', text: 'نوع من أنواع ذاكرة الكاش داخل المعالج' },
    ],
    correct_answer: 'a',
    explanation: 'يحتوي الـ inode على جميع البيانات الوصفية للملف ومواقع كتله على القرص، بينما يُربط الاسم بالـ inode داخل المجلد.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'match',
    question_text: 'طابق كل نظام ملفات بالبيئة أو الميزة المناسبة له:',
    options: {
      items: [
        { id: '1', text: 'FAT32' },
        { id: '2', text: 'NTFS' },
        { id: '3', text: 'ext4' },
        { id: '4', text: 'APFS' },
      ],
      matches: [
        { id: 'a', text: 'نظام الملفات الافتراضي في توزيعات Linux الحديثة' },
        { id: 'b', text: 'نظام قديم متوافق مع أغلب الأجهزة لكنه لا يدعم ملفات أكبر من 4 جيجابايت' },
        { id: 'c', text: 'نظام ملفات Apple الحديث المحسّن لأقراص SSD' },
        { id: 'd', text: 'نظام ملفات Windows يدعم الصلاحيات والتشفير وJournaling' },
      ],
    },
    correct_answer: { '1': 'b', '2': 'd', '3': 'a', '4': 'c' },
    explanation: 'FAT32 بحد أقصى 4GB للملف، NTFS لنظام Windows، ext4 لنظام Linux، وAPFS لنظام macOS.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'لماذا يُنصح بإجراء إلغاء التجزئة (Defragmentation) لأقراص HDD ولا يُنصح بتكراره على أقراص SSD؟',
    options: [
      { id: 'a', text: 'لأن HDD يتأثر بحركة الرأس الميكانيكي بين الأجزاء المتفرقة، أما SSD فزمن الوصول فيه متساوٍ وكثرة الكتابة تقلل عمر خلاياه' },
      { id: 'b', text: 'لأن SSD لا يستطيع تخزين أكثر من ملف واحد' },
      { id: 'c', text: 'لأن إلغاء التجزئة يمسح نظام التشغيل من SSD' },
      { id: 'd', text: 'لأن HDD لا يدعم أي نظام ملفات' },
    ],
    correct_answer: 'a',
    explanation: 'في HDD تجميع أجزاء الملف يقلل حركة الرأس الميكانيكي، أما في SSD فالوصول عشوائي سريع وإعادة كتابة الكتل تستهلك دورات الكتابة المحدودة للخلايا.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما هي تقنية توزيع التآكل (Wear Leveling) في إدارة أقراص SSD؟',
    options: [
      { id: 'a', text: 'توزيع عمليات الكتابة والمسح بالتساوي على جميع خلايا الذاكرة الوميضية لإطالة عمر القرص' },
      { id: 'b', text: 'زيادة سرعة دوران القرص عند امتلائه' },
      { id: 'c', text: 'تخزين نفس الملف مرتين على القرص الميكانيكي' },
      { id: 'd', text: 'تعطيل الذاكرة المخبئية تماماً' },
    ],
    correct_answer: 'a',
    explanation: 'تملك خلايا NAND Flash عدداً محدوداً من دورات الكتابة/المسح، فتقوم Wear Leveling بتوزيع الكتابة بالتساوي حتى لا تتلف خلايا معينة قبل غيرها.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'multi',
    question_text: 'اختر جميع آليات تخصيص المساحة للملفات (File Allocation Methods) المستخدمة في أنظمة الملفات:',
    options: [
      { id: 'a', text: 'التخصيص المتجاور (Contiguous Allocation)' },
      { id: 'b', text: 'التخصيص المتسلسل/المرتبط (Linked Allocation)' },
      { id: 'c', text: 'التخصيص المفهرس (Indexed Allocation)' },
      { id: 'd', text: 'التخصيص اللوني (Color Allocation)' },
    ],
    correct_answer: ['a', 'b', 'c'],
    explanation: 'الطرق الثلاث الكلاسيكية لتخصيص كتل الملفات هي: المتجاور، المتسلسل (المرتبط)، والمفهرس.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'truefalse',
    question_text: 'تساعد ميزة التسجيل المتسلسل (Journaling) في أنظمة الملفات مثل NTFS وext4 على استعادة سلامة بنية الملفات بسرعة بعد انقطاع التيار الكهربائي المفاجئ.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'يسجل الـ Journal التغييرات البنيوية المزمعة قبل تنفيذها الفعلي، مما يمنع تلف بنية نظام الملفات عند الانقطاع المفاجئ.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما الفرق الأساسي بين المترجم (Compiler) والمفسّر (Interpreter)؟',
    options: [
      { id: 'a', text: 'المترجم يترجم البرنامج كاملاً قبل التنفيذ، بينما المفسّر يترجم وينفذ سطراً بسطر أثناء التشغيل' },
      { id: 'b', text: 'المفسّر لا يعمل إلا على أنظمة Windows' },
      { id: 'c', text: 'المترجم أبطأ دائماً أثناء التنفيذ من المفسّر' },
      { id: 'd', text: 'لا يوجد أي فرق بينهما' },
    ],
    correct_answer: 'a',
    explanation: 'ينتج Compiler ملفاً تنفيذياً مستقلاً قبل التشغيل، بينما ينفذ Interpreter التعليمات مباشرة سطراً بسطر.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'scenario',
    question_text: 'يريد مستخدم نسخ ملف فيديو بحجم 6 جيجابايت إلى وحدة تخزين USB، فتظهر رسالة خطأ بأن الملف كبير جداً رغم وجود مساحة فارغة كافية (20 جيجابايت). ما السبب الأرجح؟',
    options: [
      { id: 'a', text: 'وحدة USB مهيأة بنظام الملفات FAT32 الذي لا يدعم ملفاً واحداً يتجاوز 4 جيجابايت' },
      { id: 'b', text: 'وحدة USB من نوع SSD لا تقبل ملفات الفيديو' },
      { id: 'c', text: 'نظام التشغيل لا يدعم الملفات الأكبر من 1 جيجابايت' },
      { id: 'd', text: 'نقص في مساحة ذاكرة الوصول العشوائي RAM' },
    ],
    correct_answer: 'a',
    explanation: 'الحد الأقصى لحجم الملف الواحد في FAT32 هو 4GB تقريباً؛ والحل هو التهيئة بـ exFAT أو NTFS.',
  },

  // --- HARD (4) ---
  {
    program: 'file_system', difficulty: 'hard', type: 'mcq',
    question_text: 'في نظام التخصيص المتجاور (Contiguous Allocation) للملفات، ما هي المشكلة الرئيسية التي يسببها مع كثرة إنشاء وحذف الملفات؟',
    options: [
      { id: 'a', text: 'التجزؤ الخارجي (External Fragmentation) وصعوبة توسيع حجم الملفات لاحقاً' },
      { id: 'b', text: 'بطء القراءة التسلسلية مقارنة بالتخصيص المتسلسل' },
      { id: 'c', text: 'استحالة معرفة موقع أول كتلة للملف' },
      { id: 'd', text: 'عدم إمكانية قراءة الملف من بدايته' },
    ],
    correct_answer: 'a',
    explanation: 'رغم سرعة الوصول في التخصيص المتجاور، إلا أنه يعاني من التجزؤ الخارجي وصعوبة إيجاد مساحات متجاورة عند نمو الملفات.',
  },
  {
    program: 'file_system', difficulty: 'hard', type: 'mcq',
    question_text: 'في إدارة أقراص HDD، أي خوارزمية لجدولة القرص تتحرك فيها ذراع القراءة ذهاباً وإياباً من طرف القرص إلى الطرف الآخر (مثل المصعد) لخدمة الطلبات في طريقها؟',
    options: [
      { id: 'a', text: 'خوارزمية SCAN (خوارزمية المصعد)' },
      { id: 'b', text: 'خوارزمية FCFS (من يأتي أولاً يُخدم أولاً)' },
      { id: 'c', text: 'خوارزمية Round Robin للعمليات' },
      { id: 'd', text: 'خوارزمية FIFO للذاكرة الافتراضية' },
    ],
    correct_answer: 'a',
    explanation: 'تُعرف SCAN بخوارزمية المصعد لأنها تمسح المسارات في اتجاه واحد حتى النهاية ثم تعكس الاتجاه.',
  },
  {
    program: 'file_system', difficulty: 'hard', type: 'multi',
    question_text: 'اختر العبارات الصحيحة حول زمن الوصول والربط في أقراص HDD مقارنةً بـ SSD:',
    options: [
      { id: 'a', text: 'يتكون زمن الوصول في HDD من زمن البحث (Seek Time) + تأخير الدوران (Rotational Latency) + زمن النقل' },
      { id: 'b', text: 'لا يوجد زمن بحث ميكانيكي أو تأخير دوران في أقراص SSD' },
      { id: 'c', text: 'واجهة NVMe عبر PCIe تتيح لأقراص SSD سرعات أعلى بكثير من واجهة SATA التقليدية' },
      { id: 'd', text: 'تعمل أقراص HDD بسرعة دوران 7200 RPM دون أي حاجة لرأس قراءة' },
    ],
    correct_answer: ['a', 'b', 'c'],
    explanation: 'أقراص HDD تحتاج رأس قراءة وزمن بحث وتأخير دوران، بينما SSD عبر NVMe/PCIe تتجنب القيود الميكانيكية واختناق SATA.',
  },
  {
    program: 'file_system', difficulty: 'hard', type: 'scenario',
    question_text: 'أثناء تنفيذ برنامج في نظام التشغيل، تم استدعاء المحمّل (Loader) بعد انتهاء الرابط (Linker). ما الذي يفعله المحمّل تحديداً قبل تسليم التحكم للمعالج؟',
    options: [
      { id: 'a', text: 'ينشئ مساحة العناوين للعملية، ينسخ مقاطع الشيفرة والبيانات إلى الذاكرة الرئيسية، ويربط المكتبات الديناميكية ثم يقفز لنقطة البداية' },
      { id: 'b', text: 'يعيد كتابة الشيفرة المصدرية بلغة C++' },
      { id: 'c', text: 'يقوم بإلغاء تجزئة القرص الصلب تلقائياً' },
      { id: 'd', text: 'يحذف الملف التنفيذي من القرص فور تشغيله' },
    ],
    correct_answer: 'a',
    explanation: 'يقوم Loader بقراءة ترويسة الملف التنفيذي، حجز الذاكرة، تحميل المقاطع، تهيئة المكدس والمكتبات الديناميكية، ثم بدء التنفيذ.',
  },
  ...osExtraQuestions,
];

module.exports = { osExam, osQuestions };

if (require.main === module) {
  const db = require('../middleware/db');

  const runSeed = db.transaction(() => {
    db.prepare(`
      INSERT INTO exams (
        id, title, instructions, total_questions, total_points,
        time_limit_minutes, violation_penalty, violation_timeout_seconds,
        allow_retry, show_answers_after, is_active, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
      ON CONFLICT(id) DO UPDATE SET
        title = excluded.title,
        instructions = excluded.instructions,
        total_questions = excluded.total_questions,
        total_points = excluded.total_points,
        allow_retry = excluded.allow_retry,
        is_active = excluded.is_active
    `).run(
      osExam.id,
      osExam.title,
      osExam.instructions,
      osExam.total_questions,
      osExam.total_points,
      osExam.time_limit_minutes,
      osExam.violation_penalty,
      osExam.violation_timeout_seconds,
      osExam.allow_retry,
      osExam.show_answers_after,
      osExam.is_active
    );

    const existingCount = db.prepare(
      "SELECT COUNT(*) as cnt FROM question_bank WHERE program IN ('os_intro', 'file_system')"
    ).get().cnt;

    if (existingCount === 0) {
      const insertQ = db.prepare(`
        INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1, 1)
      `);
      for (const q of osQuestions) {
        insertQ.run(
          q.program,
          q.difficulty,
          q.type,
          q.question_text,
          q.options ? JSON.stringify(q.options) : null,
          JSON.stringify(q.correct_answer),
          q.explanation || null
        );
      }
      console.log(`Inserted ${osQuestions.length} OS/File System questions into local SQLite.`);
    } else {
      console.log(`OS/File System questions already exist (${existingCount} rows). Skipping insert.`);
    }
  });

  runSeed();
  console.log('OS exam & questions seed complete.');
}
