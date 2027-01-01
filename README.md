# Zinok — مساحة عمل الوكلاء الذكية

واجهة عربية احترافية متكاملة لإدارة الوكلاء الذكيين والمحادثات والمهام والمكتبة والمهارات.

> **الحالة:** واجهة أمامية بالكامل (Client-only SPA). لا يوجد خادم ولا استدعاءات ذكاء اصطناعي —
> الردود تُولَّد محلياً في `src/utils/workspaceLogic.ts` (`generateContextualReply`).
> لا حاجة إلى `GEMINI_API_KEY` أو أي متغيّرات بيئة.

## التشغيل محلياً

**المتطلّبات:** Node.js ≥ 20

```bash
npm install
npm run dev        # http://localhost:3000
```

## الأوامر

| الأمر | الوظيفة |
| :--- | :--- |
| `npm run dev` | خادم التطوير (منفذ 3000) |
| `npm run build` | بناء الإنتاج إلى `dist/` |
| `npm run preview` | معاينة بناء الإنتاج |
| `npm run typecheck` | تحقّق أنواع كامل (`tsc --noEmit`) |
| `npm test` | اختبارات الوحدة (`node --test` عبر `tsx`) |
| `npm run verify` | `typecheck` + `test` |

## بنية المشروع

```
src/
  App.tsx                 الموجّه الأعلى (view switcher)
  index.css               متغيّرات التصميم (Design Tokens) + Tailwind v4
  components/             عروض مساحة العمل (Sidebar, Home, Agent, Tasks, …)
  features/               وحدات معزولة: agents, auth, inbox, library, marketplace,
                          memory, onboarding, projects, settings, skills, tasks
  store/                  مخازن zustand (useWorkspaceStore, useInboxStore)
  lib/                    تكامل Firebase (مصادقة + ملف المستخدم فقط)
  i18n/                   تهيئة i18next (ar/en)
  utils/                  منطق نقي قابل للاختبار
```

## ملاحظات معمارية

- **عزل بيانات المستخدم:** التخزين المحلي مُقسَّم حسب هوية المستخدم (`zinok-workspace-v1::user:<id>`)
  بينما السجلّات العامة للجهاز (`authAccounts` / `authUser`) منفصلة في `::device`.
  راجع `src/store/persistScope.ts`.
- **الاختبارات:** `*.test.ts` بجانب كل وحدة منطق، تُشغَّل بـ `node:test` (بدون أي تبعية إضافية).
- **المراجع البصرية:** صور المرجع في `docs/reference/aistudio/` (محليّة، غير مُتتبَّعة في git).

