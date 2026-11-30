/**
 * Database seed script
 * Initializes the SQLite database with schema and question bank
 */

const Database = require('better-sqlite3');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'quiz.db');
const db = new Database(DB_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ============================================================
// SCHEMA
// ============================================================
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student',
  created_at TEXT DEFAULT (datetime('now')),
  is_active INTEGER DEFAULT 1
);

CREATE TABLE IF NOT EXISTS question_bank (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  program TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  type TEXT NOT NULL,
  question_text TEXT NOT NULL,
  options TEXT,
  correct_answer TEXT NOT NULL,
  explanation TEXT,
  image_path TEXT,
  points INTEGER DEFAULT 1,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS exams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  instructions TEXT,
  total_questions INTEGER DEFAULT 20,
  total_points INTEGER DEFAULT 20,
  time_limit_minutes INTEGER DEFAULT 0,
  violation_penalty INTEGER DEFAULT 1,
  violation_timeout_seconds INTEGER DEFAULT 5,
  allow_retry INTEGER DEFAULT 0,
  show_answers_after INTEGER DEFAULT 1,
  is_active INTEGER DEFAULT 1,
  created_by INTEGER REFERENCES users(id),
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  exam_id INTEGER NOT NULL REFERENCES exams(id),
  attempt_number INTEGER DEFAULT 1,
  questions_snapshot TEXT NOT NULL,
  answers TEXT DEFAULT '{}',
  score REAL DEFAULT 0,
  total_possible REAL DEFAULT 20,
  violations INTEGER DEFAULT 0,
  status TEXT DEFAULT 'in_progress',
  started_at TEXT DEFAULT (datetime('now')),
  submitted_at TEXT,
  graded_at TEXT
);

CREATE TABLE IF NOT EXISTS violations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  attempt_id INTEGER NOT NULL REFERENCES attempts(id),
  question_id INTEGER,
  violation_type TEXT NOT NULL,
  duration_seconds REAL,
  penalized INTEGER DEFAULT 1,
  recorded_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS exam_settings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT UNIQUE NOT NULL,
  value TEXT,
  updated_at TEXT DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO exam_settings (key, value) VALUES
  ('allow_retry_global', '1'),
  ('answers_visible', '0'),
  ('maintenance_mode', '0');
`);

// ============================================================
// DEFAULT ADMIN
// ============================================================
const adminHash = bcrypt.hashSync('admin123', 10);
const insertUser = db.prepare(`
  INSERT OR IGNORE INTO users (username, password_hash, full_name, role)
  VALUES (?, ?, ?, ?)
`);
insertUser.run('admin', adminHash, 'مدير النظام', 'admin');
console.log('✅ Admin account created (username: admin, password: admin123)');

// ============================================================
// QUESTION BANK — 70 Arabic questions
// ============================================================

const questions = [

// ════════════════════════════════════════════════
// MICROSOFT WORD — 25 Questions
// ════════════════════════════════════════════════

// --- EASY (8 questions) ---
{
  program: 'word', difficulty: 'easy', type: 'mcq',
  question_text: 'ما هو الاختصار لوحة المفاتيح لحفظ المستند في Microsoft Word؟',
  options: JSON.stringify([
    { id: 'a', text: 'Ctrl + S' },
    { id: 'b', text: 'Ctrl + P' },
    { id: 'c', text: 'Ctrl + O' },
    { id: 'd', text: 'Ctrl + N' }
  ]),
  correct_answer: JSON.stringify('a'),
  explanation: 'يُستخدم الاختصار Ctrl + S لحفظ المستند بسرعة دون الحاجة إلى القائمة.',
},
{
  program: 'word', difficulty: 'easy', type: 'truefalse',
  question_text: 'يمكن في Microsoft Word إدراج صورة داخل المستند من خلال تبويب Insert (إدراج).',
  options: JSON.stringify([
    { id: 'true', text: 'صحيح' },
    { id: 'false', text: 'خطأ' }
  ]),
  correct_answer: JSON.stringify('true'),
  explanation: 'نعم، يتوفر أمر Pictures في تبويب Insert لإدراج الصور.',
},
{
  program: 'word', difficulty: 'easy', type: 'mcq',
  question_text: 'أي تبويب في Microsoft Word يحتوي على خيارات تنسيق الخط (Font) وحجم الخط (Font Size)؟',
  options: JSON.stringify([
    { id: 'a', text: 'تبويب Home' },
    { id: 'b', text: 'تبويب Insert' },
    { id: 'c', text: 'تبويب View' },
    { id: 'd', text: 'تبويب Layout' }
  ]),
  correct_answer: JSON.stringify('a'),
  explanation: 'يوفر تبويب Home مجموعة Font التي تضم خيارات الخط وحجمه ولونه وتنسيقاته.',
},
{
  program: 'word', difficulty: 'easy', type: 'mcq',
  question_text: 'ما الذي يُنجزه اختصار Ctrl + Z في Microsoft Word؟',
  options: JSON.stringify([
    { id: 'a', text: 'قص النص المحدد' },
    { id: 'b', text: 'التراجع عن آخر إجراء' },
    { id: 'c', text: 'إعادة آخر إجراء' },
    { id: 'd', text: 'نسخ النص المحدد' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'Ctrl + Z يُتيح التراجع (Undo) عن آخر إجراء تم تنفيذه في المستند.',
},
{
  program: 'word', difficulty: 'easy', type: 'truefalse',
  question_text: 'في Microsoft Word، يُستخدم اختصار Ctrl + B لتغيير لون النص.',
  options: JSON.stringify([
    { id: 'true', text: 'صحيح' },
    { id: 'false', text: 'خطأ' }
  ]),
  correct_answer: JSON.stringify('false'),
  explanation: 'Ctrl + B يُطبّق تنسيق Bold (عريض)، وليس تغيير اللون. لتغيير اللون تُستخدم أداة Font Color.',
},
{
  program: 'word', difficulty: 'easy', type: 'mcq',
  question_text: 'أي من الامتدادات التالية يمثل الملف الافتراضي لـ Microsoft Word؟',
  options: JSON.stringify([
    { id: 'a', text: '.pptx' },
    { id: 'b', text: '.xlsx' },
    { id: 'c', text: '.docx' },
    { id: 'd', text: '.pdf' }
  ]),
  correct_answer: JSON.stringify('c'),
  explanation: 'يُحفظ مستند Word بامتداد .docx افتراضياً منذ إصدار 2007.',
},
{
  program: 'word', difficulty: 'easy', type: 'mcq',
  question_text: 'لطباعة مستند في Microsoft Word، يُستخدم الاختصار:',
  options: JSON.stringify([
    { id: 'a', text: 'Ctrl + P' },
    { id: 'b', text: 'Ctrl + F' },
    { id: 'c', text: 'Ctrl + H' },
    { id: 'd', text: 'Ctrl + A' }
  ]),
  correct_answer: JSON.stringify('a'),
  explanation: 'Ctrl + P يفتح نافذة الطباعة (Print) في Microsoft Word.',
},
{
  program: 'word', difficulty: 'easy', type: 'truefalse',
  question_text: 'يمكن تطبيق أكثر من تنسيق على النص الواحد في Microsoft Word، مثل Bold وItalic معاً.',
  options: JSON.stringify([
    { id: 'true', text: 'صحيح' },
    { id: 'false', text: 'خطأ' }
  ]),
  correct_answer: JSON.stringify('true'),
  explanation: 'يمكن دمج أي عدد من تنسيقات الخط مثل Bold وItalic وUnderline على نص واحد.',
},

// --- MEDIUM (12 questions) ---
{
  program: 'word', difficulty: 'medium', type: 'mcq',
  question_text: 'في Microsoft Word، أي من الخيارات التالية يُستخدم لإنشاء قائمة بالمحتويات (Table of Contents) بشكل تلقائي؟',
  options: JSON.stringify([
    { id: 'a', text: 'تبويب Insert ثم أمر Table' },
    { id: 'b', text: 'تبويب References ثم أمر Table of Contents' },
    { id: 'c', text: 'تبويب Home ثم أمر Styles' },
    { id: 'd', text: 'تبويب View ثم أمر Navigation Pane' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'يوفر تبويب References أمر Table of Contents لإدراج قائمة محتويات تلقائية بناءً على العناوين (Headings).',
},
{
  program: 'word', difficulty: 'medium', type: 'multi',
  question_text: 'أي من الخيارات التالية تُعدّ من إمكانيات تنسيق الفقرة (Paragraph Formatting) في Microsoft Word؟ (اختر جميع الإجابات الصحيحة)',
  options: JSON.stringify([
    { id: 'a', text: 'ضبط المسافة البادئة (Indent)' },
    { id: 'b', text: 'تغيير حجم الصفحة' },
    { id: 'c', text: 'ضبط التباعد بين الأسطر (Line Spacing)' },
    { id: 'd', text: 'ضبط محاذاة النص (Alignment)' },
    { id: 'e', text: 'إدراج صورة' }
  ]),
  correct_answer: JSON.stringify(['a', 'c', 'd']),
  explanation: 'تنسيق الفقرة يشمل المسافة البادئة والتباعد بين الأسطر والمحاذاة. تغيير حجم الصفحة وإدراج الصور هي عمليات مختلفة.',
},
{
  program: 'word', difficulty: 'medium', type: 'scenario',
  question_text: 'سيناريو: تكتب تقريراً رسمياً في Microsoft Word وتريد أن تظهر أرقام الصفحات في أسفل كل صفحة. أين تجد هذه الخاصية؟',
  options: JSON.stringify([
    { id: 'a', text: 'تبويب Home ثم مجموعة Paragraph' },
    { id: 'b', text: 'تبويب Insert ثم أمر Page Number' },
    { id: 'c', text: 'تبويب Layout ثم أمر Margins' },
    { id: 'd', text: 'تبويب View ثم أمر Ruler' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'أرقام الصفحات تُدرج من تبويب Insert ثم أمر Page Number، ويمكن اختيار موضعها (أعلى أو أسفل الصفحة).',
},
{
  program: 'word', difficulty: 'medium', type: 'mcq',
  question_text: 'ما الوظيفة الرئيسية لأداة Find & Replace (بحث واستبدال) في Microsoft Word؟',
  options: JSON.stringify([
    { id: 'a', text: 'البحث عن الأخطاء الإملائية وتصحيحها تلقائياً' },
    { id: 'b', text: 'البحث عن نص معين واستبداله بنص آخر' },
    { id: 'c', text: 'البحث عن الصور داخل المستند' },
    { id: 'd', text: 'استبدال تنسيق الصفحة بأكمله' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'Find & Replace (Ctrl+H) يُستخدم للبحث عن نص محدد واستبداله بنص آخر، وهو مفيد جداً في المستندات الطويلة.',
},
{
  program: 'word', difficulty: 'medium', type: 'order',
  question_text: 'رتّب الخطوات التالية بالترتيب الصحيح لإضافة تعليق (Comment) على نص محدد في Microsoft Word:',
  options: JSON.stringify([
    { id: '1', text: 'تحديد النص المراد التعليق عليه' },
    { id: '2', text: 'الضغط على أمر New Comment' },
    { id: '3', text: 'الانتقال إلى تبويب Review' },
    { id: '4', text: 'كتابة نص التعليق في مربع التعليق' }
  ]),
  correct_answer: JSON.stringify(['1', '3', '2', '4']),
  explanation: 'الخطوات: تحديد النص → تبويب Review → New Comment → كتابة التعليق.',
},
{
  program: 'word', difficulty: 'medium', type: 'mcq',
  question_text: 'في Microsoft Word، ما المقصود بـ Mail Merge (دمج البريد)؟',
  options: JSON.stringify([
    { id: 'a', text: 'إرسال المستند مباشرة عبر البريد الإلكتروني' },
    { id: 'b', text: 'دمج ملفين Word في ملف واحد' },
    { id: 'c', text: 'إنشاء نسخ متعددة من مستند مع تخصيص بيانات مختلفة لكل نسخة' },
    { id: 'd', text: 'تنسيق رسالة بريد إلكتروني داخل Word' }
  ]),
  correct_answer: JSON.stringify('c'),
  explanation: 'Mail Merge يتيح إنشاء نسخ متعددة من مستند (كالرسائل أو الشهادات) مع استبدال البيانات الشخصية تلقائياً لكل مستلم.',
},
{
  program: 'word', difficulty: 'medium', type: 'truefalse',
  question_text: 'في Microsoft Word، يمكن تحويل المستند إلى PDF مباشرة من قائمة File دون الحاجة إلى برنامج خارجي.',
  options: JSON.stringify([
    { id: 'true', text: 'صحيح' },
    { id: 'false', text: 'خطأ' }
  ]),
  correct_answer: JSON.stringify('true'),
  explanation: 'يوفر Word خيار Save As أو Export بصيغة PDF مباشرة.',
},
{
  program: 'word', difficulty: 'medium', type: 'match',
  question_text: 'طابق كل اختصار لوحة المفاتيح مع وظيفته في Microsoft Word:',
  options: JSON.stringify({
    items: [
      { id: '1', text: 'Ctrl + C' },
      { id: '2', text: 'Ctrl + V' },
      { id: '3', text: 'Ctrl + X' },
      { id: '4', text: 'Ctrl + A' }
    ],
    matches: [
      { id: 'a', text: 'قص النص المحدد' },
      { id: 'b', text: 'تحديد كامل المستند' },
      { id: 'c', text: 'نسخ النص المحدد' },
      { id: 'd', text: 'لصق النص المنسوخ' }
    ]
  }),
  correct_answer: JSON.stringify({ '1': 'c', '2': 'd', '3': 'a', '4': 'b' }),
  explanation: 'Ctrl+C=نسخ، Ctrl+V=لصق، Ctrl+X=قص، Ctrl+A=تحديد الكل.',
},
{
  program: 'word', difficulty: 'medium', type: 'mcq',
  question_text: 'لتغيير هوامش الصفحة (Margins) في Microsoft Word، أين تجد هذا الخيار؟',
  options: JSON.stringify([
    { id: 'a', text: 'تبويب Home ثم مجموعة Font' },
    { id: 'b', text: 'تبويب Layout ثم أمر Margins' },
    { id: 'c', text: 'تبويب Insert ثم أمر Header & Footer' },
    { id: 'd', text: 'تبويب View ثم أمر Zoom' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'يوجد أمر Margins في تبويب Layout (أو Page Layout في بعض الإصدارات) ضمن مجموعة Page Setup.',
},
{
  program: 'word', difficulty: 'medium', type: 'mcq',
  question_text: 'ما الفرق بين Header (رأس الصفحة) و Footer (تذييل الصفحة) في Microsoft Word؟',
  options: JSON.stringify([
    { id: 'a', text: 'لا فرق بينهما، كلاهما يظهر في أسفل الصفحة' },
    { id: 'b', text: 'الـ Header يظهر في أعلى الصفحة والـ Footer في أسفلها' },
    { id: 'c', text: 'الـ Header خاص بالغلاف فقط' },
    { id: 'd', text: 'الـ Footer لا يمكن أن يحتوي على أرقام صفحات' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'الـ Header (رأس الصفحة) هو المنطقة في أعلى كل صفحة، أما الـ Footer (تذييل الصفحة) فيظهر في أسفل كل صفحة.',
},
{
  program: 'word', difficulty: 'medium', type: 'scenario',
  question_text: 'سيناريو: تريد مشاركة مستندك مع زميل دون أن يتمكن من تعديله. ما أنسب خيار في Microsoft Word؟',
  options: JSON.stringify([
    { id: 'a', text: 'حفظ الملف بصيغة .docx وإرساله' },
    { id: 'b', text: 'تصدير المستند كملف PDF' },
    { id: 'c', text: 'استخدام خيار Track Changes' },
    { id: 'd', text: 'طباعة المستند وإرساله' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'تصدير الملف بصيغة PDF يمنع التعديل بشكل افتراضي وهو الطريقة الأكثر شيوعاً لمشاركة مستندات غير قابلة للتعديل.',
},
{
  program: 'word', difficulty: 'medium', type: 'short',
  question_text: 'ما اسم الميزة في Microsoft Word التي تتتبع التعديلات التي يجريها المستخدمون على المستند وتُظهرها بألوان مختلفة؟',
  options: null,
  correct_answer: JSON.stringify(['track changes', 'تتبع التغييرات']),
  explanation: 'ميزة Track Changes (تتبع التغييرات) في تبويب Review تُظهر جميع التعديلات الموضوعة على المستند بألوان مميزة لكل مستخدم.',
},

// --- HARD (5 questions) ---
{
  program: 'word', difficulty: 'hard', type: 'scenario',
  question_text: 'سيناريو متقدم: تعمل على مستند Word يحتوي على 50 صفحة. تحتاج إلى تطبيق تنسيق مختلف لرأس الصفحة على الصفحة الأولى فقط دون التأثير على باقي الصفحات. ما الخطوات الصحيحة؟',
  options: JSON.stringify([
    { id: 'a', text: 'تعديل الـ Header يدوياً في الصفحة الأولى' },
    { id: 'b', text: 'فتح الـ Header ثم تفعيل خيار Different First Page من تبويب Header & Footer Design' },
    { id: 'c', text: 'إنشاء قسم جديد (Section Break) لكل صفحة' },
    { id: 'd', text: 'استخدام مربع نص (Text Box) بدلاً من الـ Header' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'خيار Different First Page في تبويب Header & Footer Design يُتيح تنسيقاً مختلفاً لرأس الصفحة الأولى.',
},
{
  program: 'word', difficulty: 'hard', type: 'multi',
  question_text: 'أي من الميزات التالية تُستخدم في إنشاء مستندات طويلة ومهنية في Microsoft Word؟ (اختر جميع الإجابات الصحيحة)',
  options: JSON.stringify([
    { id: 'a', text: 'Styles (أنماط التنسيق)' },
    { id: 'b', text: 'Table of Contents (قائمة المحتويات)' },
    { id: 'c', text: 'Section Breaks (فواصل الأقسام)' },
    { id: 'd', text: 'AutoCorrect (التصحيح التلقائي)' },
    { id: 'e', text: 'Cross-references (المراجع المتقاطعة)' }
  ]),
  correct_answer: JSON.stringify(['a', 'b', 'c', 'e']),
  explanation: 'المستندات الطويلة المهنية تعتمد على Styles وTable of Contents وSection Breaks وCross-references. AutoCorrect أداة عامة وليست خاصة بالمستندات الطويلة.',
},
{
  program: 'word', difficulty: 'hard', type: 'mcq',
  question_text: 'في Microsoft Word، ما الفرق بين Page Break (فاصل صفحة) و Section Break (فاصل قسم)؟',
  options: JSON.stringify([
    { id: 'a', text: 'لا فرق بينهما وكلاهما يبدأ صفحة جديدة' },
    { id: 'b', text: 'Page Break يبدأ صفحة جديدة فحسب، أما Section Break فيُنشئ قسماً مستقلاً بتنسيقاته الخاصة' },
    { id: 'c', text: 'Section Break يُستخدم فقط عند الطباعة' },
    { id: 'd', text: 'Page Break يُتيح تغيير الهوامش لصفحة واحدة' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'Page Break يبدأ محتوى جديد في صفحة جديدة، بينما Section Break يُنشئ قسماً مستقلاً يمكن أن يمتلك هوامش وتوجيه صفحات (Orientation) مختلفة.',
},
{
  program: 'word', difficulty: 'hard', type: 'scenario',
  question_text: 'سيناريو: مستندك يحتوي على فصول متعددة، وتريد أن تظهر أرقام الصفحات مستقلة لكل فصل (تبدأ من 1 في كل فصل). ما الطريقة الصحيحة؟',
  options: JSON.stringify([
    { id: 'a', text: 'إدراج Page Number في كل صفحة يدوياً' },
    { id: 'b', text: 'استخدام Section Breaks ثم ضبط Page Number لكل قسم على "Start at 1"' },
    { id: 'c', text: 'إنشاء ملف Word منفصل لكل فصل' },
    { id: 'd', text: 'استخدام Field Codes يدوياً' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'الحل الصحيح هو إدراج Section Break بين كل فصل ثم فتح إعدادات Page Number في كل قسم واختيار "Start at: 1".',
},
{
  program: 'word', difficulty: 'hard', type: 'mcq',
  question_text: 'في Microsoft Word، ما وظيفة الـ Macro؟',
  options: JSON.stringify([
    { id: 'a', text: 'إدراج صورة كبيرة في المستند' },
    { id: 'b', text: 'تسجيل سلسلة من الإجراءات وتشغيلها تلقائياً لاحقاً' },
    { id: 'c', text: 'إنشاء جدول بيانات مرتبط بـ Excel' },
    { id: 'd', text: 'تشفير المستند بكلمة مرور' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'الـ Macro هو تسجيل لمجموعة من الخطوات والإجراءات يمكن إعادة تشغيلها تلقائياً لتوفير الوقت في المهام المتكررة.',
},

// ════════════════════════════════════════════════
// MICROSOFT POWERPOINT — 20 Questions
// ════════════════════════════════════════════════

// --- EASY (6 questions) ---
{
  program: 'powerpoint', difficulty: 'easy', type: 'mcq',
  question_text: 'ما هو امتداد الملف الافتراضي لعروض Microsoft PowerPoint؟',
  options: JSON.stringify([
    { id: 'a', text: '.docx' },
    { id: 'b', text: '.xlsx' },
    { id: 'c', text: '.pptx' },
    { id: 'd', text: '.pdf' }
  ]),
  correct_answer: JSON.stringify('c'),
  explanation: 'يُحفظ ملف PowerPoint بامتداد .pptx افتراضياً منذ إصدار 2007.',
},
{
  program: 'powerpoint', difficulty: 'easy', type: 'truefalse',
  question_text: 'في Microsoft PowerPoint، تُسمى كل صفحة في العرض التقديمي بـ "Slide" (شريحة).',
  options: JSON.stringify([
    { id: 'true', text: 'صحيح' },
    { id: 'false', text: 'خطأ' }
  ]),
  correct_answer: JSON.stringify('true'),
  explanation: 'نعم، كل وحدة عرض في PowerPoint تُسمى Slide (شريحة).',
},
{
  program: 'powerpoint', difficulty: 'easy', type: 'mcq',
  question_text: 'لبدء تشغيل العرض التقديمي من الشريحة الأولى في Microsoft PowerPoint، تضغط على:',
  options: JSON.stringify([
    { id: 'a', text: 'مفتاح F5' },
    { id: 'b', text: 'مفتاح F1' },
    { id: 'c', text: 'مفتاح Escape' },
    { id: 'd', text: 'مفتاح F12' }
  ]),
  correct_answer: JSON.stringify('a'),
  explanation: 'F5 يبدأ العرض التقديمي من الشريحة الأولى. أما Shift+F5 فيبدأ من الشريحة الحالية.',
},
{
  program: 'powerpoint', difficulty: 'easy', type: 'mcq',
  question_text: 'أي تبويب في Microsoft PowerPoint يُستخدم لإضافة Slide Transition (انتقال الشرائح)؟',
  options: JSON.stringify([
    { id: 'a', text: 'تبويب Home' },
    { id: 'b', text: 'تبويب Transitions' },
    { id: 'c', text: 'تبويب Animations' },
    { id: 'd', text: 'تبويب Insert' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'تبويب Transitions مخصص لإضافة تأثيرات الانتقال بين الشرائح.',
},
{
  program: 'powerpoint', difficulty: 'easy', type: 'truefalse',
  question_text: 'يمكن إدراج مقطع فيديو داخل شريحة في Microsoft PowerPoint.',
  options: JSON.stringify([
    { id: 'true', text: 'صحيح' },
    { id: 'false', text: 'خطأ' }
  ]),
  correct_answer: JSON.stringify('true'),
  explanation: 'يتيح PowerPoint إدراج مقاطع الفيديو من خلال تبويب Insert ثم أمر Video.',
},
{
  program: 'powerpoint', difficulty: 'easy', type: 'mcq',
  question_text: 'ما الفرق بين Animation (حركة) و Transition (انتقال) في Microsoft PowerPoint؟',
  options: JSON.stringify([
    { id: 'a', text: 'لا فرق بينهما' },
    { id: 'b', text: 'Animation يُطبَّق على عناصر داخل الشريحة، بينما Transition يُطبَّق على الانتقال بين الشرائح' },
    { id: 'c', text: 'Transition يُطبَّق على العناصر، وAnimation على الشرائح' },
    { id: 'd', text: 'Animation يُستخدم فقط للصور' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'Animation (الحركة) تُطبَّق على عناصر داخل الشريحة (نصوص، صور)، أما Transition (الانتقال) فيُطبَّق على الشريحة كاملة عند الانتقال إليها.',
},

// --- MEDIUM (10 questions) ---
{
  program: 'powerpoint', difficulty: 'medium', type: 'mcq',
  question_text: 'في Microsoft PowerPoint، ما وظيفة Slide Master؟',
  options: JSON.stringify([
    { id: 'a', text: 'إنشاء شريحة جديدة تلقائياً' },
    { id: 'b', text: 'تحديد التنسيق والتصميم الموحد لجميع شرائح العرض' },
    { id: 'c', text: 'عرض الشرائح بشكل مكبّر' },
    { id: 'd', text: 'تصدير العرض التقديمي كملف PDF' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'Slide Master هو قالب رئيسي يُحدد التنسيق الموحد لجميع الشرائح، مما يوفر الوقت عند تطبيق تصميم ثابت.',
},
{
  program: 'powerpoint', difficulty: 'medium', type: 'scenario',
  question_text: 'سيناريو: تُعدّ عرضاً تقديمياً لمؤتمر وتريد أن تُضاف كل شريحة بتأثير حركي للنص عند ظهوره. ما التبويب المناسب؟',
  options: JSON.stringify([
    { id: 'a', text: 'تبويب Transitions' },
    { id: 'b', text: 'تبويب Animations' },
    { id: 'c', text: 'تبويب Slide Show' },
    { id: 'd', text: 'تبويب Design' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'تبويب Animations يُتيح إضافة تأثيرات حركية على عناصر الشريحة كالنصوص والصور.',
},
{
  program: 'powerpoint', difficulty: 'medium', type: 'multi',
  question_text: 'أي من العناصر التالية يمكن إدراجها في شريحة PowerPoint؟ (اختر جميع الإجابات الصحيحة)',
  options: JSON.stringify([
    { id: 'a', text: 'صورة (Image)' },
    { id: 'b', text: 'مخطط بياني (Chart)' },
    { id: 'c', text: 'جدول (Table)' },
    { id: 'd', text: 'مقطع صوتي (Audio)' },
    { id: 'e', text: 'ملف Word مضمّن' }
  ]),
  correct_answer: JSON.stringify(['a', 'b', 'c', 'd', 'e']),
  explanation: 'يتيح PowerPoint إدراج جميع هذه العناصر من تبويب Insert.',
},
{
  program: 'powerpoint', difficulty: 'medium', type: 'order',
  question_text: 'رتّب الخطوات التالية بالترتيب الصحيح لإضافة حركة (Animation) على صورة في شريحة PowerPoint:',
  options: JSON.stringify([
    { id: '1', text: 'النقر على الصورة لتحديدها' },
    { id: '2', text: 'اختيار نوع الحركة المطلوبة' },
    { id: '3', text: 'الانتقال إلى تبويب Animations' },
    { id: '4', text: 'النقر على أمر Add Animation' }
  ]),
  correct_answer: JSON.stringify(['1', '3', '4', '2']),
  explanation: 'يجب أولاً تحديد العنصر، ثم الانتقال إلى تبويب Animations، ثم إضافة الحركة واختيار نوعها.',
},
{
  program: 'powerpoint', difficulty: 'medium', type: 'mcq',
  question_text: 'في Microsoft PowerPoint، ما وظيفة خيار "Presenter View" (عرض المقدّم)؟',
  options: JSON.stringify([
    { id: 'a', text: 'عرض الشرائح بشكل مكبّر على الشاشة الرئيسية' },
    { id: 'b', text: 'عرض الشريحة الحالية مع الملاحظات والشريحة القادمة على شاشة المقدم فقط' },
    { id: 'c', text: 'مشاركة العرض عبر الإنترنت' },
    { id: 'd', text: 'تسجيل العرض التقديمي فيديو' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'Presenter View يعرض للمقدم الشريحة الحالية وملاحظاته والشريحة القادمة، بينما يرى الجمهور الشريحة فقط.',
},
{
  program: 'powerpoint', difficulty: 'medium', type: 'truefalse',
  question_text: 'في Microsoft PowerPoint، يمكن تطبيق Theme (نسق) مختلف على كل شريحة بشكل مستقل.',
  options: JSON.stringify([
    { id: 'true', text: 'صحيح' },
    { id: 'false', text: 'خطأ' }
  ]),
  correct_answer: JSON.stringify('true'),
  explanation: 'يمكن تطبيق Theme مختلف على شريحة واحدة بالنقر بالزر الأيمن على الـ Theme واختيار "Apply to Selected Slides".',
},
{
  program: 'powerpoint', difficulty: 'medium', type: 'match',
  question_text: 'طابق كل أمر مع التبويب الذي يوجد فيه في Microsoft PowerPoint:',
  options: JSON.stringify({
    items: [
      { id: '1', text: 'SmartArt' },
      { id: '2', text: 'Slide Transition Effect' },
      { id: '3', text: 'Animation Pane' },
      { id: '4', text: 'Slide Master' }
    ],
    matches: [
      { id: 'a', text: 'تبويب Transitions' },
      { id: 'b', text: 'تبويب View' },
      { id: 'c', text: 'تبويب Insert' },
      { id: 'd', text: 'تبويب Animations' }
    ]
  }),
  correct_answer: JSON.stringify({ '1': 'c', '2': 'a', '3': 'd', '4': 'b' }),
  explanation: 'SmartArt في Insert، Transitions في Transitions، Animation Pane في Animations، Slide Master في View.',
},
{
  program: 'powerpoint', difficulty: 'medium', type: 'scenario',
  question_text: 'سيناريو: تريد أن يتحرك نص عنوان الشريحة من اليمين إلى اليسار عند بداية العرض. ما نوع الحركة المناسب؟',
  options: JSON.stringify([
    { id: 'a', text: 'Exit (خروج)' },
    { id: 'b', text: 'Emphasis (تأكيد)' },
    { id: 'c', text: 'Entrance (دخول)' },
    { id: 'd', text: 'Motion Path (مسار حركة)' }
  ]),
  correct_answer: JSON.stringify('c'),
  explanation: 'حركة Entrance تُحدد كيفية ظهور العنصر لأول مرة. Motion Path يُحدد مساراً مخصصاً للحركة. لحركة من اليمين إلى اليسار، تُستخدم Entrance مع تأثير Fly In.',
},
{
  program: 'powerpoint', difficulty: 'medium', type: 'mcq',
  question_text: 'ما أفضل صيغة لحفظ العرض التقديمي إذا أردت تشغيله مباشرة دون فتحه في وضع التحرير؟',
  options: JSON.stringify([
    { id: 'a', text: '.pptx' },
    { id: 'b', text: '.ppsx (PowerPoint Show)' },
    { id: 'c', text: '.pdf' },
    { id: 'd', text: '.wmv' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'الصيغة .ppsx تُشغّل العرض التقديمي مباشرة في وضع Slide Show عند فتحها.',
},
{
  program: 'powerpoint', difficulty: 'medium', type: 'short',
  question_text: 'ما اسم لوحة الملاحظات في Microsoft PowerPoint التي تسمح للمقدم بكتابة ملاحظاته أسفل كل شريحة؟',
  options: null,
  correct_answer: JSON.stringify(['notes pane', 'notes', 'لوحة الملاحظات']),
  explanation: 'لوحة Notes Pane تُتيح كتابة ملاحظات خاصة بكل شريحة لا تظهر للجمهور.',
},

// --- HARD (4 questions) ---
{
  program: 'powerpoint', difficulty: 'hard', type: 'scenario',
  question_text: 'سيناريو متقدم: تريد أن يظهر عنصر معين في الشريحة عند النقر على زر، وليس تلقائياً. كيف تضبط هذا في Animation؟',
  options: JSON.stringify([
    { id: 'a', text: 'تغيير Transition إلى On Click' },
    { id: 'b', text: 'في Animation Pane، تغيير Start من "On Click" إلى "With Previous"' },
    { id: 'c', text: 'ضبط Start على "On Click" في إعدادات الـ Animation' },
    { id: 'd', text: 'استخدام Hyperlink بدلاً من Animation' }
  ]),
  correct_answer: JSON.stringify('c'),
  explanation: 'خيار Start: "On Click" يجعل الحركة تبدأ عند النقر، وهو الإعداد الافتراضي. "With Previous" تبدأ مع الحركة السابقة، و"After Previous" تبدأ بعد انتهاء السابقة.',
},
{
  program: 'powerpoint', difficulty: 'hard', type: 'multi',
  question_text: 'أي من الخيارات التالية يمكن تخصيصها في Slide Master؟ (اختر جميع الإجابات الصحيحة)',
  options: JSON.stringify([
    { id: 'a', text: 'خط النص الافتراضي لجميع الشرائح' },
    { id: 'b', text: 'مكان ظهور رقم الشريحة' },
    { id: 'c', text: 'خلفية جميع الشرائح' },
    { id: 'd', text: 'الوقت المخصص لكل شريحة' },
    { id: 'e', text: 'شعار الشركة على جميع الشرائح' }
  ]),
  correct_answer: JSON.stringify(['a', 'b', 'c', 'e']),
  explanation: 'Slide Master يتيح تخصيص الخط والخلفية وموضع العناصر والشعار. أما التوقيت فيُضبط في إعدادات Transitions وليس في Slide Master.',
},
{
  program: 'powerpoint', difficulty: 'hard', type: 'mcq',
  question_text: 'في Microsoft PowerPoint، ما الفرق بين Slide Layout و Slide Master؟',
  options: JSON.stringify([
    { id: 'a', text: 'لا فرق بينهما' },
    { id: 'b', text: 'Slide Master هو القالب الرئيسي الذي يُحكم جميع الـ Layouts، وكل Layout هو تخطيط فرعي يرث من Master' },
    { id: 'c', text: 'Slide Layout يُطبَّق على جميع الشرائح، وSlide Master على شريحة واحدة' },
    { id: 'd', text: 'Slide Master خاص بالخلفيات فقط' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'Slide Master هو القالب الأعلى مستوى، وكل Slide Layout تحته يرث تنسيقاته ويضيف تخطيطاً محدداً للمحتوى.',
},
{
  program: 'powerpoint', difficulty: 'hard', type: 'scenario',
  question_text: 'سيناريو: تريد تحويل عرض PowerPoint إلى فيديو بجودة عالية. ما المسار الصحيح؟',
  options: JSON.stringify([
    { id: 'a', text: 'File → Save As → اختيار .mp4' },
    { id: 'b', text: 'File → Export → Create a Video → اختيار الجودة وحفظ الملف' },
    { id: 'c', text: 'Slide Show → Record Slide Show → Export' },
    { id: 'd', text: 'تصوير الشاشة أثناء العرض' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'المسار الصحيح: File → Export → Create a Video، حيث يمكن اختيار دقة الفيديو والوقت بين الشرائح.',
},

// ════════════════════════════════════════════════
// MICROSOFT EXCEL — 25 Questions
// ════════════════════════════════════════════════

// --- EASY (8 questions) ---
{
  program: 'excel', difficulty: 'easy', type: 'mcq',
  question_text: 'في Microsoft Excel، ما الذي تُمثله الخلية A1؟',
  options: JSON.stringify([
    { id: 'a', text: 'العمود الأول والصف الأول' },
    { id: 'b', text: 'العمود الأول والصف الثاني' },
    { id: 'c', text: 'العمود A والصف رقم 1' },
    { id: 'd', text: 'الإجابتان أ وج معاً صحيحتان' }
  ]),
  correct_answer: JSON.stringify('d'),
  explanation: 'الخلية A1 تُمثل تقاطع العمود A (أول عمود) والصف 1 (أول صف). كلا الوصفين صحيحان.',
},
{
  program: 'excel', difficulty: 'easy', type: 'mcq',
  question_text: 'ما هو امتداد ملف Microsoft Excel الافتراضي؟',
  options: JSON.stringify([
    { id: 'a', text: '.docx' },
    { id: 'b', text: '.xlsx' },
    { id: 'c', text: '.pptx' },
    { id: 'd', text: '.csv' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'يُحفظ ملف Excel بامتداد .xlsx افتراضياً منذ إصدار 2007.',
},
{
  program: 'excel', difficulty: 'easy', type: 'truefalse',
  question_text: 'في Microsoft Excel، تبدأ كل صيغة (Formula) بعلامة = (يساوي).',
  options: JSON.stringify([
    { id: 'true', text: 'صحيح' },
    { id: 'false', text: 'خطأ' }
  ]),
  correct_answer: JSON.stringify('true'),
  explanation: 'نعم، كل صيغة في Excel يجب أن تبدأ بعلامة = لكي يتعرف عليها البرنامج كمعادلة.',
},
{
  program: 'excel', difficulty: 'easy', type: 'mcq',
  question_text: 'ما نتيجة الصيغة =SUM(A1:A5) إذا كانت الخلايا تحتوي على القيم 2, 4, 6, 8, 10؟',
  options: JSON.stringify([
    { id: 'a', text: '20' },
    { id: 'b', text: '30' },
    { id: 'c', text: '10' },
    { id: 'd', text: '6' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'SUM تجمع جميع القيم: 2+4+6+8+10 = 30.',
},
{
  program: 'excel', difficulty: 'easy', type: 'mcq',
  question_text: 'في Microsoft Excel، ما الرمز المستخدم للضرب في الصيغ؟',
  options: JSON.stringify([
    { id: 'a', text: 'x' },
    { id: 'b', text: '*' },
    { id: 'c', text: '×' },
    { id: 'd', text: '.' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'يُستخدم رمز النجمة * للضرب في صيغ Excel. مثال: =A1*B1',
},
{
  program: 'excel', difficulty: 'easy', type: 'truefalse',
  question_text: 'في Microsoft Excel، يمكن أن يحتوي ورق العمل الواحد (Worksheet) على أوراق متعددة (Sheets).',
  options: JSON.stringify([
    { id: 'true', text: 'صحيح' },
    { id: 'false', text: 'خطأ' }
  ]),
  correct_answer: JSON.stringify('false'),
  explanation: 'خطأ. الملف (Workbook) هو الذي يحتوي على أوراق عمل متعددة (Worksheets/Sheets).',
},
{
  program: 'excel', difficulty: 'easy', type: 'mcq',
  question_text: 'في Microsoft Excel، ما الدالة المستخدمة لإيجاد أكبر قيمة في نطاق من الخلايا؟',
  options: JSON.stringify([
    { id: 'a', text: 'SUM' },
    { id: 'b', text: 'AVERAGE' },
    { id: 'c', text: 'MAX' },
    { id: 'd', text: 'COUNT' }
  ]),
  correct_answer: JSON.stringify('c'),
  explanation: 'الدالة MAX تُرجع أكبر قيمة في النطاق المحدد. مثال: =MAX(A1:A10)',
},
{
  program: 'excel', difficulty: 'easy', type: 'mcq',
  question_text: 'في Microsoft Excel، ما وظيفة الدالة AVERAGE؟',
  options: JSON.stringify([
    { id: 'a', text: 'إيجاد مجموع القيم' },
    { id: 'b', text: 'إيجاد المتوسط الحسابي لمجموعة من القيم' },
    { id: 'c', text: 'عد عدد الخلايا' },
    { id: 'd', text: 'إيجاد أصغر قيمة' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'AVERAGE تُحسب المتوسط الحسابي بقسمة مجموع القيم على عددها. مثال: =AVERAGE(B1:B10)',
},

// --- MEDIUM (12 questions) ---
{
  program: 'excel', difficulty: 'medium', type: 'mcq',
  question_text: 'في Microsoft Excel، ما الفرق بين المرجع النسبي (Relative Reference) كـ A1 والمرجع المطلق (Absolute Reference) كـ $A$1؟',
  options: JSON.stringify([
    { id: 'a', text: 'لا فرق بينهما في العملية الحسابية' },
    { id: 'b', text: 'المرجع النسبي يتغير عند نسخ الصيغة، بينما المرجع المطلق يبقى ثابتاً' },
    { id: 'c', text: 'المرجع المطلق يتغير عند النسخ، والنسبي يبقى ثابتاً' },
    { id: 'd', text: '$A$1 تعني أن الخلية تحتوي على قيمة نقدية' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'عند نسخ صيغة، يتكيف المرجع النسبي تلقائياً، أما المرجع المطلق ($A$1) فيبقى مشيراً إلى نفس الخلية دائماً.',
},
{
  program: 'excel', difficulty: 'medium', type: 'mcq',
  question_text: 'ما نتيجة الصيغة =IF(A1>10, "كبير", "صغير") إذا كانت قيمة A1 تساوي 15؟',
  options: JSON.stringify([
    { id: 'a', text: 'صغير' },
    { id: 'b', text: 'كبير' },
    { id: 'c', text: 'TRUE' },
    { id: 'd', text: '15' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'بما أن 15 > 10، فإن الشرط صحيح وتُرجع الدالة "كبير".',
},
{
  program: 'excel', difficulty: 'medium', type: 'scenario',
  question_text: 'سيناريو: لديك جدول مبيعات وتريد إيجاد إجمالي مبيعات المنتج "أ" فقط من بين منتجات متعددة. أي دالة تستخدم؟',
  options: JSON.stringify([
    { id: 'a', text: '=SUM' },
    { id: 'b', text: '=SUMIF' },
    { id: 'c', text: '=COUNT' },
    { id: 'd', text: '=VLOOKUP' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'SUMIF تجمع القيم بناءً على شرط محدد. مثال: =SUMIF(A1:A10, "أ", B1:B10) تجمع مبيعات المنتج "أ" فقط.',
},
{
  program: 'excel', difficulty: 'medium', type: 'mcq',
  question_text: 'في Microsoft Excel، ما الوظيفة الرئيسية لدالة VLOOKUP؟',
  options: JSON.stringify([
    { id: 'a', text: 'إيجاد قيمة في عمود والبحث عمودياً لإرجاع قيمة من عمود آخر في نفس الصف' },
    { id: 'b', text: 'جمع القيم في عمود محدد' },
    { id: 'c', text: 'ترتيب البيانات أبجدياً' },
    { id: 'd', text: 'إيجاد المتوسط الحسابي' }
  ]),
  correct_answer: JSON.stringify('a'),
  explanation: 'VLOOKUP تبحث عن قيمة في العمود الأول من جدول، وترجع قيمة من عمود آخر في نفس الصف. مثال: =VLOOKUP(قيمة_البحث, الجدول, رقم_العمود, FALSE)',
},
{
  program: 'excel', difficulty: 'medium', type: 'truefalse',
  question_text: 'في Microsoft Excel، يمكن استخدام الدالة COUNTIF لعد الخلايا التي تُحقق شرطاً معيناً.',
  options: JSON.stringify([
    { id: 'true', text: 'صحيح' },
    { id: 'false', text: 'خطأ' }
  ]),
  correct_answer: JSON.stringify('true'),
  explanation: 'نعم، COUNTIF تعد الخلايا التي تُحقق شرطاً. مثال: =COUNTIF(A1:A10, ">50") تعد الخلايا التي قيمتها أكبر من 50.',
},
{
  program: 'excel', difficulty: 'medium', type: 'mcq',
  question_text: 'في Microsoft Excel، لتجميد الصف الأول (Header Row) أثناء التمرير، أين تجد هذا الخيار؟',
  options: JSON.stringify([
    { id: 'a', text: 'تبويب Home ثم Freeze' },
    { id: 'b', text: 'تبويب View ثم Freeze Panes ثم Freeze Top Row' },
    { id: 'c', text: 'تبويب Insert ثم Freeze' },
    { id: 'd', text: 'تبويب Layout ثم Freeze Row' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'خيار Freeze Panes في تبويب View يُتيح تجميد الصفوف أو الأعمدة أثناء التمرير.',
},
{
  program: 'excel', difficulty: 'medium', type: 'match',
  question_text: 'طابق كل دالة Excel مع وظيفتها:',
  options: JSON.stringify({
    items: [
      { id: '1', text: '=COUNT(A1:A10)' },
      { id: '2', text: '=MIN(A1:A10)' },
      { id: '3', text: '=CONCATENATE(A1,B1)' },
      { id: '4', text: '=ROUND(A1,2)' }
    ],
    matches: [
      { id: 'a', text: 'دمج محتوى خليتين في خلية واحدة' },
      { id: 'b', text: 'عد الخلايا التي تحتوي على أرقام' },
      { id: 'c', text: 'تقريب الرقم إلى خانتين عشريتين' },
      { id: 'd', text: 'إيجاد أصغر قيمة في النطاق' }
    ]
  }),
  correct_answer: JSON.stringify({ '1': 'b', '2': 'd', '3': 'a', '4': 'c' }),
  explanation: 'COUNT تعد الأرقام، MIN تجد الأصغر، CONCATENATE يدمج النصوص، ROUND تُقرّب.',
},
{
  program: 'excel', difficulty: 'medium', type: 'scenario',
  question_text: 'سيناريو: لديك بيانات في العمود A من A1 إلى A100 وتريد حساب المتوسط الحسابي للقيم الأكبر من 50 فقط. أي تركيبة دوال تستخدم؟',
  options: JSON.stringify([
    { id: 'a', text: '=AVERAGE(A1:A100)' },
    { id: 'b', text: '=AVERAGEIF(A1:A100,">50")' },
    { id: 'c', text: '=SUM(A1:A100)/COUNT(A1:A100)' },
    { id: 'd', text: '=SUMIF(A1:A100,">50")/COUNTIF(A1:A100,">50")' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'AVERAGEIF تحسب متوسط القيم التي تُحقق الشرط. الخيار د صحيح رياضياً لكن AVERAGEIF أكثر إيجازاً وهي الأمثل.',
},
{
  program: 'excel', difficulty: 'medium', type: 'mcq',
  question_text: 'في Microsoft Excel، ما وظيفة الـ Pivot Table (الجدول المحوري)؟',
  options: JSON.stringify([
    { id: 'a', text: 'تحويل الجدول إلى مخطط بياني' },
    { id: 'b', text: 'تلخيص وتحليل كميات كبيرة من البيانات بشكل تفاعلي' },
    { id: 'c', text: 'ترتيب البيانات أبجدياً' },
    { id: 'd', text: 'تصفية الصفوف الفارغة' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'Pivot Table أداة قوية لتلخيص البيانات وتحليلها وعرضها من زوايا مختلفة دون تعديل البيانات الأصلية.',
},
{
  program: 'excel', difficulty: 'medium', type: 'multi',
  question_text: 'أي من العمليات التالية يمكن تطبيقها من خلال ميزة Conditional Formatting في Microsoft Excel؟ (اختر جميع الإجابات الصحيحة)',
  options: JSON.stringify([
    { id: 'a', text: 'تلوين الخلايا بناءً على قيمتها' },
    { id: 'b', text: 'إضافة أشرطة بيانات داخل الخلايا' },
    { id: 'c', text: 'عرض أيقونات ترتيب داخل الخلايا' },
    { id: 'd', text: 'تغيير قيمة الخلية تلقائياً' },
    { id: 'e', text: 'إبراز القيم المكررة (Duplicate Values)' }
  ]),
  correct_answer: JSON.stringify(['a', 'b', 'c', 'e']),
  explanation: 'Conditional Formatting يُغيّر التنسيق (اللون، الأشرطة، الأيقونات) بناءً على شروط، لكن لا يُغيّر القيم نفسها.',
},
{
  program: 'excel', difficulty: 'medium', type: 'order',
  question_text: 'رتّب خطوات إنشاء مخطط بياني (Chart) في Microsoft Excel بالترتيب الصحيح:',
  options: JSON.stringify([
    { id: '1', text: 'تحديد نطاق البيانات المراد تمثيلها بيانياً' },
    { id: '2', text: 'الانتقال إلى تبويب Insert' },
    { id: '3', text: 'اختيار نوع المخطط المناسب' },
    { id: '4', text: 'النقر على أمر Chart أو Recommended Charts' }
  ]),
  correct_answer: JSON.stringify(['1', '2', '4', '3']),
  explanation: 'تحديد البيانات أولاً، ثم Insert، ثم النقر على Charts، ثم اختيار النوع.',
},
{
  program: 'excel', difficulty: 'medium', type: 'short',
  question_text: 'ما اسم الميزة في Microsoft Excel التي تُتيح تحليل البيانات بشكل فوري وتظهر كزر صغير عند تحديد نطاق بيانات؟',
  options: null,
  correct_answer: JSON.stringify(['quick analysis', 'التحليل السريع']),
  explanation: 'ميزة Quick Analysis (التحليل السريع) تظهر عند تحديد نطاق بيانات وتُتيح تطبيق التنسيق الشرطي والمخططات والإجماليات بنقرة واحدة.',
},

// --- HARD (5 questions) ---
{
  program: 'excel', difficulty: 'hard', type: 'scenario',
  question_text: 'سيناريو متقدم: لديك جدول مبيعات يحتوي على: عمود المنتج (A)، عمود المنطقة (B)، عمود المبيعات (C). تريد إيجاد إجمالي مبيعات "المنتج أ" في "المنطقة الشمالية" فقط. أي دالة تستخدم؟',
  options: JSON.stringify([
    { id: 'a', text: '=SUMIF(A:A,"المنتج أ",C:C)' },
    { id: 'b', text: '=SUMIFS(C:C,A:A,"المنتج أ",B:B,"المنطقة الشمالية")' },
    { id: 'c', text: '=COUNTIFS(A:A,"المنتج أ",B:B,"المنطقة الشمالية")' },
    { id: 'd', text: '=VLOOKUP("المنتج أ",A:C,3,FALSE)' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'SUMIFS تجمع بناءً على شروط متعددة. التركيب: =SUMIFS(نطاق_الجمع, نطاق_الشرط1, الشرط1, نطاق_الشرط2, الشرط2)',
},
{
  program: 'excel', difficulty: 'hard', type: 'mcq',
  question_text: 'في Microsoft Excel، ما الفرق بين الدالتين INDEX و MATCH وكيف تُستخدمان معاً؟',
  options: JSON.stringify([
    { id: 'a', text: 'INDEX تجد موقع قيمة، وMATCH تُرجع قيمة من موقع محدد، وتُستخدمان بشكل منفصل' },
    { id: 'b', text: 'INDEX تُرجع قيمة من موقع محدد في جدول، وMATCH تجد رقم موضع قيمة، وتُدمجان لإنشاء بحث مرن أكثر من VLOOKUP' },
    { id: 'c', text: 'كلتاهما تؤديان وظيفة VLOOKUP نفسها تماماً' },
    { id: 'd', text: 'MATCH أداة رسم بياني وINDEX للفهرسة' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: '=INDEX(نطاق,MATCH(قيمة_البحث,عمود_البحث,0)) يُتيح البحث في أي اتجاه وهو أكثر مرونة من VLOOKUP.',
},
{
  program: 'excel', difficulty: 'hard', type: 'mcq',
  question_text: 'في Microsoft Excel، ما المقصود بـ Array Formula (صيغة الصفيف) وكيف تُدخلها؟',
  options: JSON.stringify([
    { id: 'a', text: 'صيغة عادية تُدخل بالضغط على Enter فقط' },
    { id: 'b', text: 'صيغة تعمل على نطاق كامل من القيم دفعة واحدة وتُدخل بالضغط على Ctrl+Shift+Enter' },
    { id: 'c', text: 'صيغة خاصة بجداول المحاور (Pivot Tables)' },
    { id: 'd', text: 'صيغة تُستخدم لترتيب البيانات' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'صيغ الصفيف (Array Formulas) تُنفَّذ على نطاق كامل دفعة واحدة، وتُدخَل بـ Ctrl+Shift+Enter وتظهر بين {} في شريط الصيغة.',
},
{
  program: 'excel', difficulty: 'hard', type: 'scenario',
  question_text: 'سيناريو متقدم: تريد أن تُحذّر المستخدم بشكل تلقائي إذا أدخل قيمة خارج نطاق معين في خلية محددة. أي ميزة تستخدم؟',
  options: JSON.stringify([
    { id: 'a', text: 'Conditional Formatting' },
    { id: 'b', text: 'Data Validation مع تخصيص رسالة خطأ' },
    { id: 'c', text: 'صيغة IF مع تنبيه يدوي' },
    { id: 'd', text: 'Macro مخصصة' }
  ]),
  correct_answer: JSON.stringify('b'),
  explanation: 'Data Validation (من تبويب Data) يُتيح تحديد قواعد إدخال البيانات وعرض رسالة خطأ مخصصة عند انتهاكها.',
},
{
  program: 'excel', difficulty: 'hard', type: 'multi',
  question_text: 'أي من العبارات التالية صحيحة بخصوص الدالة XLOOKUP في Microsoft Excel 365؟ (اختر جميع الإجابات الصحيحة)',
  options: JSON.stringify([
    { id: 'a', text: 'تستطيع البحث من اليمين إلى اليسار (عكس VLOOKUP)' },
    { id: 'b', text: 'تُرجع قيمة افتراضية عند عدم إيجاد النتيجة' },
    { id: 'c', text: 'تعمل فقط مع النصوص لا الأرقام' },
    { id: 'd', text: 'تستطيع إرجاع نطاق كامل من النتائج' },
    { id: 'e', text: 'متوفرة في جميع إصدارات Excel منذ 2007' }
  ]),
  correct_answer: JSON.stringify(['a', 'b', 'd']),
  explanation: 'XLOOKUP تتفوق على VLOOKUP بقدرتها على البحث في أي اتجاه، وإرجاع قيمة افتراضية، وإرجاع نطاقات. لكنها متوفرة فقط في Excel 365 وExcel 2021.',
},

];

const insertQuestion = db.prepare(`
  INSERT INTO question_bank (program, difficulty, type, question_text, options, correct_answer, explanation, image_path, points)
  VALUES (@program, @difficulty, @type, @question_text, @options, @correct_answer, @explanation, @image_path, @points)
`);

const insertMany = db.transaction((qs) => {
  for (const q of qs) {
    insertQuestion.run({
      program: q.program,
      difficulty: q.difficulty,
      type: q.type,
      question_text: q.question_text,
      options: q.options || null,
      correct_answer: q.correct_answer,
      explanation: q.explanation || null,
      image_path: q.image_path || null,
      points: q.points || 1,
    });
  }
});

insertMany(questions);
console.log(`✅ ${questions.length} questions inserted into question bank`);

// ============================================================
// DEFAULT EXAM
// ============================================================
const insertExam = db.prepare(`
  INSERT OR IGNORE INTO exams (id, title, instructions, total_questions, total_points,
    violation_penalty, violation_timeout_seconds, allow_retry, show_answers_after, is_active, created_by)
  VALUES (1, ?, ?, 20, 20, 1, 5, 1, 1, 1, 1)
`);

const instructions = `مرحباً بك في الفرض التقييمي الخاص بمهارات استخدام حزمة Microsoft Office.

يتكون الاختبار من 20 سؤالاً في البرامج التالية:
• Microsoft Word — معالجة النصوص
• Microsoft PowerPoint — العروض التقديمية
• Microsoft Excel — الجداول الإلكترونية

العلامة الإجمالية: 20 نقطة.

يرجى قراءة كل سؤال بعناية واختيار الإجابة المناسبة.`;

insertExam.run('الفرض التقييمي — مهارات Microsoft Office', instructions);
console.log('✅ Default exam created');

console.log('\n🎉 Database initialized successfully!');
console.log('   Admin credentials: admin / admin123');
console.log('   Database location:', DB_PATH);

db.close();
