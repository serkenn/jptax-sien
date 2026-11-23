import Anthropic from '@anthropic-ai/sdk';

export interface ReceiptAnalysisRequest {
  base64Data: string; // data URL または純粋な base64
  mimeType: string;
  fileName: string;
  apiKey?: string;
  engine?: 'claude_code' | 'api';
}

const MODEL = 'claude-opus-5-5';

const EXPENSE_ACCOUNTS = [
  '租税公課', '荷造運賃', '水道光熱費', '旅費交通費', '通信費', '広告宣伝費', '接待交際費',
  '損害保険料', '修繕費', '消耗品費', '減価償却費', '福利厚生費', '給料賃金', '外注工賃',
  '利子割引料', '地代家賃', '貸倒金', '諸会費', '新聞図書費', '会議費', '研修費', '雑費',
];

export const RECEIPT_SCHEMA = {
  type: 'object',
  properties: {
    date: { type: 'string', description: '取引年月日 YYYY-MM-DD（和暦は西暦に変換）' },
    amount: { type: 'integer', description: '支払総額（税込・円）' },
    counterparty: { type: 'string', description: '発行者・店舗名' },
    invoiceNumber: {
      type: ['string', 'null'],
      description: '適格請求書発行事業者登録番号（T+13桁）。記載がなければ null',
    },
    account: { type: 'string', enum: EXPENSE_ACCOUNTS },
    taxCategory: {
      type: 'string',
      enum: ['taxable_10', 'taxable_8_reduced', 'tax_exempt', 'non_taxable'],
    },
    description: { type: 'string', description: '摘要（取引内容の短い要約）' },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: { name: { type: 'string' }, price: { type: 'integer' } },
        required: ['name', 'price'],
        additionalProperties: false,
      },
    },
    confidence: { type: 'number', description: '読み取り確信度 0〜1' },
    reasoning: { type: 'string', description: '勘定科目を選んだ理由（1〜2文）' },
  },
  required: [
    'date', 'amount', 'counterparty', 'invoiceNumber', 'account',
    'taxCategory', 'description', 'items', 'confidence', 'reasoning',
  ],
  additionalProperties: false,
};

export const SYSTEM_PROMPT = `あなたは日本の個人事業主の記帳を手伝う税務アシスタントです。
渡されたレシート・領収書・請求書から取引情報を読み取り、青色申告決算書（一般用）の経費勘定科目を1つ選びます。

- 書類に書かれている値だけを使ってください。読めない・記載がない項目を推測で埋めないこと（T番号がなければ null、日付が読めなければ空文字）。
- 金額は税込の支払総額です。
- 飲食料品の持ち帰り・新聞の定期購読は軽減税率 taxable_8_reduced。住宅家賃・保険料などは tax_exempt / non_taxable。
- 判断に迷う科目は、迷った点を reasoning に書いてください。confidence は読み取りと判定の確からしさを正直に反映させてください。`;

export async function analyzeReceiptWithClaude(req: ReceiptAnalysisRequest) {
  const apiKey = req.apiKey?.trim();
  // APIキー未入力なら ANTHROPIC_API_KEY / ant auth login のプロファイルを使う
  const client = apiKey ? new Anthropic({ apiKey }) : new Anthropic();

  const data = req.base64Data.replace(/^data:[^;]+;base64,/, '');
  const mime = req.mimeType || 'image/jpeg';

  const fileBlock: Anthropic.Beta.BetaContentBlockParam =
    mime === 'application/pdf'
      ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } }
      : {
          type: 'image',
          source: {
            type: 'base64',
            media_type: mime as 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif',
            data,
          },
        };

  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: {
      effort: 'medium',
      format: { type: 'json_schema', schema: RECEIPT_SCHEMA },
    },
    system: SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          fileBlock,
          { type: 'text', text: `ファイル名: ${req.fileName}\nこの書類の取引情報を抽出してください。` },
        ],
      },
    ],
  });

  if (response.stop_reason === 'refusal') {
    throw new Error('Claude がこの書類の解析を拒否しました。手入力で登録してください。');
  }
  if (response.stop_reason === 'max_tokens') {
    throw new Error('解析結果が途中で切れました。もう一度お試しください。');
  }

  const text = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
  return JSON.parse(text);
}
