# Design By Choice

האתר של Design By Choice, סטודיו לעיצוב פנים.
בנוי ב-**Next.js 16** ורץ על **Cloudflare Workers**.

- אתר חי: https://design-by-choice.design-by-choice.workers.dev
- אין דומיין משלו כרגע. הכתובת מוגדרת במקום אחד: `src/lib/site.ts`

## איך זה עובד

```
גולש ──► Cloudflare Worker (האתר)
              │
              ├── public/            תמונות וסרטונים קבועים של האתר (בתוך הקוד, ב-git)
              │
              └── Workers KV         תוכן שהמנהל עורך (לא ב-git):
                    ├── content/projects.json   פרויקטים בפורטפוליו
                    ├── content/blog.json       תוכן הבלוג
                    ├── content-history/...     גיבוי אוטומטי של כל שמירה (90 יום)
                    └── uploads/...             תמונות שהועלו בדף הניהול
```

**חשוב:** כל מה שהמנהל מעדכן (טקסטים, פרויקטים, תמונות) נשמר ישר ב-Cloudflare ומופיע באתר מיד.
הוא **לא** נכנס ל-git ולא דורש העלאת קוד מחדש. העלאת קוד חדשה לא מוחקת את התוכן.

## דף הניהול

`/admin`: כניסה עם סיסמה, ומשם:
- **Portfolio**: הוספה ועריכה של פרויקטים ותמונות
- **From Us to You**: עריכת הבלוג

## מבנה הקוד

```
src/
├── app/                      דפים (כל תיקייה = כתובת באתר)
│   ├── page.tsx              דף הבית
│   ├── about/  blog/  portfolio/  services/  technology/  virtual-experience/
│   ├── admin/                דף כניסה ללוח הניהול
│   ├── portfolio/admin/      עריכת פורטפוליו
│   ├── blog/admin/           עריכת בלוג
│   ├── api/                  צד שרת (מאובטח)
│   │   ├── auth/             התחברות / התנתקות / בדיקת חיבור
│   │   ├── content/[key]/    קריאה ושמירה של תוכן (שמירה רק למנהל)
│   │   └── upload/           העלאת תמונות (רק למנהל)
│   └── media/[...path]/      הגשת תמונות שהועלו מ-KV
├── components/               רכיבי עיצוב לפי אזור (about, blog, services...)
├── context/BlogContext.tsx   נתוני הבלוג וברירות המחדל שלו
└── lib/
    ├── api.ts                פונקציות שהדפדפן משתמש בהן מול ה-API
    └── server/               קוד שרת בלבד: אימות, אחסון, בדיקות תקינות

public/                       תמונות, סרטונים ופונטים קבועים
scripts/                      סקריפטים חד-פעמיים (העברה מ-Supabase)
docs/                         תיעוד: DEPLOY.md (העלאה ל-Cloudflare), SEO.md
wrangler.jsonc                הגדרות Cloudflare (KV, הגבלת ניסיונות התחברות)
open-next.config.ts           הגדרות המתאם בין Next.js ל-Cloudflare
```

## פיתוח מקומי

```bash
npm install
cp .dev.vars.example .dev.vars    # סיסמת מנהל מקומית
npm run dev                       # http://localhost:3000
```

| פקודה | מה היא עושה |
|---|---|
| `npm run dev` | שרת פיתוח מקומי (עם KV מקומי) |
| `npm run preview` | בנייה אמיתית והרצה בסביבת Cloudflare במחשב |
| `npm run deploy` | בנייה והעלאה לאוויר |
| `npm run typecheck` | בדיקת TypeScript |
| `npm run cf-typegen` | עדכון טיפוסים אחרי שינוי ב-`wrangler.jsonc` |

## העלאה לאוויר

**אוטומטי:** כל push ל-`main` עולה לאתר לבד (GitHub Actions, לשונית Actions בריפו).

**ידני:** `npm run deploy`

הוראות מלאות (חשבון, סיסמאות, דומיין, העלאה אוטומטית מ-GitHub): [docs/DEPLOY.md](docs/DEPLOY.md)

## אבטחה בקצרה

- סיסמת המנהל וסוד החתימה הם Secrets ב-Cloudflare ואף פעם לא בקוד (הריפו ציבורי!)
- `.dev.vars` ו-`.env*` לא עולים ל-git
- כל שמירה והעלאה נבדקת בשרת: התחברות, אותו אתר, סוג קובץ אמיתי
- פרטים: [docs/DEPLOY.md#אבטחה](docs/DEPLOY.md)
