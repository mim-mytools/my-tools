// 機能フラグ
//
// アフィリエイトリンク（2026-12-23 ユーザー決定で無効化）:
// 現在は工具タグからAmazon/楽天の購入リンクを生成・表示しない。
// 環境変数 NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG / NEXT_PUBLIC_RAKUTEN_AFFILIATE_ID
// が設定されていてもリンクは出ない。
// 再有効化する場合は、このフラグを true にし、環境変数にIDを設定した上で、
// app/pr・app/privacy の表記をアフィリエイト掲載前提に戻すこと。
export const AFFILIATE_LINKS_ENABLED = false;
