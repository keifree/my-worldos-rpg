# WorldOS // AIシミュレーション・テキストRPG

外部クラウド DB を使わず、ブラウザ内の `localStorage` で「世界観設定」と「複数セーブスロット」を管理する WorldOS 風 AI シミュレーション・テキストRPG です。ローカル環境（`localhost`）だけでなく、**Vercel 無料プラン（Hobby）へそのままデプロイして Antigravity を起動せずにいつでも遊べる構成**に対応しています。

## 主な特徴

- **1ターン＝1APIリクエスト設計**: `@google/genai` の Structured Outputs（`response_format` JSON Schema）により、物語描写・選択肢3件・更新された世界状態・ワールドニュース・ターン要約を単一リクエストで取得します。
- **トークン最適化（コンテキスト制御）**: プロンプトには「世界観データ」「現在の世界状態」「過去ターン要約（直近15件）」「直近3ターンの詳細ログ」「今回の行動」のみを送信し、履歴肥大によるトークン爆発を防ぎます。
- **ブラウザ保存（`localStorage`）＋ JSON バックアップ**:
  - サーバー側へファイルを書き込まないステートレス API 構成のため、Vercel の読み取り専用環境でもそのまま動作します。
  - 右下の「出力」ボタンで世界観＋セーブデータを 1 つの JSON ファイルとしてダウンロードでき、「読込」ボタンで別PC・別ブラウザへそのまま移行できます。
  - ローカルに `./data/slots/` が存在する場合は、初回アクセス時に自動で `localStorage` へ初期データを取り込みます。
- **簡易パスワード保護（`APP_ACCESS_PASSWORD`）**: 環境変数を設定するとアクセス認証画面が表示され、第三者による Gemini API キーの無断利用を防ぎます。
- **複数セーブスロット & AI シナリオジェネレーター**: 主人公名・ペルソナ・ステータス・スキル・所持品・開始状況まで設定して複数シナリオを並行進行できます。

## ローカル起動手順

1. `.env.example` をコピーして `.env.local` を作成します。

```env
GEMINI_API_KEY=your_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
# ローカルのみなら空欄でも可
APP_ACCESS_PASSWORD=
```

2. 依存パッケージをインストールして開発サーバーを起動します。

```bash
npm install
npm run dev
```

## Vercel（無料プラン）へのデプロイ手順

1. GitHub に **Private（非公開）リポジトリ** を作成し、このプロジェクトをプッシュします（`.env.local` は `.gitignore` で除外されるため安全です）。
2. [Vercel](https://vercel.com/) に GitHub アカウントでログインし、**「Add New...」→「Project」** から作成したリポジトリを Import します。
3. **Environment Variables** に以下を設定して **Deploy** をクリックします：
   - `GEMINI_API_KEY`: あなたの Gemini API キー
   - `GEMINI_MODEL`: `gemini-3.5-flash-lite`（または `gemini-4-hydrogen`）
   - `APP_ACCESS_PASSWORD`: **自分だけが知る任意のパスワード（必須推奨）**
4. デプロイ完了後に発行される URL（`https://xxxx.vercel.app`）をブラウザやスマホで開き、設定したパスワードを入力すれば、Antigravity や自宅 PC を起動せずにいつでも遊べます。
