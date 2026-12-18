// 不合格例専用のWPF画面で「差し戻す」を非表示にし、手順9の目視判定と証跡を記録。
const sampleRun = {
  "scenario": "B-01",
  "title": "申請から承認まで",
  "mode": "guided",
  "path": [
    {
      "name": "業務",
      "value": "備品購入"
    }
  ],
  "stepGroups": [
    {
      "name": "申請内容を入力する",
      "first": 3,
      "last": 5
    },
    {
      "name": "申請を提出する",
      "first": 6,
      "last": 6
    }
  ],
  "settings": {
    "setup": {
      "view": "blankMenu"
    },
    "initialize": {
      "2": true,
      "4": false,
      "5": false
    },
    "account": {
      "2": true,
      "4": true,
      "5": true
    },
    "cleanup": {
      "2": false,
      "4": false,
      "5": true
    },
    "updates": {
      "3": {
        "enabled": true,
        "amount": "38500"
      }
    },
    "childSetups": {
      "2": {
        "view": "blankMenu"
      },
      "4": {
        "view": "reviewingMenu",
        "quote": "38500"
      },
      "5": {
        "view": "confirmedMenu"
      }
    }
  },
  "started": 1797487088543,
  "procedures": [
    {
      "part": 0,
      "owner": "B-01",
      "kind": "setup",
      "status": "ok",
      "text": "業務開始時の状態　下書き　未登録　見積金額 未登録",
      "afterStep": 0,
      "time": 1797487088543,
      "seed": {
        "view": "blankMenu"
      }
    },
    {
      "part": 2,
      "owner": "F-01",
      "kind": "initialize",
      "status": "ok",
      "text": "テストDBを初期化しました。　下書き　未登録　見積金額 未登録",
      "afterStep": 0,
      "time": 1797487088543,
      "seed": {
        "view": "blankMenu"
      }
    },
    {
      "part": 2,
      "owner": "F-01",
      "kind": "account",
      "status": "ok",
      "text": "申請者の青木 遥でメニューを開きました。",
      "afterStep": 0,
      "time": 1797487088543
    },
    {
      "part": 1,
      "owner": "B-01",
      "kind": "pre",
      "status": "ok",
      "text": "申請者・メニュー・下書き",
      "afterStep": 0,
      "time": 1797487088543,
      "expected": {
        "role": "申請者",
        "status": "下書き",
        "item": "",
        "amount": "",
        "purpose": "",
        "comment": "",
        "error": "",
        "page": "メニュー",
        "image": "applicantMenu"
      },
      "actual": {
        "number": "",
        "screen": {
          "role": "申請者",
          "status": "下書き",
          "item": "",
          "amount": "",
          "purpose": "",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "applicantMenu"
        },
        "quote": ""
      }
    },
    {
      "part": 2,
      "owner": "F-01",
      "kind": "pre",
      "status": "ok",
      "text": "申請者・メニュー・下書き",
      "afterStep": 0,
      "time": 1797487088543,
      "input": {},
      "expected": {
        "role": "申請者",
        "status": "下書き",
        "item": "",
        "amount": "",
        "purpose": "",
        "comment": "",
        "error": "",
        "page": "メニュー",
        "image": "applicantMenu"
      },
      "actual": {
        "number": "",
        "screen": {
          "role": "申請者",
          "status": "下書き",
          "item": "",
          "amount": "",
          "purpose": "",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "applicantMenu"
        },
        "quote": ""
      }
    },
    {
      "part": 2,
      "owner": "F-01",
      "kind": "post",
      "status": "ok",
      "text": "REQ-001　申請者・メニュー・承認待ち・38,500円",
      "afterStep": 7,
      "time": 1797487091042,
      "input": {},
      "expected": {
        "role": "申請者",
        "status": "承認待ち",
        "item": "27インチ 液晶モニター",
        "amount": "38500",
        "purpose": "会議室で資料を共有するため",
        "comment": "",
        "error": "",
        "page": "メニュー",
        "image": "applicantMenu"
      },
      "actual": {
        "number": "REQ-001",
        "screen": {
          "role": "申請者",
          "status": "承認待ち",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "applicantMenu"
        },
        "quote": ""
      },
      "output": {
        "number": "REQ-001",
        "amount": "38500"
      }
    },
    {
      "part": 2,
      "owner": "F-01",
      "kind": "cleanup",
      "status": "skip",
      "text": "申請と見積書の削除を省略しました。",
      "afterStep": 7,
      "time": 1797487091042
    },
    {
      "part": 3,
      "owner": "B-01",
      "kind": "db",
      "status": "ok",
      "text": "REQ-001 の見積金額を登録しました。未登録 → 38,500円",
      "afterStep": 7,
      "time": 1797487091042,
      "number": "REQ-001",
      "before": "",
      "after": "38500",
      "source": "F-01"
    },
    {
      "part": 4,
      "owner": "F-04",
      "kind": "initialize",
      "status": "skip",
      "text": "現在の申請と見積書を引き継ぎました。",
      "afterStep": 7,
      "time": 1797487091042
    },
    {
      "part": 4,
      "owner": "F-04",
      "kind": "account",
      "status": "ok",
      "text": "承認者の森 健太に切り替えました。",
      "afterStep": 8,
      "time": 1797487091286,
      "startSeconds": 1.75
    },
    {
      "part": 4,
      "owner": "F-04",
      "kind": "pre",
      "status": "ok",
      "text": "REQ-001　承認者・メニュー・承認待ち・38,500円　見積金額 38,500円",
      "afterStep": 8,
      "time": 1797487091286,
      "input": {
        "number": "REQ-001",
        "amount": "38500"
      },
      "expected": {
        "role": "承認者",
        "status": "承認待ち",
        "item": "27インチ 液晶モニター",
        "amount": "38500",
        "purpose": "会議室で資料を共有するため",
        "comment": "",
        "error": "",
        "page": "メニュー",
        "image": "reviewerMenu"
      },
      "actual": {
        "number": "REQ-001",
        "screen": {
          "role": "承認者",
          "status": "承認待ち",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "reviewerMenu"
        },
        "quote": "38500"
      }
    },
    {
      "part": 4,
      "owner": "F-04",
      "kind": "post",
      "status": "ok",
      "text": "REQ-001　承認者・メニュー・承認済み・38,500円　見積金額 38,500円",
      "afterStep": 12,
      "time": 1797487092975,
      "input": {
        "number": "REQ-001",
        "amount": "38500"
      },
      "expected": {
        "role": "承認者",
        "status": "承認済み",
        "item": "27インチ 液晶モニター",
        "amount": "38500",
        "purpose": "会議室で資料を共有するため",
        "comment": "",
        "error": "",
        "page": "メニュー",
        "image": "reviewerMenu"
      },
      "actual": {
        "number": "REQ-001",
        "screen": {
          "role": "承認者",
          "status": "承認済み",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "reviewerMenu"
        },
        "quote": "38500"
      },
      "output": {
        "number": "REQ-001",
        "amount": "38500"
      }
    },
    {
      "part": 4,
      "owner": "F-04",
      "kind": "cleanup",
      "status": "skip",
      "text": "申請と見積書の削除を省略しました。",
      "afterStep": 12,
      "time": 1797487092975
    },
    {
      "part": 5,
      "owner": "F-08",
      "kind": "initialize",
      "status": "skip",
      "text": "現在の申請と見積書を引き継ぎました。",
      "afterStep": 12,
      "time": 1797487092975
    },
    {
      "part": 5,
      "owner": "F-08",
      "kind": "account",
      "status": "ok",
      "text": "申請者の青木 遥に切り替えました。",
      "afterStep": 13,
      "time": 1797487093236,
      "startSeconds": 3
    },
    {
      "part": 5,
      "owner": "F-08",
      "kind": "pre",
      "status": "ok",
      "text": "REQ-001　申請者・メニュー・承認済み・38,500円",
      "afterStep": 13,
      "time": 1797487093236,
      "input": {
        "number": "REQ-001",
        "amount": "38500"
      },
      "expected": {
        "role": "申請者",
        "status": "承認済み",
        "item": "27インチ 液晶モニター",
        "amount": "38500",
        "purpose": "会議室で資料を共有するため",
        "comment": "",
        "error": "",
        "page": "メニュー",
        "image": "applicantMenu"
      },
      "actual": {
        "number": "REQ-001",
        "screen": {
          "role": "申請者",
          "status": "承認済み",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "applicantMenu"
        },
        "quote": "38500"
      }
    },
    {
      "part": 5,
      "owner": "F-08",
      "kind": "post",
      "status": "ok",
      "text": "REQ-001　申請者・メニュー・承認済み・38,500円",
      "afterStep": 16,
      "time": 1797487094542,
      "input": {
        "number": "REQ-001",
        "amount": "38500"
      },
      "expected": {
        "role": "申請者",
        "status": "承認済み",
        "item": "27インチ 液晶モニター",
        "amount": "38500",
        "purpose": "会議室で資料を共有するため",
        "comment": "",
        "error": "",
        "page": "メニュー",
        "image": "applicantMenu"
      },
      "actual": {
        "number": "REQ-001",
        "screen": {
          "role": "申請者",
          "status": "承認済み",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "applicantMenu"
        },
        "quote": "38500"
      },
      "output": {
        "number": "REQ-001",
        "amount": "38500"
      }
    },
    {
      "part": 6,
      "owner": "B-01",
      "kind": "post",
      "status": "ok",
      "text": "REQ-001　申請者・メニュー・承認済み・38,500円",
      "afterStep": 16,
      "time": 1797487094542,
      "expected": {
        "role": "申請者",
        "status": "承認済み",
        "item": "27インチ 液晶モニター",
        "amount": "38500",
        "purpose": "会議室で資料を共有するため",
        "comment": "",
        "error": "",
        "page": "メニュー",
        "image": "applicantMenu"
      },
      "actual": {
        "number": "REQ-001",
        "screen": {
          "role": "申請者",
          "status": "承認済み",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "applicantMenu"
        },
        "quote": "38500"
      },
      "output": {
        "number": "REQ-001",
        "amount": "38500"
      }
    },
    {
      "part": 5,
      "owner": "F-08",
      "kind": "cleanup",
      "status": "ok",
      "text": "申請と見積書を削除しました。",
      "afterStep": 16,
      "time": 1797487094542
    },
    {
      "part": 7,
      "owner": "B-01",
      "kind": "cleanup",
      "status": "ok",
      "text": "モックの実行を終了しました。",
      "afterStep": 16,
      "time": 1797487094542
    }
  ],
  "outputs": {
    "F-01": {
      "number": "REQ-001",
      "amount": "38500"
    },
    "F-04": {
      "number": "REQ-001",
      "amount": "38500"
    },
    "F-08": {
      "number": "REQ-001",
      "amount": "38500"
    },
    "B-01": {
      "number": "REQ-001",
      "amount": "38500"
    }
  },
  "results": [
    {
      "part": 2,
      "owner": "F-01",
      "number": 1,
      "title": "自分の申請を開く",
      "action": "メニューで「自分の申請」を選ぶ。",
      "expected": "青木 遥の申請一覧に「＋ 新規申請」が表示される。",
      "startSeconds": 0,
      "endSeconds": 0.25,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "下書き",
          "item": "",
          "amount": "",
          "purpose": "",
          "comment": "",
          "error": "",
          "page": "自分の申請"
        },
        "number": "",
        "editable": false,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487088803,
      "checks": [
        {
          "text": "青木 遥の申請一覧に「＋ 新規申請」が表示される。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487088893
    },
    {
      "part": 2,
      "owner": "F-01",
      "number": 2,
      "title": "新規申請を開く",
      "action": "「自分の申請」で「＋ 新規申請」を押す。",
      "expected": "品名・金額・購入理由が空欄の下書きが開く。",
      "startSeconds": 0.25,
      "endSeconds": 0.5,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "下書き",
          "item": "",
          "amount": "",
          "purpose": "",
          "comment": "",
          "error": ""
        },
        "number": "",
        "editable": true,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487089154,
      "checks": [
        {
          "text": "品名・金額・購入理由が空欄の下書きが開く。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487089241
    },
    {
      "part": 2,
      "owner": "F-01",
      "number": 3,
      "title": "品名を入力する",
      "action": "27インチ 液晶モニター",
      "expected": "品名に「27インチ 液晶モニター」と表示される。",
      "startSeconds": 0.5,
      "endSeconds": 0.75,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "下書き",
          "item": "27インチ 液晶モニター",
          "amount": "",
          "purpose": "",
          "comment": "",
          "error": ""
        },
        "number": "",
        "editable": true,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487089487,
      "checks": [
        {
          "text": "品名に「27インチ 液晶モニター」と表示される。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487089590
    },
    {
      "part": 2,
      "owner": "F-01",
      "number": 4,
      "title": "金額を入力する",
      "action": "38500",
      "expected": "金額に「38500」と表示され、品名が残る。",
      "startSeconds": 0.75,
      "endSeconds": 1,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "下書き",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "",
          "comment": "",
          "error": ""
        },
        "number": "",
        "editable": true,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487089853,
      "checks": [
        {
          "text": "金額に「38500」と表示され、品名が残る。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487089957
    },
    {
      "part": 2,
      "owner": "F-01",
      "number": 5,
      "title": "購入理由を入力する",
      "action": "会議室で資料を共有するため",
      "expected": "購入理由が表示され、下書きのまま「申請する」を押せる。",
      "startSeconds": 1,
      "endSeconds": 1.25,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "下書き",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": ""
        },
        "number": "",
        "editable": true,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487090203,
      "checks": [
        {
          "text": "購入理由が表示され、下書きのまま「申請する」を押せる。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487090308
    },
    {
      "part": 2,
      "owner": "F-01",
      "number": 6,
      "title": "「申請する」を押す",
      "action": "申請者　青木 遥",
      "expected": "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
      "startSeconds": 1.25,
      "endSeconds": 1.5,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "承認待ち",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": ""
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487090570,
      "checks": [
        {
          "text": "申請番号 REQ-001 が発行され、状態が「承認待ち」に変わる。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487090692
    },
    {
      "part": 2,
      "owner": "F-01",
      "number": 7,
      "title": "メニューに戻る",
      "action": "画面右上の「メニュー」を押す。",
      "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
      "startSeconds": 1.5,
      "endSeconds": 1.75,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "承認待ち",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "applicantMenu"
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487090953,
      "checks": [
        {
          "text": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487091042
    },
    {
      "part": 4,
      "owner": "F-04",
      "number": null,
      "title": "承認者に切り替える",
      "action": "メニュー右上の「承認者に切替」を押す。",
      "expected": "森 健太の承認者メニューが開く。",
      "startSeconds": 0,
      "endSeconds": 0.25,
      "before": "media/applicantMenu.png",
      "after": "media/reviewerMenu.png",
      "movie": "media/missing-send-back.webm",
      "observed": {
        "after": {
          "role": "承認者",
          "status": "承認待ち",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "reviewerMenu"
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": false
      },
      "preparation": true,
      "automated": null,
      "completed": 1797487091286,
      "checks": []
    },
    {
      "part": 4,
      "owner": "F-04",
      "number": 8,
      "title": "承認待ち一覧を開く",
      "action": "メニューで「承認待ち一覧」を選ぶ。",
      "expected": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
      "startSeconds": 0.25,
      "endSeconds": 0.5,
      "before": "media/reviewerMenu.png",
      "after": "media/inbox.png",
      "movie": "media/missing-send-back.webm",
      "observed": {
        "after": {
          "role": "承認者",
          "status": "承認待ち",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "承認待ち一覧"
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487091536,
      "checks": [
        {
          "text": "青木 遥の REQ-001 が38,500円で一覧に表示される。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487091908
    },
    {
      "part": 4,
      "owner": "F-04",
      "number": 9,
      "title": "対象の申請を開く",
      "action": "承認待ち一覧で青木 遥の「REQ-001」を選び、品名と金額を確認する。",
      "expected": "27インチ 液晶モニター、38,500円の明細と「承認する」「差し戻す」が表示される。",
      "startSeconds": 0.5,
      "endSeconds": 0.75,
      "before": "media/inbox.png",
      "after": "media/missing-send-back.png",
      "movie": "media/missing-send-back.webm",
      "observed": {
        "after": {
          "role": "承認者",
          "status": "承認待ち",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": ""
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": true,
        "canSendBack": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487092169,
      "checks": [
        {
          "text": "「差し戻す」と「承認する」の両方が表示される。",
          "verdict": "ng"
        }
      ],
      "finding": {
        "automatedSubject": "申請内容",
        "manualSubject": "ボタン表示",
        "title": "「差し戻す」ボタンが表示されない",
        "expected": "「差し戻す」と「承認する」の2つ",
        "actual": "「承認する」のみ",
        "region": { "x": 64.3, "y": 87.7, "width": 12.6, "height": 8.8 }
      },
      "comment": "品名と金額は一致しています。差し戻し理由の入力欄はありますが、申請者に戻す操作ができません。",
      "judged": 1797487092274
    },
    {
      "part": 4,
      "owner": "F-04",
      "number": 10,
      "title": "申請を承認する",
      "action": "森 健太が「承認する」を押す。",
      "expected": "38,500円で承認済みになり、決裁ボタンが消える。",
      "startSeconds": 0.75,
      "endSeconds": 1,
      "before": "media/missing-send-back.png",
      "after": "media/approved.png",
      "movie": "media/missing-send-back.webm",
      "observed": {
        "after": {
          "role": "承認者",
          "status": "承認済み",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": ""
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487092520,
      "checks": [
        {
          "text": "38,500円で承認済みになり、決裁ボタンが消える。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487092625
    },
    {
      "part": 4,
      "owner": "F-04",
      "number": 11,
      "title": "メニューに戻る",
      "action": "画面右上の「メニュー」を押す。",
      "expected": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
      "startSeconds": 1,
      "endSeconds": 1.25,
      "before": "media/approved.png",
      "after": "media/reviewerMenu.png",
      "movie": "media/missing-send-back.webm",
      "observed": {
        "after": {
          "role": "承認者",
          "status": "承認済み",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "reviewerMenu"
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487092886,
      "checks": [
        {
          "text": "森 健太のメニューに戻り、「承認待ち一覧」を選べる。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487092975
    },
    {
      "part": 5,
      "owner": "F-08",
      "number": null,
      "title": "申請者に切り替える",
      "action": "メニュー右上の「申請者に切替」を押す。",
      "expected": "青木 遥の申請者メニューが開く。",
      "startSeconds": 3,
      "endSeconds": 3.25,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "承認済み",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "applicantMenu"
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": false
      },
      "preparation": true,
      "automated": null,
      "completed": 1797487093236,
      "checks": []
    },
    {
      "part": 5,
      "owner": "F-08",
      "number": 12,
      "title": "自分の申請を開く",
      "action": "メニューで「自分の申請」を選ぶ。",
      "expected": "REQ-001 が「承認済み」で一覧に表示される。",
      "startSeconds": 3.25,
      "endSeconds": 3.5,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "承認済み",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "自分の申請"
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487093486,
      "checks": [
        {
          "text": "REQ-001 が「承認済み」で一覧に表示される。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487093840
    },
    {
      "part": 5,
      "owner": "F-08",
      "number": 13,
      "title": "承認結果の詳細を確認する",
      "action": "「自分の申請」から「REQ-001」を選び、決裁結果を確認する。",
      "expected": "REQ-001 が承認済みで、38,500円の申請内容が読み取り専用で表示される。",
      "startSeconds": 3.5,
      "endSeconds": 3.75,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "承認済み",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": ""
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487094086,
      "checks": [
        {
          "text": "REQ-001 が承認済みで、38,500円の申請内容が読み取り専用で表示される。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487094193
    },
    {
      "part": 5,
      "owner": "F-08",
      "number": 14,
      "title": "メニューに戻る",
      "action": "画面右上の「メニュー」を押す。",
      "expected": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
      "startSeconds": 3.75,
      "endSeconds": 4,
      "observed": {
        "after": {
          "role": "申請者",
          "status": "承認済み",
          "item": "27インチ 液晶モニター",
          "amount": "38500",
          "purpose": "会議室で資料を共有するため",
          "comment": "",
          "error": "",
          "page": "メニュー",
          "image": "applicantMenu"
        },
        "number": "申請番号　REQ-001",
        "editable": false,
        "canReview": false
      },
      "preparation": false,
      "automated": true,
      "completed": 1797487094441,
      "checks": [
        {
          "text": "青木 遥のメニューに戻り、「自分の申請」を選べる。",
          "verdict": "ok"
        }
      ],
      "comment": "",
      "judged": 1797487094542
    }
  ],
  "ended": 1797487094542,
  "stopped": false,
  "mediaOwners": [
    "F-04"
  ],
  "sampleRecord": true
};
