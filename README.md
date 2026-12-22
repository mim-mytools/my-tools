# MY TOOLS Web版（フェーズ1：無料公開）

工具箱写真コミュニティ「MY TOOLS」の公開用Webアプリ。Next.js (App Router / TypeScript) + Supabase、PWA対応（ホーム画面追加可）。
フェーズ1は課金なし。会員プラン（550円）・HOSTプラン（2,980円）は紹介のみで決済未接続。

## ローカル起動

```bash
npm install
npm run dev
```

http://localhost:3000 を開く。環境変数が未設定でもサンプルデータで全画面が動きます（デモモード。登録・投稿は端末内のみ保存）。

## Supabaseプロジェクト作成手順

1. https://supabase.com でアカウント作成 → New project（リージョンは Tokyo 推奨）
2. SQL Editor に `supabase/schema.sql` の中身を貼って実行
3. Storage で公開バケット `post-images` を作成（Public bucket にチェック）
4. Authentication > Providers で Email を有効化（確認メールは任意でオフ可）
5. Settings > API から Project URL と anon key をコピー

## 環境変数

`.env.example` を `.env.local` にコピーして値を入れる。

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG=   # フェーズ3
NEXT_PUBLIC_RAKUTEN_AFFILIATE_ID=   # フェーズ3
```

## Vercelデプロイ手順

1. このフォルダをGitHubリポジトリにpush
2. https://vercel.com でアカウント作成 → Add New > Project → リポジトリを選択
3. Environment Variables に上記2つ（Supabase URL / anon key）を登録
4. Deploy。発行されたURLが公開URL
5. 独自ドメインは Settings > Domains から追加（ドメイン取得は別途）

注意：Vercel無料（Hobby）は非商用限定、Supabase無料は1週間無操作で一時停止。課金開始時（フェーズ2）に有料プランへ移行すること。

## 構成

- `app/` 画面（ホーム新着/人気/フォロー、投稿詳細、投稿作成、検索、お気に入り、マイページ、グランプリ、プラン、規約・プライバシー・PR表記、ログイン）
- `lib/store.tsx` 状態管理。Supabase接続時は実データ取得＋書き込み、未接続時はサンプル＋localStorage
- `lib/sample-data.ts` サンプル投稿（「サンプル投稿」と表示区別）
- `supabase/schema.sql` テーブル定義＋RLSポリシー（profiles, posts, post_images, likes, saves, follows, comments, contests, contest_entries, contest_votes, reports, blocks）
- `public/manifest.json` + `public/icons/` PWA対応

## フェーズ2以降の残課題

- Stripe決済接続（550円 / HOST 2,980円）、特商法表記ページ追加
- plan変更をサーバー側（Webhook）でのみ許可するようRLS強化
- アフィリエイトID接続（Amazonアソシエイト / 楽天アフィリエイト審査後）
- 公式杯の作成・優勝バッジ付与の運営画面（現状はSupabaseダッシュボードから手動）
- 通報の確認・対応フロー
