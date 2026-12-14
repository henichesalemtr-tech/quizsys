-- QuizSys: full Operating Systems & File Systems question bank (100 active questions)
-- 50 os_intro + 50 file_system, including Race Conditions / synchronization questions.
-- Idempotent: each row is inserted only when its question_text/program does not already exist.

-- Apply locally: sqlite3 database/quiz.db < worker/seed_os_100.sql
-- Apply to D1:   cmd /c npx wrangler d1 execute quizsys-db --remote --yes --file=worker/seed_os_100.sql

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'mcq', 'ما هو التعريف الأدق لنظام التشغيل (Operating System)؟', '[{"id":"a","text":"برنامج نظام يدير عتاد الحاسوب وموارده ويوفر واجهة بين المستخدم والعتاد"},{"id":"b","text":"مكون مادي مسؤول عن معالجة البيانات الحسابية فقط"},{"id":"c","text":"تطبيق مكتبي يُستخدم لكتابة المستندات والجداول"},{"id":"d","text":"متصفح إنترنت مدمج داخل اللوحة الأم"}]', '"a"', 'نظام التشغيل هو برمجية النظام الأساسية التي تدير موارد الحاسوب (المعالج، الذاكرة، التخزين، الإدخال/الإخراج) وتعمل كوسيط بين المستخدم والعتاد.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما هو التعريف الأدق لنظام التشغيل (Operating System)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'truefalse', 'يُعدّ نظام Linux من أنظمة التشغيل مفتوحة المصدر (Open Source) التي تتيح الاطلاع على شيفرتها المصدرية وتعديلها.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'نواة Linux وتوزيعاتها مبنية على فلسفة البرمجيات الحرة ومفتوحة المصدر وفق رخصة GPL.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='يُعدّ نظام Linux من أنظمة التشغيل مفتوحة المصدر (Open Source) التي تتيح الاطلاع على شيفرتها المصدرية وتعديلها.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'mcq', 'أي من أنظمة التشغيل التالية طوّرته شركة Apple ويعمل حصرياً بشكل رسمي على أجهزة Mac؟', '[{"id":"a","text":"Windows"},{"id":"b","text":"Ubuntu"},{"id":"c","text":"macOS"},{"id":"d","text":"MS-DOS"}]', '"c"', 'macOS هو نظام التشغيل الخاص بأجهزة حواسيب Mac من شركة Apple.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='أي من أنظمة التشغيل التالية طوّرته شركة Apple ويعمل حصرياً بشكل رسمي على أجهزة Mac؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'truefalse', 'في أنظمة المعالجة الدفعية (Batch Systems) القديمة، كان المستخدم يتفاعل مباشرة مع البرنامج أثناء تنفيذه لحظة بلحظة.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"false"', 'في أنظمة المعالجة الدفعية تُجمع المهام المتشابهة في دفعات وتُنفذ دون تفاعل مباشر من المستخدم أثناء التشغيل.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='في أنظمة المعالجة الدفعية (Batch Systems) القديمة، كان المستخدم يتفاعل مباشرة مع البرنامج أثناء تنفيذه لحظة بلحظة.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'mcq', 'ما الميزة الأساسية لنظام التشغيل Windows التي جعلته الأكثر انتشاراً على الحواسيب الشخصية؟', '[{"id":"a","text":"توافقه الواسع مع البرامج والألعاب وتعريفات الأجهزة وسهولة واجهته الرسومية"},{"id":"b","text":"كونه مفتوح المصدر ومجانياً بالكامل"},{"id":"c","text":"عدم احتوائه على واجهة رسومية إطلاقاً"},{"id":"d","text":"عمله فقط على الخوادم العملاقة دون الحواسيب المنزلية"}]', '"a"', 'يتميز Windows بدعم واسع جداً للبرمجيات التجارية والألعاب والعتاد المتنوع مع واجهة رسومية مألوفة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما الميزة الأساسية لنظام التشغيل Windows التي جعلته الأكثر انتشاراً على الحواسيب الشخصية؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'short', 'ما الاختصار الإنجليزي لنظام التشغيل بالزمن الحقيقي (Real-Time Operating System)؟', NULL, '["rtos"]', 'RTOS هو اختصار Real-Time Operating System.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما الاختصار الإنجليزي لنظام التشغيل بالزمن الحقيقي (Real-Time Operating System)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'في أي جيل من أجيال أنظمة التشغيل ظهرت أنظمة المشاركة الزمنية (Time-Sharing) لتقاسم وقت المعالج بين عدة مستخدمين؟', '[{"id":"a","text":"الجيل الأول (قبل أنظمة التشغيل، الصمامات المفرغة)"},{"id":"b","text":"الجيل الثاني (الأنظمة الدفعية البسيطة)"},{"id":"c","text":"الجيل الثالث (الدوائر المتكاملة وتعدد البرمجة والمشاركة الزمنية)"},{"id":"d","text":"الجيل الخامس (الهواتف الذكية فقط)"}]', '"c"', 'ظهر تعدد البرمجة والمشاركة الزمنية في الجيل الثالث (ستينيات القرن العشرين) مع الدوائر المتكاملة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='في أي جيل من أجيال أنظمة التشغيل ظهرت أنظمة المشاركة الزمنية (Time-Sharing) لتقاسم وقت المعالج بين عدة مستخدمين؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'multi', 'اختر جميع الوظائف الأساسية التي يقوم بها نظام التشغيل:', '[{"id":"a","text":"إدارة العمليات والمعالج (Process & CPU Management)"},{"id":"b","text":"إدارة الذاكرة الرئيسية (Memory Management)"},{"id":"c","text":"إدارة الملفات وأجهزة التخزين (File & Storage Management)"},{"id":"d","text":"تصميم الدوائر الإلكترونية داخل المعالج فيزيائياً"},{"id":"e","text":"إدارة أجهزة الإدخال والإخراج (I/O Management)"}]', '["a","b","c","e"]', 'نظام التشغيل يدير المعالج والذاكرة والملفات وأجهزة الإدخال/الإخراج، ولا يصمم العتاد فيزيائياً.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='اختر جميع الوظائف الأساسية التي يقوم بها نظام التشغيل:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'أي نوع من أنظمة التشغيل يضمن استجابة حتمية ضمن مهلة زمنية صارمة جداً (مثل أنظمة التحكم في الطائرات أو الأجهزة الطبية)؟', '[{"id":"a","text":"نظام المعالجة الدفعية (Batch OS)"},{"id":"b","text":"نظام التشغيل بالزمن الحقيقي (Real-Time OS)"},{"id":"c","text":"نظام التشغيل المكتبي أحادي المستخدم"},{"id":"d","text":"نظام المحاكاة الافتراضية فقط"}]', '"b"', 'أنظمة الزمن الحقيقي (RTOS) تلتزم بمهل زمنية دقيقة وحتمية (Hard/Soft Real-Time).', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='أي نوع من أنظمة التشغيل يضمن استجابة حتمية ضمن مهلة زمنية صارمة جداً (مثل أنظمة التحكم في الطائرات أو الأجهزة الطبية)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'match', 'طابق كل نظام تشغيل بالسمة أو العائلة الصحيحة التي ينتمي إليها:', '{"items":[{"id":"1","text":"Windows"},{"id":"2","text":"Linux"},{"id":"3","text":"macOS"},{"id":"4","text":"FreeRTOS"}],"matches":[{"id":"a","text":"مبني على نواة Unix/Darwin ومخصص لأجهزة Apple"},{"id":"b","text":"نظام تشغيل بالزمن الحقيقي للأنظمة المدمجة"},{"id":"c","text":"نظام تجاري مغلق المصدر من Microsoft"},{"id":"d","text":"نواة مفتوحة المصدر شبيهة بـ Unix وتنتشر في الخوادم"}]}', '{"1":"c","2":"d","3":"a","4":"b"}', 'Windows من Microsoft ومغلق المصدر، Linux مفتوح المصدر، macOS مبني على Darwin/Unix من Apple، وFreeRTOS للأنظمة المدمجة بالزمن الحقيقي.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='طابق كل نظام تشغيل بالسمة أو العائلة الصحيحة التي ينتمي إليها:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'ما السلبية الأبرز لنظام التشغيل Windows مقارنةً بـ Linux في بيئات العمل الحساسة أو الخوادم؟', '[{"id":"a","text":"عدم دعمه للواجهات الرسومية"},{"id":"b","text":"استهلاكه الأعلى للموارد وتكلفة التراخيص وكونه هدفاً أكبر للبرمجيات الخبيثة"},{"id":"c","text":"عدم قدرته على تشغيل المتصفحات"},{"id":"d","text":"عدم وجود نظام ملفات خاص به"}]', '"b"', 'من سلبيات Windows مقارنة بـ Linux تكلفة التراخيص، استهلاك الموارد الأعلى نسبياً، وانتشار الفيروسات المستهدفة له.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما السلبية الأبرز لنظام التشغيل Windows مقارنةً بـ Linux في بيئات العمل الحساسة أو الخوادم؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'في معماريات أنظمة التشغيل، ما الفرق الرئيسي بين النواة الأحادية (Monolithic Kernel) والنواة المصغرة (Microkernel)؟', '[{"id":"a","text":"النواة الأحادية تضع معظم خدمات النظام داخل فضاء النواة، بينما المصغرة تبقي الحد الأدنى في النواة وتنقل البقية لفضاء المستخدم"},{"id":"b","text":"النواة المصغرة لا تدعم إدارة الذاكرة إطلاقاً"},{"id":"c","text":"النواة الأحادية تعمل فقط على الهواتف الذكية"},{"id":"d","text":"لا يوجد فرق بينهما سوى اسم الشركة المصنعة"}]', '"a"', 'في Monolithic Kernel تعمل الخدمات الأساسية (كأنظمة الملفات والتعريفات) في Kernel Space لسرعة الأداء، بينما في Microkernel تُعزل الخدمات في User Space لزيادة الاستقرار والأمان.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='في معماريات أنظمة التشغيل، ما الفرق الرئيسي بين النواة الأحادية (Monolithic Kernel) والنواة المصغرة (Microkernel)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'truefalse', 'يُصنف نظام macOS (بنواة XNU) ونظام Windows NT ضمن أنظمة التشغيل ذات النواة الهجينة (Hybrid Kernel).', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'يجمع كل من XNU (macOS) وWindows NT بين خصائص النواة الأحادية والنواة المصغرة فيما يُعرف بالنواة الهجينة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='يُصنف نظام macOS (بنواة XNU) ونظام Windows NT ضمن أنظمة التشغيل ذات النواة الهجينة (Hybrid Kernel).');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'order', 'رتّب المراحل التاريخية لتطور أنظمة التشغيل من الأقدم إلى الأحدث:', '[{"id":"1","text":"الحواسيب بدون نظام تشغيل (البرمجة المباشرة بالصمامات المفرغة)"},{"id":"2","text":"أنظمة المشاركة الزمنية وتعدد البرمجة (Time-Sharing & Multiprogramming)"},{"id":"3","text":"أنظمة المعالجة الدفعية (Batch Processing Systems)"},{"id":"4","text":"أنظمة الحواسيب الشخصية والهواتف الذكية والحوسبة السحابية"}]', '["1","3","2","4"]', 'بدأ الحاسوب دون نظام تشغيل، ثم ظهرت المعالجة الدفعية، تلاها تعدد البرمجة والمشاركة الزمنية، ثم الحواسيب الشخصية والأنظمة الحديثة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='رتّب المراحل التاريخية لتطور أنظمة التشغيل من الأقدم إلى الأحدث:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'scenario', 'تحتاج شركة إلى خوادم ويب عالية الاستقرار، مجانية الترخيص، وتُدار غالباً عبر سطر الأوامر عن بُعد مع إمكانية تخصيص النواة. ما النظام الأنسب؟', '[{"id":"a","text":"توزيعة Linux مثل Ubuntu Server أو Debian"},{"id":"b","text":"MS-DOS"},{"id":"c","text":"Windows 98"},{"id":"d","text":"نظام مدمج لآلة غسيل"}]', '"a"', 'توزيعات Linux الخادمية توفر استقراراً عالياً، مجانية مفتوحة المصدر، وإدارة قوية عبر سطر الأوامر.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='تحتاج شركة إلى خوادم ويب عالية الاستقرار، مجانية الترخيص، وتُدار غالباً عبر سطر الأوامر عن بُعد مع إمكانية تخصيص النواة. ما النظام الأنسب؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'من سلبيات نظام macOS مقارنةً بـ Windows وLinux:', '[{"id":"a","text":"ضعف الأمان مقارنة ببقية الأنظمة"},{"id":"b","text":"ارتباطه الحصري بأجهزة Apple المرتفعة التكلفة ومحدودية دعم الألعاب"},{"id":"c","text":"عدم احتوائه على طرفية (Terminal)"},{"id":"d","text":"عدم دعمه للغة العربية"}]', '"b"', 'أبرز سلبيات macOS هي ارتفاع تكلفة أجهزة Apple المحدودة للتخصيص العتادي وقلة الألعاب المتوافقة مقارنة بـ Windows.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='من سلبيات نظام macOS مقارنةً بـ Windows وLinux:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'hard', 'mcq', 'ما الميزة الجوهرية في المعمارية الطبقية (Layered Architecture) لأنظمة التشغيل؟', '[{"id":"a","text":"كل طبقة تستدعي خدمات الطبقة التي أسفلها فقط، مما يسهل التصحيح والتعديل والعزل"},{"id":"b","text":"تسمح لأي برنامج بالكتابة مباشرة على العتاد دون المرور بالنواة"},{"id":"c","text":"تلغي الحاجة إلى استدعاءات النظام (System Calls)"},{"id":"d","text":"تدمج جميع المهام في دالة واحدة لتقليل عدد الملفات"}]', '"a"', 'في المعمارية الطبقية تُنظم الوظائف في طبقات متدرجة حيث تعتمد كل طبقة على الطبقة الأدنى منها فقط، ما يسهل الصيانة والتجريد.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما الميزة الجوهرية في المعمارية الطبقية (Layered Architecture) لأنظمة التشغيل؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'hard', 'multi', 'عند مقارنة أنظمة Windows وLinux وmacOS من حيث البنية والملفات، أي العبارات التالية صحيحة؟', '[{"id":"a","text":"يستخدم Windows أحرف الأقراص (مثل C:\\ و D:\\) كجذور مستقلة"},{"id":"b","text":"يعتمد Linux وmacOS على شجرة ملفات موحدة تبدأ بالجذر (/) "},{"id":"c","text":"النظام الافتراضي الحديث في macOS هو APFS وفي Windows هو NTFS"},{"id":"d","text":"أسماء الملفات في Windows حساسة لحالة الأحرف (Case-Sensitive) افتراضياً مثل Linux"}]', '["a","b","c"]', 'Windows يستخدم أحرف الأقراص وNTFS وغير حساس لحالة الأحرف افتراضياً، بينما Linux وmacOS يعتمدان شجرة موحدة تبدأ بـ /، ويستخدم macOS نظام APFS.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='عند مقارنة أنظمة Windows وLinux وmacOS من حيث البنية والملفات، أي العبارات التالية صحيحة؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'hard', 'mcq', 'ما دور استدعاءات النظام (System Calls) في معمارية نظام التشغيل؟', '[{"id":"a","text":"نقطة العبور الآمنة التي تطلب عبرها برامج فضاء المستخدم خدمات من النواة (Kernel)"},{"id":"b","text":"أداة لتسريع سرعة دوران القرص الصلب فيزيائياً"},{"id":"c","text":"واجهة لتصميم الصفحات على الويب فقط"},{"id":"d","text":"بروتوكول لإرسال رسائل البريد الإلكتروني"}]', '"a"', 'تنتقل العملية من وضع المستخدم (User Mode) إلى وضع النواة (Kernel Mode) عبر System Calls لطلب خدمات مثل فتح ملف أو إنشاء عملية.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما دور استدعاءات النظام (System Calls) في معمارية نظام التشغيل؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'hard', 'scenario', 'في نظام يعتمد النواة المصغرة (Microkernel)، تعطل برنامج تعريف الطابعة (Printer Driver) الموجود في فضاء المستخدم. ما النتيجة المتوقعة؟', '[{"id":"a","text":"ينهار نظام التشغيل بالكامل فوراً بشاشة زرقاء"},{"id":"b","text":"يتعطل تعريف الطابعة فقط دون انهيار النواة، ويمكن إعادة تشغيل الخدمة"},{"id":"c","text":"تتلف جميع الملفات على القرص الصلب"},{"id":"d","text":"يتوقف المعالج عن تنفيذ أي تعليمة نهائياً"}]', '"b"', 'ميزة النواة المصغرة هي عزل التعريفات والخدمات في فضاء المستخدم، بحيث لا يؤدي تعطل أحدها إلى انهيار النواة كاملة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='في نظام يعتمد النواة المصغرة (Microkernel)، تعطل برنامج تعريف الطابعة (Printer Driver) الموجود في فضاء المستخدم. ما النتيجة المتوقعة؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'mcq', 'ما وظيفة المترجم (Compiler) في مراحل ترجمة البرنامج؟', '[{"id":"a","text":"تحويل الشيفرة المصدرية المكتوبة بلغة عالية المستوى إلى شيفرة آلة أو لغة تجميع"},{"id":"b","text":"تجزئة القرص الصلب إلى أقسام"},{"id":"c","text":"تنظيف الذاكرة المخبئية بعد إغلاق الحاسوب"},{"id":"d","text":"تشغيل الألعاب بدون معالج"}]', '"a"', 'المترجم (Compiler) يترجم البرنامج المكتوب بلغة عالية المستوى (مثل C أو C++) إلى شيفرة منخفضة المستوى.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما وظيفة المترجم (Compiler) في مراحل ترجمة البرنامج؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'truefalse', 'تحتوي أقراص HDD الميكانيكية على أطباق مغناطيسية دوّارة ورأس قراءة وكتابة متحرك، بينما تعتمد أقراص SSD على شرائح ذاكرة وميضية (NAND Flash) بدون أجزاء متحركة.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'هذا هو الفرق البنيوي الأساسي بين HDD الميكانيكي وSSD الإلكتروني.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='تحتوي أقراص HDD الميكانيكية على أطباق مغناطيسية دوّارة ورأس قراءة وكتابة متحرك، بينما تعتمد أقراص SSD على شرائح ذاكرة وميضية (NAND Flash) بدون أجزاء متحركة.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'mcq', 'ما هي المهمة الرئيسية لنظام الملفات (File System) في نظام التشغيل؟', '[{"id":"a","text":"تنظيم كيفية تخزين الملفات والمجلدات والوصول إليها وإدارة مساحاتها على وسائط التخزين"},{"id":"b","text":"تبريد المعالج أثناء الضغط العالي"},{"id":"c","text":"تحويل الشاشة من دقة عالية إلى منخفضة"},{"id":"d","text":"زيادة تردد ذاكرة الوصول العشوائي RAM"}]', '"a"', 'نظام الملفات يحدد بنية تخزين البيانات والبيانات الوصفية (Metadata) وآليات استرجاعها على القرص.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما هي المهمة الرئيسية لنظام الملفات (File System) في نظام التشغيل؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'mcq', 'أي من الأنظمة التالية يُعدّ نظام الملفات الافتراضي الحديث في نظام Windows؟', '[{"id":"a","text":"ext4"},{"id":"b","text":"NTFS"},{"id":"c","text":"APFS"},{"id":"d","text":"HFS+"}]', '"b"', 'NTFS (New Technology File System) هو نظام الملفات الافتراضي والأساسي في أنظمة Windows الحديثة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='أي من الأنظمة التالية يُعدّ نظام الملفات الافتراضي الحديث في نظام Windows؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'truefalse', 'أقراص SSD أسرع بكثير من أقراص HDD وأكثر مقاومة للصدمات لعدم وجود أجزاء ميكانيكية متحركة بداخلها.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'انعدام الأجزاء الميكانيكية في SSD يلغي زمن البحث الميكانيكي ويجعلها أسرع وأكثر تحملاً للاهتزازات.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='أقراص SSD أسرع بكثير من أقراص HDD وأكثر مقاومة للصدمات لعدم وجود أجزاء ميكانيكية متحركة بداخلها.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'short', 'ما اسم الأمر/التقنية التي يرسلها نظام التشغيل لقرص SSD لإبلاغه بأن الكتل المحذوفة لم تعد مستخدمة ويمكن مسحها مسبقاً؟', NULL, '["trim"]', 'تقنية TRIM تتيح لنظام التشغيل إعلام SSD بالكتل غير المستخدمة للحفاظ على سرعة الكتابة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما اسم الأمر/التقنية التي يرسلها نظام التشغيل لقرص SSD لإبلاغه بأن الكتل المحذوفة لم تعد مستخدمة ويمكن مسحها مسبقاً؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'order', 'رتّب مراحل ترجمة البرنامج وتنفيذه (مثال لغة C) بالترتيب الزمني الصحيح:', '[{"id":"1","text":"المعالج المسبق (Preprocessor) لمعالجة التوجيهات مثل #include"},{"id":"2","text":"الرابط (Linker) لدمج ملفات الكائنات والمكتبات في ملف تنفيذي"},{"id":"3","text":"المترجم والمجمّع (Compiler & Assembler) لإنتاج ملف الكائن (Object File)"},{"id":"4","text":"المحمّل (Loader) لتحميل الملف التنفيذي في الذاكرة وبدء التنفيذ"}]', '["1","3","2","4"]', 'يمر البرنامج بالمعالج المسبق، ثم الترجمة والتجميع إلى Object File، ثم الرابط (Linker) لإنتاج التنفيذي، وأخيراً المحمّل (Loader) إلى الذاكرة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='رتّب مراحل ترجمة البرنامج وتنفيذه (مثال لغة C) بالترتيب الزمني الصحيح:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما الوظيفة الأساسية للرابط (Linker) في سلسلة ترجمة البرنامج؟', '[{"id":"a","text":"ربط ملفات الكائنات (Object Files) والمكتبات الخارجية معاً لإنتاج ملف تنفيذي واحد"},{"id":"b","text":"فحص أخطاء التهجئة في تعليقات المبرمج"},{"id":"c","text":"تخزين الكود المصدري على السحابة"},{"id":"d","text":"تقسيم القرص الصلب إلى قطاعات"}]', '"a"', 'الرابط يجمع ملفات الكائنات ويحل مراجع الدوال والمكتبات لتوليد ملف تنفيذي قابل للتشغيل.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما الوظيفة الأساسية للرابط (Linker) في سلسلة ترجمة البرنامج؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'في بنية نظام الملفات في أنظمة Unix/Linux (مثل ext4)، ما هو الـ inode؟', '[{"id":"a","text":"بنية بيانات تخزن معلومات الملف الوصفية (الحجم، الصلاحيات، التواريخ، ومؤشرات كتل البيانات) دون اسم الملف"},{"id":"b","text":"برنامج لضغط الصور فقط"},{"id":"c","text":"كابل توصيل القرص الصلب باللوحة الأم"},{"id":"d","text":"نوع من أنواع ذاكرة الكاش داخل المعالج"}]', '"a"', 'يحتوي الـ inode على جميع البيانات الوصفية للملف ومواقع كتله على القرص، بينما يُربط الاسم بالـ inode داخل المجلد.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='في بنية نظام الملفات في أنظمة Unix/Linux (مثل ext4)، ما هو الـ inode؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'match', 'طابق كل نظام ملفات بالبيئة أو الميزة المناسبة له:', '{"items":[{"id":"1","text":"FAT32"},{"id":"2","text":"NTFS"},{"id":"3","text":"ext4"},{"id":"4","text":"APFS"}],"matches":[{"id":"a","text":"نظام الملفات الافتراضي في توزيعات Linux الحديثة"},{"id":"b","text":"نظام قديم متوافق مع أغلب الأجهزة لكنه لا يدعم ملفات أكبر من 4 جيجابايت"},{"id":"c","text":"نظام ملفات Apple الحديث المحسّن لأقراص SSD"},{"id":"d","text":"نظام ملفات Windows يدعم الصلاحيات والتشفير وJournaling"}]}', '{"1":"b","2":"d","3":"a","4":"c"}', 'FAT32 بحد أقصى 4GB للملف، NTFS لنظام Windows، ext4 لنظام Linux، وAPFS لنظام macOS.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='طابق كل نظام ملفات بالبيئة أو الميزة المناسبة له:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'لماذا يُنصح بإجراء إلغاء التجزئة (Defragmentation) لأقراص HDD ولا يُنصح بتكراره على أقراص SSD؟', '[{"id":"a","text":"لأن HDD يتأثر بحركة الرأس الميكانيكي بين الأجزاء المتفرقة، أما SSD فزمن الوصول فيه متساوٍ وكثرة الكتابة تقلل عمر خلاياه"},{"id":"b","text":"لأن SSD لا يستطيع تخزين أكثر من ملف واحد"},{"id":"c","text":"لأن إلغاء التجزئة يمسح نظام التشغيل من SSD"},{"id":"d","text":"لأن HDD لا يدعم أي نظام ملفات"}]', '"a"', 'في HDD تجميع أجزاء الملف يقلل حركة الرأس الميكانيكي، أما في SSD فالوصول عشوائي سريع وإعادة كتابة الكتل تستهلك دورات الكتابة المحدودة للخلايا.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='لماذا يُنصح بإجراء إلغاء التجزئة (Defragmentation) لأقراص HDD ولا يُنصح بتكراره على أقراص SSD؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما هي تقنية توزيع التآكل (Wear Leveling) في إدارة أقراص SSD؟', '[{"id":"a","text":"توزيع عمليات الكتابة والمسح بالتساوي على جميع خلايا الذاكرة الوميضية لإطالة عمر القرص"},{"id":"b","text":"زيادة سرعة دوران القرص عند امتلائه"},{"id":"c","text":"تخزين نفس الملف مرتين على القرص الميكانيكي"},{"id":"d","text":"تعطيل الذاكرة المخبئية تماماً"}]', '"a"', 'تملك خلايا NAND Flash عدداً محدوداً من دورات الكتابة/المسح، فتقوم Wear Leveling بتوزيع الكتابة بالتساوي حتى لا تتلف خلايا معينة قبل غيرها.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما هي تقنية توزيع التآكل (Wear Leveling) في إدارة أقراص SSD؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'multi', 'اختر جميع آليات تخصيص المساحة للملفات (File Allocation Methods) المستخدمة في أنظمة الملفات:', '[{"id":"a","text":"التخصيص المتجاور (Contiguous Allocation)"},{"id":"b","text":"التخصيص المتسلسل/المرتبط (Linked Allocation)"},{"id":"c","text":"التخصيص المفهرس (Indexed Allocation)"},{"id":"d","text":"التخصيص اللوني (Color Allocation)"}]', '["a","b","c"]', 'الطرق الثلاث الكلاسيكية لتخصيص كتل الملفات هي: المتجاور، المتسلسل (المرتبط)، والمفهرس.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='اختر جميع آليات تخصيص المساحة للملفات (File Allocation Methods) المستخدمة في أنظمة الملفات:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'truefalse', 'تساعد ميزة التسجيل المتسلسل (Journaling) في أنظمة الملفات مثل NTFS وext4 على استعادة سلامة بنية الملفات بسرعة بعد انقطاع التيار الكهربائي المفاجئ.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'يسجل الـ Journal التغييرات البنيوية المزمعة قبل تنفيذها الفعلي، مما يمنع تلف بنية نظام الملفات عند الانقطاع المفاجئ.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='تساعد ميزة التسجيل المتسلسل (Journaling) في أنظمة الملفات مثل NTFS وext4 على استعادة سلامة بنية الملفات بسرعة بعد انقطاع التيار الكهربائي المفاجئ.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما الفرق الأساسي بين المترجم (Compiler) والمفسّر (Interpreter)؟', '[{"id":"a","text":"المترجم يترجم البرنامج كاملاً قبل التنفيذ، بينما المفسّر يترجم وينفذ سطراً بسطر أثناء التشغيل"},{"id":"b","text":"المفسّر لا يعمل إلا على أنظمة Windows"},{"id":"c","text":"المترجم أبطأ دائماً أثناء التنفيذ من المفسّر"},{"id":"d","text":"لا يوجد أي فرق بينهما"}]', '"a"', 'ينتج Compiler ملفاً تنفيذياً مستقلاً قبل التشغيل، بينما ينفذ Interpreter التعليمات مباشرة سطراً بسطر.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما الفرق الأساسي بين المترجم (Compiler) والمفسّر (Interpreter)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'scenario', 'يريد مستخدم نسخ ملف فيديو بحجم 6 جيجابايت إلى وحدة تخزين USB، فتظهر رسالة خطأ بأن الملف كبير جداً رغم وجود مساحة فارغة كافية (20 جيجابايت). ما السبب الأرجح؟', '[{"id":"a","text":"وحدة USB مهيأة بنظام الملفات FAT32 الذي لا يدعم ملفاً واحداً يتجاوز 4 جيجابايت"},{"id":"b","text":"وحدة USB من نوع SSD لا تقبل ملفات الفيديو"},{"id":"c","text":"نظام التشغيل لا يدعم الملفات الأكبر من 1 جيجابايت"},{"id":"d","text":"نقص في مساحة ذاكرة الوصول العشوائي RAM"}]', '"a"', 'الحد الأقصى لحجم الملف الواحد في FAT32 هو 4GB تقريباً؛ والحل هو التهيئة بـ exFAT أو NTFS.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='يريد مستخدم نسخ ملف فيديو بحجم 6 جيجابايت إلى وحدة تخزين USB، فتظهر رسالة خطأ بأن الملف كبير جداً رغم وجود مساحة فارغة كافية (20 جيجابايت). ما السبب الأرجح؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'hard', 'mcq', 'في نظام التخصيص المتجاور (Contiguous Allocation) للملفات، ما هي المشكلة الرئيسية التي يسببها مع كثرة إنشاء وحذف الملفات؟', '[{"id":"a","text":"التجزؤ الخارجي (External Fragmentation) وصعوبة توسيع حجم الملفات لاحقاً"},{"id":"b","text":"بطء القراءة التسلسلية مقارنة بالتخصيص المتسلسل"},{"id":"c","text":"استحالة معرفة موقع أول كتلة للملف"},{"id":"d","text":"عدم إمكانية قراءة الملف من بدايته"}]', '"a"', 'رغم سرعة الوصول في التخصيص المتجاور، إلا أنه يعاني من التجزؤ الخارجي وصعوبة إيجاد مساحات متجاورة عند نمو الملفات.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='في نظام التخصيص المتجاور (Contiguous Allocation) للملفات، ما هي المشكلة الرئيسية التي يسببها مع كثرة إنشاء وحذف الملفات؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'hard', 'mcq', 'في إدارة أقراص HDD، أي خوارزمية لجدولة القرص تتحرك فيها ذراع القراءة ذهاباً وإياباً من طرف القرص إلى الطرف الآخر (مثل المصعد) لخدمة الطلبات في طريقها؟', '[{"id":"a","text":"خوارزمية SCAN (خوارزمية المصعد)"},{"id":"b","text":"خوارزمية FCFS (من يأتي أولاً يُخدم أولاً)"},{"id":"c","text":"خوارزمية Round Robin للعمليات"},{"id":"d","text":"خوارزمية FIFO للذاكرة الافتراضية"}]', '"a"', 'تُعرف SCAN بخوارزمية المصعد لأنها تمسح المسارات في اتجاه واحد حتى النهاية ثم تعكس الاتجاه.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='في إدارة أقراص HDD، أي خوارزمية لجدولة القرص تتحرك فيها ذراع القراءة ذهاباً وإياباً من طرف القرص إلى الطرف الآخر (مثل المصعد) لخدمة الطلبات في طريقها؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'hard', 'multi', 'اختر العبارات الصحيحة حول زمن الوصول والربط في أقراص HDD مقارنةً بـ SSD:', '[{"id":"a","text":"يتكون زمن الوصول في HDD من زمن البحث (Seek Time) + تأخير الدوران (Rotational Latency) + زمن النقل"},{"id":"b","text":"لا يوجد زمن بحث ميكانيكي أو تأخير دوران في أقراص SSD"},{"id":"c","text":"واجهة NVMe عبر PCIe تتيح لأقراص SSD سرعات أعلى بكثير من واجهة SATA التقليدية"},{"id":"d","text":"تعمل أقراص HDD بسرعة دوران 7200 RPM دون أي حاجة لرأس قراءة"}]', '["a","b","c"]', 'أقراص HDD تحتاج رأس قراءة وزمن بحث وتأخير دوران، بينما SSD عبر NVMe/PCIe تتجنب القيود الميكانيكية واختناق SATA.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='اختر العبارات الصحيحة حول زمن الوصول والربط في أقراص HDD مقارنةً بـ SSD:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'hard', 'scenario', 'أثناء تنفيذ برنامج في نظام التشغيل، تم استدعاء المحمّل (Loader) بعد انتهاء الرابط (Linker). ما الذي يفعله المحمّل تحديداً قبل تسليم التحكم للمعالج؟', '[{"id":"a","text":"ينشئ مساحة العناوين للعملية، ينسخ مقاطع الشيفرة والبيانات إلى الذاكرة الرئيسية، ويربط المكتبات الديناميكية ثم يقفز لنقطة البداية"},{"id":"b","text":"يعيد كتابة الشيفرة المصدرية بلغة C++"},{"id":"c","text":"يقوم بإلغاء تجزئة القرص الصلب تلقائياً"},{"id":"d","text":"يحذف الملف التنفيذي من القرص فور تشغيله"}]', '"a"', 'يقوم Loader بقراءة ترويسة الملف التنفيذي، حجز الذاكرة، تحميل المقاطع، تهيئة المكدس والمكتبات الديناميكية، ثم بدء التنفيذ.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='أثناء تنفيذ برنامج في نظام التشغيل، تم استدعاء المحمّل (Loader) بعد انتهاء الرابط (Linker). ما الذي يفعله المحمّل تحديداً قبل تسليم التحكم للمعالج؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'mcq', 'ما المقصود بحالة التسابق (Race Condition) في أنظمة التشغيل؟', '[{"id":"a","text":"نتيجة تنفيذ العمليات تعتمد على ترتيب أو توقيت وصولها إلى مورد مشترك"},{"id":"b","text":"تسابق المعالج مع الذاكرة لتنفيذ التعليمات"},{"id":"c","text":"فشل القرص الصلب في قراءة الملفات"},{"id":"d","text":"تقسيم البرنامج إلى عدة ملفات"}]', '"a"', 'تحدث حالة التسابق عندما تصل عمليات متزامنة إلى بيانات مشتركة دون تزامن، فيتغير الناتج حسب ترتيب التنفيذ.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما المقصود بحالة التسابق (Race Condition) في أنظمة التشغيل؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'truefalse', 'قد تحدث حالة التسابق (Race Condition) حتى لو كان كل برنامج بمفرده يعمل بشكل صحيح.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'المشكلة تنشأ من التداخل والتوقيت عند الوصول إلى مورد مشترك، وليس بالضرورة من خطأ في منطق كل برنامج.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='قد تحدث حالة التسابق (Race Condition) حتى لو كان كل برنامج بمفرده يعمل بشكل صحيح.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'mcq', 'ما اسم الجزء من البرنامج الذي يصل إلى الموارد المشتركة ويجب ألا يُنفّذ من أكثر من عملية في الوقت نفسه؟', '[{"id":"a","text":"القسم الحرج (Critical Section)"},{"id":"b","text":"القسم الثابت (Static Section)"},{"id":"c","text":"سجل الحالة (Status Register)"},{"id":"d","text":"المكدس (Stack)"}]', '"a"', 'القسم الحرج هو التعليمات التي تتعامل مع الموارد المشتركة ويجب حمايتها بالتزامن.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما اسم الجزء من البرنامج الذي يصل إلى الموارد المشتركة ويجب ألا يُنفّذ من أكثر من عملية في الوقت نفسه؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'ما الشرط الأساسي الذي يمنع حدوث حالة تسابق داخل القسم الحرج؟', '[{"id":"a","text":"الاستبعاد المتبادل (Mutual Exclusion)"},{"id":"b","text":"تعدد المعالجات"},{"id":"c","text":"زيادة أولوية العملية"},{"id":"d","text":"حذف المتغيرات المشتركة"}]', '"a"', 'الاستبعاد المتبادل يضمن ألا تدخل أكثر من عملية إلى القسم الحرج في الوقت نفسه.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما الشرط الأساسي الذي يمنع حدوث حالة تسابق داخل القسم الحرج؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'multi', 'اختر الشروط الثلاثة التي يجب توافرها في أي حل صحيح لمشكلة القسم الحرج:', '[{"id":"a","text":"الاستبعاد المتبادل (Mutual Exclusion)"},{"id":"b","text":"التقدم (Progress)"},{"id":"c","text":"الانتظار المحدود (Bounded Waiting)"},{"id":"d","text":"السماح لجميع العمليات بالدخول معاً"},{"id":"e","text":"منع العمليات من الانتظار نهائياً"}]', '["a","b","c"]', 'الحل الصحيح يحقق الاستبعاد المتبادل، ويسمح بتقدم العمليات، ويضمن انتظاراً محدوداً دون مجاعة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='اختر الشروط الثلاثة التي يجب توافرها في أي حل صحيح لمشكلة القسم الحرج:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'scenario', 'عمليتان تنفّذان counter++ على عدّاد قيمته 5 دون تزامن. ما النتيجة التي تدل على حدوث حالة تسابق؟', '[{"id":"a","text":"7 دائماً"},{"id":"b","text":"5 دائماً"},{"id":"c","text":"6 رغم تنفيذ الزيادتين"},{"id":"d","text":"10"}]', '"c"', 'إذا قرأت العمليتان القيمة 5 قبل أن تكتب إحداهما نتيجتها، فستكتبان 6 وتُفقد إحدى الزيادتين.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='عمليتان تنفّذان counter++ على عدّاد قيمته 5 دون تزامن. ما النتيجة التي تدل على حدوث حالة تسابق؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'ماذا يعني أن تكون العملية ذرّية (Atomic)؟', '[{"id":"a","text":"تُنفّذ كوحدة غير قابلة للتجزئة ولا تتداخل معها عملية أخرى"},{"id":"b","text":"تعمل على أكثر من معالج في الوقت نفسه"},{"id":"c","text":"تحجز ذاكرة أكبر من غيرها"},{"id":"d","text":"لا تحتاج إلى جدولة"}]', '"a"', 'العملية الذرّية تُنجز كخطوة واحدة غير قابلة للمقاطعة، فلا يمكن لعملية أخرى رؤية حالة وسيطة لها.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ماذا يعني أن تكون العملية ذرّية (Atomic)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'truefalse', 'القفل (Mutex) يضمن أن عملية واحدة فقط يمكنها دخول القسم الحرج في الوقت نفسه.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'Mutex قفل ثنائي (مملوك) يسمح لخيط أو عملية واحدة فقط بحيازته ودخول القسم الحرج.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='القفل (Mutex) يضمن أن عملية واحدة فقط يمكنها دخول القسم الحرج في الوقت نفسه.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'ما الفرق الرئيسي بين حالة التسابق (Race Condition) والجمود (Deadlock)؟', '[{"id":"a","text":"التسابق ينتج عن وصول غير منظم لموارد مشتركة، بينما الجمود انتظار دوري لا ينتهي للموارد"},{"id":"b","text":"لا فرق بينهما"},{"id":"c","text":"الجمود يحدث فقط في أقراص SSD"},{"id":"d","text":"التسابق يحدث فقط عند تعدد المستخدمين"}]', '"a"', 'التسابق مشكلة توقيت على بيانات مشتركة، أما الجمود فحالة توقف دائم بسبب انتظار دائري للموارد.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما الفرق الرئيسي بين حالة التسابق (Race Condition) والجمود (Deadlock)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'short', 'ما اسم آلية التزامن التي تعتمد على متغير صحيح وتوفر عمليتي wait و signal؟', NULL, '["semaphore","سيمافور"]', 'السيمافور (Semaphore) متغير تزامن يدعم wait (P) و signal (V) للتحكم في الوصول إلى الموارد.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما اسم آلية التزامن التي تعتمد على متغير صحيح وتوفر عمليتي wait و signal؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'order', 'رتّب الخطوات الصحيحة لحماية قسم حرج باستخدام Mutex:', '[{"id":"1","text":"طلب القفل (acquire / lock)"},{"id":"2","text":"تنفيذ التعليمات داخل القسم الحرج"},{"id":"3","text":"تحرير القفل (release / unlock)"},{"id":"4","text":"متابعة باقي البرنامج"}]', '["1","2","3","4"]', 'يجب حيازة القفل قبل الدخول، ثم تحريره بعد الانتهاء من القسم الحرج، ثم متابعة التنفيذ.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='رتّب الخطوات الصحيحة لحماية قسم حرج باستخدام Mutex:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'hard', 'mcq', 'أي مما يلي يُعد مثالاً على مورد مشترك قد يؤدي إلى حالة تسابق إذا لم يُزامن الوصول إليه؟', '[{"id":"a","text":"عدّاد الزوار في موقع ويب يزيده عدة خيوط"},{"id":"b","text":"سجل تعليمات المعالج الخاص بالعملية"},{"id":"c","text":"قيمة فورية داخل سجل المعالج"},{"id":"d","text":"عنوان الإرجاع في مكدس العملية"}]', '"a"', 'العدّاد المشترك بين الخيوط مورد مشترك؛ أما السجلات والمكدس الخاصان بالعملية فليست مشتركة بالضرورة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='أي مما يلي يُعد مثالاً على مورد مشترك قد يؤدي إلى حالة تسابق إذا لم يُزامن الوصول إليه؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'multi', 'اختر جميع الأمثلة التي قد تسبب حالة تسابق عند الوصول غير المتزامن إليها:', '[{"id":"a","text":"متغير عدّاد مشترك بين خيطين"},{"id":"b","text":"ملف يُكتب من عمليتين في الوقت نفسه"},{"id":"c","text":"رصيد حساب بنكي تُعدّله عمليتان"},{"id":"d","text":"متغير محلي داخل دالة خاصة بخيط واحد"}]', '["a","b","c"]', 'الموارد المشتركة بين أكثر من منفّذ هي مصدر التسابق، أما المتغير المحلي لخيط واحد فلا يُشارك.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='اختر جميع الأمثلة التي قد تسبب حالة تسابق عند الوصول غير المتزامن إليها:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'ما وظيفة متغير الشرط (Condition Variable) في التزامن؟', '[{"id":"a","text":"يسمح للخيط بالانتظار حتى يتحقق شرط معين ثم إشعاره"},{"id":"b","text":"يمنع إنشاء الخيوط"},{"id":"c","text":"يحدد أولوية العملية"},{"id":"d","text":"يخصص ذاكرة للمعالج"}]', '"a"', 'متغير الشرط يُستخدم مع قفل للانتظار حتى يصبح شرط ما صحيحاً ثم إيقاظ الخيوط المنتظرة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما وظيفة متغير الشرط (Condition Variable) في التزامن؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'hard', 'scenario', 'عمليتان تسحبان مبلغاً من رصيد حساب مشترك في الوقت نفسه دون قفل. ما الإجراء الأنسب لمنع حالة تسابق؟', '[{"id":"a","text":"تنفيذ عملية السحب داخل قسم حرج محمي بقفل أو معاملة ذرّية"},{"id":"b","text":"زيادة سرعة المعالج"},{"id":"c","text":"إعادة تشغيل الخادم"},{"id":"d","text":"تحويل الحساب إلى ملف نصي"}]', '"a"', 'حماية تحديث الرصيد بقفل أو معاملة ذرّية يضمن عدم تداخل السحبين وعدم فقدان تحديث.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='عمليتان تسحبان مبلغاً من رصيد حساب مشترك في الوقت نفسه دون قفل. ما الإجراء الأنسب لمنع حالة تسابق؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'mcq', 'ما الفرق بين البرنامج والعملية (Process)؟', '[{"id":"a","text":"البرنامج ملف سلبي، والعملية برنامج قيد التنفيذ له حالة وموارد"},{"id":"b","text":"العملية ملف تخزين والبرنامج ذاكرة"},{"id":"c","text":"لا فرق بينهما"},{"id":"d","text":"البرنامج يعمل فقط على Linux"}]', '"a"', 'البرنامج مجموعة تعليمات مخزنة، أما العملية فهي تنفيذ فعلي لهذه التعليمات مع حالة وموارد مخصصة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما الفرق بين البرنامج والعملية (Process)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'ما اسم الكتلة التي يحتفظ بها نظام التشغيل لكل عملية وتضم معرّفها وحالتها وسجل المعالج ومعلومات الذاكرة؟', '[{"id":"a","text":"كتلة التحكم بالعملية (PCB)"},{"id":"b","text":"جدول الملفات"},{"id":"c","text":"سجل الأوامر"},{"id":"d","text":"ذاكرة التخزين المؤقت"}]', '"a"', 'PCB (Process Control Block) هي بنية بيانات النظام التي تحفظ حالة العملية ومعلوماتها اللازمة للجدولة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما اسم الكتلة التي يحتفظ بها نظام التشغيل لكل عملية وتضم معرّفها وحالتها وسجل المعالج ومعلومات الذاكرة؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'multi', 'اختر الحالات الأساسية التي تمر بها العملية في دورة حياتها:', '[{"id":"a","text":"جديدة (New)"},{"id":"b","text":"جاهزة (Ready)"},{"id":"c","text":"قيد التنفيذ (Running)"},{"id":"d","text":"بانتظار (Waiting)"},{"id":"e","text":"منتهية (Terminated)"}]', '["a","b","c","d","e"]', 'تمر العملية عادةً بالحالات: جديدة، جاهزة، قيد التنفيذ، بانتظار، ثم منتهية.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='اختر الحالات الأساسية التي تمر بها العملية في دورة حياتها:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'truefalse', 'الخيوط (Threads) داخل العملية نفسها تشترك في مساحة الذاكرة والملفات المفتوحة.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'تتشارك خيوط العملية مساحة العنوان والموارد، بينما يملك كل خيط مكدسه وسجلاته الخاصة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='الخيوط (Threads) داخل العملية نفسها تشترك في مساحة الذاكرة والملفات المفتوحة.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'ما المقصود بتبديل السياق (Context Switch)؟', '[{"id":"a","text":"حفظ حالة عملية وإعادة تحميل حالة عملية أخرى ليتمكن المعالج من الانتقال بينهما"},{"id":"b","text":"تغيير لغة نظام التشغيل"},{"id":"c","text":"نقل ملف بين مجلدين"},{"id":"d","text":"إعادة تشغيل الجهاز"}]', '"a"', 'تبديل السياق يحفظ حالة العملية الحالية في PCB ويستعيد حالة العملية التالية قبل تشغيلها.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما المقصود بتبديل السياق (Context Switch)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'أي خوارزمية جدولة تسمح للعملية الجارية بأن تُوقف قسرياً بعد انتهاء شريحة زمنية محددة؟', '[{"id":"a","text":"Round Robin"},{"id":"b","text":"FCFS"},{"id":"c","text":"SJF غير الاستباقية"},{"id":"d","text":"لا شيء مما سبق"}]', '"a"', 'Round Robin جدولة استباقية تمنح كل عملية شريحة زمنية (Time Quantum) ثم تنتقل إلى غيرها.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='أي خوارزمية جدولة تسمح للعملية الجارية بأن تُوقف قسرياً بعد انتهاء شريحة زمنية محددة؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'easy', 'short', 'ما اختصار كتلة التحكم بالعملية بالإنجليزية؟', NULL, '["pcb"]', 'PCB هو اختصار Process Control Block.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما اختصار كتلة التحكم بالعملية بالإنجليزية؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'scenario', 'عملية تنفّذ قراءة من القرص الصلب، فما الحالة التي تنتقل إليها أثناء انتظار انتهاء عملية الإدخال/الإخراج؟', '[{"id":"a","text":"Running"},{"id":"b","text":"Ready"},{"id":"c","text":"Waiting / Blocked"},{"id":"d","text":"Terminated"}]', '"c"', 'عند انتظار حدث خارجي مثل انتهاء الإدخال/الإخراج تنتقل العملية إلى حالة الانتظار (Waiting/Blocked).', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='عملية تنفّذ قراءة من القرص الصلب، فما الحالة التي تنتقل إليها أثناء انتظار انتهاء عملية الإدخال/الإخراج؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'multi', 'اختر المكونات التي تتشاركها الخيوط داخل العملية الواحدة:', '[{"id":"a","text":"مساحة العنوان والذاكرة"},{"id":"b","text":"الملفات المفتوحة"},{"id":"c","text":"موارد العملية وسياقها العام"},{"id":"d","text":"المكدس الخاص بكل خيط"}]', '["a","b","c"]', 'تتشارك الخيوط الذاكرة والملفات والموارد، لكن لكل خيط مكدسه وسجلاته الخاصة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='اختر المكونات التي تتشاركها الخيوط داخل العملية الواحدة:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'لماذا يُعد إنشاء خيط (Thread) عادةً أسرع من إنشاء عملية (Process) جديدة؟', '[{"id":"a","text":"لأن الخيوط تتشارك مساحة الذاكرة والموارد ولا تحتاج إلى فضاء عنوان مستقل"},{"id":"b","text":"لأن الخيوط لا تستخدم المعالج"},{"id":"c","text":"لأن الخيوط تُحفظ على القرص"},{"id":"d","text":"لأن العملية لا تحتوي على تعليمات"}]', '"a"', 'إنشاء خيط داخل عملية قائمة أرخص من إنشاء عملية كاملة بفضاء عنوان وموارد مستقلة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='لماذا يُعد إنشاء خيط (Thread) عادةً أسرع من إنشاء عملية (Process) جديدة؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'ما تأثير ظاهرة الرتل (Convoy Effect) في جدولة FCFS؟', '[{"id":"a","text":"انتظار العمليات القصيرة خلف عملية طويلة واحدة"},{"id":"b","text":"زيادة عدد المعالجات"},{"id":"c","text":"تقليل زمن الوصول دائماً"},{"id":"d","text":"منع الجمود"}]', '"a"', 'في FCFS تنتظر العمليات القصيرة خلف عملية طويلة، فتزداد مدة الانتظار المتوسطة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما تأثير ظاهرة الرتل (Convoy Effect) في جدولة FCFS؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'truefalse', 'يمكن أن يحدث الجمود (Deadlock) إذا انتظرت كل عملية مورداً ممسكاً به عملية أخرى في دورة مغلقة.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'الانتظار الدائري أحد شروط الجمود الأربعة، حيث تنتظر كل عملية مورداً لدى الأخرى.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='يمكن أن يحدث الجمود (Deadlock) إذا انتظرت كل عملية مورداً ممسكاً به عملية أخرى في دورة مغلقة.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'hard', 'multi', 'اختر الشروط الأربعة اللازمة لحدوث الجمود (Deadlock):', '[{"id":"a","text":"الاستبعاد المتبادل (Mutual Exclusion)"},{"id":"b","text":"الإمساك والانتظار (Hold and Wait)"},{"id":"c","text":"عدم الاستحواذ المسبق (No Preemption)"},{"id":"d","text":"الانتظار الدائري (Circular Wait)"},{"id":"e","text":"المشاركة الكاملة للموارد"}]', '["a","b","c","d"]', 'شروط الجمود الأربعة هي: الاستبعاد المتبادل، الإمساك والانتظار، عدم الاستحواذ المسبق، والانتظار الدائري.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='اختر الشروط الأربعة اللازمة لحدوث الجمود (Deadlock):');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'medium', 'mcq', 'ما المقصود بالمجاعة (Starvation) في الجدولة؟', '[{"id":"a","text":"تأجيل عملية لفترة غير محددة لأن عمليات ذات أولوية أعلى تسبقها باستمرار"},{"id":"b","text":"انتهاء الذاكرة"},{"id":"c","text":"توقف القرص الصلب"},{"id":"d","text":"حذف العملية من الذاكرة"}]', '"a"', 'المجاعة تعني حرمان عملية من المعالج أو المورد لفترة غير محددة بسبب استمرار أولوية غيرها.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما المقصود بالمجاعة (Starvation) في الجدولة؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'os_intro', 'hard', 'mcq', 'ما الفرق بين السيمافور (Semaphore) والقفل (Mutex)؟', '[{"id":"a","text":"السيمافور قد يسمح لعدد محدد من العمليات بالدخول، بينما Mutex يسمح لعملية واحدة ويرتبط بالملكية"},{"id":"b","text":"لا فرق بينهما"},{"id":"c","text":"Mutex يعمل فقط في أنظمة Linux"},{"id":"d","text":"السيمافور لا يُستخدم في التزامن"}]', '"a"', 'السيمافور العدّاد يمكن أن يسمح بعدد محدد من الداخلين، أما Mutex فقفل مملوك لعملية واحدة في كل مرة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='os_intro' AND question_text='ما الفرق بين السيمافور (Semaphore) والقفل (Mutex)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'mcq', 'ما المقصود بالمسار المطلق (Absolute Path)؟', '[{"id":"a","text":"مسار يبدأ من جذر نظام الملفات ويحدد الموقع الكامل للملف"},{"id":"b","text":"مسار يبدأ من المجلد الحالي فقط"},{"id":"c","text":"اسم الملف دون امتداد"},{"id":"d","text":"مسار مؤقت في الذاكرة"}]', '"a"', 'المسار المطلق يبدأ من جذر نظام الملفات (/ في Linux أو حرف القرص في Windows) ويحدد الموقع الكامل.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما المقصود بالمسار المطلق (Absolute Path)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'truefalse', 'يستخدم نظام FAT جدول تخصيص ملفات (File Allocation Table) لتتبع كتل الملفات.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'FAT يحتفظ بجدول مركزي يربط كتل كل ملف على القرص.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='يستخدم نظام FAT جدول تخصيص ملفات (File Allocation Table) لتتبع كتل الملفات.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'أي نظام ملفات هو الافتراضي في إصدارات Windows الحديثة ويدعم التسجيل والصلاحيات المتقدمة؟', '[{"id":"a","text":"NTFS"},{"id":"b","text":"FAT16"},{"id":"c","text":"ext2"},{"id":"d","text":"ISO9660"}]', '"a"', 'NTFS هو نظام الملفات الافتراضي في Windows الحديث ويدعم Journaling والصلاحيات والتشفير.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='أي نظام ملفات هو الافتراضي في إصدارات Windows الحديثة ويدعم التسجيل والصلاحيات المتقدمة؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'mcq', 'ما نظام الملفات الافتراضي الشائع في توزيعات Linux الحديثة؟', '[{"id":"a","text":"ext4"},{"id":"b","text":"NTFS"},{"id":"c","text":"FAT32"},{"id":"d","text":"HFS+"}]', '"a"', 'ext4 هو امتداد لسلسلة ext ويُستخدم افتراضياً في كثير من توزيعات Linux.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما نظام الملفات الافتراضي الشائع في توزيعات Linux الحديثة؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما النظام المصمم أساساً لأقراص الفلاش والبطاقات الذكية مع دعم ملفات أكبر من 4 جيجابايت؟', '[{"id":"a","text":"exFAT"},{"id":"b","text":"FAT16"},{"id":"c","text":"NTFS"},{"id":"d","text":"ext3"}]', '"a"', 'exFAT يعالج حد الحجم في FAT32 ويدعم وسائط الفلاش والملفات الكبيرة عبر أنظمة متعددة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما النظام المصمم أساساً لأقراص الفلاش والبطاقات الذكية مع دعم ملفات أكبر من 4 جيجابايت؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'multi', 'اختر السمات التي قد يحتفظ بها نظام الملفات لكل ملف:', '[{"id":"a","text":"الاسم"},{"id":"b","text":"الحجم"},{"id":"c","text":"الصلاحيات"},{"id":"d","text":"تاريخ آخر تعديل"},{"id":"e","text":"سرعة المعالج"}]', '["a","b","c","d"]', 'نظام الملفات يحفظ الاسم والحجم والصلاحيات والتواريخ وغيرها من البيانات الوصفية، لا سرعة المعالج.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='اختر السمات التي قد يحتفظ بها نظام الملفات لكل ملف:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما الفرق بين المسار المطلق والمسار النسبي؟', '[{"id":"a","text":"المطلق يبدأ من الجذر، والنسبي يبدأ من المجلد الحالي"},{"id":"b","text":"المطلق أقصر دائماً"},{"id":"c","text":"النسبي لا يعمل في Windows"},{"id":"d","text":"لا فرق بينهما"}]', '"a"', 'المسار النسبي يُفسَّر انطلاقاً من المجلد الحالي، بينما المطلق يحدد المسار من جذر نظام الملفات.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما الفرق بين المسار المطلق والمسار النسبي؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'truefalse', 'امتداد الملف (مثل .exe أو .jpg) يضمن دائماً أن محتوى الملف من النوع المطابق.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"false"', 'يمكن تغيير الامتداد دون تغيير المحتوى؛ التحقق الحقيقي يعتمد على ترويسة الملف أو توقيعه.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='امتداد الملف (مثل .exe أو .jpg) يضمن دائماً أن محتوى الملف من النوع المطابق.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما المقصود بوصف الملف (File Descriptor) في أنظمة Unix/Linux؟', '[{"id":"a","text":"رقم صحيح يشير إلى مدخل في جدول الملفات المفتوحة للعملية"},{"id":"b","text":"اسم الملف الكامل"},{"id":"c","text":"امتداد الملف"},{"id":"d","text":"حجم القرص"}]', '"a"', 'وصف الملف عدد صحيح يُستخدم كمرجع لمدخل الملف في جدول الملفات المفتوحة لدى العملية.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما المقصود بوصف الملف (File Descriptor) في أنظمة Unix/Linux؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'أين يحتفظ نظام التشغيل بمعلومات الملفات المفتوحة وحالة كل عملية؟', '[{"id":"a","text":"في جدول الملفات المفتوحة (Open File Table)"},{"id":"b","text":"في المعالج فقط"},{"id":"c","text":"في ملف التمهيد"},{"id":"d","text":"في ذاكرة الشاشة"}]', '"a"', 'جدول الملفات المفتوحة يحتفظ بمؤشرات الموضع والوضع والحالة للملفات المفتوحة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='أين يحتفظ نظام التشغيل بمعلومات الملفات المفتوحة وحالة كل عملية؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'mcq', 'أي نمط وصول يسمح بقراءة الملف من بدايته إلى نهايته بالترتيب؟', '[{"id":"a","text":"الوصول المتسلسل (Sequential Access)"},{"id":"b","text":"الوصول العشوائي (Random Access)"},{"id":"c","text":"الوصول المتوازي"},{"id":"d","text":"الوصول المباشر"}]', '"a"', 'الوصول المتسلسل يقرأ السجلات أو البايتات بالترتيب من البداية إلى النهاية.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='أي نمط وصول يسمح بقراءة الملف من بدايته إلى نهايته بالترتيب؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'order', 'رتّب الخطوات النموذجية لاستخدام ملف في برنامج:', '[{"id":"1","text":"فتح الملف (open)"},{"id":"2","text":"التحقق من نجاح الفتح"},{"id":"3","text":"قراءة أو كتابة البيانات (read/write)"},{"id":"4","text":"إغلاق الملف (close)"}]', '["1","2","3","4"]', 'يفتح البرنامج الملف، يتحقق من نجاح العملية، يقرأ أو يكتب، ثم يغلق الملف لتحرير الموارد.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='رتّب الخطوات النموذجية لاستخدام ملف في برنامج:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'أي طريقة لتتبع المساحات الحرة تستخدم بتاً لكل كتلة لبيان ما إذا كانت مستخدمة أو حرة؟', '[{"id":"a","text":"خريطة البتات (Bitmap)"},{"id":"b","text":"جدول inode"},{"id":"c","text":"سجل التمهيد"},{"id":"d","text":"المكدس"}]', '"a"', 'Bitmap يستخدم بتاً واحداً لكل كتلة، فيسهل معرفة الكتل الحرة والمستخدمة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='أي طريقة لتتبع المساحات الحرة تستخدم بتاً لكل كتلة لبيان ما إذا كانت مستخدمة أو حرة؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'hard', 'mcq', 'ما الفرق الجوهري بين FAT وinode في تتبع الملفات؟', '[{"id":"a","text":"FAT يخزن سلسلة الكتل في جدول مركزي، بينما inode يخزن بيانات وصفية وروابط الكتل لكل ملف"},{"id":"b","text":"FAT لا يدعم المجلدات"},{"id":"c","text":"inode يعمل فقط على أقراص SSD"},{"id":"d","text":"لا فرق بينهما"}]', '"a"', 'FAT يعتمد جدولاً مركزياً لسلاسل الكتل، أما inode فيحفظ وصف الملف ومواقع كتلته لكل ملف على حدة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما الفرق الجوهري بين FAT وinode في تتبع الملفات؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما الفرق بين الرابط الصلب (Hard Link) والرابط الرمزي (Symbolic Link)؟', '[{"id":"a","text":"الرابط الصلب يشير مباشرة إلى inode الملف، والرمزي ملف مستقل يحتوي مسار الهدف"},{"id":"b","text":"الرابط الرمزي أسرع دائماً"},{"id":"c","text":"الرابط الصلب يعمل فقط بين أنظمة مختلفة"},{"id":"d","text":"لا فرق بينهما"}]', '"a"', 'Hard Link اسم إضافي لنفس inode، أما Symlink فملف خاص يشير إلى مسار هدفه.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما الفرق بين الرابط الصلب (Hard Link) والرابط الرمزي (Symbolic Link)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'truefalse', 'حذف رابط صلب (Hard Link) لملف لا يحذف بيانات الملف طالما بقي رابط آخر يشير إليه.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'بيانات الملف تبقى حتى ينخفض عدد الروابط الصلبة إلى صفر، فيحرر نظام الملفات كتلته.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='حذف رابط صلب (Hard Link) لملف لا يحذف بيانات الملف طالما بقي رابط آخر يشير إليه.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'في صلاحيات Unix، ماذا يعني rwx للمالك؟', '[{"id":"a","text":"قراءة وكتابة وتنفيذ"},{"id":"b","text":"إعادة تسمية وحذف ونسخ"},{"id":"c","text":"قراءة فقط"},{"id":"d","text":"صلاحية إدارية كاملة على النظام"}]', '"a"', 'r تعني قراءة، w كتابة، x تنفيذ؛ وتمنح للمالك الصلاحيات الثلاث معاً.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='في صلاحيات Unix، ماذا يعني rwx للمالك؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'short', 'ما اسم الأمر في Linux المستخدم لتغيير صلاحيات الملف؟', NULL, '["chmod"]', 'الأمر chmod (Change Mode) يغيّر صلاحيات القراءة والكتابة والتنفيذ للملف.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما اسم الأمر في Linux المستخدم لتغيير صلاحيات الملف؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'scenario', 'مستخدم يملك ملفاً ويستطيع قراءته لكنه لا يستطيع تعديله. ما الاحتمال الأرجح؟', '[{"id":"a","text":"صلاحية الكتابة (w) غير ممنوحة للمستخدم"},{"id":"b","text":"القرص ممتلئ دائماً"},{"id":"c","text":"الملف مشفر"},{"id":"d","text":"نظام الملفات غير موجود"}]', '"a"', 'نجاح القراءة وفشل التعديل يشير إلى وجود صلاحية r دون w للمستخدم.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='مستخدم يملك ملفاً ويستطيع قراءته لكنه لا يستطيع تعديله. ما الاحتمال الأرجح؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'multi', 'اختر الأسباب التي تؤدي إلى تجزئة (Fragmentation) الملفات:', '[{"id":"a","text":"إنشاء وحذف ملفات بأحجام متفاوتة"},{"id":"b","text":"تخصيص كتل غير متجاورة للملف"},{"id":"c","text":"امتلاء القرص ثم تحرير مساحات متفرقة"},{"id":"d","text":"إعادة تشغيل الجهاز"}]', '["a","b","c"]', 'التجزئة تنتج عن تخصيص كتل متفرقة وحركة إنشاء/حذف الملفات، لا عن إعادة التشغيل.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='اختر الأسباب التي تؤدي إلى تجزئة (Fragmentation) الملفات:');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما ميزة RAID 1؟', '[{"id":"a","text":"النسخ المتطابق (Mirroring) وتوفير نسخة احتياطية فورية عند تعطل قرص"},{"id":"b","text":"مضاعفة السرعة فقط"},{"id":"c","text":"دمج كل الأقراص في قرص واحد بلا تكرار"},{"id":"d","text":"ضغط البيانات تلقائياً"}]', '"a"', 'RAID 1 يكرر البيانات على قرصين متطابقين، فيمكن الاستمرار عند تعطل أحدهما.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما ميزة RAID 1؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'truefalse', 'يوفر RAID 0 حماية من تعطل أحد الأقراص.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"false"', 'RAID 0 يوزع البيانات (Striping) دون تكرار، وتعطل أي قرص يفقد البيانات.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='يوفر RAID 0 حماية من تعطل أحد الأقراص.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما الفرق بين النسخ الاحتياطي (Backup) والأرشفة (Archive)؟', '[{"id":"a","text":"النسخ الاحتياطي للاستعادة السريعة، والأرشفة للاحتفاظ طويل الأمد"},{"id":"b","text":"لا فرق بينهما"},{"id":"c","text":"الأرشفة تحذف الملفات"},{"id":"d","text":"النسخ الاحتياطي يعمل فقط على SSD"}]', '"a"', 'النسخ الاحتياطي يهدف لاستعادة البيانات عند الفقدان، أما الأرشفة فتحفظ نسخاً تاريخية طويلة الأمد.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما الفرق بين النسخ الاحتياطي (Backup) والأرشفة (Archive)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'أي جدول تقسيم يدعم أقراصاً أكبر من 2 تيرابايت وعدداً كبيراً من الأقسام؟', '[{"id":"a","text":"GPT"},{"id":"b","text":"MBR"},{"id":"c","text":"FAT16"},{"id":"d","text":"ISO9660"}]', '"a"', 'GPT يدعم أحجام أقراص وأعداد أقسام أكبر من MBR، ويُستخدم مع أنظمة UEFI الحديثة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='أي جدول تقسيم يدعم أقراصاً أكبر من 2 تيرابايت وعدداً كبيراً من الأقسام؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما الفرق بين القطاع (Sector) والكتلة/العنقود (Block/Cluster)؟', '[{"id":"a","text":"القطاع أصغر وحدة فيزيائية على القرص، والكتلة وحدة تخصيص منطقية أكبر"},{"id":"b","text":"الكتلة أصغر دائماً"},{"id":"c","text":"لا فرق بينهما"},{"id":"d","text":"القطاع خاص بـ SSD فقط"}]', '"a"', 'القطاع وحدة القراءة/الكتابة الفيزيائية، والكتلة مجموعة قطاعات يخصصها نظام الملفات للملف.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما الفرق بين القطاع (Sector) والكتلة/العنقود (Block/Cluster)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'easy', 'truefalse', 'عملية التهيئة/الفورمات (Format) تنشئ بنية نظام الملفات اللازمة لتخزين الملفات.', '[{"id":"true","text":"صحيح"},{"id":"false","text":"خطأ"}]', '"true"', 'الفورمات تهيئ الوسيط وتنشئ الجداول والبنى التي يحتاجها نظام الملفات.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='عملية التهيئة/الفورمات (Format) تنشئ بنية نظام الملفات اللازمة لتخزين الملفات.');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ماذا يقصد بالقطاعات التالفة (Bad Sectors)؟', '[{"id":"a","text":"قطاعات لا يمكن قراءتها أو الكتابة عليها بشكل موثوق"},{"id":"b","text":"ملفات مخفية"},{"id":"c","text":"مجلدات النظام"},{"id":"d","text":"مساحات حرة دائمة"}]', '"a"', 'القطاعات التالفة مناطق على الوسيط فقدت موثوقيتها، فيتجنبها نظام الملفات أو يعزل استخدامها.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ماذا يقصد بالقطاعات التالفة (Bad Sectors)؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'hard', 'mcq', 'ما وظيفة المساحة الاحتياطية الإضافية (Over-Provisioning) في أقراص SSD؟', '[{"id":"a","text":"توفير كتل إضافية لعمليات إدارة التآكل والاستبدال عند تلف الخلايا"},{"id":"b","text":"زيادة سعة المستخدم النهائي"},{"id":"c","text":"تقليل سرعة القراءة"},{"id":"d","text":"منع تشغيل TRIM"}]', '"a"', 'المساحة الاحتياطية تساعد وحدة التحكم في SSD على توزيع الكتابة واستبدال الخلايا التالفة.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما وظيفة المساحة الاحتياطية الإضافية (Over-Provisioning) في أقراص SSD؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما الأمر/الأداة الشائعة للتحقق من سلامة نظام الملفات وإصلاحه في Linux؟', '[{"id":"a","text":"fsck"},{"id":"b","text":"chmod"},{"id":"c","text":"top"},{"id":"d","text":"grep"}]', '"a"', 'fsck (File System Check) يفحص نظام الملفات ويصلح المشكلات البنيوية.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما الأمر/الأداة الشائعة للتحقق من سلامة نظام الملفات وإصلاحه في Linux؟');

INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, points, is_active)
SELECT 'file_system', 'medium', 'mcq', 'ما المقصود بتوصيل نظام ملفات (Mounting) في Linux؟', '[{"id":"a","text":"ربط نظام ملفات موجود على قسم أو جهاز بمجلد في شجرة النظام ليصبح متاحاً"},{"id":"b","text":"تنسيق القرص بالكامل وحذف بياناته"},{"id":"c","text":"ضغط جميع الملفات تلقائياً"},{"id":"d","text":"تحويل نظام الملفات إلى FAT32"}]', '"a"', 'التوصيل (Mount) يربط نظام ملفات بجهاز/قسم مع نقطة في شجرة المجلدات للوصول إلى محتواه.', 1, 1
WHERE NOT EXISTS (SELECT 1 FROM question_bank WHERE program='file_system' AND question_text='ما المقصود بتوصيل نظام ملفات (Mounting) في Linux؟');

-- Verify:
-- SELECT program, COUNT(*) FROM question_bank WHERE program IN ('os_intro','file_system') AND is_active=1 GROUP BY program;
