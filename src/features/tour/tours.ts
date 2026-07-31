/**
 * Role tour content.
 *
 * Copy and targets only — no mechanics. Each tour is 5–6 steps, and every step
 * says *what decision the area supports*, not what the component is called.
 * "這是 KPI 區塊" teaches nothing; "先看這裡，再決定要不要細查" teaches the job.
 *
 * Register conventions, matching the platform's three audiences:
 *   L1  a fund manager reading other people's money professionally — direct,
 *       operational, no reassurance they did not ask for.
 *   L2  an HR or management user who is not a finance specialist — plain
 *       language, and explicit about the privacy boundary they are working in.
 *   L3  an employee reading their own money — second person, concrete, and
 *       about what it means for them personally.
 *
 * Mascot appears on three cards per tour at most: the opening, one middle beat
 * worth a flourish, and the finish. A character on every step is wallpaper.
 */

import { ANCHOR } from '@/features/tour/anchors';
import type { TourDefinition } from '@/features/tour/tourModel';
import type { RoleKey } from '@/domain/types';

const L1_TOUR: TourDefinition = {
  startRoute: '/l1/overview',
  steps: [
    {
      id: 'nav',
      target: ANCHOR.nav,
      route: '/l1/overview',
      headline: '你的工作分成六區',
      body: '總覽、機構、投資組合、交易作業、市場模擬與系統設定 — 依 L1 投研管理的權限顯示。',
      placement: 'bottom',
      pose: 'presenting',
    },
    {
      id: 'kpi',
      target: ANCHOR.l1Kpi,
      route: '/l1/overview',
      headline: '先看這一行再決定要查什麼',
      body: '平台總 AUM、有效機構數、投資人數與未處理警示，三十秒內判斷今天有沒有事要處理。',
      placement: 'bottom',
    },
    {
      id: 'alerts',
      target: ANCHOR.l1Alerts,
      route: '/l1/overview',
      headline: 'Alpha 會主動告訴你哪裡要看',
      body: '配置偏離、資產下滑或資料過舊時，這裡會直接說明原因與影響範圍，而不只是顯示一個數字。',
      placement: 'bottom',
    },
    {
      id: 'organizations',
      target: ANCHOR.l1Organizations,
      route: '/l1/overview',
      headline: '從機構層級往下追',
      body: '每個客戶機構的資產與成長並列，點進去可看員工、配置與 AUM 歷史。',
      placement: 'top',
    },
    {
      id: 'advice',
      target: ANCHOR.l1Advice,
      route: '/l1/portfolios/advice',
      headline: '偏離要修正時，從這裡試算',
      body: '建議試算會產生標的層級的交易建議，確認後可直接轉成交易批次。',
      placement: 'bottom',
      pose: 'guiding-left',
    },
    {
      id: 'tools',
      target: ANCHOR.shellTools,
      headline: '搜尋、通知與說明一直都在',
      body: '⌘K 可直接跳到任何機構、員工或模型；通知會連到你有權限處理的頁面。',
      placement: 'bottom',
    },
  ],
  completion: {
    headline: '導覽完成！',
    body: '你可以隨時從「說明」或使用者選單重新查看功能導覽。',
  },
};

const L2_TOUR: TourDefinition = {
  startRoute: '/l2/overview',
  steps: [
    {
      id: 'kpi',
      target: ANCHOR.l2Kpi,
      route: '/l2/overview',
      headline: '公司退休福利的整體狀況',
      body: '投資總資產、員工自提金額、參與率與資金來源結構，一行看完。',
      placement: 'bottom',
      pose: 'presenting',
    },
    {
      id: 'coverage',
      target: ANCHOR.l2Coverage,
      route: '/l2/overview',
      headline: '參與率是最值得盯的數字',
      body: '它代表有多少同事真的用到這項福利；偏低或某個部門落後時，Alpha 會在上方直接說明。',
      placement: 'bottom',
    },
    {
      id: 'people',
      target: ANCHOR.l2People,
      route: '/l2/people',
      headline: '看得到投資狀況，看不到個人身分',
      body: '員工以 EMP-001 這類代號顯示。你可以掌握提撥與投資概況，但個人姓名不會提供給公司端。',
      placement: 'bottom',
      pose: 'peeking',
    },
    {
      id: 'evp',
      target: ANCHOR.l2Evp,
      route: '/l2/plan/evp',
      headline: '把福利換算成留才效益',
      body: '輸入人數、年薪與離職率，試算這筆投入能降低多少離職成本、幾年回本。',
      placement: 'bottom',
    },
    {
      id: 'tools',
      target: ANCHOR.shellTools,
      headline: '搜尋、通知與說明',
      body: '⌘K 可搜尋員工與投組模型，說明裡有常見問題與目前頁面的用途。',
      placement: 'bottom',
    },
  ],
  completion: {
    headline: '導覽完成！',
    body: '你可以隨時從「說明」或使用者選單重新查看功能導覽。',
  },
};

const L3_TOUR: TourDefinition = {
  startRoute: '/l3/plan',
  steps: [
    {
      id: 'assets',
      target: ANCHOR.l3Assets,
      route: '/l3/plan',
      headline: '這是你目前累積的退休資產',
      body: '公司提撥、你的自提與投資成長全部加總後的金額，每月結算後更新。',
      placement: 'bottom',
      pose: 'presenting',
    },
    {
      id: 'employer',
      target: ANCHOR.l3Employer,
      route: '/l3/plan',
      headline: '其中有一大部分是公司幫你出的',
      body: '這筆錢不需要你額外負擔，是公司退休福利直接投入到你的帳戶裡。',
      placement: 'right',
    },
    {
      id: 'composition',
      target: ANCHOR.l3Composition,
      route: '/l3/plan',
      headline: '錢從哪裡來，一眼看得出來',
      body: '藍色是公司提撥、深藍是你的自提、紫色是投資成長，三塊加起來就是你的總資產。',
      placement: 'left',
    },
    {
      id: 'progress',
      target: ANCHOR.l3Progress,
      route: '/l3/plan',
      headline: '離目標還有多遠，什麼時候會到',
      body: '依目前的投入與報酬假設推估達成年齡；這是估算值，會隨你的投入與市場變化更新。',
      placement: 'top',
    },
    {
      id: 'recommendation',
      target: ANCHOR.l3Recommendation,
      route: '/l3/plan',
      headline: '想更快一點，可以從這裡調整',
      body: '每月多投入一些，會讓退休時的預估資產差多少 — 金額都幫你算好了。',
      placement: 'top',
      pose: 'guiding-right',
    },
    {
      id: 'tools',
      target: ANCHOR.l3Tools,
      route: '/l3/planning/retirement',
      headline: '想自己試算也可以',
      body: '規劃工具可以調整年齡、投入與報酬假設，也能試算退休後每月能領多久。',
      placement: 'bottom',
    },
  ],
  completion: {
    headline: '導覽完成！',
    body: '你可以隨時從「說明」或使用者選單重新查看功能導覽。',
  },
};

export const TOURS: Record<RoleKey, TourDefinition> = {
  L1: L1_TOUR,
  L2: L2_TOUR,
  L3: L3_TOUR,
};
