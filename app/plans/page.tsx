"use client";

import { useStore } from "@/lib/store";

const PLANS = [
  {
    id: "free",
    name: "無料プラン",
    price: "0円",
    features: ["閲覧・投稿・投票", "公式杯へのエントリー（今だけ無料）", "月3投稿まで", "写真は1投稿3枚まで"],
  },
  {
    id: "member",
    name: "会員プラン",
    price: "月額550円",
    featured: true,
    features: [
      "毎月のグランプリへのエントリー資格（公式杯は今だけ無料、ユーザー杯は会員限定）",
      "投稿数・写真枚数が無制限",
      "会員マーク表示",
      "最初の100人はFOUNDING MEMBERバッジ恒久表示",
      "工具価格ウォッチ（近日追加）",
      "表示広告なし",
    ],
  },
  {
    id: "host",
    name: "HOSTプラン",
    price: "月額2,980円",
    features: [
      "会員プランの全特典",
      "自分の名前の「◯◯杯」グランプリを主催可能",
      "ユーザー杯の優勝バッジ（銀）を授与",
    ],
  },
] as const;

export default function PlansPage() {
  const { me } = useStore();
  return (
    <main className="page">
      <h1>プラン</h1>
      <div className="notice">
        現在はフェーズ1（無料公開）のため、決済はまだ接続されていません。
        有料プランの申し込み開始は、準備が整い次第お知らせします。
        公式グランプリの主催者（招待制）からは料金をいただきません。
        公式杯へのエントリーは今だけ無料です。ユーザー杯へのエントリーは会員限定です。
      </div>
      {PLANS.map((plan) => (
        <section key={plan.id} className={`plan-card ${"featured" in plan && plan.featured ? "featured" : ""}`}>
          <div className="muted">{plan.name}</div>
          <div className="plan-price">{plan.price}</div>
          <ul>
            {plan.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          {me?.plan === plan.id ? (
            <button className="btn sub" disabled>
              現在のプラン
            </button>
          ) : plan.id === "free" ? (
            <button className="btn sub" disabled>
              登録後すぐに利用可能
            </button>
          ) : (
            <button className="btn" disabled>
              近日開始（決済未接続）
            </button>
          )}
        </section>
      ))}
      <p className="muted">
        価格は税込。課金開始時には特定商取引法に基づく表記を掲載し、解約はいつでも可能です。
      </p>
    </main>
  );
}
