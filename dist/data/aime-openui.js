// Aime core prompts and component fixtures from OpenUI 319efcf.
export const prompts = [
  {
    "num": 1,
    "title": "公司快照与资料",
    "prompt": "Please preview these 4 core OpenUI components for a styling check: EntityHeader (a fictional company header), KeyTakeaways (3 one-sentence conclusions with key numbers written inside each sentence), MetricGrid (4 quarterly KPIs comparing current vs prior period), and KeyValueList (6 profile items including two-period comparisons and metadata footnotes). Invent realistic illustrative sample data yourself — do not fetch live market data, and do not replace them with SuperChart or Markdown tables.",
    "components": [
      "EntityHeader",
      "KeyTakeaways",
      "MetricGrid",
      "KeyValueList"
    ]
  },
  {
    "num": 2,
    "title": "诊断、归因与同行卡片",
    "prompt": "Please preview these 4 core OpenUI components for a styling check: CheckList (5 diagnostic items covering ok, watch, and issue), DriverList (5 signed drivers with 4 confirmed and 1 unconfirmed), TopicCards (3 parallel business pillars), and RecordCards (4 selectable peer cards). Invent realistic illustrative sample data yourself — do not fetch live market data.",
    "components": [
      "CheckList",
      "DriverList",
      "TopicCards",
      "RecordCards"
    ]
  },
  {
    "num": 3,
    "title": "方案对比、时间线与流程",
    "prompt": "Please preview these 4 core OpenUI components for a styling check: OptionCompare (3 investment options with qualitative pros and cons, no numeric scores), EventTimeline (5 dated company milestones), Steps (5 stages covering done, active, and todo), and Flow (5 nodes with one branch and one loop edge). Invent realistic illustrative sample content yourself — do not fetch live market data.",
    "components": [
      "OptionCompare",
      "EventTimeline",
      "Steps",
      "Flow"
    ]
  },
  {
    "num": 4,
    "title": "图片、图集与高管原话（需联网）",
    "prompt": "Please preview these 3 verified public-source core OpenUI components using real public sources for Apple Inc. (AAPL): Image (1 verified public photo, omit if unavailable), MediaGallery (3 verified public photos, omit if fewer than 2), and QuoteCard (1 verbatim executive quote with speaker, role, and source). Never fabricate image URLs or quotations.",
    "components": [
      "Image",
      "MediaGallery",
      "QuoteCard"
    ]
  }
];

export const gallery = {
  "EntityHeader": {
    "blocks": [
      {
        "entity": "Northwind Systems",
        "ticker": "NWS",
        "exchange": "NASDAQ",
        "currency": "USD",
        "date": "As of the close",
        "price": 189.84,
        "change": -1.25
      }
    ]
  },
  "KeyTakeaways": {
    "blocks": [
      {
        "items": [
          "Revenue grew 12.4% year over year.",
          "Net margin fell 1.4 percentage points as costs rose.",
          "Guidance of 5%-8% is unchanged."
        ]
      }
    ]
  },
  "MetricGrid": {
    "blocks": [
      {
        "items": [
          {
            "label": "Revenue",
            "value": 551,
            "unit": "USD M",
            "previous": 402,
            "changeMode": "percent"
          },
          {
            "label": "Net margin",
            "value": 18.2,
            "unit": "%",
            "previous": 19.6,
            "changeMode": "percentagePoints"
          },
          {
            "label": "Free cash flow",
            "value": 96.3,
            "unit": "USD M",
            "previous": 96.3,
            "changeMode": "value"
          },
          {
            "label": "Net debt / EBITDA",
            "value": 1.4,
            "unit": "x"
          },
          {
            "label": "Order backlog",
            "unit": "USD M"
          }
        ],
        "compareLabel": "vs FY2024"
      }
    ]
  },
  "KeyValueList": {
    "blocks": [
      {
        "items": [
          {
            "label": "Founded",
            "value": "2001"
          },
          {
            "label": "Employees",
            "value": 12480
          },
          {
            "label": "Dividend yield",
            "value": 2.35,
            "unit": "%",
            "note": "trailing"
          },
          {
            "label": "Market cap",
            "value": 1526.4,
            "unit": "USD B"
          }
        ]
      }
    ]
  },
  "CheckList": {
    "blocks": [
      {
        "items": [
          {
            "name": "Cash flow",
            "status": "ok",
            "text": "Positive for eight quarters."
          },
          {
            "name": "Leverage",
            "status": "watch",
            "text": "Net gearing rose to 62%."
          },
          {
            "name": "Receivables",
            "status": "issue",
            "text": "Days outstanding stretched."
          },
          {
            "name": "Margin",
            "status": "ok",
            "text": "Steady."
          }
        ]
      }
    ]
  },
  "DriverList": {
    "blocks": [
      {
        "items": [
          {
            "text": "Guidance cut",
            "value": -4.2,
            "detail": "Filing",
            "confirmed": true
          },
          {
            "text": "Sector pullback",
            "value": -1.8,
            "confirmed": true
          },
          {
            "text": "Buyback",
            "value": 0.9,
            "confirmed": true
          },
          {
            "text": "Rumour",
            "value": -0.6,
            "confirmed": false
          }
        ],
        "unit": "%"
      },
      {
        "items": [
          {
            "text": "Slower demand"
          },
          {
            "text": "Higher inventory",
            "detail": "Channel checks"
          }
        ],
        "unit": ""
      }
    ]
  },
  "TopicCards": {
    "blocks": [
      {
        "items": [
          {
            "title": "Return",
            "text": "Ahead of the benchmark."
          },
          {
            "title": "Liquidity",
            "text": "Open daily."
          },
          {
            "title": "Fees",
            "text": "Low."
          },
          {
            "title": "Risk",
            "text": "Medium."
          }
        ]
      }
    ]
  },
  "RecordCards": {
    "blocks": [
      {
        "items": [
          {
            "name": "Growth",
            "fields": [
              {
                "label": "Type",
                "value": "Equity"
              },
              {
                "label": "Return",
                "value": 12.4,
                "unit": "%"
              },
              {
                "label": "Margin",
                "value": -3,
                "unit": "%"
              }
            ],
            "note": "Most upside."
          },
          {
            "name": "Steady",
            "fields": [
              {
                "label": "Return",
                "value": 6.2,
                "unit": "%"
              },
              {
                "label": "Margin",
                "value": 4,
                "unit": "%"
              }
            ]
          },
          {
            "name": "Index",
            "fields": [
              {
                "label": "Return",
                "value": 9,
                "unit": "%"
              },
              {
                "label": "Margin",
                "value": 1.5,
                "unit": "%"
              }
            ]
          }
        ]
      }
    ]
  },
  "OptionCompare": {
    "blocks": [
      {
        "options": [
          {
            "title": "Prepay",
            "summary": "Pay down principal.",
            "pros": [
              "Certain saving",
              "Lower payments"
            ],
            "cons": [
              "Less liquidity"
            ]
          },
          {
            "title": "Invest",
            "pros": [
              "Higher return"
            ],
            "cons": []
          }
        ]
      }
    ]
  },
  "EventTimeline": {
    "blocks": [
      {
        "items": [
          {
            "date": "2026-01-28",
            "label": "FOMC rate decision",
            "detail": "Policy rate held; the statement dropped the reference to further tightening."
          },
          {
            "date": "2026-02-12",
            "label": "January CPI release"
          },
          {
            "date": "2026 Q2",
            "label": "Earnings season opens",
            "detail": "Large banks report first."
          }
        ]
      }
    ]
  },
  "Steps": {
    "blocks": [
      {
        "items": [
          {
            "title": "Verify identity",
            "detail": "Upload a government ID.",
            "status": "done"
          },
          {
            "title": "Complete the risk assessment",
            "status": "active"
          },
          {
            "title": "Fund the account",
            "status": "todo"
          }
        ],
        "title": "",
        "connector": "line"
      },
      {
        "items": [
          {
            "title": "Rates fall",
            "detail": "By 25 basis points.",
            "tag": "first"
          },
          {
            "title": "Borrowing gets cheaper"
          },
          {
            "title": "Valuations rise"
          }
        ],
        "title": "",
        "connector": "arrow"
      }
    ]
  },
  "Flow": {
    "blocks": [
      {
        "nodes": [
          {
            "id": "a",
            "label": "Risk assessment"
          },
          {
            "id": "b",
            "label": "Product matches profile?",
            "detail": "Compare product risk with the investor type"
          },
          {
            "id": "c",
            "label": "Proceed to purchase"
          },
          {
            "id": "d",
            "label": "Choose a lower-risk product"
          }
        ],
        "edges": [
          {
            "from": "a",
            "to": "b"
          },
          {
            "from": "b",
            "to": "c",
            "label": "matches"
          },
          {
            "from": "b",
            "to": "d",
            "label": "too high"
          },
          {
            "from": "d",
            "to": "b",
            "label": "check again"
          }
        ]
      }
    ]
  },
  "Image": {
    "blocks": [
      {
        "src": "https://science.nasa.gov/wp-content/uploads/2023/05/earth-1-jpg.webp?w=1600",
        "alt": "Earth from space, with Africa and the Indian Ocean in view",
        "caption": "Earth from space · NASA"
      }
    ]
  },
  "MediaGallery": {
    "blocks": [
      {
        "items": [
          {
            "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/3d/Tesla_Model_3_RWD_Facelift_Midnight_Silver_Metallic_-_front.jpg/960px-Tesla_Model_3_RWD_Facelift_Midnight_Silver_Metallic_-_front.jpg",
            "alt": "Grey Tesla Model 3 in a showroom",
            "title": "Model 3",
            "credit": "Ethan Llamas · CC BY-SA 4.0",
            "link": "https://commons.wikimedia.org/wiki/File:Tesla_Model_3_RWD_Facelift_Midnight_Silver_Metallic_-_front.jpg"
          },
          {
            "src": "https://thumb.wikimedia.org/wikipedia/commons/thumb/b/bd/Tesla_Model_Y_Standard_front_view_dllu.jpg/960px-Tesla_Model_Y_Standard_front_view_dllu.jpg",
            "alt": "White Tesla Model Y, front view",
            "title": "Model Y",
            "credit": "Dllu · CC BY-SA 4.0",
            "link": "https://commons.wikimedia.org/wiki/File:Tesla_Model_Y_Standard_front_view_dllu.jpg"
          }
        ]
      }
    ]
  },
  "QuoteCard": {
    "blocks": [
      {
        "quote": "We expect margins to improve.",
        "speaker": "Jane Doe",
        "role": "CFO",
        "source": "Q2 call"
      }
    ]
  }
};
