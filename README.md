# 食养资料库 (macrobiotic)

Next.js 15 (App Router) · Tailwind CSS · Prisma + Neon Postgres · Auth.js v5 (Google)

A reference site for ingredients (阴阳 color scale, 五行, 功效), recipes (做法, 食材, 功效, 适用症状) and symptom search (喉咙痛 → recipes).

## Run

```bash
npm install
cp .env.example .env        # fill in the secrets, and your email in ADMIN_EMAILS
npx prisma db push          # create the tables (use a NEW Neon database)
npm run seed                # optional: a few sample ingredients / recipes
npm run dev
```

## Setup notes

- **Neon**: `DATABASE_URL` = pooled connection string, `DIRECT_URL` = direct (non-pooler) one, used for `db push`.
- **Auth secret**: `npx auth secret` generates `AUTH_SECRET`.
- **Google login**: set `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` (redirect URI: `http://localhost:3000/api/auth/callback/google`, plus your Vercel domain's `/api/auth/callback/google`).
- **First admin**: emails in `ADMIN_EMAILS` are always active admins. Everyone else who signs in waits on `/pending` until an admin approves them in 用户管理.

## Roles

| | 管理员 ADMIN | 编辑 EDITOR | 用户 USER |
|---|---|---|---|
| View / search | ✓ | ✓ | ✓ |
| Add / edit ingredients & recipes | saves directly | saves directly | sends a request |
| Delete ingredients & recipes | ✓ | ✓ | |
| Approve / reject / undo requests | ✓ | | |
| Approve accounts, set roles | ✓ | | |

- Users can withdraw (撤回) a request while it is still pending, on 我的申请.
- Admins can undo (撤销) an approved request: an added item is deleted, an edit is put back to how it was before.

## Data

- **阴阳** is a color scale stored as 0–10 (`YIN_YANG` in `lib/utils.ts`): 紫外线 · 紫色 · 蓝色 · 青色 (阴) · 白色 · 黄色 · 橙色 (中庸) · 红色 · 褐色 · 黑色 · 远红外线 (阳). Change the grouping in `YY_GROUPS`.
- A recipe links its ingredients by name; a name not in the library yet is added as a new ingredient (fill in 阴阳 / 五行 later). An ingredient used by a recipe can't be deleted.
- An ingredient page lists every recipe that uses it; a recipe page shows its overall 阴阳 (average of its ingredients) and which 五行 it covers.
- 对症查询 matches symptom tags (also when the search is a sentence like 「我喉咙痛」), then recipes / ingredients whose 功效 mention the words.
