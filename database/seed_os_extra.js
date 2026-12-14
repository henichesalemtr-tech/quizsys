/**
 * Extra Operating Systems & File Systems questions (60)
 * Raises the OS bank from 40 to 100 active questions:
 *  - os_intro: +30 (includes a dedicated Race Condition / synchronization set)
 *  - file_system: +30
 *
 * Question format matches database/seed_os.js and question_bank.
 */

const osExtraQuestions = [
  // ════════════════════════════════════════════════════════
  // UNIT 1: os_intro — 30 additional questions
  // Includes 15 questions on Race Conditions & synchronization
  // ════════════════════════════════════════════════════════

  // --- Race Conditions & Synchronization (15) ---
  {
    program: 'os_intro', difficulty: 'easy', type: 'mcq',
    question_text: 'ما المقصود بحالة التسابق (Race Condition) في أنظمة التشغيل؟',
    options: [
      { id: 'a', text: 'نتيجة تنفيذ العمليات تعتمد على ترتيب أو توقيت وصولها إلى مورد مشترك' },
      { id: 'b', text: 'تسابق المعالج مع الذاكرة لتنفيذ التعليمات' },
      { id: 'c', text: 'فشل القرص الصلب في قراءة الملفات' },
      { id: 'd', text: 'تقسيم البرنامج إلى عدة ملفات' },
    ],
    correct_answer: 'a',
    explanation: 'تحدث حالة التسابق عندما تصل عمليات متزامنة إلى بيانات مشتركة دون تزامن، فيتغير الناتج حسب ترتيب التنفيذ.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'truefalse',
    question_text: 'قد تحدث حالة التسابق (Race Condition) حتى لو كان كل برنامج بمفرده يعمل بشكل صحيح.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'المشكلة تنشأ من التداخل والتوقيت عند الوصول إلى مورد مشترك، وليس بالضرورة من خطأ في منطق كل برنامج.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'mcq',
    question_text: 'ما اسم الجزء من البرنامج الذي يصل إلى الموارد المشتركة ويجب ألا يُنفّذ من أكثر من عملية في الوقت نفسه؟',
    options: [
      { id: 'a', text: 'القسم الحرج (Critical Section)' },
      { id: 'b', text: 'القسم الثابت (Static Section)' },
      { id: 'c', text: 'سجل الحالة (Status Register)' },
      { id: 'd', text: 'المكدس (Stack)' },
    ],
    correct_answer: 'a',
    explanation: 'القسم الحرج هو التعليمات التي تتعامل مع الموارد المشتركة ويجب حمايتها بالتزامن.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'ما الشرط الأساسي الذي يمنع حدوث حالة تسابق داخل القسم الحرج؟',
    options: [
      { id: 'a', text: 'الاستبعاد المتبادل (Mutual Exclusion)' },
      { id: 'b', text: 'تعدد المعالجات' },
      { id: 'c', text: 'زيادة أولوية العملية' },
      { id: 'd', text: 'حذف المتغيرات المشتركة' },
    ],
    correct_answer: 'a',
    explanation: 'الاستبعاد المتبادل يضمن ألا تدخل أكثر من عملية إلى القسم الحرج في الوقت نفسه.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'multi',
    question_text: 'اختر الشروط الثلاثة التي يجب توافرها في أي حل صحيح لمشكلة القسم الحرج:',
    options: [
      { id: 'a', text: 'الاستبعاد المتبادل (Mutual Exclusion)' },
      { id: 'b', text: 'التقدم (Progress)' },
      { id: 'c', text: 'الانتظار المحدود (Bounded Waiting)' },
      { id: 'd', text: 'السماح لجميع العمليات بالدخول معاً' },
      { id: 'e', text: 'منع العمليات من الانتظار نهائياً' },
    ],
    correct_answer: ['a', 'b', 'c'],
    explanation: 'الحل الصحيح يحقق الاستبعاد المتبادل، ويسمح بتقدم العمليات، ويضمن انتظاراً محدوداً دون مجاعة.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'scenario',
    question_text: 'عمليتان تنفّذان counter++ على عدّاد قيمته 5 دون تزامن. ما النتيجة التي تدل على حدوث حالة تسابق؟',
    options: [
      { id: 'a', text: '7 دائماً' },
      { id: 'b', text: '5 دائماً' },
      { id: 'c', text: '6 رغم تنفيذ الزيادتين' },
      { id: 'd', text: '10' },
    ],
    correct_answer: 'c',
    explanation: 'إذا قرأت العمليتان القيمة 5 قبل أن تكتب إحداهما نتيجتها، فستكتبان 6 وتُفقد إحدى الزيادتين.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'ماذا يعني أن تكون العملية ذرّية (Atomic)؟',
    options: [
      { id: 'a', text: 'تُنفّذ كوحدة غير قابلة للتجزئة ولا تتداخل معها عملية أخرى' },
      { id: 'b', text: 'تعمل على أكثر من معالج في الوقت نفسه' },
      { id: 'c', text: 'تحجز ذاكرة أكبر من غيرها' },
      { id: 'd', text: 'لا تحتاج إلى جدولة' },
    ],
    correct_answer: 'a',
    explanation: 'العملية الذرّية تُنجز كخطوة واحدة غير قابلة للمقاطعة، فلا يمكن لعملية أخرى رؤية حالة وسيطة لها.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'truefalse',
    question_text: 'القفل (Mutex) يضمن أن عملية واحدة فقط يمكنها دخول القسم الحرج في الوقت نفسه.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'Mutex قفل ثنائي (مملوك) يسمح لخيط أو عملية واحدة فقط بحيازته ودخول القسم الحرج.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'ما الفرق الرئيسي بين حالة التسابق (Race Condition) والجمود (Deadlock)؟',
    options: [
      { id: 'a', text: 'التسابق ينتج عن وصول غير منظم لموارد مشتركة، بينما الجمود انتظار دوري لا ينتهي للموارد' },
      { id: 'b', text: 'لا فرق بينهما' },
      { id: 'c', text: 'الجمود يحدث فقط في أقراص SSD' },
      { id: 'd', text: 'التسابق يحدث فقط عند تعدد المستخدمين' },
    ],
    correct_answer: 'a',
    explanation: 'التسابق مشكلة توقيت على بيانات مشتركة، أما الجمود فحالة توقف دائم بسبب انتظار دائري للموارد.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'short',
    question_text: 'ما اسم آلية التزامن التي تعتمد على متغير صحيح وتوفر عمليتي wait و signal؟',
    options: null,
    correct_answer: ['semaphore', 'سيمافور'],
    explanation: 'السيمافور (Semaphore) متغير تزامن يدعم wait (P) و signal (V) للتحكم في الوصول إلى الموارد.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'order',
    question_text: 'رتّب الخطوات الصحيحة لحماية قسم حرج باستخدام Mutex:',
    options: [
      { id: '1', text: 'طلب القفل (acquire / lock)' },
      { id: '2', text: 'تنفيذ التعليمات داخل القسم الحرج' },
      { id: '3', text: 'تحرير القفل (release / unlock)' },
      { id: '4', text: 'متابعة باقي البرنامج' },
    ],
    correct_answer: ['1', '2', '3', '4'],
    explanation: 'يجب حيازة القفل قبل الدخول، ثم تحريره بعد الانتهاء من القسم الحرج، ثم متابعة التنفيذ.',
  },
  {
    program: 'os_intro', difficulty: 'hard', type: 'mcq',
    question_text: 'أي مما يلي يُعد مثالاً على مورد مشترك قد يؤدي إلى حالة تسابق إذا لم يُزامن الوصول إليه؟',
    options: [
      { id: 'a', text: 'عدّاد الزوار في موقع ويب يزيده عدة خيوط' },
      { id: 'b', text: 'سجل تعليمات المعالج الخاص بالعملية' },
      { id: 'c', text: 'قيمة فورية داخل سجل المعالج' },
      { id: 'd', text: 'عنوان الإرجاع في مكدس العملية' },
    ],
    correct_answer: 'a',
    explanation: 'العدّاد المشترك بين الخيوط مورد مشترك؛ أما السجلات والمكدس الخاصان بالعملية فليست مشتركة بالضرورة.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'multi',
    question_text: 'اختر جميع الأمثلة التي قد تسبب حالة تسابق عند الوصول غير المتزامن إليها:',
    options: [
      { id: 'a', text: 'متغير عدّاد مشترك بين خيطين' },
      { id: 'b', text: 'ملف يُكتب من عمليتين في الوقت نفسه' },
      { id: 'c', text: 'رصيد حساب بنكي تُعدّله عمليتان' },
      { id: 'd', text: 'متغير محلي داخل دالة خاصة بخيط واحد' },
    ],
    correct_answer: ['a', 'b', 'c'],
    explanation: 'الموارد المشتركة بين أكثر من منفّذ هي مصدر التسابق، أما المتغير المحلي لخيط واحد فلا يُشارك.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'ما وظيفة متغير الشرط (Condition Variable) في التزامن؟',
    options: [
      { id: 'a', text: 'يسمح للخيط بالانتظار حتى يتحقق شرط معين ثم إشعاره' },
      { id: 'b', text: 'يمنع إنشاء الخيوط' },
      { id: 'c', text: 'يحدد أولوية العملية' },
      { id: 'd', text: 'يخصص ذاكرة للمعالج' },
    ],
    correct_answer: 'a',
    explanation: 'متغير الشرط يُستخدم مع قفل للانتظار حتى يصبح شرط ما صحيحاً ثم إيقاظ الخيوط المنتظرة.',
  },
  {
    program: 'os_intro', difficulty: 'hard', type: 'scenario',
    question_text: 'عمليتان تسحبان مبلغاً من رصيد حساب مشترك في الوقت نفسه دون قفل. ما الإجراء الأنسب لمنع حالة تسابق؟',
    options: [
      { id: 'a', text: 'تنفيذ عملية السحب داخل قسم حرج محمي بقفل أو معاملة ذرّية' },
      { id: 'b', text: 'زيادة سرعة المعالج' },
      { id: 'c', text: 'إعادة تشغيل الخادم' },
      { id: 'd', text: 'تحويل الحساب إلى ملف نصي' },
    ],
    correct_answer: 'a',
    explanation: 'حماية تحديث الرصيد بقفل أو معاملة ذرّية يضمن عدم تداخل السحبين وعدم فقدان تحديث.',
  },

  // --- Processes & Threads (10) ---
  {
    program: 'os_intro', difficulty: 'easy', type: 'mcq',
    question_text: 'ما الفرق بين البرنامج والعملية (Process)؟',
    options: [
      { id: 'a', text: 'البرنامج ملف سلبي، والعملية برنامج قيد التنفيذ له حالة وموارد' },
      { id: 'b', text: 'العملية ملف تخزين والبرنامج ذاكرة' },
      { id: 'c', text: 'لا فرق بينهما' },
      { id: 'd', text: 'البرنامج يعمل فقط على Linux' },
    ],
    correct_answer: 'a',
    explanation: 'البرنامج مجموعة تعليمات مخزنة، أما العملية فهي تنفيذ فعلي لهذه التعليمات مع حالة وموارد مخصصة.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'ما اسم الكتلة التي يحتفظ بها نظام التشغيل لكل عملية وتضم معرّفها وحالتها وسجل المعالج ومعلومات الذاكرة؟',
    options: [
      { id: 'a', text: 'كتلة التحكم بالعملية (PCB)' },
      { id: 'b', text: 'جدول الملفات' },
      { id: 'c', text: 'سجل الأوامر' },
      { id: 'd', text: 'ذاكرة التخزين المؤقت' },
    ],
    correct_answer: 'a',
    explanation: 'PCB (Process Control Block) هي بنية بيانات النظام التي تحفظ حالة العملية ومعلوماتها اللازمة للجدولة.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'multi',
    question_text: 'اختر الحالات الأساسية التي تمر بها العملية في دورة حياتها:',
    options: [
      { id: 'a', text: 'جديدة (New)' },
      { id: 'b', text: 'جاهزة (Ready)' },
      { id: 'c', text: 'قيد التنفيذ (Running)' },
      { id: 'd', text: 'بانتظار (Waiting)' },
      { id: 'e', text: 'منتهية (Terminated)' },
    ],
    correct_answer: ['a', 'b', 'c', 'd', 'e'],
    explanation: 'تمر العملية عادةً بالحالات: جديدة، جاهزة، قيد التنفيذ، بانتظار، ثم منتهية.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'truefalse',
    question_text: 'الخيوط (Threads) داخل العملية نفسها تشترك في مساحة الذاكرة والملفات المفتوحة.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'تتشارك خيوط العملية مساحة العنوان والموارد، بينما يملك كل خيط مكدسه وسجلاته الخاصة.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'ما المقصود بتبديل السياق (Context Switch)؟',
    options: [
      { id: 'a', text: 'حفظ حالة عملية وإعادة تحميل حالة عملية أخرى ليتمكن المعالج من الانتقال بينهما' },
      { id: 'b', text: 'تغيير لغة نظام التشغيل' },
      { id: 'c', text: 'نقل ملف بين مجلدين' },
      { id: 'd', text: 'إعادة تشغيل الجهاز' },
    ],
    correct_answer: 'a',
    explanation: 'تبديل السياق يحفظ حالة العملية الحالية في PCB ويستعيد حالة العملية التالية قبل تشغيلها.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'أي خوارزمية جدولة تسمح للعملية الجارية بأن تُوقف قسرياً بعد انتهاء شريحة زمنية محددة؟',
    options: [
      { id: 'a', text: 'Round Robin' },
      { id: 'b', text: 'FCFS' },
      { id: 'c', text: 'SJF غير الاستباقية' },
      { id: 'd', text: 'لا شيء مما سبق' },
    ],
    correct_answer: 'a',
    explanation: 'Round Robin جدولة استباقية تمنح كل عملية شريحة زمنية (Time Quantum) ثم تنتقل إلى غيرها.',
  },
  {
    program: 'os_intro', difficulty: 'easy', type: 'short',
    question_text: 'ما اختصار كتلة التحكم بالعملية بالإنجليزية؟',
    options: null,
    correct_answer: ['pcb'],
    explanation: 'PCB هو اختصار Process Control Block.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'scenario',
    question_text: 'عملية تنفّذ قراءة من القرص الصلب، فما الحالة التي تنتقل إليها أثناء انتظار انتهاء عملية الإدخال/الإخراج؟',
    options: [
      { id: 'a', text: 'Running' },
      { id: 'b', text: 'Ready' },
      { id: 'c', text: 'Waiting / Blocked' },
      { id: 'd', text: 'Terminated' },
    ],
    correct_answer: 'c',
    explanation: 'عند انتظار حدث خارجي مثل انتهاء الإدخال/الإخراج تنتقل العملية إلى حالة الانتظار (Waiting/Blocked).',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'multi',
    question_text: 'اختر المكونات التي تتشاركها الخيوط داخل العملية الواحدة:',
    options: [
      { id: 'a', text: 'مساحة العنوان والذاكرة' },
      { id: 'b', text: 'الملفات المفتوحة' },
      { id: 'c', text: 'موارد العملية وسياقها العام' },
      { id: 'd', text: 'المكدس الخاص بكل خيط' },
    ],
    correct_answer: ['a', 'b', 'c'],
    explanation: 'تتشارك الخيوط الذاكرة والملفات والموارد، لكن لكل خيط مكدسه وسجلاته الخاصة.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'لماذا يُعد إنشاء خيط (Thread) عادةً أسرع من إنشاء عملية (Process) جديدة؟',
    options: [
      { id: 'a', text: 'لأن الخيوط تتشارك مساحة الذاكرة والموارد ولا تحتاج إلى فضاء عنوان مستقل' },
      { id: 'b', text: 'لأن الخيوط لا تستخدم المعالج' },
      { id: 'c', text: 'لأن الخيوط تُحفظ على القرص' },
      { id: 'd', text: 'لأن العملية لا تحتوي على تعليمات' },
    ],
    correct_answer: 'a',
    explanation: 'إنشاء خيط داخل عملية قائمة أرخص من إنشاء عملية كاملة بفضاء عنوان وموارد مستقلة.',
  },

  // --- Scheduling, Deadlock & Memory Basics (5) ---
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'ما تأثير ظاهرة الرتل (Convoy Effect) في جدولة FCFS؟',
    options: [
      { id: 'a', text: 'انتظار العمليات القصيرة خلف عملية طويلة واحدة' },
      { id: 'b', text: 'زيادة عدد المعالجات' },
      { id: 'c', text: 'تقليل زمن الوصول دائماً' },
      { id: 'd', text: 'منع الجمود' },
    ],
    correct_answer: 'a',
    explanation: 'في FCFS تنتظر العمليات القصيرة خلف عملية طويلة، فتزداد مدة الانتظار المتوسطة.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'truefalse',
    question_text: 'يمكن أن يحدث الجمود (Deadlock) إذا انتظرت كل عملية مورداً ممسكاً به عملية أخرى في دورة مغلقة.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'الانتظار الدائري أحد شروط الجمود الأربعة، حيث تنتظر كل عملية مورداً لدى الأخرى.',
  },
  {
    program: 'os_intro', difficulty: 'hard', type: 'multi',
    question_text: 'اختر الشروط الأربعة اللازمة لحدوث الجمود (Deadlock):',
    options: [
      { id: 'a', text: 'الاستبعاد المتبادل (Mutual Exclusion)' },
      { id: 'b', text: 'الإمساك والانتظار (Hold and Wait)' },
      { id: 'c', text: 'عدم الاستحواذ المسبق (No Preemption)' },
      { id: 'd', text: 'الانتظار الدائري (Circular Wait)' },
      { id: 'e', text: 'المشاركة الكاملة للموارد' },
    ],
    correct_answer: ['a', 'b', 'c', 'd'],
    explanation: 'شروط الجمود الأربعة هي: الاستبعاد المتبادل، الإمساك والانتظار، عدم الاستحواذ المسبق، والانتظار الدائري.',
  },
  {
    program: 'os_intro', difficulty: 'medium', type: 'mcq',
    question_text: 'ما المقصود بالمجاعة (Starvation) في الجدولة؟',
    options: [
      { id: 'a', text: 'تأجيل عملية لفترة غير محددة لأن عمليات ذات أولوية أعلى تسبقها باستمرار' },
      { id: 'b', text: 'انتهاء الذاكرة' },
      { id: 'c', text: 'توقف القرص الصلب' },
      { id: 'd', text: 'حذف العملية من الذاكرة' },
    ],
    correct_answer: 'a',
    explanation: 'المجاعة تعني حرمان عملية من المعالج أو المورد لفترة غير محددة بسبب استمرار أولوية غيرها.',
  },
  {
    program: 'os_intro', difficulty: 'hard', type: 'mcq',
    question_text: 'ما الفرق بين السيمافور (Semaphore) والقفل (Mutex)؟',
    options: [
      { id: 'a', text: 'السيمافور قد يسمح لعدد محدد من العمليات بالدخول، بينما Mutex يسمح لعملية واحدة ويرتبط بالملكية' },
      { id: 'b', text: 'لا فرق بينهما' },
      { id: 'c', text: 'Mutex يعمل فقط في أنظمة Linux' },
      { id: 'd', text: 'السيمافور لا يُستخدم في التزامن' },
    ],
    correct_answer: 'a',
    explanation: 'السيمافور العدّاد يمكن أن يسمح بعدد محدد من الداخلين، أما Mutex فقفل مملوك لعملية واحدة في كل مرة.',
  },

  // ════════════════════════════════════════════════════════
  // UNIT 2: file_system — 30 additional questions
  // ════════════════════════════════════════════════════════

  // --- Paths, attributes & file systems (10) ---
  {
    program: 'file_system', difficulty: 'easy', type: 'mcq',
    question_text: 'ما المقصود بالمسار المطلق (Absolute Path)؟',
    options: [
      { id: 'a', text: 'مسار يبدأ من جذر نظام الملفات ويحدد الموقع الكامل للملف' },
      { id: 'b', text: 'مسار يبدأ من المجلد الحالي فقط' },
      { id: 'c', text: 'اسم الملف دون امتداد' },
      { id: 'd', text: 'مسار مؤقت في الذاكرة' },
    ],
    correct_answer: 'a',
    explanation: 'المسار المطلق يبدأ من جذر نظام الملفات (/ في Linux أو حرف القرص في Windows) ويحدد الموقع الكامل.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'truefalse',
    question_text: 'يستخدم نظام FAT جدول تخصيص ملفات (File Allocation Table) لتتبع كتل الملفات.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'FAT يحتفظ بجدول مركزي يربط كتل كل ملف على القرص.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'أي نظام ملفات هو الافتراضي في إصدارات Windows الحديثة ويدعم التسجيل والصلاحيات المتقدمة؟',
    options: [
      { id: 'a', text: 'NTFS' },
      { id: 'b', text: 'FAT16' },
      { id: 'c', text: 'ext2' },
      { id: 'd', text: 'ISO9660' },
    ],
    correct_answer: 'a',
    explanation: 'NTFS هو نظام الملفات الافتراضي في Windows الحديث ويدعم Journaling والصلاحيات والتشفير.',
  },
  {
    program: 'file_system', difficulty: 'easy', type: 'mcq',
    question_text: 'ما نظام الملفات الافتراضي الشائع في توزيعات Linux الحديثة؟',
    options: [
      { id: 'a', text: 'ext4' },
      { id: 'b', text: 'NTFS' },
      { id: 'c', text: 'FAT32' },
      { id: 'd', text: 'HFS+' },
    ],
    correct_answer: 'a',
    explanation: 'ext4 هو امتداد لسلسلة ext ويُستخدم افتراضياً في كثير من توزيعات Linux.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما النظام المصمم أساساً لأقراص الفلاش والبطاقات الذكية مع دعم ملفات أكبر من 4 جيجابايت؟',
    options: [
      { id: 'a', text: 'exFAT' },
      { id: 'b', text: 'FAT16' },
      { id: 'c', text: 'NTFS' },
      { id: 'd', text: 'ext3' },
    ],
    correct_answer: 'a',
    explanation: 'exFAT يعالج حد الحجم في FAT32 ويدعم وسائط الفلاش والملفات الكبيرة عبر أنظمة متعددة.',
  },
  {
    program: 'file_system', difficulty: 'easy', type: 'multi',
    question_text: 'اختر السمات التي قد يحتفظ بها نظام الملفات لكل ملف:',
    options: [
      { id: 'a', text: 'الاسم' },
      { id: 'b', text: 'الحجم' },
      { id: 'c', text: 'الصلاحيات' },
      { id: 'd', text: 'تاريخ آخر تعديل' },
      { id: 'e', text: 'سرعة المعالج' },
    ],
    correct_answer: ['a', 'b', 'c', 'd'],
    explanation: 'نظام الملفات يحفظ الاسم والحجم والصلاحيات والتواريخ وغيرها من البيانات الوصفية، لا سرعة المعالج.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما الفرق بين المسار المطلق والمسار النسبي؟',
    options: [
      { id: 'a', text: 'المطلق يبدأ من الجذر، والنسبي يبدأ من المجلد الحالي' },
      { id: 'b', text: 'المطلق أقصر دائماً' },
      { id: 'c', text: 'النسبي لا يعمل في Windows' },
      { id: 'd', text: 'لا فرق بينهما' },
    ],
    correct_answer: 'a',
    explanation: 'المسار النسبي يُفسَّر انطلاقاً من المجلد الحالي، بينما المطلق يحدد المسار من جذر نظام الملفات.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'truefalse',
    question_text: 'امتداد الملف (مثل .exe أو .jpg) يضمن دائماً أن محتوى الملف من النوع المطابق.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'false',
    explanation: 'يمكن تغيير الامتداد دون تغيير المحتوى؛ التحقق الحقيقي يعتمد على ترويسة الملف أو توقيعه.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما المقصود بوصف الملف (File Descriptor) في أنظمة Unix/Linux؟',
    options: [
      { id: 'a', text: 'رقم صحيح يشير إلى مدخل في جدول الملفات المفتوحة للعملية' },
      { id: 'b', text: 'اسم الملف الكامل' },
      { id: 'c', text: 'امتداد الملف' },
      { id: 'd', text: 'حجم القرص' },
    ],
    correct_answer: 'a',
    explanation: 'وصف الملف عدد صحيح يُستخدم كمرجع لمدخل الملف في جدول الملفات المفتوحة لدى العملية.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'أين يحتفظ نظام التشغيل بمعلومات الملفات المفتوحة وحالة كل عملية؟',
    options: [
      { id: 'a', text: 'في جدول الملفات المفتوحة (Open File Table)' },
      { id: 'b', text: 'في المعالج فقط' },
      { id: 'c', text: 'في ملف التمهيد' },
      { id: 'd', text: 'في ذاكرة الشاشة' },
    ],
    correct_answer: 'a',
    explanation: 'جدول الملفات المفتوحة يحتفظ بمؤشرات الموضع والوضع والحالة للملفات المفتوحة.',
  },

  // --- File access, allocation & links (10) ---
  {
    program: 'file_system', difficulty: 'easy', type: 'mcq',
    question_text: 'أي نمط وصول يسمح بقراءة الملف من بدايته إلى نهايته بالترتيب؟',
    options: [
      { id: 'a', text: 'الوصول المتسلسل (Sequential Access)' },
      { id: 'b', text: 'الوصول العشوائي (Random Access)' },
      { id: 'c', text: 'الوصول المتوازي' },
      { id: 'd', text: 'الوصول المباشر' },
    ],
    correct_answer: 'a',
    explanation: 'الوصول المتسلسل يقرأ السجلات أو البايتات بالترتيب من البداية إلى النهاية.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'order',
    question_text: 'رتّب الخطوات النموذجية لاستخدام ملف في برنامج:',
    options: [
      { id: '1', text: 'فتح الملف (open)' },
      { id: '2', text: 'التحقق من نجاح الفتح' },
      { id: '3', text: 'قراءة أو كتابة البيانات (read/write)' },
      { id: '4', text: 'إغلاق الملف (close)' },
    ],
    correct_answer: ['1', '2', '3', '4'],
    explanation: 'يفتح البرنامج الملف، يتحقق من نجاح العملية، يقرأ أو يكتب، ثم يغلق الملف لتحرير الموارد.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'أي طريقة لتتبع المساحات الحرة تستخدم بتاً لكل كتلة لبيان ما إذا كانت مستخدمة أو حرة؟',
    options: [
      { id: 'a', text: 'خريطة البتات (Bitmap)' },
      { id: 'b', text: 'جدول inode' },
      { id: 'c', text: 'سجل التمهيد' },
      { id: 'd', text: 'المكدس' },
    ],
    correct_answer: 'a',
    explanation: 'Bitmap يستخدم بتاً واحداً لكل كتلة، فيسهل معرفة الكتل الحرة والمستخدمة.',
  },
  {
    program: 'file_system', difficulty: 'hard', type: 'mcq',
    question_text: 'ما الفرق الجوهري بين FAT وinode في تتبع الملفات؟',
    options: [
      { id: 'a', text: 'FAT يخزن سلسلة الكتل في جدول مركزي، بينما inode يخزن بيانات وصفية وروابط الكتل لكل ملف' },
      { id: 'b', text: 'FAT لا يدعم المجلدات' },
      { id: 'c', text: 'inode يعمل فقط على أقراص SSD' },
      { id: 'd', text: 'لا فرق بينهما' },
    ],
    correct_answer: 'a',
    explanation: 'FAT يعتمد جدولاً مركزياً لسلاسل الكتل، أما inode فيحفظ وصف الملف ومواقع كتلته لكل ملف على حدة.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما الفرق بين الرابط الصلب (Hard Link) والرابط الرمزي (Symbolic Link)؟',
    options: [
      { id: 'a', text: 'الرابط الصلب يشير مباشرة إلى inode الملف، والرمزي ملف مستقل يحتوي مسار الهدف' },
      { id: 'b', text: 'الرابط الرمزي أسرع دائماً' },
      { id: 'c', text: 'الرابط الصلب يعمل فقط بين أنظمة مختلفة' },
      { id: 'd', text: 'لا فرق بينهما' },
    ],
    correct_answer: 'a',
    explanation: 'Hard Link اسم إضافي لنفس inode، أما Symlink فملف خاص يشير إلى مسار هدفه.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'truefalse',
    question_text: 'حذف رابط صلب (Hard Link) لملف لا يحذف بيانات الملف طالما بقي رابط آخر يشير إليه.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'بيانات الملف تبقى حتى ينخفض عدد الروابط الصلبة إلى صفر، فيحرر نظام الملفات كتلته.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'في صلاحيات Unix، ماذا يعني rwx للمالك؟',
    options: [
      { id: 'a', text: 'قراءة وكتابة وتنفيذ' },
      { id: 'b', text: 'إعادة تسمية وحذف ونسخ' },
      { id: 'c', text: 'قراءة فقط' },
      { id: 'd', text: 'صلاحية إدارية كاملة على النظام' },
    ],
    correct_answer: 'a',
    explanation: 'r تعني قراءة، w كتابة، x تنفيذ؛ وتمنح للمالك الصلاحيات الثلاث معاً.',
  },
  {
    program: 'file_system', difficulty: 'easy', type: 'short',
    question_text: 'ما اسم الأمر في Linux المستخدم لتغيير صلاحيات الملف؟',
    options: null,
    correct_answer: ['chmod'],
    explanation: 'الأمر chmod (Change Mode) يغيّر صلاحيات القراءة والكتابة والتنفيذ للملف.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'scenario',
    question_text: 'مستخدم يملك ملفاً ويستطيع قراءته لكنه لا يستطيع تعديله. ما الاحتمال الأرجح؟',
    options: [
      { id: 'a', text: 'صلاحية الكتابة (w) غير ممنوحة للمستخدم' },
      { id: 'b', text: 'القرص ممتلئ دائماً' },
      { id: 'c', text: 'الملف مشفر' },
      { id: 'd', text: 'نظام الملفات غير موجود' },
    ],
    correct_answer: 'a',
    explanation: 'نجاح القراءة وفشل التعديل يشير إلى وجود صلاحية r دون w للمستخدم.',
  },

  // --- Storage, fragmentation & protection (10) ---
  {
    program: 'file_system', difficulty: 'medium', type: 'multi',
    question_text: 'اختر الأسباب التي تؤدي إلى تجزئة (Fragmentation) الملفات:',
    options: [
      { id: 'a', text: 'إنشاء وحذف ملفات بأحجام متفاوتة' },
      { id: 'b', text: 'تخصيص كتل غير متجاورة للملف' },
      { id: 'c', text: 'امتلاء القرص ثم تحرير مساحات متفرقة' },
      { id: 'd', text: 'إعادة تشغيل الجهاز' },
    ],
    correct_answer: ['a', 'b', 'c'],
    explanation: 'التجزئة تنتج عن تخصيص كتل متفرقة وحركة إنشاء/حذف الملفات، لا عن إعادة التشغيل.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما ميزة RAID 1؟',
    options: [
      { id: 'a', text: 'النسخ المتطابق (Mirroring) وتوفير نسخة احتياطية فورية عند تعطل قرص' },
      { id: 'b', text: 'مضاعفة السرعة فقط' },
      { id: 'c', text: 'دمج كل الأقراص في قرص واحد بلا تكرار' },
      { id: 'd', text: 'ضغط البيانات تلقائياً' },
    ],
    correct_answer: 'a',
    explanation: 'RAID 1 يكرر البيانات على قرصين متطابقين، فيمكن الاستمرار عند تعطل أحدهما.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'truefalse',
    question_text: 'يوفر RAID 0 حماية من تعطل أحد الأقراص.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'false',
    explanation: 'RAID 0 يوزع البيانات (Striping) دون تكرار، وتعطل أي قرص يفقد البيانات.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما الفرق بين النسخ الاحتياطي (Backup) والأرشفة (Archive)؟',
    options: [
      { id: 'a', text: 'النسخ الاحتياطي للاستعادة السريعة، والأرشفة للاحتفاظ طويل الأمد' },
      { id: 'b', text: 'لا فرق بينهما' },
      { id: 'c', text: 'الأرشفة تحذف الملفات' },
      { id: 'd', text: 'النسخ الاحتياطي يعمل فقط على SSD' },
    ],
    correct_answer: 'a',
    explanation: 'النسخ الاحتياطي يهدف لاستعادة البيانات عند الفقدان، أما الأرشفة فتحفظ نسخاً تاريخية طويلة الأمد.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'أي جدول تقسيم يدعم أقراصاً أكبر من 2 تيرابايت وعدداً كبيراً من الأقسام؟',
    options: [
      { id: 'a', text: 'GPT' },
      { id: 'b', text: 'MBR' },
      { id: 'c', text: 'FAT16' },
      { id: 'd', text: 'ISO9660' },
    ],
    correct_answer: 'a',
    explanation: 'GPT يدعم أحجام أقراص وأعداد أقسام أكبر من MBR، ويُستخدم مع أنظمة UEFI الحديثة.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما الفرق بين القطاع (Sector) والكتلة/العنقود (Block/Cluster)؟',
    options: [
      { id: 'a', text: 'القطاع أصغر وحدة فيزيائية على القرص، والكتلة وحدة تخصيص منطقية أكبر' },
      { id: 'b', text: 'الكتلة أصغر دائماً' },
      { id: 'c', text: 'لا فرق بينهما' },
      { id: 'd', text: 'القطاع خاص بـ SSD فقط' },
    ],
    correct_answer: 'a',
    explanation: 'القطاع وحدة القراءة/الكتابة الفيزيائية، والكتلة مجموعة قطاعات يخصصها نظام الملفات للملف.',
  },
  {
    program: 'file_system', difficulty: 'easy', type: 'truefalse',
    question_text: 'عملية التهيئة/الفورمات (Format) تنشئ بنية نظام الملفات اللازمة لتخزين الملفات.',
    options: [
      { id: 'true', text: 'صحيح' },
      { id: 'false', text: 'خطأ' },
    ],
    correct_answer: 'true',
    explanation: 'الفورمات تهيئ الوسيط وتنشئ الجداول والبنى التي يحتاجها نظام الملفات.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ماذا يقصد بالقطاعات التالفة (Bad Sectors)؟',
    options: [
      { id: 'a', text: 'قطاعات لا يمكن قراءتها أو الكتابة عليها بشكل موثوق' },
      { id: 'b', text: 'ملفات مخفية' },
      { id: 'c', text: 'مجلدات النظام' },
      { id: 'd', text: 'مساحات حرة دائمة' },
    ],
    correct_answer: 'a',
    explanation: 'القطاعات التالفة مناطق على الوسيط فقدت موثوقيتها، فيتجنبها نظام الملفات أو يعزل استخدامها.',
  },
  {
    program: 'file_system', difficulty: 'hard', type: 'mcq',
    question_text: 'ما وظيفة المساحة الاحتياطية الإضافية (Over-Provisioning) في أقراص SSD؟',
    options: [
      { id: 'a', text: 'توفير كتل إضافية لعمليات إدارة التآكل والاستبدال عند تلف الخلايا' },
      { id: 'b', text: 'زيادة سعة المستخدم النهائي' },
      { id: 'c', text: 'تقليل سرعة القراءة' },
      { id: 'd', text: 'منع تشغيل TRIM' },
    ],
    correct_answer: 'a',
    explanation: 'المساحة الاحتياطية تساعد وحدة التحكم في SSD على توزيع الكتابة واستبدال الخلايا التالفة.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما الأمر/الأداة الشائعة للتحقق من سلامة نظام الملفات وإصلاحه في Linux؟',
    options: [
      { id: 'a', text: 'fsck' },
      { id: 'b', text: 'chmod' },
      { id: 'c', text: 'top' },
      { id: 'd', text: 'grep' },
    ],
    correct_answer: 'a',
    explanation: 'fsck (File System Check) يفحص نظام الملفات ويصلح المشكلات البنيوية.',
  },
  {
    program: 'file_system', difficulty: 'medium', type: 'mcq',
    question_text: 'ما المقصود بتوصيل نظام ملفات (Mounting) في Linux؟',
    options: [
      { id: 'a', text: 'ربط نظام ملفات موجود على قسم أو جهاز بمجلد في شجرة النظام ليصبح متاحاً' },
      { id: 'b', text: 'تنسيق القرص بالكامل وحذف بياناته' },
      { id: 'c', text: 'ضغط جميع الملفات تلقائياً' },
      { id: 'd', text: 'تحويل نظام الملفات إلى FAT32' },
    ],
    correct_answer: 'a',
    explanation: 'التوصيل (Mount) يربط نظام ملفات بجهاز/قسم مع نقطة في شجرة المجلدات للوصول إلى محتواه.',
  },
];

module.exports = { osExtraQuestions };
