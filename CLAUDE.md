# CLAUDE.md - אתר Aidlin Design (studio_wabsite)

אתר הסטודיו של Aidlin Design (הדפסת תלת-ממד בחומר קרמי), מתפרסם ב-GitHub Pages.
כתובת האתר: https://amitaidlin.github.io/studio_wabsite/ | ריפו: AmitAidlin/studio_wabsite

## איך לעבוד איתי
- לדבר בעברית ולפנות בלשון נקבה (כמו ב-CLAUDE.md הגלובלי).
- אני מעלה לבד דרך GitHub Desktop. אחרי כל שינוי באתר להזכיר: Commit ואז Push. שום דבר לא חי עד שאני עושה Push.
- לא לעשות commit/push בלי שביקשתי.
- טקסט האתר באנגלית (הלקוחות והאתר באנגלית), מחירים ב-₪.

## מבנה התיקייה
- שורש הריפו = **האתר הבנוי** ש-GitHub Pages מציג: `index.html`, `assets/`, `lovable-uploads/`, `.nojekyll`. לא לערוך ידנית, הקבצים נוצרים מחדש בכל בנייה.
- `site-source/` = קוד המקור (Vite + React + TypeScript + Tailwind + shadcn).
- `shop/` = **כל** ניהול החנות: `products.xlsx`, `product manage.md` (היסטוריית מכירות), ותיקייה לכל מוצר (למשל `black espresso/`) שבה: התמונות המקוריות, `edited/` (כל התמונות אחרי עריכה קלה, נוצרות אוטומטית) ו-`_web/` (**התמונות שאני בוחרת להעלאה לאתר**, מעתיקה לשם מתוך `edited/`).
- `archive/` = קבצים ישנים לעיון בלבד.
- `.claude/skills/` = `product-manage` (פרסום מוצרים) ו-`sold-products` (מכירות ומלאי).

## פקודות (מתוך `site-source`)
Node נמצא ב-`C:\Program Files\nodejs` ולפעמים לא ב-PATH. להריץ קודם: `$env:Path = "C:\Program Files\nodejs;" + $env:Path`
- `npm run dev` - פיתוח מקומי (פורט 8080).
- `npm run build` - בנייה ל-`site-source/dist` בלבד.
- `npm run update-shop` - קורא את האקסל, מכין תמונות, בונה ומעתיק את הבנייה לשורש הריפו. זו הדרך לפרסם שינויים (גם שינויי קוד), לא `build` לבד.
- בדיקת טיפוסים: `node node_modules\typescript\bin\tsc -p tsconfig.app.json --noEmit`

## החנות
- `shop/products.xlsx`, גיליון ראשון. עמודות: A שם קובץ תמונה, B שם, C תיאור, D מחיר ₪, E יחיד מסוגו (yes/no), F להציג באתר (yes/no), G כמות מלאי, H נמכרו, I אזל מהמלאי באתר (yes/no).
- **עמודה G (מלאי) היא רק שלי.** לעולם לא לנחש או לשנות אותה.
- **תיאורים:** כשעמודה C ריקה, אני כותבת את התיאור (באנגלית, באותו טון של הקיימים), בלי לשאול.
- לסמן באתר "אזל זמנית" (עמודה I = yes) רק אחרי שאישרתי.
- עמודה A = **שם תיקיית המוצר** ב-`shop/` (למשל `black espresso`). האתר מציג את כל התמונות שבתיקייה `shop/<תיקיית מוצר>/_web/` (לפי סדר שם הקובץ; הראשונה היא הראשית, ואם יש יותר מאחת מוצגות תמונות ממוזערות לבחירה). בלי תמונות ב-`_web` המוצר עדיין מתפרסם עם מקום שמור "Photo coming soon" ומדווח. לכל מוצר יש דף משלו (`#/products/<id>`) עם תמונה גדולה מלאה (בלי חיתוך, בכל יחס רוחב-גובה), חיצים, מונה, תמונות ממוזערות ומקשי החצים במקלדת. לא מעתיקים ולא מוחקים בשבילה תמונות ב-`_web`, היא בוחרת.
- תמונות גדולות ב-`_web` (מעל 1500px או 700KB) מוקטנות במקום ב-`update-shop` (הן עותקים מ-`edited/`).
- עריכה קלה אוטומטית לכל התמונות: `node scripts\edit-auto.mjs "<מקור>" "<יעד>.jpg" [--table]` (ניקוי קיר ואור רך), ואחריה גרייד עדין עם `photo-grader` (חשיפה -0.1, צללים +15, היילייטס -25). `--table` מנקה גם את השולחן (כתמים וקו) ומתאים רק למוצרים כהים/טרקוטה/חומים; **לא** למוצרים בצבע שמנת על שולחן לבן, כי אי אפשר להבדיל ביניהם והמוצר ייפגע. תוצאות נשמרות ב-`shop/<תיקייה>/edited/`. לא לדרוס מקורות.
- לא לכתוב לאקסל כשהוא פתוח (קיים `shop/~$products.xlsx`): לבקש ממני לשמור ולסגור.
- אין תשלום באתר: העגלה שולחת הזמנה במייל ל-Aidlin427@gmail.com (נושא "New order"). הנתונים נשמרים בדפדפן של הלקוח בלבד.

## כלי עריכת תמונה (skills `photo-toolkit` ו-`photo-grader`)
- מותקנים Python 3.12 (`%LOCALAPPDATA%\Programs\Python\Python312`) ו-RawTherapee 5.13 (`C:\Program Files\RawTherapee\5.13\rawtherapee-cli.exe`). חבילות ה-Python בסביבה וירטואלית מחוץ ל-OneDrive: `%LOCALAPPDATA%\photo-skills-venv\Scripts\python.exe`.
- הגרייד (`.claude/skills/photo-grader/scripts/grade.py`) מכוון צבע ואור (חשיפה, צללים, ווייבראנס) ולא מנקה רקע. סדר עבודה: קודם `edit-auto.mjs` (ניקוי קיר), ואחר כך אם צריך גרייד עדין. ב-JPG להיות שמרנית: לא לשרוף לבן.
- קבצי `config.toml` ו-`grading_params.json` חייבים להישמר ב-UTF-8 **בלי BOM** (ב-PowerShell: `[IO.File]::WriteAllText(path, text, (New-Object Text.UTF8Encoding $false))`).
- `convert.py` רק "מקשר" קובצי HEIC קטנים. להמרה אמיתית ל-JPG להשתמש ב-`pillow_heif` (`register_heif_opener`).

## פרויקטים ותערוכות
- `Projects & Exhibitions/projects.xlsx` (תמונות אופציונליות ב-`Projects & Exhibitions/photos`). עמודות: A סוג (Exhibition/Project/Award), B כותרת, C שנה, D מיקום, E תיאור, F תמונה, G קישור, H **מאושר להעלאה (yes/no)**.
- מתפרסמות רק שורות עם H = yes. לפני פרסום להציג לי את הרשימה ולקבל אישור. לא לאשר שורות בעצמי.
- קובץ קורות החיים נמצא באותה תיקייה אבל מכיל פרטים אישיים: לא לפרסם אותו ולא להעתיק ממנו פרטים אישיים (ת.ז., טלפון, כתובת). הוא ב-`.gitignore`.
- `npm run update-shop` מעדכן גם את הדף הזה.

## הערות טכניות
- האתר סטטי. ניווט עם `HashRouter` (כתובות כמו `#/products`), נתיבי קבצים יחסיים (`base: "./"`). אין להחזיר `BrowserRouter` או נתיבים שמתחילים ב-`/`.
- הקטלוג נוצר ל-`site-source/src/data/products.json` מהאקסל. לא לערוך אותו ידנית.
- דפי Admin/Auth/Supabase קיימים בקוד אבל לא בשימוש כרגע (אין שרת).
- התוכנית: מעבר עתידי לשרת אמיתי וחיבור Claude אליו לקריאת מכירות אוטומטית.
- שינוי נראה לעין: לוודא בצילום מסך (Edge headless או preview) לפני שמדווחים שזה עובד.
