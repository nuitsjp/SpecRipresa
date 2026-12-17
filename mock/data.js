// node tools/mock.mjs record で生成します。直接編集しないでください。
const mockData = {
 "project": {
  "title": "備品購入申請",
  "runs": "https://runs.specripresa/",
  "levels": [
   "業務",
   "機能"
  ],
  "paths": {
   "B-01": [
    "備品購入",
    ""
   ],
   "B-02": [
    "備品購入",
    ""
   ],
   "F-01": [
    "備品購入",
    "購入申請"
   ],
   "F-02": [
    "備品購入",
    "購入申請"
   ],
   "F-03": [
    "備品購入",
    "購入申請"
   ],
   "F-04": [
    "備品購入",
    "承認・差し戻し"
   ],
   "F-05": [
    "備品購入",
    "承認・差し戻し"
   ],
   "F-06": [
    "備品購入",
    "承認・差し戻し"
   ],
   "F-07": [
    "備品購入",
    "再申請"
   ],
   "F-08": [
    "備品購入",
    "申請状況照会"
   ]
  },
  "scenarios": [
   {
    "id": null,
    "scenario": "B-01",
    "title": "申請から承認まで",
    "path": [
     "備品購入"
    ],
    "goal": "申請者が備品の購入を申請し、承認者が決裁した結果を申請者が確認できること。",
    "given": "青木 遥が申請者メニューを開いている。申請後に38,500円の見積書を登録する。",
    "then": "申請番号 REQ-001 は承認済みになり、申請者は内容を変更できない。",
    "mode": null,
    "status": null,
    "startedAt": null,
    "finishedAt": null,
    "failure": null,
    "waiting": null,
    "calls": [
     {
      "scenario": "F-01",
      "title": "新規申請を提出する",
      "path": [
       "備品購入",
       "購入申請"
      ],
      "settings": {
       "initialize": true,
       "account": true,
       "cleanup": false
      },
      "inputText": null,
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "青木 遥に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "青木 遥が申請者メニューを開いている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 1,
        "title": "自分の申請を開く",
        "action": "メニューで「自分の申請」を選ぶ。",
        "expected": "青木 遥の申請一覧に「＋ 新規申請」が表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 2,
        "title": "新規申請を開く",
        "action": "「自分の申請」で「＋ 新規申請」を押す。",
        "expected": "品名・金額・購入理由が空欄の下書きが開く。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 3,
        "title": "品名を入力する",
        "action": "27インチ 液晶モニター",
        "expected": "品名に「27インチ 液晶モニター」と表示される。",
        "group": "申請内容を入力する",
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 4,
        "title": "金額を入力する",
        "action": "38500",
        "expected": "金額に「38500」と表示され、品名が残る。",
        "group": "申請内容を入力する",
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 5,
        "title": "購入理由を入力する",
        "action": "会議室で資料を共有するため",
        "expected": "購入理由が表示され、下書きのまま「申請する」を押せる。",
        "group": "申請内容を入力する",
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 6,
        "title": "「申請する」を押す",
        "action": "申請者　青木 遥",
        "expected": "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
        "group": "申請を提出する",
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 7,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": null,
      "after": [
       {
        "kind": "then",
        "title": "申請番号 REQ-001 が発行される。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": false,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     },
     {
      "scenario": "F-04",
      "title": "申請を承認する",
      "path": [
       "備品購入",
       "承認・差し戻し"
      ],
      "settings": {
       "initialize": false,
       "account": true,
       "cleanup": false
      },
      "inputText": "F-01 の申請番号を引き継ぐ。期待金額 38,500円。",
      "input": null,
      "setups": [
       {
        "kind": "prepare",
        "title": "見積金額を登録する　38,500円",
        "expected": "F-01 の申請番号に見積書を紐づける。",
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": false,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "森 健太に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 8,
        "title": "承認待ち一覧を開く",
        "action": "メニューで「承認待ち一覧」を選ぶ。",
        "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 9,
        "title": "対象の申請を開く",
        "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
        "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 10,
        "title": "申請を承認する",
        "action": "森 健太が「承認する」を押す。",
        "expected": "38,500円で承認済みになり、決裁ボタンが消える。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 11,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": null,
      "after": [
       {
        "kind": "then",
        "title": "承認済みになり、決裁用のボタンが消える。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": false,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     },
     {
      "scenario": "F-08",
      "title": "申請者が承認結果を照会する",
      "path": [
       "備品購入",
       "申請状況照会"
      ],
      "settings": {
       "initialize": false,
       "account": true,
       "cleanup": true
      },
      "inputText": "F-04 の申請番号を引き継ぐ。期待金額 38,500円。",
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": false,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "青木 遥に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 12,
        "title": "自分の申請を開く",
        "action": "メニューで「自分の申請」を選ぶ。",
        "expected": "REQ-001 が「承認済み」で一覧に表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 13,
        "title": "承認結果の詳細を確認する",
        "action": "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。",
        "expected": "REQ-001 が承認済みで、38,500円の申請内容が読み取り専用で表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 14,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": null,
      "after": [
       {
        "kind": "then",
        "title": "承認済みの金額を読み取り専用の詳細で確認し、申請者メニューに戻る。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     }
    ]
   },
   {
    "id": null,
    "scenario": "B-02",
    "title": "差し戻し後の再申請",
    "path": [
     "備品購入"
    ],
    "goal": "金額の相違を指摘された申請者が、理由を読んで修正し、同じ申請番号で承認を受けられること。",
    "given": "森 健太が承認者メニューを開いている。青木 遥の申請額は38,500円、見積額は35,800円。",
    "then": "申請番号 REQ-001 は35,800円で承認済みになる。",
    "mode": null,
    "status": null,
    "startedAt": null,
    "finishedAt": null,
    "failure": null,
    "waiting": null,
    "calls": [
     {
      "scenario": "F-05",
      "title": "理由を添えて差し戻す",
      "path": [
       "備品購入",
       "承認・差し戻し"
      ],
      "settings": {
       "initialize": true,
       "account": true,
       "cleanup": false
      },
      "inputText": null,
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "森 健太に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 1,
        "title": "承認待ち一覧を開く",
        "action": "メニューで「承認待ち一覧」を選ぶ。",
        "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 2,
        "title": "対象の申請を開く",
        "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
        "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 3,
        "title": "金額の相違を伝えて差し戻す",
        "action": "差し戻し理由に「見積書の金額は35,800円です。金額を修正してください。」と入力し、「差し戻す」を押す。",
        "expected": "申請が「差し戻し」になり、理由と元の金額が残る。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 4,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": null,
      "after": [
       {
        "kind": "then",
        "title": "REQ-001 に差し戻し理由と元の金額が残り、承認者メニューに戻る。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": false,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     },
     {
      "scenario": "F-07",
      "title": "金額を修正して再申請する",
      "path": [
       "備品購入",
       "再申請"
      ],
      "settings": {
       "initialize": false,
       "account": true,
       "cleanup": false
      },
      "inputText": "F-05 の申請番号を引き継ぐ。期待金額 35,800円。",
      "input": null,
      "setups": [
       {
        "kind": "prepare",
        "title": "見積金額を登録する　35,800円",
        "expected": "F-05 の申請番号に見積書を紐づける。",
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": false,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "青木 遥に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "青木 遥が申請者メニューを開いており、REQ-001 が金額の相違で差し戻されている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 5,
        "title": "差し戻された申請を探す",
        "action": "メニューで「自分の申請」を選ぶ。",
        "expected": "REQ-001 の状態が「差し戻し」と表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 6,
        "title": "差し戻し理由を読む",
        "action": "一覧で「REQ-001」を選び、森 健太の差し戻し理由を読む。",
        "expected": "見積金額35,800円への修正指示が表示され、金額は編集できる。差し戻し理由は編集できない。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 7,
        "title": "金額を修正する",
        "action": "見積書に合わせて、金額を「38500」から「35800」に書き換える。",
        "expected": "品名と購入理由は維持され、金額だけが35,800円に変わる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 8,
        "title": "同じ番号で再申請する",
        "action": "申請者が「再申請する」を押す。",
        "expected": "申請番号は REQ-001 のまま、状態が「承認待ち」に戻る。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 9,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": null,
      "after": [
       {
        "kind": "then",
        "title": "同じ申請番号が修正後の金額で承認待ちになり、申請者メニューに戻る。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": false,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     },
     {
      "scenario": "F-04",
      "title": "申請を承認する",
      "path": [
       "備品購入",
       "承認・差し戻し"
      ],
      "settings": {
       "initialize": false,
       "account": true,
       "cleanup": false
      },
      "inputText": "F-07 の申請番号を引き継ぐ。期待金額 35,800円。",
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": false,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "森 健太に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 10,
        "title": "承認待ち一覧を開く",
        "action": "メニューで「承認待ち一覧」を選ぶ。",
        "expected": "青木 遥の REQ-001 が35,800円で一覧に表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 11,
        "title": "対象の申請を開く",
        "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
        "expected": "27インチ 液晶モニター、35,800円の明細と「承認する」「差し戻す」が表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 12,
        "title": "申請を承認する",
        "action": "森 健太が「承認する」を押す。",
        "expected": "35,800円で承認済みになり、決裁ボタンが消える。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 13,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": null,
      "after": [
       {
        "kind": "then",
        "title": "承認済みになり、決裁用のボタンが消える。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": false,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     },
     {
      "scenario": "F-08",
      "title": "申請者が承認結果を照会する",
      "path": [
       "備品購入",
       "申請状況照会"
      ],
      "settings": {
       "initialize": false,
       "account": true,
       "cleanup": true
      },
      "inputText": "F-04 の申請番号を引き継ぐ。期待金額 35,800円。",
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": false,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "青木 遥に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 14,
        "title": "自分の申請を開く",
        "action": "メニューで「自分の申請」を選ぶ。",
        "expected": "REQ-001 が「承認済み」で一覧に表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 15,
        "title": "承認結果の詳細を確認する",
        "action": "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。",
        "expected": "REQ-001 が承認済みで、35,800円の申請内容が読み取り専用で表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 16,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": null,
      "after": [
       {
        "kind": "then",
        "title": "承認済みの金額を読み取り専用の詳細で確認し、申請者メニューに戻る。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     }
    ]
   },
   {
    "id": null,
    "scenario": "F-01",
    "title": "新規申請を提出する",
    "path": [
     "備品購入",
     "購入申請"
    ],
    "goal": "必須項目が揃った申請に番号が付き、承認待ちになること。",
    "given": null,
    "then": null,
    "mode": null,
    "status": null,
    "startedAt": null,
    "finishedAt": null,
    "failure": null,
    "waiting": null,
    "calls": [
     {
      "scenario": "F-01",
      "title": "新規申請を提出する",
      "path": [
       "備品購入",
       "購入申請"
      ],
      "settings": {
       "initialize": true,
       "account": true,
       "cleanup": true
      },
      "inputText": null,
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "青木 遥に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "青木 遥が申請者メニューを開いている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 1,
        "title": "自分の申請を開く",
        "action": "メニューで「自分の申請」を選ぶ。",
        "expected": "青木 遥の申請一覧に「＋ 新規申請」が表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 2,
        "title": "新規申請を開く",
        "action": "「自分の申請」で「＋ 新規申請」を押す。",
        "expected": "品名・金額・購入理由が空欄の下書きが開く。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 3,
        "title": "品名を入力する",
        "action": "27インチ 液晶モニター",
        "expected": "品名に「27インチ 液晶モニター」と表示される。",
        "group": "申請内容を入力する",
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 4,
        "title": "金額を入力する",
        "action": "38500",
        "expected": "金額に「38500」と表示され、品名が残る。",
        "group": "申請内容を入力する",
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 5,
        "title": "購入理由を入力する",
        "action": "会議室で資料を共有するため",
        "expected": "購入理由が表示され、下書きのまま「申請する」を押せる。",
        "group": "申請内容を入力する",
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 6,
        "title": "「申請する」を押す",
        "action": "申請者　青木 遥",
        "expected": "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
        "group": "申請を提出する",
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 7,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": {
       "afterStep": 6,
       "title": "申請後のDB照合",
       "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
       "status": null,
       "comparison": null,
       "judgment": null
      },
      "after": [
       {
        "kind": "then",
        "title": "申請番号 REQ-001 が発行される。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     }
    ]
   },
   {
    "id": null,
    "scenario": "F-02",
    "title": "品名の未入力を検出する",
    "path": [
     "備品購入",
     "購入申請"
    ],
    "goal": "品名が空欄の申請を止め、他の入力を残したまま修正できること。",
    "given": null,
    "then": null,
    "mode": null,
    "status": null,
    "startedAt": null,
    "finishedAt": null,
    "failure": null,
    "waiting": null,
    "calls": [
     {
      "scenario": "F-02",
      "title": "品名の未入力を検出する",
      "path": [
       "備品購入",
       "購入申請"
      ],
      "settings": {
       "initialize": true,
       "account": true,
       "cleanup": true
      },
      "inputText": null,
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "青木 遥に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "青木 遥の下書きに金額と購入理由だけが保存されている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 1,
        "title": "下書きを開く",
        "action": "メニューで「下書きの続き」を選ぶ。",
        "expected": "品名が空欄で、金額と購入理由が入力済みの下書きが開く。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 2,
        "title": "品名を空欄にして提出する",
        "action": "金額と購入理由が入力された状態で「申請する」を押す。",
        "expected": "「品名を入力してください。」と表示され、下書きのまま残る。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 3,
        "title": "不足した品名を入力する",
        "action": "品名に「27インチ 液晶モニター」と入力する。",
        "expected": "エラーが消え、金額と購入理由は保持される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 4,
        "title": "「申請する」を押す",
        "action": "申請者　青木 遥",
        "expected": "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 5,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": {
       "afterStep": 4,
       "title": "申請後のDB照合",
       "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
       "status": null,
       "comparison": null,
       "judgment": null
      },
      "after": [
       {
        "kind": "then",
        "title": "品名を補って提出すると承認待ちになる。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     }
    ]
   },
   {
    "id": null,
    "scenario": "F-03",
    "title": "金額の下限を確認する",
    "path": [
     "備品購入",
     "購入申請"
    ],
    "goal": "0円の申請を受け付けず、金額を1円に直すと提出できること。",
    "given": null,
    "then": null,
    "mode": null,
    "status": null,
    "startedAt": null,
    "finishedAt": null,
    "failure": null,
    "waiting": null,
    "calls": [
     {
      "scenario": "F-03",
      "title": "金額の下限を確認する",
      "path": [
       "備品購入",
       "購入申請"
      ],
      "settings": {
       "initialize": true,
       "account": true,
       "cleanup": true
      },
      "inputText": null,
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "青木 遥に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "青木 遥の下書きに品名と購入理由があり、金額は0円で保存されている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 1,
        "title": "下書きを開く",
        "action": "メニューで「下書きの続き」を選ぶ。",
        "expected": "金額が0円で、品名と購入理由が入力済みの下書きが開く。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 2,
        "title": "0円で提出する",
        "action": "金額に「0」を入力した状態で「申請する」を押す。",
        "expected": "「金額は1円以上の整数で入力してください。」と表示され、申請番号は発行されない。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 3,
        "title": "金額を1円に直す",
        "action": "金額を「1」に置き換える。",
        "expected": "エラーが消え、他の項目は変更されない。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 4,
        "title": "下限額で提出する",
        "action": "「申請する」を押す。",
        "expected": "金額1円で申請番号が発行され、承認待ちになる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 5,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": {
       "afterStep": 4,
       "title": "申請後のDB照合",
       "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
       "status": null,
       "comparison": null,
       "judgment": null
      },
      "after": [
       {
        "kind": "then",
        "title": "1円の申請が承認待ちになる。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     }
    ]
   },
   {
    "id": null,
    "scenario": "F-04",
    "title": "申請を承認する",
    "path": [
     "備品購入",
     "承認・差し戻し"
    ],
    "goal": "承認者が申請内容を確認して決裁し、二重に承認できなくなること。",
    "given": null,
    "then": null,
    "mode": null,
    "status": null,
    "startedAt": null,
    "finishedAt": null,
    "failure": null,
    "waiting": null,
    "calls": [
     {
      "scenario": "F-04",
      "title": "申請を承認する",
      "path": [
       "備品購入",
       "承認・差し戻し"
      ],
      "settings": {
       "initialize": true,
       "account": true,
       "cleanup": true
      },
      "inputText": null,
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "森 健太に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 1,
        "title": "承認待ち一覧を開く",
        "action": "メニューで「承認待ち一覧」を選ぶ。",
        "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 2,
        "title": "対象の申請を開く",
        "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
        "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 3,
        "title": "申請を承認する",
        "action": "森 健太が「承認する」を押す。",
        "expected": "38,500円で承認済みになり、決裁ボタンが消える。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 4,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": {
       "afterStep": 3,
       "title": "承認後のDB照合",
       "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
       "status": null,
       "comparison": null,
       "judgment": null
      },
      "after": [
       {
        "kind": "then",
        "title": "承認済みになり、決裁用のボタンが消える。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     }
    ]
   },
   {
    "id": null,
    "scenario": "F-05",
    "title": "理由を添えて差し戻す",
    "path": [
     "備品購入",
     "承認・差し戻し"
    ],
    "goal": "承認者が見積書との金額の相違を理由に申請を差し戻せること。",
    "given": null,
    "then": null,
    "mode": null,
    "status": null,
    "startedAt": null,
    "finishedAt": null,
    "failure": null,
    "waiting": null,
    "calls": [
     {
      "scenario": "F-05",
      "title": "理由を添えて差し戻す",
      "path": [
       "備品購入",
       "承認・差し戻し"
      ],
      "settings": {
       "initialize": true,
       "account": true,
       "cleanup": true
      },
      "inputText": null,
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "森 健太に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 1,
        "title": "承認待ち一覧を開く",
        "action": "メニューで「承認待ち一覧」を選ぶ。",
        "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 2,
        "title": "対象の申請を開く",
        "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
        "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 3,
        "title": "金額の相違を伝えて差し戻す",
        "action": "差し戻し理由に「見積書の金額は35,800円です。金額を修正してください。」と入力し、「差し戻す」を押す。",
        "expected": "申請が「差し戻し」になり、理由と元の金額が残る。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 4,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": {
       "afterStep": 3,
       "title": "差し戻し後のDB照合",
       "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
       "status": null,
       "comparison": null,
       "judgment": null
      },
      "after": [
       {
        "kind": "then",
        "title": "REQ-001 に差し戻し理由と元の金額が残り、承認者メニューに戻る。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     }
    ]
   },
   {
    "id": null,
    "scenario": "F-06",
    "title": "差し戻し理由を必須にする",
    "path": [
     "備品購入",
     "承認・差し戻し"
    ],
    "goal": "理由を書かずに差し戻そうとしても、申請が承認待ちのまま残ること。",
    "given": null,
    "then": null,
    "mode": null,
    "status": null,
    "startedAt": null,
    "finishedAt": null,
    "failure": null,
    "waiting": null,
    "calls": [
     {
      "scenario": "F-06",
      "title": "差し戻し理由を必須にする",
      "path": [
       "備品購入",
       "承認・差し戻し"
      ],
      "settings": {
       "initialize": true,
       "account": true,
       "cleanup": true
      },
      "inputText": null,
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "森 健太に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 1,
        "title": "承認待ち一覧を開く",
        "action": "メニューで「承認待ち一覧」を選ぶ。",
        "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 2,
        "title": "対象の申請を開く",
        "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
        "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 3,
        "title": "理由を空欄にして差し戻す",
        "action": "差し戻し理由を入力せずに「差し戻す」を押す。",
        "expected": "「差し戻し理由を入力してください。」と表示され、承認待ちのまま残る。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 4,
        "title": "理由を入力して再試行する",
        "action": "差し戻し理由に「見積書の金額は35,800円です。金額を修正してください。」と入力し、「差し戻す」を押す。",
        "expected": "エラーが消えて「差し戻し」になり、入力した理由が残る。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 5,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": {
       "afterStep": 4,
       "title": "差し戻し後のDB照合",
       "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
       "status": null,
       "comparison": null,
       "judgment": null
      },
      "after": [
       {
        "kind": "then",
        "title": "理由を入力した後に差し戻しが成立する。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     }
    ]
   },
   {
    "id": null,
    "scenario": "F-07",
    "title": "金額を修正して再申請する",
    "path": [
     "備品購入",
     "再申請"
    ],
    "goal": "差し戻し理由に従って金額だけを修正し、同じ番号で再提出できること。",
    "given": null,
    "then": null,
    "mode": null,
    "status": null,
    "startedAt": null,
    "finishedAt": null,
    "failure": null,
    "waiting": null,
    "calls": [
     {
      "scenario": "F-07",
      "title": "金額を修正して再申請する",
      "path": [
       "備品購入",
       "再申請"
      ],
      "settings": {
       "initialize": true,
       "account": true,
       "cleanup": true
      },
      "inputText": null,
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "青木 遥に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "青木 遥が申請者メニューを開いており、REQ-001 が金額の相違で差し戻されている。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 1,
        "title": "差し戻された申請を探す",
        "action": "メニューで「自分の申請」を選ぶ。",
        "expected": "REQ-001 の状態が「差し戻し」と表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 2,
        "title": "差し戻し理由を読む",
        "action": "一覧で「REQ-001」を選び、森 健太の差し戻し理由を読む。",
        "expected": "見積金額35,800円への修正指示が表示され、金額は編集できる。差し戻し理由は編集できない。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 3,
        "title": "金額を修正する",
        "action": "見積書に合わせて、金額を「38500」から「35800」に書き換える。",
        "expected": "品名と購入理由は維持され、金額だけが35,800円に変わる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 4,
        "title": "同じ番号で再申請する",
        "action": "申請者が「再申請する」を押す。",
        "expected": "申請番号は REQ-001 のまま、状態が「承認待ち」に戻る。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 5,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": {
       "afterStep": 4,
       "title": "再申請後のDB照合",
       "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
       "status": null,
       "comparison": null,
       "judgment": null
      },
      "after": [
       {
        "kind": "then",
        "title": "同じ申請番号が修正後の金額で承認待ちになり、申請者メニューに戻る。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     }
    ]
   },
   {
    "id": null,
    "scenario": "F-08",
    "title": "申請者が承認結果を照会する",
    "path": [
     "備品購入",
     "申請状況照会"
    ],
    "goal": "承認された申請を一覧から開き、申請番号と決裁金額が正しく、内容を編集できないことを確かめる。",
    "given": null,
    "then": null,
    "mode": null,
    "status": null,
    "startedAt": null,
    "finishedAt": null,
    "failure": null,
    "waiting": null,
    "calls": [
     {
      "scenario": "F-08",
      "title": "申請者が承認結果を照会する",
      "path": [
       "備品購入",
       "申請状況照会"
      ],
      "settings": {
       "initialize": true,
       "account": true,
       "cleanup": true
      },
      "inputText": null,
      "input": null,
      "setups": [],
      "before": [
       {
        "kind": "initialize",
        "title": "DBを初期化する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "account",
        "title": "青木 遥に切り替える",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "given",
        "title": "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "steps": [
       {
        "number": 1,
        "title": "自分の申請を開く",
        "action": "メニューで「自分の申請」を選ぶ。",
        "expected": "REQ-001 が「承認済み」で一覧に表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 2,
        "title": "承認結果の詳細を確認する",
        "action": "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。",
        "expected": "REQ-001 が承認済みで、38,500円の申請内容が読み取り専用で表示される。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       },
       {
        "number": 3,
        "title": "メニューに戻る",
        "action": "画面右上の「メニュー」を押す。",
        "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
        "group": null,
        "status": null,
        "observations": null,
        "judgment": null,
        "error": null,
        "before": null,
        "after": null,
        "start": null,
        "end": null
       }
      ],
      "database": null,
      "after": [
       {
        "kind": "then",
        "title": "承認済みの金額を読み取り専用の詳細で確認し、申請者メニューに戻る。",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       },
       {
        "kind": "cleanup",
        "title": "申請と見積書を削除する",
        "expected": null,
        "enabled": true,
        "status": null,
        "observations": null,
        "error": null
       }
      ],
      "output": null,
      "status": null,
      "start": null,
      "end": null,
      "movie": null
     }
    ]
   }
  ],
  "defaults": {
   "levels": [
    "業務",
    "機能"
   ],
   "paths": {
    "B-01": [
     "備品購入",
     ""
    ],
    "B-02": [
     "備品購入",
     ""
    ],
    "F-01": [
     "備品購入",
     "購入申請"
    ],
    "F-02": [
     "備品購入",
     "購入申請"
    ],
    "F-03": [
     "備品購入",
     "購入申請"
    ],
    "F-04": [
     "備品購入",
     "承認・差し戻し"
    ],
    "F-05": [
     "備品購入",
     "承認・差し戻し"
    ],
    "F-06": [
     "備品購入",
     "承認・差し戻し"
    ],
    "F-07": [
     "備品購入",
     "再申請"
    ],
    "F-08": [
     "備品購入",
     "申請状況照会"
    ]
   },
   "groups": {
    "B-01": [
     null,
     null,
     "申請内容を入力する",
     "申請内容を入力する",
     "申請内容を入力する",
     "申請を提出する",
     null,
     null,
     null,
     null,
     null,
     null,
     null,
     null
    ],
    "B-02": [
     null,
     null,
     null,
     null,
     null,
     null,
     null,
     null,
     null,
     null,
     null,
     null,
     null,
     null,
     null,
     null
    ],
    "F-01": [
     null,
     null,
     "申請内容を入力する",
     "申請内容を入力する",
     "申請内容を入力する",
     "申請を提出する",
     null
    ],
    "F-02": [
     null,
     null,
     null,
     null,
     null
    ],
    "F-03": [
     null,
     null,
     null,
     null,
     null
    ],
    "F-04": [
     null,
     null,
     null,
     null
    ],
    "F-05": [
     null,
     null,
     null,
     null
    ],
    "F-06": [
     null,
     null,
     null,
     null,
     null
    ],
    "F-07": [
     null,
     null,
     null,
     null,
     null
    ],
    "F-08": [
     null,
     null,
     null
    ]
   },
   "calls": {
    "B-01": [
     {
      "initialize": true,
      "account": true,
      "cleanup": false
     },
     {
      "initialize": false,
      "account": true,
      "cleanup": false
     },
     {
      "initialize": false,
      "account": true,
      "cleanup": true
     }
    ],
    "B-02": [
     {
      "initialize": true,
      "account": true,
      "cleanup": false
     },
     {
      "initialize": false,
      "account": true,
      "cleanup": false
     },
     {
      "initialize": false,
      "account": true,
      "cleanup": false
     },
     {
      "initialize": false,
      "account": true,
      "cleanup": true
     }
    ],
    "F-01": [
     {
      "initialize": true,
      "account": true,
      "cleanup": true
     }
    ],
    "F-02": [
     {
      "initialize": true,
      "account": true,
      "cleanup": true
     }
    ],
    "F-03": [
     {
      "initialize": true,
      "account": true,
      "cleanup": true
     }
    ],
    "F-04": [
     {
      "initialize": true,
      "account": true,
      "cleanup": true
     }
    ],
    "F-05": [
     {
      "initialize": true,
      "account": true,
      "cleanup": true
     }
    ],
    "F-06": [
     {
      "initialize": true,
      "account": true,
      "cleanup": true
     }
    ],
    "F-07": [
     {
      "initialize": true,
      "account": true,
      "cleanup": true
     }
    ],
    "F-08": [
     {
      "initialize": true,
      "account": true,
      "cleanup": true
     }
    ]
   }
  }
 },
 "recordings": [
  {
   "id": "20261218-083044-B-01",
   "scenario": "B-01",
   "title": "申請から承認まで",
   "path": [
    "備品購入"
   ],
   "goal": "申請者が備品の購入を申請し、承認者が決裁した結果を申請者が確認できること。",
   "given": "青木 遥が申請者メニューを開いている。申請後に38,500円の見積書を登録する。",
   "then": "申請番号 REQ-001 は承認済みになり、申請者は内容を変更できない。",
   "mode": "auto",
   "status": "合格",
   "startedAt": "2026-12-18T08:30:44.5114444+09:00",
   "finishedAt": "2026-12-18T08:30:51.036338+09:00",
   "failure": null,
   "waiting": null,
   "calls": [
    {
     "scenario": "F-01",
     "title": "新規申請を提出する",
     "path": [
      "備品購入",
      "購入申請"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": false
     },
     "inputText": null,
     "input": null,
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "青木 遥が申請者メニューを開いている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "自分の申請を開く",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "青木 遥の申請一覧に「＋ 新規申請」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "自分の申請",
         "actual": "自分の申請",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "新規申請ボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.35,
       "end": 0.55
      },
      {
       "number": 2,
       "title": "新規申請を開く",
       "action": "「自分の申請」で「＋ 新規申請」を押す。",
       "expected": "品名・金額・購入理由が空欄の下書きが開く。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "新規申請",
         "actual": "新規申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "",
         "actual": "",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.55,
       "end": 0.8
      },
      {
       "number": 3,
       "title": "品名を入力する",
       "action": "27インチ 液晶モニター",
       "expected": "品名に「27インチ 液晶モニター」と表示される。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 0.8,
       "end": 1.05
      },
      {
       "number": 4,
       "title": "金額を入力する",
       "action": "38500",
       "expected": "金額に「38500」と表示され、品名が残る。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.05,
       "end": 1.25
      },
      {
       "number": 5,
       "title": "購入理由を入力する",
       "action": "会議室で資料を共有するため",
       "expected": "購入理由が表示され、下書きのまま「申請する」を押せる。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "申請するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "05-before.png",
       "after": "05-after.png",
       "start": 1.25,
       "end": 1.45
      },
      {
       "number": 6,
       "title": "「申請する」を押す",
       "action": "申請者　青木 遥",
       "expected": "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
       "group": "申請を提出する",
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "06-before.png",
       "after": "06-after.png",
       "start": 1.45,
       "end": 1.75
      },
      {
       "number": 7,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "07-before.png",
       "after": "07-after.png",
       "start": 1.75,
       "end": 2.05
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "申請番号 REQ-001 が発行される。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "最新の申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 38500
     },
     "status": "ok",
     "start": 0,
     "end": 2.05,
     "movie": "F-01.webm"
    },
    {
     "scenario": "F-04",
     "title": "申請を承認する",
     "path": [
      "備品購入",
      "承認・差し戻し"
     ],
     "settings": {
      "initialize": false,
      "account": true,
      "cleanup": false
     },
     "inputText": "F-01 の申請番号を引き継ぐ。期待金額 38,500円。",
     "input": {
      "number": "REQ-001",
      "amount": 38500
     },
     "setups": [
      {
       "kind": "prepare",
       "title": "見積金額を登録する　38,500円",
       "expected": "F-01 の申請番号に見積書を紐づける。",
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "森 健太に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        },
        {
         "name": "見積金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 8,
       "title": "承認待ち一覧を開く",
       "action": "メニューで「承認待ち一覧」を選ぶ。",
       "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "承認待ち一覧",
         "actual": "承認待ち一覧",
         "passed": true
        },
        {
         "name": "申請者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "08-before.png",
       "after": "08-after.png",
       "start": 2.3,
       "end": 2.7
      },
      {
       "number": 9,
       "title": "対象の申請を開く",
       "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
       "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "見積金額",
         "expected": "見積金額　38,500 円",
         "actual": "見積金額　38,500 円",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "09-before.png",
       "after": "09-after.png",
       "start": 2.7,
       "end": 3.15
      },
      {
       "number": 10,
       "title": "申請を承認する",
       "action": "森 健太が「承認する」を押す。",
       "expected": "38,500円で承認済みになり、決裁ボタンが消える。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "いいえ",
         "actual": "いいえ",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "いいえ",
         "actual": "いいえ",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "10-before.png",
       "after": "10-after.png",
       "start": 3.15,
       "end": 3.4
      },
      {
       "number": 11,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "承認待ち一覧",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "11-before.png",
       "after": "11-after.png",
       "start": 3.4,
       "end": 3.7
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "承認済みになり、決裁用のボタンが消える。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 38500
     },
     "status": "ok",
     "start": 2.05,
     "end": 3.7,
     "movie": "F-04.webm"
    },
    {
     "scenario": "F-08",
     "title": "申請者が承認結果を照会する",
     "path": [
      "備品購入",
      "申請状況照会"
     ],
     "settings": {
      "initialize": false,
      "account": true,
      "cleanup": true
     },
     "inputText": "F-04 の申請番号を引き継ぐ。期待金額 38,500円。",
     "input": {
      "number": "REQ-001",
      "amount": 38500
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 12,
       "title": "自分の申請を開く",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "REQ-001 が「承認済み」で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "自分の申請",
         "actual": "自分の申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "12-before.png",
       "after": "12-after.png",
       "start": 3.8,
       "end": 4.05
      },
      {
       "number": 13,
       "title": "承認結果の詳細を確認する",
       "action": "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。",
       "expected": "REQ-001 が承認済みで、38,500円の申請内容が読み取り専用で表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "読み取り専用",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "13-before.png",
       "after": "13-after.png",
       "start": 4.05,
       "end": 4.35
      },
      {
       "number": 14,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "14-before.png",
       "after": "14-after.png",
       "start": 4.35,
       "end": 4.65
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "承認済みの金額を読み取り専用の詳細で確認し、申請者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": null,
     "status": "ok",
     "start": 3.7,
     "end": 4.65,
     "movie": "F-08.webm"
    }
   ]
  },
  {
   "id": "20261218-083051-B-02",
   "scenario": "B-02",
   "title": "差し戻し後の再申請",
   "path": [
    "備品購入"
   ],
   "goal": "金額の相違を指摘された申請者が、理由を読んで修正し、同じ申請番号で承認を受けられること。",
   "given": "森 健太が承認者メニューを開いている。青木 遥の申請額は38,500円、見積額は35,800円。",
   "then": "申請番号 REQ-001 は35,800円で承認済みになる。",
   "mode": "auto",
   "status": "合格",
   "startedAt": "2026-12-18T08:30:51.4005435+09:00",
   "finishedAt": "2026-12-18T08:30:59.2608657+09:00",
   "failure": null,
   "waiting": null,
   "calls": [
    {
     "scenario": "F-05",
     "title": "理由を添えて差し戻す",
     "path": [
      "備品購入",
      "承認・差し戻し"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": false
     },
     "inputText": null,
     "input": {
      "number": "REQ-001",
      "amount": 38500
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "森 健太に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "承認待ち一覧を開く",
       "action": "メニューで「承認待ち一覧」を選ぶ。",
       "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "承認待ち一覧",
         "actual": "承認待ち一覧",
         "passed": true
        },
        {
         "name": "申請者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.35,
       "end": 0.75
      },
      {
       "number": 2,
       "title": "対象の申請を開く",
       "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
       "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.75,
       "end": 1.15
      },
      {
       "number": 3,
       "title": "金額の相違を伝えて差し戻す",
       "action": "差し戻し理由に「見積書の金額は35,800円です。金額を修正してください。」と入力し、「差し戻す」を押す。",
       "expected": "申請が「差し戻し」になり、理由と元の金額が残る。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        },
        {
         "name": "差し戻し理由",
         "expected": "見積書の金額は35,800円です。金額を修正してください。",
         "actual": "見積書の金額は35,800円です。金額を修正してください。",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 1.15,
       "end": 1.4
      },
      {
       "number": 4,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "承認待ち一覧",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.4,
       "end": 1.6
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "REQ-001 に差し戻し理由と元の金額が残り、承認者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        },
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 38500
     },
     "status": "ok",
     "start": 0,
     "end": 1.7,
     "movie": "F-05.webm"
    },
    {
     "scenario": "F-07",
     "title": "金額を修正して再申請する",
     "path": [
      "備品購入",
      "再申請"
     ],
     "settings": {
      "initialize": false,
      "account": true,
      "cleanup": false
     },
     "inputText": "F-05 の申請番号を引き継ぐ。期待金額 35,800円。",
     "input": {
      "number": "REQ-001",
      "amount": 35800
     },
     "setups": [
      {
       "kind": "prepare",
       "title": "見積金額を登録する　35,800円",
       "expected": "F-05 の申請番号に見積書を紐づける。",
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "青木 遥が申請者メニューを開いており、REQ-001 が金額の相違で差し戻されている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 5,
       "title": "差し戻された申請を探す",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "REQ-001 の状態が「差し戻し」と表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "自分の申請",
         "actual": "自分の申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "05-before.png",
       "after": "05-after.png",
       "start": 1.8,
       "end": 2.15
      },
      {
       "number": 6,
       "title": "差し戻し理由を読む",
       "action": "一覧で「REQ-001」を選び、森 健太の差し戻し理由を読む。",
       "expected": "見積金額35,800円への修正指示が表示され、金額は編集できる。差し戻し理由は編集できない。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "差し戻し理由",
         "expected": "見積書の金額は35,800円です。金額を修正してください。",
         "actual": "見積書の金額は35,800円です。金額を修正してください。",
         "passed": true
        },
        {
         "name": "金額を編集できる",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻し理由を編集できる",
         "expected": "いいえ",
         "actual": "いいえ",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "06-before.png",
       "after": "06-after.png",
       "start": 2.15,
       "end": 2.45
      },
      {
       "number": 7,
       "title": "金額を修正する",
       "action": "見積書に合わせて、金額を「38500」から「35800」に書き換える。",
       "expected": "品名と購入理由は維持され、金額だけが35,800円に変わる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "金額",
         "expected": "35800",
         "actual": "35800",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "07-before.png",
       "after": "07-after.png",
       "start": 2.45,
       "end": 2.75
      },
      {
       "number": 8,
       "title": "同じ番号で再申請する",
       "action": "申請者が「再申請する」を押す。",
       "expected": "申請番号は REQ-001 のまま、状態が「承認待ち」に戻る。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "08-before.png",
       "after": "08-after.png",
       "start": 2.75,
       "end": 3
      },
      {
       "number": 9,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "09-before.png",
       "after": "09-after.png",
       "start": 3,
       "end": 3.3
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "同じ申請番号が修正後の金額で承認待ちになり、申請者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        },
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 35800
     },
     "status": "ok",
     "start": 1.7,
     "end": 3.3,
     "movie": "F-07.webm"
    },
    {
     "scenario": "F-04",
     "title": "申請を承認する",
     "path": [
      "備品購入",
      "承認・差し戻し"
     ],
     "settings": {
      "initialize": false,
      "account": true,
      "cleanup": false
     },
     "inputText": "F-07 の申請番号を引き継ぐ。期待金額 35,800円。",
     "input": {
      "number": "REQ-001",
      "amount": 35800
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "森 健太に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        },
        {
         "name": "見積金額",
         "expected": "35800",
         "actual": "35800",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 10,
       "title": "承認待ち一覧を開く",
       "action": "メニューで「承認待ち一覧」を選ぶ。",
       "expected": "青木 遥の REQ-001 が35,800円で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "承認待ち一覧",
         "actual": "承認待ち一覧",
         "passed": true
        },
        {
         "name": "申請者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "35800",
         "actual": "35800",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "10-before.png",
       "after": "10-after.png",
       "start": 3.45,
       "end": 3.75
      },
      {
       "number": 11,
       "title": "対象の申請を開く",
       "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
       "expected": "27インチ 液晶モニター、35,800円の明細と「承認する」「差し戻す」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "35,800",
         "actual": "35,800",
         "passed": true
        },
        {
         "name": "見積金額",
         "expected": "見積金額　35,800 円",
         "actual": "見積金額　35,800 円",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "11-before.png",
       "after": "11-after.png",
       "start": 3.75,
       "end": 4.2
      },
      {
       "number": 12,
       "title": "申請を承認する",
       "action": "森 健太が「承認する」を押す。",
       "expected": "35,800円で承認済みになり、決裁ボタンが消える。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "35,800",
         "actual": "35,800",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "いいえ",
         "actual": "いいえ",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "いいえ",
         "actual": "いいえ",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "12-before.png",
       "after": "12-after.png",
       "start": 4.2,
       "end": 4.45
      },
      {
       "number": 13,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "承認待ち一覧",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "13-before.png",
       "after": "13-after.png",
       "start": 4.45,
       "end": 4.75
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "承認済みになり、決裁用のボタンが消える。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 35800
     },
     "status": "ok",
     "start": 3.3,
     "end": 4.75,
     "movie": "F-04.webm"
    },
    {
     "scenario": "F-08",
     "title": "申請者が承認結果を照会する",
     "path": [
      "備品購入",
      "申請状況照会"
     ],
     "settings": {
      "initialize": false,
      "account": true,
      "cleanup": true
     },
     "inputText": "F-04 の申請番号を引き継ぐ。期待金額 35,800円。",
     "input": {
      "number": "REQ-001",
      "amount": 35800
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 14,
       "title": "自分の申請を開く",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "REQ-001 が「承認済み」で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "自分の申請",
         "actual": "自分の申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "14-before.png",
       "after": "14-after.png",
       "start": 4.9,
       "end": 5.15
      },
      {
       "number": 15,
       "title": "承認結果の詳細を確認する",
       "action": "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。",
       "expected": "REQ-001 が承認済みで、35,800円の申請内容が読み取り専用で表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "35,800",
         "actual": "35,800",
         "passed": true
        },
        {
         "name": "読み取り専用",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "15-before.png",
       "after": "15-after.png",
       "start": 5.15,
       "end": 5.55
      },
      {
       "number": 16,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "16-before.png",
       "after": "16-after.png",
       "start": 5.55,
       "end": 5.9
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "承認済みの金額を読み取り専用の詳細で確認し、申請者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": null,
     "status": "ok",
     "start": 4.75,
     "end": 5.9,
     "movie": "F-08.webm"
    }
   ]
  },
  {
   "id": "20261218-083059-F-01",
   "scenario": "F-01",
   "title": "新規申請を提出する",
   "path": [
    "備品購入",
    "購入申請"
   ],
   "goal": "必須項目が揃った申請に番号が付き、承認待ちになること。",
   "given": null,
   "then": null,
   "mode": "auto",
   "status": "合格",
   "startedAt": "2026-12-18T08:30:59.6812704+09:00",
   "finishedAt": "2026-12-18T08:31:03.9813747+09:00",
   "failure": null,
   "waiting": null,
   "calls": [
    {
     "scenario": "F-01",
     "title": "新規申請を提出する",
     "path": [
      "備品購入",
      "購入申請"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": true
     },
     "inputText": null,
     "input": null,
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "青木 遥が申請者メニューを開いている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "自分の申請を開く",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "青木 遥の申請一覧に「＋ 新規申請」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "自分の申請",
         "actual": "自分の申請",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "新規申請ボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.35,
       "end": 0.55
      },
      {
       "number": 2,
       "title": "新規申請を開く",
       "action": "「自分の申請」で「＋ 新規申請」を押す。",
       "expected": "品名・金額・購入理由が空欄の下書きが開く。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "新規申請",
         "actual": "新規申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "",
         "actual": "",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.55,
       "end": 0.85
      },
      {
       "number": 3,
       "title": "品名を入力する",
       "action": "27インチ 液晶モニター",
       "expected": "品名に「27インチ 液晶モニター」と表示される。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 0.85,
       "end": 1.05
      },
      {
       "number": 4,
       "title": "金額を入力する",
       "action": "38500",
       "expected": "金額に「38500」と表示され、品名が残る。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.05,
       "end": 1.25
      },
      {
       "number": 5,
       "title": "購入理由を入力する",
       "action": "会議室で資料を共有するため",
       "expected": "購入理由が表示され、下書きのまま「申請する」を押せる。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "申請するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "05-before.png",
       "after": "05-after.png",
       "start": 1.25,
       "end": 1.6
      },
      {
       "number": 6,
       "title": "「申請する」を押す",
       "action": "申請者　青木 遥",
       "expected": "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
       "group": "申請を提出する",
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "06-before.png",
       "after": "06-after.png",
       "start": 1.6,
       "end": 1.95
      },
      {
       "number": 7,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "07-before.png",
       "after": "07-after.png",
       "start": 2,
       "end": 2.25
      }
     ],
     "database": {
      "afterStep": 6,
      "title": "申請後のDB照合",
      "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
      "status": "ok",
      "comparison": {
       "tables": [
        {
         "id": "PurchaseRequest",
         "name": "購入申請",
         "keyName": "申請番号",
         "columns": {
          "Applicant": "申請者",
          "ItemName": "品名",
          "Amount": "申請金額",
          "Status": "状態",
          "Reviewer": "決裁者",
          "Reason": "差し戻し理由"
         },
         "rows": [
          {
           "key": "REQ-001",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "承認待ち",
            "Reviewer": "NULL",
            "Reason": "NULL"
           },
           "actual": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "承認待ち",
            "Reviewer": "NULL",
            "Reason": "NULL"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "RequestHistory",
         "name": "処理履歴",
         "keyName": "履歴番号",
         "columns": {
          "Action": "操作",
          "Actor": "担当者",
          "Status": "処理後の状態",
          "Amount": "申請金額"
         },
         "rows": [
          {
           "key": "1",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           },
           "actual": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           }
          },
          {
           "key": "2",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           },
           "actual": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "Notification",
         "name": "通知履歴",
         "keyName": "通知番号",
         "columns": {
          "Type": "通知種別",
          "Recipient": "宛先",
          "Delivery": "配信状態"
         },
         "rows": [
          {
           "key": "N-01",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-02",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           }
          }
         ],
         "differences": 0
        }
       ],
       "differences": 0
      },
      "judgment": null
     },
     "after": [
      {
       "kind": "then",
       "title": "申請番号 REQ-001 が発行される。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "最新の申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 38500
     },
     "status": "ok",
     "start": 0,
     "end": 2.25,
     "movie": "F-01.webm"
    }
   ]
  },
  {
   "id": "20261218-083104-F-02",
   "scenario": "F-02",
   "title": "品名の未入力を検出する",
   "path": [
    "備品購入",
    "購入申請"
   ],
   "goal": "品名が空欄の申請を止め、他の入力を残したまま修正できること。",
   "given": null,
   "then": null,
   "mode": "auto",
   "status": "合格",
   "startedAt": "2026-12-18T08:31:04.3466173+09:00",
   "finishedAt": "2026-12-18T08:31:07.5978562+09:00",
   "failure": null,
   "waiting": null,
   "calls": [
    {
     "scenario": "F-02",
     "title": "品名の未入力を検出する",
     "path": [
      "備品購入",
      "購入申請"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": true
     },
     "inputText": null,
     "input": null,
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "青木 遥の下書きに金額と購入理由だけが保存されている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "下書きの続き",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "下書きを開く",
       "action": "メニューで「下書きの続き」を選ぶ。",
       "expected": "品名が空欄で、金額と購入理由が入力済みの下書きが開く。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "新規申請",
         "actual": "新規申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.4,
       "end": 0.65
      },
      {
       "number": 2,
       "title": "品名を空欄にして提出する",
       "action": "金額と購入理由が入力された状態で「申請する」を押す。",
       "expected": "「品名を入力してください。」と表示され、下書きのまま残る。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "エラー",
         "expected": "品名を入力してください。",
         "actual": "品名を入力してください。",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "申請番号",
         "expected": "",
         "actual": "",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.65,
       "end": 0.85
      },
      {
       "number": 3,
       "title": "不足した品名を入力する",
       "action": "品名に「27インチ 液晶モニター」と入力する。",
       "expected": "エラーが消え、金額と購入理由は保持される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "エラー",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 0.85,
       "end": 1.1
      },
      {
       "number": 4,
       "title": "「申請する」を押す",
       "action": "申請者　青木 遥",
       "expected": "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.1,
       "end": 1.3
      },
      {
       "number": 5,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "05-before.png",
       "after": "05-after.png",
       "start": 1.35,
       "end": 1.65
      }
     ],
     "database": {
      "afterStep": 4,
      "title": "申請後のDB照合",
      "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
      "status": "ok",
      "comparison": {
       "tables": [
        {
         "id": "PurchaseRequest",
         "name": "購入申請",
         "keyName": "申請番号",
         "columns": {
          "Applicant": "申請者",
          "ItemName": "品名",
          "Amount": "申請金額",
          "Status": "状態",
          "Reviewer": "決裁者",
          "Reason": "差し戻し理由"
         },
         "rows": [
          {
           "key": "REQ-001",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "承認待ち",
            "Reviewer": "NULL",
            "Reason": "NULL"
           },
           "actual": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "承認待ち",
            "Reviewer": "NULL",
            "Reason": "NULL"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "RequestHistory",
         "name": "処理履歴",
         "keyName": "履歴番号",
         "columns": {
          "Action": "操作",
          "Actor": "担当者",
          "Status": "処理後の状態",
          "Amount": "申請金額"
         },
         "rows": [
          {
           "key": "1",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           },
           "actual": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           }
          },
          {
           "key": "2",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           },
           "actual": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "Notification",
         "name": "通知履歴",
         "keyName": "通知番号",
         "columns": {
          "Type": "通知種別",
          "Recipient": "宛先",
          "Delivery": "配信状態"
         },
         "rows": [
          {
           "key": "N-01",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-02",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           }
          }
         ],
         "differences": 0
        }
       ],
       "differences": 0
      },
      "judgment": null
     },
     "after": [
      {
       "kind": "then",
       "title": "品名を補って提出すると承認待ちになる。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 38500
     },
     "status": "ok",
     "start": 0,
     "end": 1.65,
     "movie": "F-02.webm"
    }
   ]
  },
  {
   "id": "20261218-083107-F-03",
   "scenario": "F-03",
   "title": "金額の下限を確認する",
   "path": [
    "備品購入",
    "購入申請"
   ],
   "goal": "0円の申請を受け付けず、金額を1円に直すと提出できること。",
   "given": null,
   "then": null,
   "mode": "auto",
   "status": "合格",
   "startedAt": "2026-12-18T08:31:07.9686503+09:00",
   "finishedAt": "2026-12-18T08:31:11.205873+09:00",
   "failure": null,
   "waiting": null,
   "calls": [
    {
     "scenario": "F-03",
     "title": "金額の下限を確認する",
     "path": [
      "備品購入",
      "購入申請"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": true
     },
     "inputText": null,
     "input": null,
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "青木 遥の下書きに品名と購入理由があり、金額は0円で保存されている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "下書きの続き",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "下書きを開く",
       "action": "メニューで「下書きの続き」を選ぶ。",
       "expected": "金額が0円で、品名と購入理由が入力済みの下書きが開く。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "新規申請",
         "actual": "新規申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "0",
         "actual": "0",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.4,
       "end": 0.7
      },
      {
       "number": 2,
       "title": "0円で提出する",
       "action": "金額に「0」を入力した状態で「申請する」を押す。",
       "expected": "「金額は1円以上の整数で入力してください。」と表示され、申請番号は発行されない。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "エラー",
         "expected": "金額は1円以上の整数で入力してください。",
         "actual": "金額は1円以上の整数で入力してください。",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "申請番号",
         "expected": "",
         "actual": "",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.7,
       "end": 0.9
      },
      {
       "number": 3,
       "title": "金額を1円に直す",
       "action": "金額を「1」に置き換える。",
       "expected": "エラーが消え、他の項目は変更されない。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "エラー",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "1",
         "actual": "1",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 0.9,
       "end": 1.1
      },
      {
       "number": 4,
       "title": "下限額で提出する",
       "action": "「申請する」を押す。",
       "expected": "金額1円で申請番号が発行され、承認待ちになる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "1",
         "actual": "1",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.1,
       "end": 1.3
      },
      {
       "number": 5,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "05-before.png",
       "after": "05-after.png",
       "start": 1.35,
       "end": 1.6
      }
     ],
     "database": {
      "afterStep": 4,
      "title": "申請後のDB照合",
      "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
      "status": "ok",
      "comparison": {
       "tables": [
        {
         "id": "PurchaseRequest",
         "name": "購入申請",
         "keyName": "申請番号",
         "columns": {
          "Applicant": "申請者",
          "ItemName": "品名",
          "Amount": "申請金額",
          "Status": "状態",
          "Reviewer": "決裁者",
          "Reason": "差し戻し理由"
         },
         "rows": [
          {
           "key": "REQ-001",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "1",
            "Status": "承認待ち",
            "Reviewer": "NULL",
            "Reason": "NULL"
           },
           "actual": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "1",
            "Status": "承認待ち",
            "Reviewer": "NULL",
            "Reason": "NULL"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "RequestHistory",
         "name": "処理履歴",
         "keyName": "履歴番号",
         "columns": {
          "Action": "操作",
          "Actor": "担当者",
          "Status": "処理後の状態",
          "Amount": "申請金額"
         },
         "rows": [
          {
           "key": "1",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "0"
           },
           "actual": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "0"
           }
          },
          {
           "key": "2",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "1"
           },
           "actual": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "1"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "Notification",
         "name": "通知履歴",
         "keyName": "通知番号",
         "columns": {
          "Type": "通知種別",
          "Recipient": "宛先",
          "Delivery": "配信状態"
         },
         "rows": [
          {
           "key": "N-01",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-02",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           }
          }
         ],
         "differences": 0
        }
       ],
       "differences": 0
      },
      "judgment": null
     },
     "after": [
      {
       "kind": "then",
       "title": "1円の申請が承認待ちになる。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 1
     },
     "status": "ok",
     "start": 0,
     "end": 1.6,
     "movie": "F-03.webm"
    }
   ]
  },
  {
   "id": "20261218-083111-F-04",
   "scenario": "F-04",
   "title": "申請を承認する",
   "path": [
    "備品購入",
    "承認・差し戻し"
   ],
   "goal": "承認者が申請内容を確認して決裁し、二重に承認できなくなること。",
   "given": null,
   "then": null,
   "mode": "auto",
   "status": "合格",
   "startedAt": "2026-12-18T08:31:11.5784225+09:00",
   "finishedAt": "2026-12-18T08:31:14.7731806+09:00",
   "failure": null,
   "waiting": null,
   "calls": [
    {
     "scenario": "F-04",
     "title": "申請を承認する",
     "path": [
      "備品購入",
      "承認・差し戻し"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": true
     },
     "inputText": null,
     "input": {
      "number": "REQ-001",
      "amount": 38500
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "森 健太に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        },
        {
         "name": "見積金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "承認待ち一覧を開く",
       "action": "メニューで「承認待ち一覧」を選ぶ。",
       "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "承認待ち一覧",
         "actual": "承認待ち一覧",
         "passed": true
        },
        {
         "name": "申請者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.4,
       "end": 0.75
      },
      {
       "number": 2,
       "title": "対象の申請を開く",
       "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
       "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "見積金額",
         "expected": "見積金額　38,500 円",
         "actual": "見積金額　38,500 円",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.75,
       "end": 1.15
      },
      {
       "number": 3,
       "title": "申請を承認する",
       "action": "森 健太が「承認する」を押す。",
       "expected": "38,500円で承認済みになり、決裁ボタンが消える。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "いいえ",
         "actual": "いいえ",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "いいえ",
         "actual": "いいえ",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 1.15,
       "end": 1.35
      },
      {
       "number": 4,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "承認待ち一覧",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.4,
       "end": 1.65
      }
     ],
     "database": {
      "afterStep": 3,
      "title": "承認後のDB照合",
      "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
      "status": "ok",
      "comparison": {
       "tables": [
        {
         "id": "PurchaseRequest",
         "name": "購入申請",
         "keyName": "申請番号",
         "columns": {
          "Applicant": "申請者",
          "ItemName": "品名",
          "Amount": "申請金額",
          "Status": "状態",
          "Reviewer": "決裁者",
          "Reason": "差し戻し理由"
         },
         "rows": [
          {
           "key": "REQ-001",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "承認済み",
            "Reviewer": "森 健太",
            "Reason": "NULL"
           },
           "actual": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "承認済み",
            "Reviewer": "森 健太",
            "Reason": "NULL"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "RequestHistory",
         "name": "処理履歴",
         "keyName": "履歴番号",
         "columns": {
          "Action": "操作",
          "Actor": "担当者",
          "Status": "処理後の状態",
          "Amount": "申請金額"
         },
         "rows": [
          {
           "key": "1",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           },
           "actual": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           }
          },
          {
           "key": "2",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           },
           "actual": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           }
          },
          {
           "key": "3",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "承認",
            "Actor": "森 健太",
            "Status": "承認済み",
            "Amount": "38500"
           },
           "actual": {
            "Action": "承認",
            "Actor": "森 健太",
            "Status": "承認済み",
            "Amount": "38500"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "Notification",
         "name": "通知履歴",
         "keyName": "通知番号",
         "columns": {
          "Type": "通知種別",
          "Recipient": "宛先",
          "Delivery": "配信状態"
         },
         "rows": [
          {
           "key": "N-01",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-02",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-03",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "承認完了",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "承認完了",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          }
         ],
         "differences": 0
        }
       ],
       "differences": 0
      },
      "judgment": null
     },
     "after": [
      {
       "kind": "then",
       "title": "承認済みになり、決裁用のボタンが消える。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 38500
     },
     "status": "ok",
     "start": 0,
     "end": 1.65,
     "movie": "F-04.webm"
    }
   ]
  },
  {
   "id": "20261218-083115-F-05",
   "scenario": "F-05",
   "title": "理由を添えて差し戻す",
   "path": [
    "備品購入",
    "承認・差し戻し"
   ],
   "goal": "承認者が見積書との金額の相違を理由に申請を差し戻せること。",
   "given": null,
   "then": null,
   "mode": "auto",
   "status": "合格",
   "startedAt": "2026-12-18T08:31:15.0820242+09:00",
   "finishedAt": "2026-12-18T08:31:18.4861351+09:00",
   "failure": null,
   "waiting": null,
   "calls": [
    {
     "scenario": "F-05",
     "title": "理由を添えて差し戻す",
     "path": [
      "備品購入",
      "承認・差し戻し"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": true
     },
     "inputText": null,
     "input": {
      "number": "REQ-001",
      "amount": 38500
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "森 健太に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "承認待ち一覧を開く",
       "action": "メニューで「承認待ち一覧」を選ぶ。",
       "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "承認待ち一覧",
         "actual": "承認待ち一覧",
         "passed": true
        },
        {
         "name": "申請者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.35,
       "end": 0.75
      },
      {
       "number": 2,
       "title": "対象の申請を開く",
       "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
       "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.75,
       "end": 1.15
      },
      {
       "number": 3,
       "title": "金額の相違を伝えて差し戻す",
       "action": "差し戻し理由に「見積書の金額は35,800円です。金額を修正してください。」と入力し、「差し戻す」を押す。",
       "expected": "申請が「差し戻し」になり、理由と元の金額が残る。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        },
        {
         "name": "差し戻し理由",
         "expected": "見積書の金額は35,800円です。金額を修正してください。",
         "actual": "見積書の金額は35,800円です。金額を修正してください。",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 1.15,
       "end": 1.35
      },
      {
       "number": 4,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "承認待ち一覧",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.4,
       "end": 1.6
      }
     ],
     "database": {
      "afterStep": 3,
      "title": "差し戻し後のDB照合",
      "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
      "status": "ok",
      "comparison": {
       "tables": [
        {
         "id": "PurchaseRequest",
         "name": "購入申請",
         "keyName": "申請番号",
         "columns": {
          "Applicant": "申請者",
          "ItemName": "品名",
          "Amount": "申請金額",
          "Status": "状態",
          "Reviewer": "決裁者",
          "Reason": "差し戻し理由"
         },
         "rows": [
          {
           "key": "REQ-001",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "差し戻し",
            "Reviewer": "森 健太",
            "Reason": "見積書の金額は35,800円です。金額を修正してください。"
           },
           "actual": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "差し戻し",
            "Reviewer": "森 健太",
            "Reason": "見積書の金額は35,800円です。金額を修正してください。"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "RequestHistory",
         "name": "処理履歴",
         "keyName": "履歴番号",
         "columns": {
          "Action": "操作",
          "Actor": "担当者",
          "Status": "処理後の状態",
          "Amount": "申請金額"
         },
         "rows": [
          {
           "key": "1",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           },
           "actual": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           }
          },
          {
           "key": "2",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           },
           "actual": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           }
          },
          {
           "key": "3",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "差し戻し",
            "Actor": "森 健太",
            "Status": "差し戻し",
            "Amount": "38500"
           },
           "actual": {
            "Action": "差し戻し",
            "Actor": "森 健太",
            "Status": "差し戻し",
            "Amount": "38500"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "Notification",
         "name": "通知履歴",
         "keyName": "通知番号",
         "columns": {
          "Type": "通知種別",
          "Recipient": "宛先",
          "Delivery": "配信状態"
         },
         "rows": [
          {
           "key": "N-01",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-02",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-03",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "差し戻し",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "差し戻し",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          }
         ],
         "differences": 0
        }
       ],
       "differences": 0
      },
      "judgment": null
     },
     "after": [
      {
       "kind": "then",
       "title": "REQ-001 に差し戻し理由と元の金額が残り、承認者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        },
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 38500
     },
     "status": "ok",
     "start": 0,
     "end": 1.7,
     "movie": "F-05.webm"
    }
   ]
  },
  {
   "id": "20261218-083118-F-06",
   "scenario": "F-06",
   "title": "差し戻し理由を必須にする",
   "path": [
    "備品購入",
    "承認・差し戻し"
   ],
   "goal": "理由を書かずに差し戻そうとしても、申請が承認待ちのまま残ること。",
   "given": null,
   "then": null,
   "mode": "auto",
   "status": "合格",
   "startedAt": "2026-12-18T08:31:18.8458511+09:00",
   "finishedAt": "2026-12-18T08:31:22.2489452+09:00",
   "failure": null,
   "waiting": null,
   "calls": [
    {
     "scenario": "F-06",
     "title": "差し戻し理由を必須にする",
     "path": [
      "備品購入",
      "承認・差し戻し"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": true
     },
     "inputText": null,
     "input": {
      "number": "REQ-001",
      "amount": 38500
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "森 健太に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "承認待ち一覧を開く",
       "action": "メニューで「承認待ち一覧」を選ぶ。",
       "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "承認待ち一覧",
         "actual": "承認待ち一覧",
         "passed": true
        },
        {
         "name": "申請者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.35,
       "end": 0.75
      },
      {
       "number": 2,
       "title": "対象の申請を開く",
       "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
       "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.75,
       "end": 1.1
      },
      {
       "number": 3,
       "title": "理由を空欄にして差し戻す",
       "action": "差し戻し理由を入力せずに「差し戻す」を押す。",
       "expected": "「差し戻し理由を入力してください。」と表示され、承認待ちのまま残る。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "エラー",
         "expected": "差し戻し理由を入力してください。",
         "actual": "差し戻し理由を入力してください。",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 1.1,
       "end": 1.3
      },
      {
       "number": 4,
       "title": "理由を入力して再試行する",
       "action": "差し戻し理由に「見積書の金額は35,800円です。金額を修正してください。」と入力し、「差し戻す」を押す。",
       "expected": "エラーが消えて「差し戻し」になり、入力した理由が残る。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "エラー",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        },
        {
         "name": "差し戻し理由",
         "expected": "見積書の金額は35,800円です。金額を修正してください。",
         "actual": "見積書の金額は35,800円です。金額を修正してください。",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.3,
       "end": 1.55
      },
      {
       "number": 5,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "承認待ち一覧",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "05-before.png",
       "after": "05-after.png",
       "start": 1.6,
       "end": 1.85
      }
     ],
     "database": {
      "afterStep": 4,
      "title": "差し戻し後のDB照合",
      "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
      "status": "ok",
      "comparison": {
       "tables": [
        {
         "id": "PurchaseRequest",
         "name": "購入申請",
         "keyName": "申請番号",
         "columns": {
          "Applicant": "申請者",
          "ItemName": "品名",
          "Amount": "申請金額",
          "Status": "状態",
          "Reviewer": "決裁者",
          "Reason": "差し戻し理由"
         },
         "rows": [
          {
           "key": "REQ-001",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "差し戻し",
            "Reviewer": "森 健太",
            "Reason": "見積書の金額は35,800円です。金額を修正してください。"
           },
           "actual": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "差し戻し",
            "Reviewer": "森 健太",
            "Reason": "見積書の金額は35,800円です。金額を修正してください。"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "RequestHistory",
         "name": "処理履歴",
         "keyName": "履歴番号",
         "columns": {
          "Action": "操作",
          "Actor": "担当者",
          "Status": "処理後の状態",
          "Amount": "申請金額"
         },
         "rows": [
          {
           "key": "1",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           },
           "actual": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           }
          },
          {
           "key": "2",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           },
           "actual": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           }
          },
          {
           "key": "3",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "差し戻し",
            "Actor": "森 健太",
            "Status": "差し戻し",
            "Amount": "38500"
           },
           "actual": {
            "Action": "差し戻し",
            "Actor": "森 健太",
            "Status": "差し戻し",
            "Amount": "38500"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "Notification",
         "name": "通知履歴",
         "keyName": "通知番号",
         "columns": {
          "Type": "通知種別",
          "Recipient": "宛先",
          "Delivery": "配信状態"
         },
         "rows": [
          {
           "key": "N-01",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-02",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-03",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "差し戻し",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "差し戻し",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          }
         ],
         "differences": 0
        }
       ],
       "differences": 0
      },
      "judgment": null
     },
     "after": [
      {
       "kind": "then",
       "title": "理由を入力した後に差し戻しが成立する。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 38500
     },
     "status": "ok",
     "start": 0,
     "end": 1.85,
     "movie": "F-06.webm"
    }
   ]
  },
  {
   "id": "20261218-083122-F-07",
   "scenario": "F-07",
   "title": "金額を修正して再申請する",
   "path": [
    "備品購入",
    "再申請"
   ],
   "goal": "差し戻し理由に従って金額だけを修正し、同じ番号で再提出できること。",
   "given": null,
   "then": null,
   "mode": "auto",
   "status": "合格",
   "startedAt": "2026-12-18T08:31:22.6045854+09:00",
   "finishedAt": "2026-12-18T08:31:26.0085561+09:00",
   "failure": null,
   "waiting": null,
   "calls": [
    {
     "scenario": "F-07",
     "title": "金額を修正して再申請する",
     "path": [
      "備品購入",
      "再申請"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": true
     },
     "inputText": null,
     "input": {
      "number": "REQ-001",
      "amount": 35800
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "青木 遥が申請者メニューを開いており、REQ-001 が金額の相違で差し戻されている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "差し戻された申請を探す",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "REQ-001 の状態が「差し戻し」と表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "自分の申請",
         "actual": "自分の申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.4,
       "end": 0.75
      },
      {
       "number": 2,
       "title": "差し戻し理由を読む",
       "action": "一覧で「REQ-001」を選び、森 健太の差し戻し理由を読む。",
       "expected": "見積金額35,800円への修正指示が表示され、金額は編集できる。差し戻し理由は編集できない。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "差し戻し理由",
         "expected": "見積書の金額は35,800円です。金額を修正してください。",
         "actual": "見積書の金額は35,800円です。金額を修正してください。",
         "passed": true
        },
        {
         "name": "金額を編集できる",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻し理由を編集できる",
         "expected": "いいえ",
         "actual": "いいえ",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.75,
       "end": 1.05
      },
      {
       "number": 3,
       "title": "金額を修正する",
       "action": "見積書に合わせて、金額を「38500」から「35800」に書き換える。",
       "expected": "品名と購入理由は維持され、金額だけが35,800円に変わる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "金額",
         "expected": "35800",
         "actual": "35800",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 1.05,
       "end": 1.25
      },
      {
       "number": 4,
       "title": "同じ番号で再申請する",
       "action": "申請者が「再申請する」を押す。",
       "expected": "申請番号は REQ-001 のまま、状態が「承認待ち」に戻る。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.25,
       "end": 1.5
      },
      {
       "number": 5,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "05-before.png",
       "after": "05-after.png",
       "start": 1.5,
       "end": 1.75
      }
     ],
     "database": {
      "afterStep": 4,
      "title": "再申請後のDB照合",
      "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
      "status": "ok",
      "comparison": {
       "tables": [
        {
         "id": "PurchaseRequest",
         "name": "購入申請",
         "keyName": "申請番号",
         "columns": {
          "Applicant": "申請者",
          "ItemName": "品名",
          "Amount": "申請金額",
          "Status": "状態",
          "Reviewer": "決裁者",
          "Reason": "差し戻し理由"
         },
         "rows": [
          {
           "key": "REQ-001",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "35800",
            "Status": "承認待ち",
            "Reviewer": "NULL",
            "Reason": "NULL"
           },
           "actual": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "35800",
            "Status": "承認待ち",
            "Reviewer": "NULL",
            "Reason": "NULL"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "RequestHistory",
         "name": "処理履歴",
         "keyName": "履歴番号",
         "columns": {
          "Action": "操作",
          "Actor": "担当者",
          "Status": "処理後の状態",
          "Amount": "申請金額"
         },
         "rows": [
          {
           "key": "1",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           },
           "actual": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           }
          },
          {
           "key": "2",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           },
           "actual": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           }
          },
          {
           "key": "3",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "差し戻し",
            "Actor": "森 健太",
            "Status": "差し戻し",
            "Amount": "38500"
           },
           "actual": {
            "Action": "差し戻し",
            "Actor": "森 健太",
            "Status": "差し戻し",
            "Amount": "38500"
           }
          },
          {
           "key": "4",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "再申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "35800"
           },
           "actual": {
            "Action": "再申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "35800"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "Notification",
         "name": "通知履歴",
         "keyName": "通知番号",
         "columns": {
          "Type": "通知種別",
          "Recipient": "宛先",
          "Delivery": "配信状態"
         },
         "rows": [
          {
           "key": "N-01",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-02",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-03",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "差し戻し",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "差し戻し",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-04",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "再承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "再承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           }
          }
         ],
         "differences": 0
        }
       ],
       "differences": 0
      },
      "judgment": null
     },
     "after": [
      {
       "kind": "then",
       "title": "同じ申請番号が修正後の金額で承認待ちになり、申請者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        },
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 35800
     },
     "status": "ok",
     "start": 0,
     "end": 1.75,
     "movie": "F-07.webm"
    }
   ]
  },
  {
   "id": "20261218-083126-F-08",
   "scenario": "F-08",
   "title": "申請者が承認結果を照会する",
   "path": [
    "備品購入",
    "申請状況照会"
   ],
   "goal": "承認された申請を一覧から開き、申請番号と決裁金額が正しく、内容を編集できないことを確かめる。",
   "given": null,
   "then": null,
   "mode": "auto",
   "status": "合格",
   "startedAt": "2026-12-18T08:31:26.3595395+09:00",
   "finishedAt": "2026-12-18T08:31:29.327233+09:00",
   "failure": null,
   "waiting": null,
   "calls": [
    {
     "scenario": "F-08",
     "title": "申請者が承認結果を照会する",
     "path": [
      "備品購入",
      "申請状況照会"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": true
     },
     "inputText": null,
     "input": {
      "number": "REQ-001",
      "amount": 38500
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "自分の申請を開く",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "REQ-001 が「承認済み」で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "自分の申請",
         "actual": "自分の申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.4,
       "end": 0.75
      },
      {
       "number": 2,
       "title": "承認結果の詳細を確認する",
       "action": "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。",
       "expected": "REQ-001 が承認済みで、38,500円の申請内容が読み取り専用で表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認済み",
         "actual": "承認済み",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "読み取り専用",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.75,
       "end": 1.1
      },
      {
       "number": 3,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 1.1,
       "end": 1.3
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "承認済みの金額を読み取り専用の詳細で確認し、申請者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": null,
     "status": "ok",
     "start": 0,
     "end": 1.3,
     "movie": "F-08.webm"
    }
   ]
  },
  {
   "id": "20261218-083129-B-02",
   "scenario": "B-02",
   "title": "差し戻し後の再申請",
   "path": [
    "備品購入"
   ],
   "goal": "金額の相違を指摘された申請者が、理由を読んで修正し、同じ申請番号で承認を受けられること。",
   "given": "森 健太が承認者メニューを開いている。青木 遥の申請額は38,500円、見積額は35,800円。",
   "then": "申請番号 REQ-001 は35,800円で承認済みになる。",
   "mode": "auto",
   "status": "不合格",
   "startedAt": "2026-12-18T08:31:29.6478194+09:00",
   "finishedAt": "2026-12-18T08:31:34.9071968+09:00",
   "failure": "F-04 の前提条件を満たしていません。",
   "waiting": null,
   "calls": [
    {
     "scenario": "F-05",
     "title": "理由を添えて差し戻す",
     "path": [
      "備品購入",
      "承認・差し戻し"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": false
     },
     "inputText": null,
     "input": {
      "number": "REQ-001",
      "amount": 38500
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "森 健太に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "承認待ち一覧を開く",
       "action": "メニューで「承認待ち一覧」を選ぶ。",
       "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "承認待ち一覧",
         "actual": "承認待ち一覧",
         "passed": true
        },
        {
         "name": "申請者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.35,
       "end": 0.7
      },
      {
       "number": 2,
       "title": "対象の申請を開く",
       "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
       "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.7,
       "end": 1.1
      },
      {
       "number": 3,
       "title": "金額の相違を伝えて差し戻す",
       "action": "差し戻し理由に「見積書の金額は35,800円です。金額を修正してください。」と入力し、「差し戻す」を押す。",
       "expected": "申請が「差し戻し」になり、理由と元の金額が残る。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        },
        {
         "name": "差し戻し理由",
         "expected": "見積書の金額は35,800円です。金額を修正してください。",
         "actual": "見積書の金額は35,800円です。金額を修正してください。",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 1.1,
       "end": 1.3
      },
      {
       "number": 4,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "承認待ち一覧",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.3,
       "end": 1.55
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "REQ-001 に差し戻し理由と元の金額が残り、承認者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        },
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 38500
     },
     "status": "ok",
     "start": 0,
     "end": 1.6,
     "movie": "F-05.webm"
    },
    {
     "scenario": "F-07",
     "title": "金額を修正して再申請する",
     "path": [
      "備品購入",
      "再申請"
     ],
     "settings": {
      "initialize": false,
      "account": true,
      "cleanup": false
     },
     "inputText": "F-05 の申請番号を引き継ぐ。期待金額 35,800円。",
     "input": {
      "number": "REQ-001",
      "amount": 35800
     },
     "setups": [
      {
       "kind": "prepare",
       "title": "見積金額を登録する　35,800円",
       "expected": "F-05 の申請番号に見積書を紐づける。",
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "青木 遥が申請者メニューを開いており、REQ-001 が金額の相違で差し戻されている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 5,
       "title": "差し戻された申請を探す",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "REQ-001 の状態が「差し戻し」と表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "自分の申請",
         "actual": "自分の申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "差し戻し",
         "actual": "差し戻し",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "05-before.png",
       "after": "05-after.png",
       "start": 1.7,
       "end": 2.05
      },
      {
       "number": 6,
       "title": "差し戻し理由を読む",
       "action": "一覧で「REQ-001」を選び、森 健太の差し戻し理由を読む。",
       "expected": "見積金額35,800円への修正指示が表示され、金額は編集できる。差し戻し理由は編集できない。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "差し戻し理由",
         "expected": "見積書の金額は35,800円です。金額を修正してください。",
         "actual": "見積書の金額は35,800円です。金額を修正してください。",
         "passed": true
        },
        {
         "name": "金額を編集できる",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻し理由を編集できる",
         "expected": "いいえ",
         "actual": "いいえ",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "06-before.png",
       "after": "06-after.png",
       "start": 2.05,
       "end": 2.35
      },
      {
       "number": 7,
       "title": "金額を修正する",
       "action": "見積書に合わせて、金額を「38500」から「35800」に書き換える。",
       "expected": "品名と購入理由は維持され、金額だけが35,800円に変わる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "金額",
         "expected": "35800",
         "actual": "35800",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "07-before.png",
       "after": "07-after.png",
       "start": 2.35,
       "end": 2.65
      },
      {
       "number": 8,
       "title": "同じ番号で再申請する",
       "action": "申請者が「再申請する」を押す。",
       "expected": "申請番号は REQ-001 のまま、状態が「承認待ち」に戻る。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "08-before.png",
       "after": "08-after.png",
       "start": 2.65,
       "end": 2.9
      },
      {
       "number": 9,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "09-before.png",
       "after": "09-after.png",
       "start": 2.9,
       "end": 3.15
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "同じ申請番号が修正後の金額で承認待ちになり、申請者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        },
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 35800
     },
     "status": "ok",
     "start": 1.6,
     "end": 3.15,
     "movie": "F-07.webm"
    },
    {
     "scenario": "F-04",
     "title": "申請を承認する",
     "path": [
      "備品購入",
      "承認・差し戻し"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": false
     },
     "inputText": "F-07 の申請番号を引き継ぐ。期待金額 35,800円。",
     "input": {
      "number": "REQ-001",
      "amount": 35800
     },
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "森 健太に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
       "expected": null,
       "enabled": true,
       "status": "ng",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        },
        {
         "name": "見積金額",
         "expected": "35800",
         "actual": "38500",
         "passed": false
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 10,
       "title": "承認待ち一覧を開く",
       "action": "メニューで「承認待ち一覧」を選ぶ。",
       "expected": "青木 遥の REQ-001 が35,800円で一覧に表示される。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      },
      {
       "number": 11,
       "title": "対象の申請を開く",
       "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
       "expected": "27インチ 液晶モニター、35,800円の明細と「承認する」「差し戻す」が表示される。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      },
      {
       "number": 12,
       "title": "申請を承認する",
       "action": "森 健太が「承認する」を押す。",
       "expected": "35,800円で承認済みになり、決裁ボタンが消える。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      },
      {
       "number": 13,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "承認済みになり、決裁用のボタンが消える。",
       "expected": null,
       "enabled": true,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "output": null,
     "status": "ng",
     "start": 3.15,
     "end": 3.35,
     "movie": "F-04.webm"
    },
    {
     "scenario": "F-08",
     "title": "申請者が承認結果を照会する",
     "path": [
      "備品購入",
      "申請状況照会"
     ],
     "settings": {
      "initialize": false,
      "account": true,
      "cleanup": true
     },
     "inputText": "F-04 の申請番号を引き継ぐ。期待金額 35,800円。",
     "input": null,
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。",
       "expected": null,
       "enabled": true,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "steps": [
      {
       "number": 14,
       "title": "自分の申請を開く",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "REQ-001 が「承認済み」で一覧に表示される。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      },
      {
       "number": 15,
       "title": "承認結果の詳細を確認する",
       "action": "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。",
       "expected": "REQ-001 が承認済みで、35,800円の申請内容が読み取り専用で表示される。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      },
      {
       "number": 16,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "承認済みの金額を読み取り専用の詳細で確認し、申請者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": null,
     "status": null,
     "start": null,
     "end": null,
     "movie": null
    }
   ]
  }
 ],
 "history": [
  {
   "id": "20261218-083135-F-01",
   "scenario": "F-01",
   "title": "新規申請を提出する",
   "path": [
    "備品購入",
    "購入申請"
   ],
   "goal": "必須項目が揃った申請に番号が付き、承認待ちになること。",
   "given": null,
   "then": null,
   "mode": "auto",
   "status": "不合格",
   "startedAt": "2026-12-18T08:31:35.0808735+09:00",
   "finishedAt": "2026-12-18T08:31:38.6715813+09:00",
   "failure": "DB 照合で差分が 1 件ありました。",
   "waiting": null,
   "calls": [
    {
     "scenario": "F-01",
     "title": "新規申請を提出する",
     "path": [
      "備品購入",
      "購入申請"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": true
     },
     "inputText": null,
     "input": null,
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "青木 遥が申請者メニューを開いている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "自分の申請を開く",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "青木 遥の申請一覧に「＋ 新規申請」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "自分の申請",
         "actual": "自分の申請",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "新規申請ボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "01-before.png",
       "after": "01-after.png",
       "start": 0.35,
       "end": 0.6
      },
      {
       "number": 2,
       "title": "新規申請を開く",
       "action": "「自分の申請」で「＋ 新規申請」を押す。",
       "expected": "品名・金額・購入理由が空欄の下書きが開く。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "新規申請",
         "actual": "新規申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "",
         "actual": "",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "02-before.png",
       "after": "02-after.png",
       "start": 0.6,
       "end": 0.85
      },
      {
       "number": 3,
       "title": "品名を入力する",
       "action": "27インチ 液晶モニター",
       "expected": "品名に「27インチ 液晶モニター」と表示される。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "03-before.png",
       "after": "03-after.png",
       "start": 0.85,
       "end": 1.05
      },
      {
       "number": 4,
       "title": "金額を入力する",
       "action": "38500",
       "expected": "金額に「38500」と表示され、品名が残る。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "04-before.png",
       "after": "04-after.png",
       "start": 1.05,
       "end": 1.25
      },
      {
       "number": 5,
       "title": "購入理由を入力する",
       "action": "会議室で資料を共有するため",
       "expected": "購入理由が表示され、下書きのまま「申請する」を押せる。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "申請するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "05-before.png",
       "after": "05-after.png",
       "start": 1.25,
       "end": 1.55
      },
      {
       "number": 6,
       "title": "「申請する」を押す",
       "action": "申請者　青木 遥",
       "expected": "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
       "group": "申請を提出する",
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "06-before.png",
       "after": "06-after.png",
       "start": 1.55,
       "end": 1.85
      },
      {
       "number": 7,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      }
     ],
     "database": {
      "afterStep": 6,
      "title": "申請後のDB照合",
      "expected": "購入申請・処理履歴・通知履歴の行と各列の値が一致する。",
      "status": "ng",
      "comparison": {
       "tables": [
        {
         "id": "PurchaseRequest",
         "name": "購入申請",
         "keyName": "申請番号",
         "columns": {
          "Applicant": "申請者",
          "ItemName": "品名",
          "Amount": "申請金額",
          "Status": "状態",
          "Reviewer": "決裁者",
          "Reason": "差し戻し理由"
         },
         "rows": [
          {
           "key": "REQ-001",
           "kind": "matched",
           "changed": [
            "Status"
           ],
           "expected": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "承認待ち",
            "Reviewer": "NULL",
            "Reason": "NULL"
           },
           "actual": {
            "Applicant": "青木 遥",
            "ItemName": "27インチ 液晶モニター",
            "Amount": "38500",
            "Status": "下書き",
            "Reviewer": "NULL",
            "Reason": "NULL"
           }
          }
         ],
         "differences": 1
        },
        {
         "id": "RequestHistory",
         "name": "処理履歴",
         "keyName": "履歴番号",
         "columns": {
          "Action": "操作",
          "Actor": "担当者",
          "Status": "処理後の状態",
          "Amount": "申請金額"
         },
         "rows": [
          {
           "key": "1",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           },
           "actual": {
            "Action": "下書き作成",
            "Actor": "青木 遥",
            "Status": "下書き",
            "Amount": "38500"
           }
          },
          {
           "key": "2",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           },
           "actual": {
            "Action": "申請",
            "Actor": "青木 遥",
            "Status": "承認待ち",
            "Amount": "38500"
           }
          }
         ],
         "differences": 0
        },
        {
         "id": "Notification",
         "name": "通知履歴",
         "keyName": "通知番号",
         "columns": {
          "Type": "通知種別",
          "Recipient": "宛先",
          "Delivery": "配信状態"
         },
         "rows": [
          {
           "key": "N-01",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "申請受付",
            "Recipient": "青木 遥",
            "Delivery": "送信済み"
           }
          },
          {
           "key": "N-02",
           "kind": "matched",
           "changed": [],
           "expected": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           },
           "actual": {
            "Type": "承認依頼",
            "Recipient": "森 健太",
            "Delivery": "送信済み"
           }
          }
         ],
         "differences": 0
        }
       ],
       "differences": 1
      },
      "judgment": null
     },
     "after": [
      {
       "kind": "then",
       "title": "申請番号 REQ-001 が発行される。",
       "expected": null,
       "enabled": true,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": null,
     "status": "ng",
     "start": 0,
     "end": 1.9,
     "movie": "F-01.webm"
    }
   ]
  },
  {
   "id": "20261218-083139-B-01",
   "scenario": "B-01",
   "title": "申請から承認まで",
   "path": [
    "備品購入"
   ],
   "goal": "申請者が備品の購入を申請し、承認者が決裁した結果を申請者が確認できること。",
   "given": "青木 遥が申請者メニューを開いている。申請後に38,500円の見積書を登録する。",
   "then": "申請番号 REQ-001 は承認済みになり、申請者は内容を変更できない。",
   "mode": "auto",
   "status": "不合格",
   "startedAt": "2026-12-18T08:31:39.0602061+09:00",
   "finishedAt": "2026-12-18T08:31:44.4929732+09:00",
   "failure": "F-04 の事後条件を満たしていません。",
   "waiting": null,
   "calls": [
    {
     "scenario": "F-01",
     "title": "新規申請を提出する",
     "path": [
      "備品購入",
      "購入申請"
     ],
     "settings": {
      "initialize": true,
      "account": true,
      "cleanup": false
     },
     "inputText": null,
     "input": null,
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "青木 遥が申請者メニューを開いている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 1,
       "title": "自分の申請を開く",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "青木 遥の申請一覧に「＋ 新規申請」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "自分の申請",
         "actual": "自分の申請",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "新規申請ボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": 0.35,
       "end": 0.6
      },
      {
       "number": 2,
       "title": "新規申請を開く",
       "action": "「自分の申請」で「＋ 新規申請」を押す。",
       "expected": "品名・金額・購入理由が空欄の下書きが開く。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "新規申請",
         "actual": "新規申請",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "",
         "actual": "",
         "passed": true
        },
        {
         "name": "購入理由",
         "expected": "",
         "actual": "",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": 0.6,
       "end": 0.85
      },
      {
       "number": 3,
       "title": "品名を入力する",
       "action": "27インチ 液晶モニター",
       "expected": "品名に「27インチ 液晶モニター」と表示される。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": 0.85,
       "end": 1.1
      },
      {
       "number": 4,
       "title": "金額を入力する",
       "action": "38500",
       "expected": "金額に「38500」と表示され、品名が残る。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": 1.1,
       "end": 1.3
      },
      {
       "number": 5,
       "title": "購入理由を入力する",
       "action": "会議室で資料を共有するため",
       "expected": "購入理由が表示され、下書きのまま「申請する」を押せる。",
       "group": "申請内容を入力する",
       "status": "ok",
       "observations": [
        {
         "name": "購入理由",
         "expected": "会議室で資料を共有するため",
         "actual": "会議室で資料を共有するため",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "下書き",
         "actual": "下書き",
         "passed": true
        },
        {
         "name": "申請するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": 1.3,
       "end": 1.6
      },
      {
       "number": 6,
       "title": "「申請する」を押す",
       "action": "申請者　青木 遥",
       "expected": "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
       "group": "申請を提出する",
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": 1.6,
       "end": 1.9
      },
      {
       "number": 7,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "自分の申請",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": 1.9,
       "end": 2.15
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "申請番号 REQ-001 が発行される。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "最新の申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "output": {
      "number": "REQ-001",
      "amount": 38500
     },
     "status": "ok",
     "start": 0,
     "end": 2.15,
     "movie": null
    },
    {
     "scenario": "F-04",
     "title": "申請を承認する",
     "path": [
      "備品購入",
      "承認・差し戻し"
     ],
     "settings": {
      "initialize": false,
      "account": true,
      "cleanup": false
     },
     "inputText": "F-01 の申請番号を引き継ぐ。期待金額 38,500円。",
     "input": {
      "number": "REQ-001",
      "amount": 38500
     },
     "setups": [
      {
       "kind": "prepare",
       "title": "見積金額を登録する　38,500円",
       "expected": "F-01 の申請番号に見積書を紐づける。",
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "森 健太に切り替える",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認者メニューを開いており、青木 遥の REQ-001 が承認待ちになっている。",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "申請の状態",
         "expected": "承認待ち",
         "actual": "承認待ち",
         "passed": true
        },
        {
         "name": "見積金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        }
       ],
       "error": null
      }
     ],
     "steps": [
      {
       "number": 8,
       "title": "承認待ち一覧を開く",
       "action": "メニューで「承認待ち一覧」を選ぶ。",
       "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "承認待ち一覧",
         "actual": "承認待ち一覧",
         "passed": true
        },
        {
         "name": "申請者",
         "expected": "青木 遥",
         "actual": "青木 遥",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38500",
         "actual": "38500",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "08-before.png",
       "after": "08-after.png",
       "start": 2.4,
       "end": 2.8
      },
      {
       "number": 9,
       "title": "対象の申請を開く",
       "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
       "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "申請番号",
         "expected": "REQ-001",
         "actual": "REQ-001",
         "passed": true
        },
        {
         "name": "品名",
         "expected": "27インチ 液晶モニター",
         "actual": "27インチ 液晶モニター",
         "passed": true
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "見積金額",
         "expected": "見積金額　38,500 円",
         "actual": "見積金額　38,500 円",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        },
        {
         "name": "差し戻すボタン",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "09-before.png",
       "after": "09-after.png",
       "start": 2.8,
       "end": 3.25
      },
      {
       "number": 10,
       "title": "申請を承認する",
       "action": "森 健太が「承認する」を押す。",
       "expected": "38,500円で承認済みになり、決裁ボタンが消える。",
       "group": null,
       "status": "ng",
       "observations": [
        {
         "name": "状態",
         "expected": "承認済み",
         "actual": "承認待ち",
         "passed": false
        },
        {
         "name": "金額",
         "expected": "38,500",
         "actual": "38,500",
         "passed": true
        },
        {
         "name": "承認するボタン",
         "expected": "いいえ",
         "actual": "はい",
         "passed": false
        },
        {
         "name": "差し戻すボタン",
         "expected": "いいえ",
         "actual": "はい",
         "passed": false
        }
       ],
       "judgment": null,
       "error": null,
       "before": "10-before.png",
       "after": "10-after.png",
       "start": 3.25,
       "end": 3.5
      },
      {
       "number": 11,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
       "group": null,
       "status": "ok",
       "observations": [
        {
         "name": "画面",
         "expected": "メニュー",
         "actual": "メニュー",
         "passed": true
        },
        {
         "name": "利用者",
         "expected": "森 健太",
         "actual": "森 健太",
         "passed": true
        },
        {
         "name": "承認待ち一覧",
         "expected": "はい",
         "actual": "はい",
         "passed": true
        }
       ],
       "judgment": null,
       "error": null,
       "before": "11-before.png",
       "after": "11-after.png",
       "start": 3.5,
       "end": 3.75
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "承認済みになり、決裁用のボタンが消える。",
       "expected": null,
       "enabled": true,
       "status": "ng",
       "observations": [
        {
         "name": "申請の状態",
         "expected": "承認済み",
         "actual": "承認待ち",
         "passed": false
        }
       ],
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "output": null,
     "status": "ng",
     "start": 2.15,
     "end": 3.75,
     "movie": "F-04.webm"
    },
    {
     "scenario": "F-08",
     "title": "申請者が承認結果を照会する",
     "path": [
      "備品購入",
      "申請状況照会"
     ],
     "settings": {
      "initialize": false,
      "account": true,
      "cleanup": true
     },
     "inputText": "F-04 の申請番号を引き継ぐ。期待金額 38,500円。",
     "input": null,
     "setups": [],
     "before": [
      {
       "kind": "initialize",
       "title": "DBを初期化する",
       "expected": null,
       "enabled": false,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "account",
       "title": "青木 遥に切り替える",
       "expected": null,
       "enabled": true,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "given",
       "title": "森 健太が承認した申請を、青木 遥が自分のアカウントで照会できる。",
       "expected": null,
       "enabled": true,
       "status": null,
       "observations": null,
       "error": null
      }
     ],
     "steps": [
      {
       "number": 12,
       "title": "自分の申請を開く",
       "action": "メニューで「自分の申請」を選ぶ。",
       "expected": "REQ-001 が「承認済み」で一覧に表示される。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      },
      {
       "number": 13,
       "title": "承認結果の詳細を確認する",
       "action": "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。",
       "expected": "REQ-001 が承認済みで、38,500円の申請内容が読み取り専用で表示される。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      },
      {
       "number": 14,
       "title": "メニューに戻る",
       "action": "画面右上の「メニュー」を押す。",
       "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
       "group": null,
       "status": null,
       "observations": null,
       "judgment": null,
       "error": null,
       "before": null,
       "after": null,
       "start": null,
       "end": null
      }
     ],
     "database": null,
     "after": [
      {
       "kind": "then",
       "title": "承認済みの金額を読み取り専用の詳細で確認し、申請者メニューに戻る。",
       "expected": null,
       "enabled": true,
       "status": null,
       "observations": null,
       "error": null
      },
      {
       "kind": "cleanup",
       "title": "申請と見積書を削除する",
       "expected": null,
       "enabled": true,
       "status": "ok",
       "observations": null,
       "error": null
      }
     ],
     "output": null,
     "status": null,
     "start": null,
     "end": null,
     "movie": null
    }
   ]
  }
 ]
};
