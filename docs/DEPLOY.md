# העלאה ל-Cloudflare (מעבר מ-Render)

האתר רץ על **Cloudflare Workers**. התמונות והתוכן שעורכים בדף הניהול נשמרים ב-**Workers KV**. הכל בתוכנית החינמית, בלי כרטיס אשראי.

## מה איפה

| מה | איפה |
|---|---|
| קוד האתר | Cloudflare Worker בשם `design-by-choice` |
| תמונות וסרטונים קבועים (`public/`) | Static Assets של ה-Worker (עד 25MB לקובץ) |
| תמונות שמעלים בדף הניהול | KV (`MEDIA`) תחת `uploads/` |
| תוכן הפורטפוליו והבלוג (JSON) | KV (`MEDIA`) תחת `content/` |
| גיבוי של כל שמירה (נשמר 90 יום) | KV (`MEDIA`) תחת `content-history/` |

## הגדרה ראשונה (פעם אחת)

```bash
npm install
npx wrangler login                       # מתחבר לחשבון Cloudflare בדפדפן

npx wrangler kv namespace create MEDIA   # רק בחשבון חדש. לעדכן את ה-id ב-wrangler.jsonc

# סודות. לא נשמרים בקוד!
npx wrangler secret put ADMIN_PASSWORD   # סיסמה חזקה חדשה לדף הניהול
openssl rand -hex 32                     # מייצר מחרוזת אקראית; להעתיק אותה
npx wrangler secret put SESSION_SECRET   # להדביק את המחרוזת
```

### העברת התוכן והתמונות מ-Supabase

```bash
SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=xxxx npm run migrate:supabase -- --dry-run   # בדיקה
SUPABASE_URL=https://xxxx.supabase.co SUPABASE_ANON_KEY=xxxx npm run migrate:supabase               # העברה
```

הסקריפט מוריד את כל הפרויקטים, הבלוג והתמונות, מעלה אותם ל-KV ומעדכן את הקישורים. עותק גיבוי נשמר בתיקייה `migration/`.

## העלאה לאוויר

```bash
npm run deploy
```

### העלאה אוטומטית מ-GitHub

כל push ל-`main` מעלה את האתר לבד, דרך GitHub Actions (`.github/workflows/deploy.yml`).
אפשר לראות כל העלאה בלשונית **Actions** בריפו, ולהריץ ידנית עם **Run workflow**.

ההגדרות בריפו (Settings → Secrets and variables → Actions):
- סוד `CLOUDFLARE_API_TOKEN`: טוקן מ-Cloudflare (My Profile → API Tokens → Create Token → תבנית **Edit Cloudflare Workers**)
- משתנה `CLOUDFLARE_ACCOUNT_ID`: מזהה החשבון ב-Cloudflare

אם ההעלאה נכשלת (למשל שגיאת TypeScript), האתר החי נשאר בגרסה הקודמת ולא נפגע.

### כתובת האתר

כרגע האתר רץ על כתובת חינמית של Cloudflare: `https://design-by-choice.design-by-choice.workers.dev`.
(הדומיין designbychoice.com שייך למישהו אחר ואינו בשימוש.)

אם בעתיד קונים דומיין:
1. ב-Cloudflare: **Add a domain**, ואז לשנות את ה-nameservers אצל רשם הדומיין.
2. Worker → **Settings → Domains & Routes → Add → Custom domain** → הדומיין החדש, ואחר כך גם `www.` שלו.
3. לעדכן את הכתובת ב-`src/lib/site.ts` ולהריץ `npm run deploy` (חשוב ל-SEO).

## פיתוח מקומי

```bash
cp .dev.vars.example .dev.vars     # סיסמה מקומית
npm run dev                        # http://localhost:3000, עם KV מקומי
npm run preview                    # בדיקה של הבנייה האמיתית בסביבה של Cloudflare
```

## אבטחה

- **הסיסמה** נשמרת כ-Secret ב-Cloudflare, לא בקוד. ההתחברות נבדקת בשרת.
- **ההתחברות** נשמרת בעוגייה חתומה (HMAC) מסוג HttpOnly + Secure + SameSite=Strict, שתוקפה 12 שעות.
- **ניסיונות התחברות** מוגבלים ל-5 בדקה לכל IP.
- **שמירה והעלאה** דורשות התחברות ובקשה מאותו אתר (הגנת CSRF).
- **העלאות:** נבדק תוכן הקובץ עצמו (magic bytes), כך שאפשר להעלות רק תמונות אמיתיות, עד 15MB.
- **בדיקת תוכן:** אי אפשר לשמור תמונות base64 או קישורי `javascript:`.
- **כותרות אבטחה:** CSP, HSTS, X-Frame-Options ועוד (ב-`next.config.ts`).
- **דפי הניהול** מסומנים `noindex` וחסומים ב-robots.txt.
- **החלפת סיסמה:** `npx wrangler secret put ADMIN_PASSWORD`. כדי לנתק את כל המחוברים צריך להחליף גם את `SESSION_SECRET`.
- **שחזור תוכן:** כל שמירה שומרת את הגרסה הקודמת ב-`content-history/`.

### מומלץ להוסיף (בלי קוד)

**Cloudflare Access** (חינם עד 50 משתמשים): Zero Trust → Access → Applications. מגינים על `<כתובת-האתר>/admin*`, `/portfolio/admin*`, `/blog/admin*`, `/api/upload` ו-`/api/auth/*` עם קוד שנשלח במייל. ככה יש שכבת אבטחה נוספת לפני הסיסמה.
