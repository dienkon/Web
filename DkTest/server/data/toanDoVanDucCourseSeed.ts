import type {
  Course,
  CourseChapter,
  CourseLesson,
  CourseLessonMaterial,
  CourseLessonOutlineItem,
  CourseOutlineMaterialItem,
} from "../../src/types/course.js";
import type { BuiltinCourseSeedPayload } from "./lichSuHuongSenCourseSeed.js";

export const TOAN_DO_VAN_DUC_COURSE_ID = "course_toan_do_van_duc_2k9";
export const TOAN_DO_VAN_DUC_SEED_VERSION = "2.1.7";
export const TOAN_DO_VAN_DUC_VIDEO_PRICE_VND = 49;

interface RawSeedDoc {
  label: string;
  id: string;
}

interface RawSeedLesson {
  num: number;
  title: string;
  topicTitle: string;
  videoId: string | null;
  durationSeconds: number;
  docs: RawSeedDoc[];
}

interface RawSeedChapter {
  id: string;
  title: string;
  lessons: RawSeedLesson[];
}

interface RawSeedGroup {
  key: string;
  groupTitle: string;
  sourceSlug: string;
  chapters: RawSeedChapter[];
}

const RAW_TOAN_DUC_GROUPS: RawSeedGroup[] = [
  {
    "key": "c1",
    "groupTitle": "BOOK 1 - Hành trình chinh phục Toán 12 tập 1",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--khoa-sach-hanh-trinh-chinh-phuc-toan-12--book-1-hanh-trinh-chinh-phuc-toan-12-tap-1",
    "chapters": [
      {
        "id": "ch_toan_dvd_1_1",
        "title": "Chương 1 - Hàm số",
        "lessons": [
          {
            "num": 1,
            "title": "Bài giảng BOOK1-A1 - phần 1 lý thuyết",
            "topicTitle": "BOOK1-A1 - Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1Tkj0YcmdKhtWbH6vaW-COtTcLKaNdj7j",
            "durationSeconds": 1675,
            "docs": [
              {
                "label": "Bài 1 - Nền tảng về tính đơn điệu và cực trị của hàm số",
                "id": "1wmuXToYncgPyvU388em7QzS05oYkmW-x"
              },
              {
                "label": "handover - BOOK1-A1 - Nền tảng về tính đơn điệu và cực trị của hàm số",
                "id": "1OoGcdA_Pp5vt7CyErXyq64degdG5eBhT"
              }
            ]
          },
          {
            "num": 2,
            "title": "Bài giảng BOOK1-A1 - phần 2 bài tập",
            "topicTitle": "BOOK1-A1 - Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1iSnUdgxgQT_Gi4sOzqAjLzgMXTWuib3b",
            "durationSeconds": 5165,
            "docs": [
              {
                "label": "Bài 1",
                "id": "1wmuXToYncgPyvU388em7QzS05oYkmW-x"
              },
              {
                "label": "handover",
                "id": "1OoGcdA_Pp5vt7CyErXyq64degdG5eBhT"
              }
            ]
          },
          {
            "num": 3,
            "title": "BOOK1-A2 Phần 1 - Câu 1-42",
            "topicTitle": "BOOK1-A2 - Bài tập bổ trợ nền tảng đơn điệu và cực trị hàm số",
            "videoId": "1bo81wv5s58KBU9sLdy4jQiCrQVlGMeyR",
            "durationSeconds": 3903,
            "docs": [
              {
                "label": "BOOK1-A2. Bài tập bổ trợ nền tảng đơn điệu cực trị",
                "id": "138-R0fNpnb6Lqr7AwdSt_774gq4zKuEt"
              },
              {
                "label": "handover - BOOK1-A2 - Bài tập bổ trợ nền tảng về tính đơn điệu và cực trị của hàm số",
                "id": "125iL8f_KREJ6jv9PYJK8rc-F6b5MBNDa"
              }
            ]
          },
          {
            "num": 4,
            "title": "BOOK1-A2 Phần 2 - Câu 43-59",
            "topicTitle": "BOOK1-A2 - Bài tập bổ trợ nền tảng đơn điệu và cực trị hàm số",
            "videoId": "13t_oV1aQEpIbJMRlMFVZVITJrqZ8s9XE",
            "durationSeconds": 3483,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "138-R0fNpnb6Lqr7AwdSt_774gq4zKuEt"
              },
              {
                "label": "handover",
                "id": "125iL8f_KREJ6jv9PYJK8rc-F6b5MBNDa"
              }
            ]
          },
          {
            "num": 5,
            "title": "BOOK1-A3 - P1 - Lý thuyết",
            "topicTitle": "BOOK1-A3 - Nền tảng về min max của hàm số",
            "videoId": "1JU396XWMZJ1tEYcqHcrnQhk1KJj1ny1t",
            "durationSeconds": 2083,
            "docs": [
              {
                "label": "BOOK1-A3. Nền tảng về min max hàm số",
                "id": "1wEqWCZk4ZajPos0kOogAJLmV7Xp-piom"
              },
              {
                "label": "handover - BOOK1A3 - Nền tảng min max hàm số",
                "id": "1ZWXw19c5uEYdUgThX-OiI5q0HViPbi0c"
              }
            ]
          },
          {
            "num": 6,
            "title": "BOOK1-A3 - P2 - Bài tập",
            "topicTitle": "BOOK1-A3 - Nền tảng về min max của hàm số",
            "videoId": "1x95NsNUnyNNsGsdsfyaK4m1gv7LTWdYi",
            "durationSeconds": 6386,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1wEqWCZk4ZajPos0kOogAJLmV7Xp-piom"
              },
              {
                "label": "Nền tảng min max hàm số",
                "id": "1ZWXw19c5uEYdUgThX-OiI5q0HViPbi0c"
              }
            ]
          },
          {
            "num": 7,
            "title": "BOOK1A4 - phần 1 - Bài tập rèn luyện min max",
            "topicTitle": "BOOK1-A4 - Bài tập bổ trợ nền tảng min max hàm số",
            "videoId": "1GgJwUCwtEaa3tA5fvWBcCGSeQEJSfGkf",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-A4. Bài tập bổ trợ nền tảng min max",
                "id": "1svHst0EMKlxcePsEHI-RmbDYQIOFZxCh"
              },
              {
                "label": "handover - BOOK1A4 - Bài tập bổ trợ nền tảng về min max",
                "id": "1o1eLQk85tzLt2yQuCC_Gsw9wabKthKjR"
              }
            ]
          },
          {
            "num": 8,
            "title": "BOOK1A4 - phần 2 - Bài tập rèn luyện min max",
            "topicTitle": "BOOK1-A4 - Bài tập bổ trợ nền tảng min max hàm số",
            "videoId": "1e9bTDbsv4M_jvSMjZL8haxMwZDBxVKMF",
            "durationSeconds": 3203,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1svHst0EMKlxcePsEHI-RmbDYQIOFZxCh"
              },
              {
                "label": "handover",
                "id": "1o1eLQk85tzLt2yQuCC_Gsw9wabKthKjR"
              }
            ]
          },
          {
            "num": 9,
            "title": "BOOK1A5 - Phần 1 - Lý thuyết",
            "topicTitle": "BOOK1-A5 - Tiệm cận của đồ thị hàm số",
            "videoId": "1VNzhMme03PV18baXjRaUe1iRHceX2KIG",
            "durationSeconds": 3330,
            "docs": [
              {
                "label": "BOOK1-A5. Tiệm cận của đồ thị hàm số",
                "id": "1XBiiEnk6Tj-BiPHIW6vVOw7pgF5njUeX"
              },
              {
                "label": "handover - BOOK1A5 - Nền tảng về tiệm cận của đồ thị hàm số",
                "id": "1o4aOiwUTkLlwpR0gQ_x2DOZH4ZjS9AQw"
              }
            ]
          },
          {
            "num": 10,
            "title": "BOOK1A5 - Phần 2 - Câu 1-21",
            "topicTitle": "BOOK1-A5 - Tiệm cận của đồ thị hàm số",
            "videoId": "1ZmjbXfT33F8r1VeyKyO0YGGSHK-Fkjkq",
            "durationSeconds": 3481,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1XBiiEnk6Tj-BiPHIW6vVOw7pgF5njUeX"
              },
              {
                "label": "handover",
                "id": "1o4aOiwUTkLlwpR0gQ_x2DOZH4ZjS9AQw"
              }
            ]
          },
          {
            "num": 11,
            "title": "BOOK1A5 - Phần 3 - Câu 22-38",
            "topicTitle": "BOOK1-A5 - Tiệm cận của đồ thị hàm số",
            "videoId": "1lUuoJzerkZaxbV7-Z9RKKg6h1gu7NWMY",
            "durationSeconds": 4874,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1XBiiEnk6Tj-BiPHIW6vVOw7pgF5njUeX"
              },
              {
                "label": "handover",
                "id": "1o4aOiwUTkLlwpR0gQ_x2DOZH4ZjS9AQw"
              }
            ]
          },
          {
            "num": 12,
            "title": "BOOK1A6 - Phần 1 - lý thuyết",
            "topicTitle": "BOOK1-A6 - Đồ thị hàm bậc ba",
            "videoId": "1qC1r2msTjkRvz2JJaXdQcbTS8O_r4URa",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1.A6 - Đồ thị hàm bậc ba",
                "id": "1zaPvkioCeTXmcORmH6aSvf9KhZt1A_w-"
              },
              {
                "label": "handover - BOOK1A6 - Đồ thị hàm số bậc ba",
                "id": "18ov--mnMJESX168lvDbHd34tK-aKQ9ta"
              }
            ]
          },
          {
            "num": 13,
            "title": "BOOK1A6 - Phần 2 - Bài tập",
            "topicTitle": "BOOK1-A6 - Đồ thị hàm bậc ba",
            "videoId": "1HZsTwx4ow__Jlk4fDIcFN3qdye_CR7vn",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đồ thị hàm bậc ba",
                "id": "1zaPvkioCeTXmcORmH6aSvf9KhZt1A_w-"
              },
              {
                "label": "Đồ thị hàm số bậc ba",
                "id": "18ov--mnMJESX168lvDbHd34tK-aKQ9ta"
              }
            ]
          },
          {
            "num": 14,
            "title": "BOOK1-A7 - Bài tập bổ trợ đồ thị hàm bậc ba",
            "topicTitle": "BOOK1-A7 - Bài tập bổ trợ đồ thị hàm bậc ba",
            "videoId": "1sdATjcpYdXkg9upKh2wjkSmtrsf_4iBk",
            "durationSeconds": 5866,
            "docs": [
              {
                "label": "BOOK1.A7 - Bài tập bổ trợ đồ thị hàm bậc ba",
                "id": "1fjLtExDDHYKFM0rX_RIJtyXpeDHmYzU1"
              },
              {
                "label": "handover - BOOK1A7 - BTBR đồ thị hàm bậc ba",
                "id": "1yzYG7C3MiAesmTGmaCn3AG4PM8O8B1fC"
              }
            ]
          },
          {
            "num": 15,
            "title": "BOOK1A8 - P1 lý thuyết - Đồ thị hàm số B1 trên B1",
            "topicTitle": "BOOK1-A8 - Đồ thị hàm số bậc nhất trên bậc nhất",
            "videoId": "1KCMc4egtLHR5G52NLW7-RlOd9qOXq03X",
            "durationSeconds": 1605,
            "docs": [
              {
                "label": "BOOK1.A8 - Đồ thị hàm số bậc nhất trên bậc nhất",
                "id": "1l3YfOS9_L5nkOhzq5MlqWCBg9QuisqVy"
              },
              {
                "label": "handover - BOOK1A8 - Đồ thị hàm số bậc nhất trên bậc nhất",
                "id": "1pNpqwLa17-N1q8xO47WjZSFoPlTpBKr_"
              }
            ]
          },
          {
            "num": 16,
            "title": "BOOK1A8 - P2 bài tập - Đồ thị hàm số B1 trên B1",
            "topicTitle": "BOOK1-A8 - Đồ thị hàm số bậc nhất trên bậc nhất",
            "videoId": "1eY15dG_yGgF2BrbOs0ov0FFI1w1ypzYm",
            "durationSeconds": 3907,
            "docs": [
              {
                "label": "BOOK1.A8",
                "id": "1l3YfOS9_L5nkOhzq5MlqWCBg9QuisqVy"
              },
              {
                "label": "handover",
                "id": "1pNpqwLa17-N1q8xO47WjZSFoPlTpBKr_"
              }
            ]
          },
          {
            "num": 17,
            "title": "BOOK1A9 - Phần 1 - Câu 1-23",
            "topicTitle": "BOOK1-A9 - Bài tập bổ trợ đồ thị hàm số b1 trên b1",
            "videoId": "1EEsYp_Eb6YlZJ0T9N_Nqo8EOHjidiAeI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A9 - BTRL đồ thị hàm số b1 trên b1",
                "id": "1gLbtoqlK1QfqN2GPBoW3e0QfE3EgNr0Z"
              },
              {
                "label": "handover - BOOK1A9 - BTRL đồ thị b1 trên b1",
                "id": "1PVfg165ZY2mTmlXslA5amAB1_0YTzILJ"
              }
            ]
          },
          {
            "num": 18,
            "title": "BOOK1A9 - Phần 2 - Câu 24-32",
            "topicTitle": "BOOK1-A9 - Bài tập bổ trợ đồ thị hàm số b1 trên b1",
            "videoId": "1tqkPjqkZth7at3xyrfC7Wi3Vkeoa_XsJ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A9",
                "id": "1gLbtoqlK1QfqN2GPBoW3e0QfE3EgNr0Z"
              },
              {
                "label": "BTRL đồ thị b1 trên b1",
                "id": "1PVfg165ZY2mTmlXslA5amAB1_0YTzILJ"
              }
            ]
          },
          {
            "num": 19,
            "title": "BOOK1A10 - Phần 1 - Lý thuyết",
            "topicTitle": "BOOK1-A10 - Đồ thị hàm số bậc hai trên bậc nhất",
            "videoId": "1yEcaBxvgPcXDVy7IAH2jvaKDQ0UGuSqo",
            "durationSeconds": 2862,
            "docs": [
              {
                "label": "BOOK1A10 - Đồ thị hàm số bậc hai trên bậc nhất",
                "id": "1pLkOWwKLFLuWu3oC8P1sehmw0UDZxLs9"
              },
              {
                "label": "handover - BOOK1A10 - Đồ thị hàm số b2 trên b1",
                "id": "1hp-ehbxKMEBcToG9qdb43ltJtEud7K6Y"
              }
            ]
          },
          {
            "num": 20,
            "title": "BOOK1A10 - Phần 2 - Câu 1-10",
            "topicTitle": "BOOK1-A10 - Đồ thị hàm số bậc hai trên bậc nhất",
            "videoId": "1lvCrMCtfiYawBzwmcaV4rGRdGnE-fAK7",
            "durationSeconds": 2667,
            "docs": [
              {
                "label": "BOOK1A10",
                "id": "1pLkOWwKLFLuWu3oC8P1sehmw0UDZxLs9"
              },
              {
                "label": "Đồ thị hàm số b2 trên b1",
                "id": "1hp-ehbxKMEBcToG9qdb43ltJtEud7K6Y"
              }
            ]
          },
          {
            "num": 21,
            "title": "BOOK1A10 - Phần 3 - Câu 11-20",
            "topicTitle": "BOOK1-A10 - Đồ thị hàm số bậc hai trên bậc nhất",
            "videoId": "1lIWVw0HyrV_UdVBJ55V_7VzptfriuYp2",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A10",
                "id": "1pLkOWwKLFLuWu3oC8P1sehmw0UDZxLs9"
              },
              {
                "label": "Đồ thị hàm số b2 trên b1",
                "id": "1hp-ehbxKMEBcToG9qdb43ltJtEud7K6Y"
              }
            ]
          },
          {
            "num": 22,
            "title": "BOOK1A11 - Phần 1 - Câu 1-14",
            "topicTitle": "BOOK1-A11 - BTRL Đồ thị hàm số b2 trên b1",
            "videoId": "1UOswLC5e02QmaKjNnNg-tB6G07Z8OiT-",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A11 - BTRL Đồ thị hàm số b2 trên b1",
                "id": "1tcHWP5L0S5Cmav5GAOJz_3Sa9XcKuWhR"
              },
              {
                "label": "handover - BOOK1A11 - BTRL đồ thị hàm số b2 trên b1",
                "id": "1P3fbWINZjbe7FX-P7rn3ZT0FLGsc6i3X"
              }
            ]
          },
          {
            "num": 23,
            "title": "BOOK1A11 - Phần 2 - Câu 15-27",
            "topicTitle": "BOOK1-A11 - BTRL Đồ thị hàm số b2 trên b1",
            "videoId": "1UTa0x5UEmSq1YCT0oMWcJrhaScliiaUy",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A11",
                "id": "1tcHWP5L0S5Cmav5GAOJz_3Sa9XcKuWhR"
              },
              {
                "label": "handover",
                "id": "1P3fbWINZjbe7FX-P7rn3ZT0FLGsc6i3X"
              }
            ]
          },
          {
            "num": 24,
            "title": "BOOK1A12 - Phần 1 - Ví dụ",
            "topicTitle": "BOOK1-A12 - Các dạng toán thực tế hàm số hay gặp",
            "videoId": "1C-soJeTNXnNFEehtg4GJgW0Tzx5ejMrI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A12 - Các dạng toán thực tế hàm số hay gặp",
                "id": "1XvprAX3fQvStSRKpkFTqSmXnIH9GTRNP"
              },
              {
                "label": "handover - BOOK1A12 - Các dạng toán thực tế hàm số hay gặp",
                "id": "111hNmJzAYmVOHDHanU8_qYVitVFC3BGa"
              }
            ]
          },
          {
            "num": 25,
            "title": "BOOK1A12 - Phần 2 - Câu 1-17",
            "topicTitle": "BOOK1-A12 - Các dạng toán thực tế hàm số hay gặp",
            "videoId": "129JfFTlZUwji3iWW7wRHZUDTCr8uN_ng",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A12",
                "id": "1XvprAX3fQvStSRKpkFTqSmXnIH9GTRNP"
              },
              {
                "label": "handover",
                "id": "111hNmJzAYmVOHDHanU8_qYVitVFC3BGa"
              }
            ]
          },
          {
            "num": 26,
            "title": "BOOK1A12 - Phần 3 - Câu 18-34",
            "topicTitle": "BOOK1-A12 - Các dạng toán thực tế hàm số hay gặp",
            "videoId": "1TYu5HLYVPpDZqWR5RcphVjNm3mF0PqNK",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A12",
                "id": "1XvprAX3fQvStSRKpkFTqSmXnIH9GTRNP"
              },
              {
                "label": "handover",
                "id": "111hNmJzAYmVOHDHanU8_qYVitVFC3BGa"
              }
            ]
          },
          {
            "num": 27,
            "title": "BOOK1A12 - Phần 4 - Câu 35-39",
            "topicTitle": "BOOK1-A12 - Các dạng toán thực tế hàm số hay gặp",
            "videoId": "1RXK20p1GvUvy19PSEIw8cChHOPoQhTkJ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A12",
                "id": "1XvprAX3fQvStSRKpkFTqSmXnIH9GTRNP"
              },
              {
                "label": "handover",
                "id": "111hNmJzAYmVOHDHanU8_qYVitVFC3BGa"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_1_2",
        "title": "Chương 2 - Tọa độ vecto",
        "lessons": [
          {
            "num": 28,
            "title": "BOOK1B1 phần 1 - Lý thuyết và câu 1-11",
            "topicTitle": "BOOK1-B1 - VECTƠ TRONG KHÔNG GIAN",
            "videoId": "1g--F0hyYUDFqBtCnl6OYvgdToT0SuXdI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B1 - Vectơ trong không gian",
                "id": "1ntKTN0YYvmLTbOjREYpeCgrwF9OFX9nm"
              },
              {
                "label": "handover - BOOK1B1 - Vectơ trong không gian",
                "id": "1ShMQVHamsW30G3irv6dJHSCtebzy3cOK"
              }
            ]
          },
          {
            "num": 29,
            "title": "BOOK1B1 Phần 2 - Bài tập câu 12-24",
            "topicTitle": "BOOK1-B1 - VECTƠ TRONG KHÔNG GIAN",
            "videoId": "1dDfWc97cFe67VJPU12dCPZDKomVT5GGr",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Vectơ trong không gian (#1)",
                "id": "1ntKTN0YYvmLTbOjREYpeCgrwF9OFX9nm"
              },
              {
                "label": "Vectơ trong không gian (#2)",
                "id": "1ShMQVHamsW30G3irv6dJHSCtebzy3cOK"
              }
            ]
          },
          {
            "num": 30,
            "title": "BOOK1B1 phần 3 - Câu 25-34",
            "topicTitle": "BOOK1-B1 - VECTƠ TRONG KHÔNG GIAN",
            "videoId": "1ZbIvuXMHynsLdRxOX4NgOdw2iPipKzzH",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Vectơ trong không gian (#1)",
                "id": "1ntKTN0YYvmLTbOjREYpeCgrwF9OFX9nm"
              },
              {
                "label": "Vectơ trong không gian (#2)",
                "id": "1ShMQVHamsW30G3irv6dJHSCtebzy3cOK"
              }
            ]
          },
          {
            "num": 31,
            "title": "BOOK1B2 phần 2 câu 5 14",
            "topicTitle": "BOOK1-B2 - HỆ TRỤC TỌA ĐỘ OXYZ - TỌA ĐỘ VECTƠ",
            "videoId": "18XXejcjpQeCwLDF3cZba2PQjY1vGtHwP",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B2 - Hệ trục tọa độ Oxyz tọa độ vectơ",
                "id": "18XX4u-M0S7LUuzAN3vcSYs_NOXv-1yZJ"
              },
              {
                "label": "handover - BOOK1B2 - Hệ trục tọa độ Oxyz tọa độ vectơ",
                "id": "1wIQvFZE-bmcgaTtx9YNTUylnaLeN7AIG"
              }
            ]
          },
          {
            "num": 32,
            "title": "BOOK1B2 phần 1 - Lý thuyết và câu 1-4",
            "topicTitle": "BOOK1-B2 - HỆ TRỤC TỌA ĐỘ OXYZ - TỌA ĐỘ VECTƠ",
            "videoId": "14zJYRxoLn4louKuSOJtyA-zLPVHWbQ9G",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B2",
                "id": "18XX4u-M0S7LUuzAN3vcSYs_NOXv-1yZJ"
              },
              {
                "label": "handover",
                "id": "1wIQvFZE-bmcgaTtx9YNTUylnaLeN7AIG"
              }
            ]
          },
          {
            "num": 33,
            "title": "BOOK1B4 phần 1 - lý thuyết và câu 1-3",
            "topicTitle": "BOOK1-B4 - Biểu thức tọa độ các phép toán vectơ",
            "videoId": "17XLWXYeYPwdsbgR5j8_pgI-dOM9DZt5C",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B4 - Biểu thức tọa độ các phép toán vectơ",
                "id": "1xfFoSzHihe6rnPWlXvVfrYQgeHXOhlIz"
              },
              {
                "label": "handover - BOOK1B4 - Biểu thức tọa độ các phép toán vectơ",
                "id": "1IdYdUqaJVPkRUSh-3ouhkxZ8VZwy1nkF"
              }
            ]
          },
          {
            "num": 34,
            "title": "BOOK1B4 phần 2 - câu 4-12",
            "topicTitle": "BOOK1-B4 - Biểu thức tọa độ các phép toán vectơ",
            "videoId": "1zfmYAOXx2Wf8SrsKAt1F9ZjUbEwKcWC_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B4",
                "id": "1xfFoSzHihe6rnPWlXvVfrYQgeHXOhlIz"
              },
              {
                "label": "handover",
                "id": "1IdYdUqaJVPkRUSh-3ouhkxZ8VZwy1nkF"
              }
            ]
          },
          {
            "num": 35,
            "title": "BOOK1B3 - BÀI TẬP BỔ TRỢ HỆ TRỤC TỌA ĐỘ OXYZ",
            "topicTitle": "BOOK1B3 - BÀI TẬP BỔ TRỢ HỆ TRỤC TỌA ĐỘ OXYZ",
            "videoId": "1hrned5uFuhiKryzTsd9MSZDM9CmD5znE",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B3 - Bài tập bổ trợ hệ trục tọa độ Oxyz - tọa độ vecto",
                "id": "1d0I7gk6OMoLJHSwrV66X_dRWZ69OQGLB"
              },
              {
                "label": "handover - BOOK1B3 - Bài tập bổ trợ hệ trục tọa độ Oxyz - tọa độ vecto",
                "id": "1UxGLFguIYgi-cpcQAzTGjg_5ud9gidIE"
              }
            ]
          },
          {
            "num": 36,
            "title": "BOOK1B5 phần 1 Câu 1 15",
            "topicTitle": "BOOK1B5 - Bài tập bổ trợ biểu thức tọa độ các phép toán vectơ",
            "videoId": "1c6BB9zE4TyujOAuYhjJhLROjPQziIT4P",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B5 - Bài tập bổ trợ biểu thức tọa độ các phép toán vecto",
                "id": "1Y-1P8YhcDSfspmKg8hMWgL4RnQos0Zon"
              },
              {
                "label": "handover - BOOK1B5",
                "id": "1K48EtMWFspSufDqr4NZMydk2MwDitsMN"
              }
            ]
          },
          {
            "num": 37,
            "title": "BOOK1B5 phần 2 - câu 16-21",
            "topicTitle": "BOOK1B5 - Bài tập bổ trợ biểu thức tọa độ các phép toán vectơ",
            "videoId": "1W4__gIaNrr0U_pmdFNMfT8Ks48vHER06",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B5 (#1)",
                "id": "1Y-1P8YhcDSfspmKg8hMWgL4RnQos0Zon"
              },
              {
                "label": "BOOK1B5 (#2)",
                "id": "1K48EtMWFspSufDqr4NZMydk2MwDitsMN"
              }
            ]
          },
          {
            "num": 38,
            "title": "BOOK1B5 phần 3 - câu 22-44",
            "topicTitle": "BOOK1B5 - Bài tập bổ trợ biểu thức tọa độ các phép toán vectơ",
            "videoId": "1EGKq9x2y5LJGKjiCsDjuqCVH8G4WkEbA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B5 (#1)",
                "id": "1Y-1P8YhcDSfspmKg8hMWgL4RnQos0Zon"
              },
              {
                "label": "BOOK1B5 (#2)",
                "id": "1K48EtMWFspSufDqr4NZMydk2MwDitsMN"
              }
            ]
          },
          {
            "num": 39,
            "title": "BOOK1B6 Phần 1 - câu 1-6",
            "topicTitle": "BOOK1B6 - Toán thực tế vectơ, tọa độ vectơ",
            "videoId": "1vcAUlxuwJS_vu7kRLmHRZ_gL85fF5tZl",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B6 - Toán thực tế vectơ - tọa độ vectơ",
                "id": "1wrjaurJ-_csXc-VfcoXq1ZyfmOkYAdWM"
              },
              {
                "label": "handover - BOOK1B6",
                "id": "1ndsfWg9l3Wz90KdBoAeEwlKU7X0b5jrO"
              }
            ]
          },
          {
            "num": 40,
            "title": "BOOK1B6 phần 2 - Câu 7-17",
            "topicTitle": "BOOK1B6 - Toán thực tế vectơ, tọa độ vectơ",
            "videoId": "1nMuwwHfKtARl7zr2c6ym4m35itJqHG2K",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "tọa độ vectơ",
                "id": "1wrjaurJ-_csXc-VfcoXq1ZyfmOkYAdWM"
              },
              {
                "label": "BOOK1B6",
                "id": "1ndsfWg9l3Wz90KdBoAeEwlKU7X0b5jrO"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_1_3",
        "title": "Chương 3 - Thống kê",
        "lessons": [
          {
            "num": 41,
            "title": "BOOK1C1 - Khoảng biến thiên và khoảng tứ phân vị",
            "topicTitle": "BOOK1C1 - Khoảng biến thiên và khoảng tứ phân vị",
            "videoId": "1r1vh2MSGCptmDZ1sr53M2wP9u4ZboA1j",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1C1 - Khoảng biến thiên và khoảng tứ phân vị",
                "id": "1itdzRVrIxq0TXgMQAptrox8ng9SEI1Kv"
              },
              {
                "label": "handover - BOOK1C1 - Khoảng biến thiên và khoảng tứ phân vị",
                "id": "1JhZqnyvVFHmxWFItH5RxBGKkkQ6BqhxC"
              }
            ]
          },
          {
            "num": 42,
            "title": "BOOK1C2 phần 1 - Lý thuyết và câu 1-6",
            "topicTitle": "BOOK1C2 - Phương sai và độ lệch chuẩn",
            "videoId": "1mzqD5x8swqrowJeZoLPz3jYPcl4SZBSC",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1C2 - Phương sai và độ lệch chuẩn",
                "id": "1z9cE-qok4xkwqPv1YNjNJVabbq8lckQB"
              },
              {
                "label": "handover - BOOK1C2 - phần 1",
                "id": "1kn4o0sy3M0xbgBO2y76Nz076UnFZgqgR"
              },
              {
                "label": "handover - BOOK1C2 - phần 2",
                "id": "1XeYiilohXJzsRrtfew422b8faQzrhImd"
              }
            ]
          },
          {
            "num": 43,
            "title": "BOOK1C2 phần 2 - câu 7-16",
            "topicTitle": "BOOK1C2 - Phương sai và độ lệch chuẩn",
            "videoId": "1C0Xs90mBDBwLyuRlYBogwE16eEL-DGxC",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1C2",
                "id": "1z9cE-qok4xkwqPv1YNjNJVabbq8lckQB"
              },
              {
                "label": "phần 1",
                "id": "1kn4o0sy3M0xbgBO2y76Nz076UnFZgqgR"
              },
              {
                "label": "phần 2",
                "id": "1XeYiilohXJzsRrtfew422b8faQzrhImd"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_1_4",
        "title": "Chương 4 - Một số chuyên đề",
        "lessons": [
          {
            "num": 44,
            "title": "BOOK1-CHUYÊN ĐỀ 1 - phần 1 lý thuyết",
            "topicTitle": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
            "videoId": "1QecN2DI31rlLd13r60aIUgB1133Kzfrk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
                "id": "1szZCYZGYIzfKme1lQiCD6nC2mkux6_LJ"
              },
              {
                "label": "handover - BOOK1-CHUYÊN ĐỀ 1",
                "id": "1sThk-1ZgZnzGHhL1jMCecEZI5H9yhR71"
              }
            ]
          },
          {
            "num": 45,
            "title": "BOOK1-CHUYÊN ĐỀ 1 - phần 2 lý thuyết",
            "topicTitle": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
            "videoId": "1rYlrNfvF_we97TpzBOsxQ0eb0C5N_U2U",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 (#1)",
                "id": "1szZCYZGYIzfKme1lQiCD6nC2mkux6_LJ"
              },
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 (#2)",
                "id": "1sThk-1ZgZnzGHhL1jMCecEZI5H9yhR71"
              }
            ]
          },
          {
            "num": 46,
            "title": "BOOK1-CHUYÊN ĐỀ 1 - phần 3 câu 1-10",
            "topicTitle": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
            "videoId": "10uC2MASDt9qbRjW5s-E_ecbuH4oD41wZ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 (#1)",
                "id": "1szZCYZGYIzfKme1lQiCD6nC2mkux6_LJ"
              },
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 (#2)",
                "id": "1sThk-1ZgZnzGHhL1jMCecEZI5H9yhR71"
              }
            ]
          },
          {
            "num": 47,
            "title": "BOOK1-CHUYÊN ĐỀ 1 - phần 4 câu 11-23",
            "topicTitle": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
            "videoId": "1c6laA5sExbwwagVLrbI-Gq86JMqsUv4D",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 (#1)",
                "id": "1szZCYZGYIzfKme1lQiCD6nC2mkux6_LJ"
              },
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 (#2)",
                "id": "1sThk-1ZgZnzGHhL1jMCecEZI5H9yhR71"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "c2",
    "groupTitle": "BOOK 2 - Hành trình chinh phục Toán 12 tập 2",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--khoa-sach-hanh-trinh-chinh-phuc-toan-12--book-2-hanh-trinh-chinh-phuc-toan-12-tap-2",
    "chapters": [
      {
        "id": "ch_toan_dvd_2_1",
        "title": "BOOK2 - MÃ E - OXYZ",
        "lessons": [
          {
            "num": 1,
            "title": "BOOK2E1 - Phương trình mặt phẳng",
            "topicTitle": "BOOK2E1 - Phương trình mặt phẳng",
            "videoId": "1qQsMHdG7QvX9sOa5H04XFgoSkXhpAh_s",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E1 - Phương trình mặt phẳng",
                "id": "1_WCoSoFkhFQvgKtB22UL3IYQxsqk-7hb"
              },
              {
                "label": "handover - BOOK2E1 - Phương trình mặt phẳng",
                "id": "1TuvO3JoMLESAsWgi9Z0J2tAdGCKWTuP4"
              }
            ]
          },
          {
            "num": 2,
            "title": "BOOK2E2 phần 1 - Bài tập bổ trợ phương trình mặt phẳng - câu 1-30",
            "topicTitle": "BOOK2E2 - Bài tập bổ trợ phương trình mặt phẳng",
            "videoId": "1XdmM05QUw-QKTO5xqHa5HxNFkpeebxzu",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E2",
                "id": "1fD9-TH5qKt9Ppx8k3KDpxgfwswYe3__E"
              },
              {
                "label": "handover",
                "id": "1bRlbsdEA-KtQNOPCgYgDFqDah_obP9B8"
              }
            ]
          },
          {
            "num": 3,
            "title": "BOOK2E2 phần 2 - Bài tập bổ trợ phương trình mặt phẳng - câu 31-40",
            "topicTitle": "BOOK2E2 - Bài tập bổ trợ phương trình mặt phẳng",
            "videoId": "1zNkrmTazcuDXvmBecjzfRK3blE4lvo80",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E2",
                "id": "1fD9-TH5qKt9Ppx8k3KDpxgfwswYe3__E"
              },
              {
                "label": "handover",
                "id": "1bRlbsdEA-KtQNOPCgYgDFqDah_obP9B8"
              }
            ]
          },
          {
            "num": 4,
            "title": "BOOK2E2 phần 3 - Bài tập bổ trợ phương trình mặt phẳng - câu 41-50",
            "topicTitle": "BOOK2E2 - Bài tập bổ trợ phương trình mặt phẳng",
            "videoId": "16a8oCkcJVV9xQFRR4p0XPeRfLiO-3fGk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E2",
                "id": "1fD9-TH5qKt9Ppx8k3KDpxgfwswYe3__E"
              },
              {
                "label": "handover",
                "id": "1bRlbsdEA-KtQNOPCgYgDFqDah_obP9B8"
              }
            ]
          },
          {
            "num": 5,
            "title": "BOOK2E3 phần 1 - Phương trình đường thẳng - LT và câu 1-8",
            "topicTitle": "BOOK2E3 - Phương trình đường thẳng",
            "videoId": "1Dc250yC2NNMtxpyTYU0fj22pbNS5LSW0",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E3",
                "id": "1LWt55wtltl0R93Bx9yld3RCsiurAxgT0"
              },
              {
                "label": "handover - BOOK2E3",
                "id": "1Lq8Mojo6EKbfNi2JIrxp-6lOGCCD_8KT"
              }
            ]
          },
          {
            "num": 6,
            "title": "BOOK2E3 phần 2 - Phương trình đường thẳng - câu 9-18",
            "topicTitle": "BOOK2E3 - Phương trình đường thẳng",
            "videoId": "1dfPslzWpRA06StPjy68EehpiwaFph-NA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phương trình đường thẳng (#1)",
                "id": "1LWt55wtltl0R93Bx9yld3RCsiurAxgT0"
              },
              {
                "label": "Phương trình đường thẳng (#2)",
                "id": "1Lq8Mojo6EKbfNi2JIrxp-6lOGCCD_8KT"
              }
            ]
          },
          {
            "num": 7,
            "title": "BOOK2E4 phần 1 - Bài tập bổ trợ phương trình đường thẳng - câu 1-22",
            "topicTitle": "BOOK2E4 - Bài tập bổ trợ phương trình đường thẳng",
            "videoId": "1LRv9E5m2by5wmCftEbk9EJDBJ_sWkCVN",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E4",
                "id": "17r2QC-yiJZrDpRme5DEakMCdSVFh2Dvf"
              },
              {
                "label": "handover",
                "id": "1dSKWFhgEazEV8s5fl4SElQV8amkxjnxz"
              }
            ]
          },
          {
            "num": 8,
            "title": "BOOK2E4 phần 2 - Bài tập bổ trợ phương trình đường thẳng - câu 23-29",
            "topicTitle": "BOOK2E4 - Bài tập bổ trợ phương trình đường thẳng",
            "videoId": "1j6NtfmZv_ZrONzqzK51pyGb9p4cZJaNf",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E4",
                "id": "17r2QC-yiJZrDpRme5DEakMCdSVFh2Dvf"
              },
              {
                "label": "handover",
                "id": "1dSKWFhgEazEV8s5fl4SElQV8amkxjnxz"
              }
            ]
          },
          {
            "num": 9,
            "title": "BOOK2E4 phần 3 - Bài tập bổ trợ phương trình đường thẳng - câu 30-34",
            "topicTitle": "BOOK2E4 - Bài tập bổ trợ phương trình đường thẳng",
            "videoId": "1VvreyZUyAVOKr9Jl1bOwA_bZTi7a7qrI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E4",
                "id": "17r2QC-yiJZrDpRme5DEakMCdSVFh2Dvf"
              },
              {
                "label": "handover",
                "id": "1dSKWFhgEazEV8s5fl4SElQV8amkxjnxz"
              }
            ]
          },
          {
            "num": 10,
            "title": "BOOK2E5 - Công thức tính góc trong không gian",
            "topicTitle": "BOOK2E5 - Công thức tính góc trong không gian",
            "videoId": "1nZTek-pYWfu-ZzuoDfC1LVrxUR8maGzt",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E5",
                "id": "1B2LvnV8MCYvzzAUGABwYnGEDQgMALXbK"
              },
              {
                "label": "handover",
                "id": "1v4gjvDIyc4otZzekeNUwrFm77kUrD9To"
              }
            ]
          },
          {
            "num": 11,
            "title": "BOOK2E6 phần 1 - Phương trình mặt cầu - LT và câu 1-19",
            "topicTitle": "BOOK2E6 - Phương trình mặt cầu",
            "videoId": "1Lt-NkcW_g1M6w9P9tDtXazb5XELBeU80",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E6",
                "id": "1DJLCaAbqpkG6XOfukXMKLzrLXbqHUvI_"
              },
              {
                "label": "handover - BOOK2E6",
                "id": "1jo58MTkls74fOwT3tTVcEeGF2LUQY9WZ"
              }
            ]
          },
          {
            "num": 12,
            "title": "BOOK2E6 phần 2 - Phương trình mặt cầu - câu 20-27",
            "topicTitle": "BOOK2E6 - Phương trình mặt cầu",
            "videoId": "15xngAt-SrmDNY-JZ0jksJ5KEiNZbv5_f",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phương trình mặt cầu (#1)",
                "id": "1DJLCaAbqpkG6XOfukXMKLzrLXbqHUvI_"
              },
              {
                "label": "Phương trình mặt cầu (#2)",
                "id": "1jo58MTkls74fOwT3tTVcEeGF2LUQY9WZ"
              }
            ]
          },
          {
            "num": 13,
            "title": "BOOK2E7 phần 1 - Bài toán về khoảng cách trong không gian - LT và câu 1-7",
            "topicTitle": "BOOK2E7 - Bài toán về khoảng cách trong không gian",
            "videoId": "1aDzWIBA-lXqNEXdcyufmGW9LChMpB52N",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E7",
                "id": "1ii7NGnOy-4Kt0nkTWSP5NELX_4TeFaCK"
              },
              {
                "label": "handover",
                "id": "1_kb2G8qYKWTKtt0PzTWlR81uJcUtkE7X"
              }
            ]
          },
          {
            "num": 14,
            "title": "BOOK2E7 phần 2 - Bài toán về khoảng cách trong không gian - câu 8-25",
            "topicTitle": "BOOK2E7 - Bài toán về khoảng cách trong không gian",
            "videoId": "1oBe8T9ssFYw65DttCMGk4lUzxTJfevl-",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E7",
                "id": "1ii7NGnOy-4Kt0nkTWSP5NELX_4TeFaCK"
              },
              {
                "label": "handover",
                "id": "1_kb2G8qYKWTKtt0PzTWlR81uJcUtkE7X"
              }
            ]
          },
          {
            "num": 15,
            "title": "BOOK2E8 - Tâm tỉ cự",
            "topicTitle": "BOOK2E8 - Tâm tỉ cự",
            "videoId": "1IksvjZlNx9KyG1Ca3TnWWVrkjOPbflvM",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E8",
                "id": "19bpk7Cg0MIp0OfaGd064eupy0g0flkDg"
              },
              {
                "label": "handover - BOOK2E8",
                "id": "1jjXseC7fgl7fUeMURjjxZNRu4S9Xrhgs"
              }
            ]
          },
          {
            "num": 16,
            "title": "BOOK2E9 phần 1 - Min max Oxyz - dạng 1",
            "topicTitle": "BOOK2E9 - Các dạng toán min max Oxyz điển hình",
            "videoId": "1ZNzfZm9HG2pkIPmw061pvqfX4lo6KccR",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E9",
                "id": "1o1M2Um9MbiN9I3ffvaikvBVe8QFV1Q5H"
              },
              {
                "label": "handover",
                "id": "1D3p3bac8M5OBSxTDBSXAsrRSbVOCWbZ2"
              }
            ]
          },
          {
            "num": 17,
            "title": "BOOK2E9 phần 2 - Min max Oxyz - dạng 2",
            "topicTitle": "BOOK2E9 - Các dạng toán min max Oxyz điển hình",
            "videoId": "1YvtkXAsLCBmeUcbs5dCA6943xphwzeRv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E9",
                "id": "1o1M2Um9MbiN9I3ffvaikvBVe8QFV1Q5H"
              },
              {
                "label": "handover",
                "id": "1D3p3bac8M5OBSxTDBSXAsrRSbVOCWbZ2"
              }
            ]
          },
          {
            "num": 18,
            "title": "BOOK2E9 phần 3 - Min max Oxyz - dạng 3,4,5",
            "topicTitle": "BOOK2E9 - Các dạng toán min max Oxyz điển hình",
            "videoId": "1f8vTJ5HXnS4pnsEzBADvqft9vYBaNrCm",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E9",
                "id": "1o1M2Um9MbiN9I3ffvaikvBVe8QFV1Q5H"
              },
              {
                "label": "handover",
                "id": "1D3p3bac8M5OBSxTDBSXAsrRSbVOCWbZ2"
              }
            ]
          },
          {
            "num": 19,
            "title": "BOOK2E9 phần 4 - Min max Oxyz - dạng 6,7",
            "topicTitle": "BOOK2E9 - Các dạng toán min max Oxyz điển hình",
            "videoId": "1DIxkJZ_p2UO7M_3HmW_b-R62Gu4-FYjv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E9",
                "id": "1o1M2Um9MbiN9I3ffvaikvBVe8QFV1Q5H"
              },
              {
                "label": "handover",
                "id": "1D3p3bac8M5OBSxTDBSXAsrRSbVOCWbZ2"
              }
            ]
          },
          {
            "num": 20,
            "title": "BOOK2E9 phần 5 - Min max Oxyz - dạng 8.1",
            "topicTitle": "BOOK2E9 - Các dạng toán min max Oxyz điển hình",
            "videoId": "1bNBGQ73u8ZCsNjSIMzl9EcmCa7a8eSn9",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E9",
                "id": "1o1M2Um9MbiN9I3ffvaikvBVe8QFV1Q5H"
              },
              {
                "label": "handover",
                "id": "1D3p3bac8M5OBSxTDBSXAsrRSbVOCWbZ2"
              }
            ]
          },
          {
            "num": 21,
            "title": "BOOK2E9 phần 6 - Min max Oxyz - dạng 8.2",
            "topicTitle": "BOOK2E9 - Các dạng toán min max Oxyz điển hình",
            "videoId": "1aVwlWT80XkG9XQSsmLxB1eUo2h91wU1f",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2E9",
                "id": "1o1M2Um9MbiN9I3ffvaikvBVe8QFV1Q5H"
              },
              {
                "label": "handover",
                "id": "1D3p3bac8M5OBSxTDBSXAsrRSbVOCWbZ2"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_2_2",
        "title": "Chương 5 - Nguyên hàm tích phân",
        "lessons": [
          {
            "num": 22,
            "title": "BOOK2D1 phần 1 Lý thuyết và câu 1 19 mp4",
            "topicTitle": "BOOK2D1 – Mở đầu về nguyên hàm",
            "videoId": "15XRoZ_NJCSjLichkqvldRZPOstprZu1W",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D1",
                "id": "1M0AeF_KVhIQJ17K6QsajD_0idTRo8HKd"
              },
              {
                "label": "handover - BOOK2D1",
                "id": "1NFJ9__K7mImSUdrk0YMPdxGtVzpnVp6p"
              }
            ]
          },
          {
            "num": 23,
            "title": "BOOK2D1 phần 2 câu 20 30 mp4",
            "topicTitle": "BOOK2D1 – Mở đầu về nguyên hàm",
            "videoId": "1ODbZ_GeuiE3Si3oQwx46i4ThIxmxmwbQ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Mở đầu về nguyên hàm (#1)",
                "id": "1M0AeF_KVhIQJ17K6QsajD_0idTRo8HKd"
              },
              {
                "label": "Mở đầu về nguyên hàm (#2)",
                "id": "1NFJ9__K7mImSUdrk0YMPdxGtVzpnVp6p"
              }
            ]
          },
          {
            "num": 24,
            "title": "BOOK2D2 phần 1 lý thuyết Nguyên hàm của một số hàm số sơ cấp mp4",
            "topicTitle": "BOOK2D2 – Nguyên hàm của một số hàm số sơ cấp",
            "videoId": "1gNemll0tL6aLj1cujl6UmtXu-8PI2a_m",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D2",
                "id": "1JbgaPikOwr6wBGwnYWTlqRVm0fL7_KMs"
              },
              {
                "label": "handover",
                "id": "1k-ypYkxqrn80gESL6Bk53KfW7YQLH616"
              }
            ]
          },
          {
            "num": 25,
            "title": "BOOK2D2 phần 2 bài tập Nguyên hàm của một số hàm số sơ cấp mp4",
            "topicTitle": "BOOK2D2 – Nguyên hàm của một số hàm số sơ cấp",
            "videoId": "1p_PVsjw9mN1p3Fc3GlVnqfhnthY2RxNy",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D2",
                "id": "1JbgaPikOwr6wBGwnYWTlqRVm0fL7_KMs"
              },
              {
                "label": "handover",
                "id": "1k-ypYkxqrn80gESL6Bk53KfW7YQLH616"
              }
            ]
          },
          {
            "num": 26,
            "title": "BOOK2D3 – Mở đầu về tích phân",
            "topicTitle": "BOOK2D3 – Mở đầu về tích phân",
            "videoId": "1_Nyy_K_8EDKfxhuQFLggfG3606sDEo62",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D3",
                "id": "1ToI-CyeyHnBgyNt0Te0dCLsqNS5WEj-F"
              },
              {
                "label": "handover - BOOK2D3",
                "id": "1rKQpN6caFdrnpHU_t72dputDGOhnRKkM"
              }
            ]
          },
          {
            "num": 27,
            "title": "BOOK2D4 phần 1 câu 1 10 Bài tập bổ trợ mở đầu về tích phân mp4",
            "topicTitle": "BOOK2D4 – Bài tập bổ trợ mở đầu về tích phân",
            "videoId": "1Q3xR0v95JpN4UrnQ6QvW0DjZ7e5gtuCe",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D4",
                "id": "17qRazmBUJltxfc4ywOirGHAT-Lv0hb07"
              },
              {
                "label": "handover",
                "id": "1akLEp1jz32Un1M7DStYLUob1iO3K5NuM"
              }
            ]
          },
          {
            "num": 28,
            "title": "BOOK2D4 phần 2 câu 11 22 Bài tập bổ trợ mở đầu về tích phân mp4",
            "topicTitle": "BOOK2D4 – Bài tập bổ trợ mở đầu về tích phân",
            "videoId": "1sY6_vdUQJTPuDZUUskMu4FrYWrZW-cf3",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D4",
                "id": "17qRazmBUJltxfc4ywOirGHAT-Lv0hb07"
              },
              {
                "label": "handover",
                "id": "1akLEp1jz32Un1M7DStYLUob1iO3K5NuM"
              }
            ]
          },
          {
            "num": 29,
            "title": "BOOK2D4 phần 3 câu 23 32 Bài tập bổ trợ mở đầu về tích phân mp4",
            "topicTitle": "BOOK2D4 – Bài tập bổ trợ mở đầu về tích phân",
            "videoId": "1RHaXJqBL2Hq3E5b5rtSgxTq70FDd7bIG",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D4",
                "id": "17qRazmBUJltxfc4ywOirGHAT-Lv0hb07"
              },
              {
                "label": "handover",
                "id": "1akLEp1jz32Un1M7DStYLUob1iO3K5NuM"
              }
            ]
          },
          {
            "num": 30,
            "title": "BOOK2D5 phần 1 câu 1 12 Bài kiểm tra tích phân mp4",
            "topicTitle": "BOOK2D5 – Bài kiểm tra tích phân",
            "videoId": "1c9wc9pia00L7ROJjl8Fa0Q_kIK0ClCWA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D5",
                "id": "1Sv71JFPzXj8XvZX-8ZSC8FsyldKHMKKm"
              },
              {
                "label": "handover - BOOK2D5",
                "id": "1VWKCR66eljpLzSv5quX35T_vPgkjO6rn"
              }
            ]
          },
          {
            "num": 31,
            "title": "BOOK2D5 phần 2 câu 13 22 Bài kiểm tra tích phân mp4",
            "topicTitle": "BOOK2D5 – Bài kiểm tra tích phân",
            "videoId": "1GAO2WUWb-5OVvXptiSwROgfZdAGWdBeP",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài kiểm tra tích phân (#1)",
                "id": "1Sv71JFPzXj8XvZX-8ZSC8FsyldKHMKKm"
              },
              {
                "label": "Bài kiểm tra tích phân (#2)",
                "id": "1VWKCR66eljpLzSv5quX35T_vPgkjO6rn"
              }
            ]
          },
          {
            "num": 32,
            "title": "BOOK2D6 phần 1 câu 1 9 ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D6 – Ứng dụng tích phân tính diện tích",
            "videoId": "1OrqD2TkGyAU94EWc28FXzSbearn3Gurd",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D6",
                "id": "14OFEqX1laVaWTc6BEQ2lzIe_QFieuybW"
              },
              {
                "label": "handover",
                "id": "1M9imgMwNU1Tu6uTM9RM3ADkrPocqKWXH"
              }
            ]
          },
          {
            "num": 33,
            "title": "BOOK2D6 phần 2 câu 10 15 ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D6 – Ứng dụng tích phân tính diện tích",
            "videoId": "1iiTo4lKYsMOnMpwONCiCyVtO_mfI9lfJ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D6",
                "id": "14OFEqX1laVaWTc6BEQ2lzIe_QFieuybW"
              },
              {
                "label": "handover",
                "id": "1M9imgMwNU1Tu6uTM9RM3ADkrPocqKWXH"
              }
            ]
          },
          {
            "num": 34,
            "title": "BOOK2D6 phần 3 câu 16 23 ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D6 – Ứng dụng tích phân tính diện tích",
            "videoId": "11boCf1Nt1Omh4Ms_U-fulIqrZsoQLKRq",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D6",
                "id": "14OFEqX1laVaWTc6BEQ2lzIe_QFieuybW"
              },
              {
                "label": "handover",
                "id": "1M9imgMwNU1Tu6uTM9RM3ADkrPocqKWXH"
              }
            ]
          },
          {
            "num": 35,
            "title": "BOOK2D7 phần 1 câu 1 17 Bổ trợ ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D7 – Bổ trợ ứng dụng tích phân tính diện tích",
            "videoId": "1ozxnsuThDcR_D9l5zWZZyMtTDowLaXo3",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D7",
                "id": "1gSpwcK5GG5cOD_hbCPiyb1znq1tJLzVv"
              },
              {
                "label": "handover",
                "id": "1gr5Fh3nO6h8qIxveUJWgkDOw60bM2NeG"
              }
            ]
          },
          {
            "num": 36,
            "title": "BOOK2D7 phần 2 câu 18 24 Bổ trợ ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D7 – Bổ trợ ứng dụng tích phân tính diện tích",
            "videoId": "1DDQgsdq5AbbGc5jys2k-_-Zj-ESFJIqA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D7",
                "id": "1gSpwcK5GG5cOD_hbCPiyb1znq1tJLzVv"
              },
              {
                "label": "handover",
                "id": "1gr5Fh3nO6h8qIxveUJWgkDOw60bM2NeG"
              }
            ]
          },
          {
            "num": 37,
            "title": "BOOK2D7 phần 3 câu 25 30 Bổ trợ ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D7 – Bổ trợ ứng dụng tích phân tính diện tích",
            "videoId": "1bBmrdejj0XVWbnmGW1_cBGAUbtaASSV-",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D7",
                "id": "1gSpwcK5GG5cOD_hbCPiyb1znq1tJLzVv"
              },
              {
                "label": "handover",
                "id": "1gr5Fh3nO6h8qIxveUJWgkDOw60bM2NeG"
              }
            ]
          },
          {
            "num": 38,
            "title": "BOOK2D7 phần 4 câu 31 40 Bổ trợ ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D7 – Bổ trợ ứng dụng tích phân tính diện tích",
            "videoId": "14rxm_BIDvM0MRESk745k8zlpIBEPRzn5",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D7",
                "id": "1gSpwcK5GG5cOD_hbCPiyb1znq1tJLzVv"
              },
              {
                "label": "handover",
                "id": "1gr5Fh3nO6h8qIxveUJWgkDOw60bM2NeG"
              }
            ]
          },
          {
            "num": 39,
            "title": "BOOK2D8 phần 1 câu 1 16 Xử lý giả thiết bài toán chứa tích phân mp4",
            "topicTitle": "BOOK2D8 – Xử lý bài toán giả thiết chứa tích phân",
            "videoId": "1u70WL6o9c6DpGviE1iaW_a15p9voSc7P",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D8",
                "id": "1hT-TrBLBr3WYnUKE9KVz3hOeb6AY0I41"
              },
              {
                "label": "handover",
                "id": "1oYignEZODi7hOeUCmlAJ92DeYx-Q096F"
              }
            ]
          },
          {
            "num": 40,
            "title": "BOOK2D8 phần 2 câu 17 23 Xử lý giả thiết bài toán chứa tích phân mp4",
            "topicTitle": "BOOK2D8 – Xử lý bài toán giả thiết chứa tích phân",
            "videoId": "1TCKdA9u1hj9jObLyhe1-RVAoNiDoEDEm",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D8",
                "id": "1hT-TrBLBr3WYnUKE9KVz3hOeb6AY0I41"
              },
              {
                "label": "handover",
                "id": "1oYignEZODi7hOeUCmlAJ92DeYx-Q096F"
              }
            ]
          },
          {
            "num": 41,
            "title": "BOOK2D9 phần 1 câu 1 17 TTT ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D9 – TTT ứng dụng tích phân tính diện tích",
            "videoId": "1zZ2_TTmFzEJjsIYBMnNAQGC7Ux6mUNjh",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D9",
                "id": "1u92bC7LYXFEajnYNeMLxsv6Y4KfGrE54"
              },
              {
                "label": "handover",
                "id": "1InOPofY7akDnnOE_Y7Xfb1e1RWxj3kNF"
              }
            ]
          },
          {
            "num": 42,
            "title": "BOOK2D9 phần 2 câu 18 22 TTT ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D9 – TTT ứng dụng tích phân tính diện tích",
            "videoId": "108ssNhu0q_kTvl-nDboPm5Ud-eu3-Ep5",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D9",
                "id": "1u92bC7LYXFEajnYNeMLxsv6Y4KfGrE54"
              },
              {
                "label": "handover",
                "id": "1InOPofY7akDnnOE_Y7Xfb1e1RWxj3kNF"
              }
            ]
          },
          {
            "num": 43,
            "title": "BOOK2D9 phần 3 câu 23 31 TTT ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D9 – TTT ứng dụng tích phân tính diện tích",
            "videoId": "1mrquV30s8WkGJTI3yfw88gR0JoR3TiCj",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D9",
                "id": "1u92bC7LYXFEajnYNeMLxsv6Y4KfGrE54"
              },
              {
                "label": "handover",
                "id": "1InOPofY7akDnnOE_Y7Xfb1e1RWxj3kNF"
              }
            ]
          },
          {
            "num": 44,
            "title": "BOOK2D10 phần 1 câu 1 8 Ứng dụng tích phân tính thể tích",
            "topicTitle": "BOOK2D10 – Ứng dụng tích phân tính thể tích các khối hình bằng định nghĩa",
            "videoId": "1VyulQBuJg3OgeR_7MULYXk4mv2uS6MOn",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D10",
                "id": "1CJDaEBlNR48y1Bxi-jH865SygIWJmsto"
              },
              {
                "label": "handover",
                "id": "1PolvZcZBfS4LZ4bE-RufE3vtrBxPBitZ"
              }
            ]
          },
          {
            "num": 45,
            "title": "BOOK2D10 phần 2 câu 9 11 Ứng dụng tích phân tính thể tích các khối hình bằng định nghĩa mp4",
            "topicTitle": "BOOK2D10 – Ứng dụng tích phân tính thể tích các khối hình bằng định nghĩa",
            "videoId": "1wPeExY5__viP35np2qG_kYcTELTF95ff",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D10",
                "id": "1CJDaEBlNR48y1Bxi-jH865SygIWJmsto"
              },
              {
                "label": "handover",
                "id": "1PolvZcZBfS4LZ4bE-RufE3vtrBxPBitZ"
              }
            ]
          },
          {
            "num": 46,
            "title": "BOOK2D11 phần 1 câu 1 13 Bổ trợ ứng dụng tích phân tính",
            "topicTitle": "BOOK2D11 – Bổ trợ ứng dụng tích phân tính thể tích bằng định nghĩa",
            "videoId": "1_A1-_ag1VqjCxTnQ8Xbtry0X3LyFJ0k5",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D11",
                "id": "1MagHzJl6n5K0pnT004JzcbJs4mgLNUnI"
              },
              {
                "label": "handover",
                "id": "1WfA4BLN_8_TC2FzQtaCP3RNba6t2D8vs"
              }
            ]
          },
          {
            "num": 47,
            "title": "BOOK2D11 phần 2 câu 14 20 Bổ trợ ứng dụng tích phân tính",
            "topicTitle": "BOOK2D11 – Bổ trợ ứng dụng tích phân tính thể tích bằng định nghĩa",
            "videoId": "1N8pIQ1M1Df_m8bjtu-sEtghLeR-UFq-W",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D11",
                "id": "1MagHzJl6n5K0pnT004JzcbJs4mgLNUnI"
              },
              {
                "label": "handover",
                "id": "1WfA4BLN_8_TC2FzQtaCP3RNba6t2D8vs"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "c3",
    "groupTitle": "BOOK 3 - Phân dạng chuyên đề Toán 10, 11, 12",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--khoa-sach-hanh-trinh-chinh-phuc-toan-12--book-3-phan-dang-chuyen-de-toan-10-11-12",
    "chapters": [
      {
        "id": "ch_toan_dvd_3_1",
        "title": "BOOK3 - MÃ B - KIẾN THỨC TOÁN 11",
        "lessons": [
          {
            "num": 1,
            "title": "BOOK3B1 phần 1 - Lượng giác",
            "topicTitle": "BOOK3B1 - Lượng giác",
            "videoId": "1VQ4p2xXgwj6s466U9iXk6szZbapO-_td",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B1 - Lượng giác",
                "id": "1zOZlMxTNIY8RHF87gxpJEHnfVLthTG3g"
              },
              {
                "label": "BTVN BOOK3B1 phần 2 - Bản cách dòng",
                "id": "1ODf-YJ6jj7YyDIHnKw_fhwuiuLaSS4Ek"
              },
              {
                "label": "BTVN BOOK3B1 phần 2 - Bản thường",
                "id": "1fSp7tH9egzJGhGb525HskCXyh4iIFBlV"
              },
              {
                "label": "handover - BOOK3B1 - Lượng giác",
                "id": "1rQTgpdvcc93LKZ0DBJyaTM7fx2IiZklR"
              }
            ]
          },
          {
            "num": 2,
            "title": "BOOK3B1 phần 2 - Lượng giác",
            "topicTitle": "BOOK3B1 - Lượng giác",
            "videoId": "1Vcpk-MVtczqwe7MTlucMuNC83a0QhkYz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B1 - Lượng giác",
                "id": "1zOZlMxTNIY8RHF87gxpJEHnfVLthTG3g"
              },
              {
                "label": "BTVN BOOK3B1 phần 2 - Bản cách dòng",
                "id": "1ODf-YJ6jj7YyDIHnKw_fhwuiuLaSS4Ek"
              },
              {
                "label": "BTVN BOOK3B1 phần 2 - Bản thường",
                "id": "1fSp7tH9egzJGhGb525HskCXyh4iIFBlV"
              },
              {
                "label": "handover - BOOK3B1 - Lượng giác",
                "id": "1rQTgpdvcc93LKZ0DBJyaTM7fx2IiZklR"
              }
            ]
          },
          {
            "num": 3,
            "title": "BOOK3B1 phần 3 câu 1-20 - Lượng giác",
            "topicTitle": "BOOK3B1 - Lượng giác",
            "videoId": "1r4XI9nrEiFbZvR-41NZrMJiVZYnfxXvB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B1 - Lượng giác",
                "id": "1zOZlMxTNIY8RHF87gxpJEHnfVLthTG3g"
              },
              {
                "label": "BTVN BOOK3B1 phần 2 - Bản cách dòng",
                "id": "1ODf-YJ6jj7YyDIHnKw_fhwuiuLaSS4Ek"
              },
              {
                "label": "BTVN BOOK3B1 phần 2 - Bản thường",
                "id": "1fSp7tH9egzJGhGb525HskCXyh4iIFBlV"
              },
              {
                "label": "handover - BOOK3B1 - Lượng giác",
                "id": "1rQTgpdvcc93LKZ0DBJyaTM7fx2IiZklR"
              }
            ]
          },
          {
            "num": 4,
            "title": "BOOK3B1 phần 3 câu 21-54 - Lượng giác",
            "topicTitle": "BOOK3B1 - Lượng giác",
            "videoId": "11BFycRT_8etOrpHHWdsALBszcpLk0oFo",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B1 - Lượng giác",
                "id": "1zOZlMxTNIY8RHF87gxpJEHnfVLthTG3g"
              },
              {
                "label": "BTVN BOOK3B1 phần 2 - Bản cách dòng",
                "id": "1ODf-YJ6jj7YyDIHnKw_fhwuiuLaSS4Ek"
              },
              {
                "label": "BTVN BOOK3B1 phần 2 - Bản thường",
                "id": "1fSp7tH9egzJGhGb525HskCXyh4iIFBlV"
              },
              {
                "label": "handover - BOOK3B1 - Lượng giác",
                "id": "1rQTgpdvcc93LKZ0DBJyaTM7fx2IiZklR"
              }
            ]
          },
          {
            "num": 5,
            "title": "BOOK3B2 - Dãy số cấp số cộng cấp số nhân (Phần 1)",
            "topicTitle": "BOOK3B2 - Dãy số cấp số cộng cấp số nhân",
            "videoId": "1Ml686ySCiDkWiwaOHZs3RPW6mPilSiqL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B2 - Dãy số cấp số cộng cấp số nhân",
                "id": "1PSLZuEW5kiC4UW59DSZdjmGiV746D1Y_"
              },
              {
                "label": "BTVN BOOK3B2 phần 2 - Bản cách dòng",
                "id": "11YtQBgx4jsIuAADcXHXcTqsVT3qEtx0I"
              },
              {
                "label": "BTVN BOOK3B2 phần 2 - Bản thường",
                "id": "1ZDtAojA3x284_mjTLDLGsTrTmU1FSBpG"
              },
              {
                "label": "handover - BOOK3B2 - Dãy số cấp số cộng cấp số nhân (Phần 1)",
                "id": "1uNCQMejXZ9aM1PGJwJr1iX81XC2piStU"
              },
              {
                "label": "handover - BOOK3B2 - Dãy số cấp số cộng cấp số nhân (Phần 2)",
                "id": "1QmyfZE_LwcXg2sjvOdMqmm1YdPPDPfca"
              },
              {
                "label": "handover - BTVN BOOK3B2",
                "id": "1TxQeNYi29muEGLTpWTit8n03x2QDsVA5"
              }
            ]
          },
          {
            "num": 6,
            "title": "BOOK3B2 - Dãy số cấp số cộng cấp số nhân (Phần 2)",
            "topicTitle": "BOOK3B2 - Dãy số cấp số cộng cấp số nhân",
            "videoId": "1iZqkWi4eoRHz7t3v75A76HumpE8HMvUf",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B2 - Dãy số cấp số cộng cấp số nhân",
                "id": "1PSLZuEW5kiC4UW59DSZdjmGiV746D1Y_"
              },
              {
                "label": "BTVN BOOK3B2 phần 2 - Bản cách dòng",
                "id": "11YtQBgx4jsIuAADcXHXcTqsVT3qEtx0I"
              },
              {
                "label": "BTVN BOOK3B2 phần 2 - Bản thường",
                "id": "1ZDtAojA3x284_mjTLDLGsTrTmU1FSBpG"
              },
              {
                "label": "handover - BOOK3B2 - Dãy số cấp số cộng cấp số nhân (Phần 1)",
                "id": "1uNCQMejXZ9aM1PGJwJr1iX81XC2piStU"
              },
              {
                "label": "handover - BOOK3B2 - Dãy số cấp số cộng cấp số nhân (Phần 2)",
                "id": "1QmyfZE_LwcXg2sjvOdMqmm1YdPPDPfca"
              },
              {
                "label": "handover - BTVN BOOK3B2",
                "id": "1TxQeNYi29muEGLTpWTit8n03x2QDsVA5"
              }
            ]
          },
          {
            "num": 7,
            "title": "BTVN BOOK3B2 - Dãy số cấp số cộng cấp số nhân",
            "topicTitle": "BOOK3B2 - Dãy số cấp số cộng cấp số nhân",
            "videoId": "1H8o2CEgg0Jyc4vPcrBy9an8H0lD7iV5e",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B2 - Dãy số cấp số cộng cấp số nhân",
                "id": "1PSLZuEW5kiC4UW59DSZdjmGiV746D1Y_"
              },
              {
                "label": "BTVN BOOK3B2 phần 2 - Bản cách dòng",
                "id": "11YtQBgx4jsIuAADcXHXcTqsVT3qEtx0I"
              },
              {
                "label": "BTVN BOOK3B2 phần 2 - Bản thường",
                "id": "1ZDtAojA3x284_mjTLDLGsTrTmU1FSBpG"
              },
              {
                "label": "handover - BOOK3B2 - Dãy số cấp số cộng cấp số nhân (Phần 1)",
                "id": "1uNCQMejXZ9aM1PGJwJr1iX81XC2piStU"
              },
              {
                "label": "handover - BOOK3B2 - Dãy số cấp số cộng cấp số nhân (Phần 2)",
                "id": "1QmyfZE_LwcXg2sjvOdMqmm1YdPPDPfca"
              },
              {
                "label": "handover - BTVN BOOK3B2",
                "id": "1TxQeNYi29muEGLTpWTit8n03x2QDsVA5"
              }
            ]
          },
          {
            "num": 8,
            "title": "BOOK3B3 phần 1 - Giới hạn hàm số liên tục - lý thuyết",
            "topicTitle": "BOOK3B3 - Giới hạn, hàm số liên tục",
            "videoId": "1Sv3EePuEtWwjCXpP2P9XrYCr0spnVWFN",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B3 - Giới hạn, hàm số liên tục",
                "id": "17ChIlC9jQechjOunVD_DhNVFZJPt4wqd"
              },
              {
                "label": "BTVN BOOK3B3 phần 2 - Bản cách dòng",
                "id": "1wfnDz849g_kAT5dOlHKTf6VA0wkL7-Au"
              },
              {
                "label": "BTVN BOOK3B3 phần 2 - Bản thường",
                "id": "15NHH7glzdwer036NeAM_Jo8JUYyUHAlw"
              },
              {
                "label": "handover - Book3B3 phần 1 - phần trong sách",
                "id": "1Qi-UBbgMWsNHjL3LZ1j6DzuZOzlwBe6Y"
              },
              {
                "label": "handover - BOOK3B3 phần 2 - phần BTVN",
                "id": "1xCgk8U5BGZuZQAChjXhZhQEAeWD_CBp7"
              }
            ]
          },
          {
            "num": 9,
            "title": "BOOK3B3 phần 2 - Giới hạn hàm số liên tục - phần btvn",
            "topicTitle": "BOOK3B3 - Giới hạn, hàm số liên tục",
            "videoId": "1DXLIVtytC9mw0a3duLkUSdO_pEnexBak",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B3 - Giới hạn, hàm số liên tục",
                "id": "17ChIlC9jQechjOunVD_DhNVFZJPt4wqd"
              },
              {
                "label": "BTVN BOOK3B3 phần 2 - Bản cách dòng",
                "id": "1wfnDz849g_kAT5dOlHKTf6VA0wkL7-Au"
              },
              {
                "label": "BTVN BOOK3B3 phần 2 - Bản thường",
                "id": "15NHH7glzdwer036NeAM_Jo8JUYyUHAlw"
              },
              {
                "label": "handover - Book3B3 phần 1 - phần trong sách",
                "id": "1Qi-UBbgMWsNHjL3LZ1j6DzuZOzlwBe6Y"
              },
              {
                "label": "handover - BOOK3B3 phần 2 - phần BTVN",
                "id": "1xCgk8U5BGZuZQAChjXhZhQEAeWD_CBp7"
              }
            ]
          },
          {
            "num": 10,
            "title": "BOOK3B4 phần BTVN - Hàm số mũ hàm số logarit",
            "topicTitle": "BOOK3B4 - Hàm số mũ, hàm số logarit",
            "videoId": "1enwOy85XuAaTo7aE5CCrqWI8OrpzUduI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B4 - Hàm số mũ hàm số logarit - phần trong sách",
                "id": "1ZI7W4RkHQ-446P1071Mpx4eSDoiQO-HG"
              },
              {
                "label": "BTVN BOOK3B4 - Hàm số mũ hàm số logarit - Bản cách dòng",
                "id": "1ra9f0YAlEW8hsrOb-vaulTpvgWzikpnw"
              },
              {
                "label": "BTVN BOOK3B4 - Hàm số mũ hàm số logarit - Bản thường",
                "id": "18hiRfC5s05J7DMIUQDU3AbHuDry-q6kU"
              },
              {
                "label": "handover - BOOK3B4 - Hàm số mũ hàm số logarit",
                "id": "1WVhcemcuHMZVlSapUax8WfPrTlGTS4ry"
              }
            ]
          },
          {
            "num": 11,
            "title": "BOOK3B4 phần trong sách - Hàm số mũ hàm số logarit",
            "topicTitle": "BOOK3B4 - Hàm số mũ, hàm số logarit",
            "videoId": "1FggYxDcfuLirRkDEvF7QYar-g2nRNcaQ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B4 - Hàm số mũ hàm số logarit - phần trong sách",
                "id": "1ZI7W4RkHQ-446P1071Mpx4eSDoiQO-HG"
              },
              {
                "label": "BTVN BOOK3B4 - Hàm số mũ hàm số logarit - Bản cách dòng",
                "id": "1ra9f0YAlEW8hsrOb-vaulTpvgWzikpnw"
              },
              {
                "label": "BTVN BOOK3B4 - Hàm số mũ hàm số logarit - Bản thường",
                "id": "18hiRfC5s05J7DMIUQDU3AbHuDry-q6kU"
              },
              {
                "label": "handover - BOOK3B4 - Hàm số mũ hàm số logarit",
                "id": "1WVhcemcuHMZVlSapUax8WfPrTlGTS4ry"
              }
            ]
          },
          {
            "num": 12,
            "title": "BOOK3B5 phần 1 - đạo hàm phần trong sách",
            "topicTitle": "BOOK3B5 - Đạo hàm",
            "videoId": "1BEhNBduo1xPkeeSNIeBTvHFwu-EnXzr4",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B5 - Đạo hàm",
                "id": "1tivvcbX7xfJg7P8bz18S5gCcDk89uIS9"
              },
              {
                "label": "BTVN BOOK3B5 - Đạo hàm - bản cách dòng",
                "id": "1b41Frw3BcvW6zGi9Co3qPYTa1IHstPqD"
              },
              {
                "label": "BTVN BOOK3B5 - Đạo hàm - bản thường",
                "id": "1k21TVYH6MVBkB5g5mgxDlChhsHRWvwpi"
              },
              {
                "label": "handover - BOOK3B5 phần 1 - Đạo hàm phần trong sách",
                "id": "1Gjn6cY01j9N2D3Yhz_s5EM3mx8TW0BFx"
              },
              {
                "label": "handover - BOOK3B5 phần BTVN - Đạo hàm",
                "id": "1-XmWShusD_wDZXNc9t0YitE_DnavKfmB"
              }
            ]
          },
          {
            "num": 13,
            "title": "BOOK3B5 phần 2 - đạo hàm tốc độ thay đổi tương quan câu 18-21",
            "topicTitle": "BOOK3B5 - Đạo hàm",
            "videoId": "1SNib8eW6__Q_7xqs1Eq1KHGJ35BtwhnE",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B5 - Đạo hàm",
                "id": "1tivvcbX7xfJg7P8bz18S5gCcDk89uIS9"
              },
              {
                "label": "BTVN BOOK3B5 - Đạo hàm - bản cách dòng",
                "id": "1b41Frw3BcvW6zGi9Co3qPYTa1IHstPqD"
              },
              {
                "label": "BTVN BOOK3B5 - Đạo hàm - bản thường",
                "id": "1k21TVYH6MVBkB5g5mgxDlChhsHRWvwpi"
              },
              {
                "label": "handover - BOOK3B5 phần 1 - Đạo hàm phần trong sách",
                "id": "1Gjn6cY01j9N2D3Yhz_s5EM3mx8TW0BFx"
              },
              {
                "label": "handover - BOOK3B5 phần BTVN - Đạo hàm",
                "id": "1-XmWShusD_wDZXNc9t0YitE_DnavKfmB"
              }
            ]
          },
          {
            "num": 14,
            "title": "BOOK3B5 phần BTVN - Đạo hàm",
            "topicTitle": "BOOK3B5 - Đạo hàm",
            "videoId": "1BlWMsUP6xxcUysg2ZDr-jefjbTal8p18",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3B5 - Đạo hàm",
                "id": "1tivvcbX7xfJg7P8bz18S5gCcDk89uIS9"
              },
              {
                "label": "BTVN BOOK3B5 - Đạo hàm - bản cách dòng",
                "id": "1b41Frw3BcvW6zGi9Co3qPYTa1IHstPqD"
              },
              {
                "label": "BTVN BOOK3B5 - Đạo hàm - bản thường",
                "id": "1k21TVYH6MVBkB5g5mgxDlChhsHRWvwpi"
              },
              {
                "label": "handover - BOOK3B5 phần 1 - Đạo hàm phần trong sách",
                "id": "1Gjn6cY01j9N2D3Yhz_s5EM3mx8TW0BFx"
              },
              {
                "label": "handover - BOOK3B5 phần BTVN - Đạo hàm",
                "id": "1-XmWShusD_wDZXNc9t0YitE_DnavKfmB"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_3_2",
        "title": "BOOK3 - MÃ C - KIẾN THỨC TOÁN 12",
        "lessons": [
          {
            "num": 15,
            "title": "BOOK3C1 phần 1 - Hàm số",
            "topicTitle": "BOOK3C1 - Ứng dung đạo hàm khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "1m-Fj5-YwIwCvuU3P1U-O0qE-RDbnygtx",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C1 - Hàm số",
                "id": "1JRN4W4K_I72U1LSjajVHojCS-TRbOjxo"
              },
              {
                "label": "BTVN BOOK3C1 - bản cách dòng",
                "id": "1wLzqPBhydQF7XZCBdAFHdrmp5pD5pYNg"
              },
              {
                "label": "BTVN BOOK3C1 - bản thường",
                "id": "1Wlu5GCLUHLQ5GIvjklr18s4Elap_in_L"
              },
              {
                "label": "handover - BOOK3C1 phần 1 - Hàm số câu 1-46 trong sách",
                "id": "1UMKdjHdio1o-PUv8TCIo1TSSqou-uZ9v"
              },
              {
                "label": "handover - BOOK3C1 phần 2 - hàm số câu 47-64 trong sách",
                "id": "1WK3hSdCXstj9IqR3Q3sHPLl-csFaF-ng"
              }
            ]
          },
          {
            "num": 16,
            "title": "BOOK3C1 phần 2 - Hàm số phần C1.1d và C1.1e",
            "topicTitle": "BOOK3C1 - Ứng dung đạo hàm khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "1j4HOQldFlWDte56oEfIaCm1n7U_rZwh7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C1 - Hàm số",
                "id": "1JRN4W4K_I72U1LSjajVHojCS-TRbOjxo"
              },
              {
                "label": "BTVN BOOK3C1 - bản cách dòng",
                "id": "1wLzqPBhydQF7XZCBdAFHdrmp5pD5pYNg"
              },
              {
                "label": "BTVN BOOK3C1 - bản thường",
                "id": "1Wlu5GCLUHLQ5GIvjklr18s4Elap_in_L"
              },
              {
                "label": "handover - BOOK3C1 phần 1 - Hàm số câu 1-46 trong sách",
                "id": "1UMKdjHdio1o-PUv8TCIo1TSSqou-uZ9v"
              },
              {
                "label": "handover - BOOK3C1 phần 2 - hàm số câu 47-64 trong sách",
                "id": "1WK3hSdCXstj9IqR3Q3sHPLl-csFaF-ng"
              }
            ]
          },
          {
            "num": 17,
            "title": "BOOK3C1 phần 3 - Hàm số phần C1.2 - Min max",
            "topicTitle": "BOOK3C1 - Ứng dung đạo hàm khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "1QCXu8iC_N5-pHvToKE_mzQMpn4zr6sx7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C1 - Hàm số",
                "id": "1JRN4W4K_I72U1LSjajVHojCS-TRbOjxo"
              },
              {
                "label": "BTVN BOOK3C1 - bản cách dòng",
                "id": "1wLzqPBhydQF7XZCBdAFHdrmp5pD5pYNg"
              },
              {
                "label": "BTVN BOOK3C1 - bản thường",
                "id": "1Wlu5GCLUHLQ5GIvjklr18s4Elap_in_L"
              },
              {
                "label": "handover - BOOK3C1 phần 1 - Hàm số câu 1-46 trong sách",
                "id": "1UMKdjHdio1o-PUv8TCIo1TSSqou-uZ9v"
              },
              {
                "label": "handover - BOOK3C1 phần 2 - hàm số câu 47-64 trong sách",
                "id": "1WK3hSdCXstj9IqR3Q3sHPLl-csFaF-ng"
              }
            ]
          },
          {
            "num": 18,
            "title": "BOOK3C1 phần 4 - hàm số - c1.3 tiệm cận",
            "topicTitle": "BOOK3C1 - Ứng dung đạo hàm khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "1bpVF7Hr9kqO6EJJQWGlKy1s35hv6yces",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C1 - Hàm số",
                "id": "1JRN4W4K_I72U1LSjajVHojCS-TRbOjxo"
              },
              {
                "label": "BTVN BOOK3C1 - bản cách dòng",
                "id": "1wLzqPBhydQF7XZCBdAFHdrmp5pD5pYNg"
              },
              {
                "label": "BTVN BOOK3C1 - bản thường",
                "id": "1Wlu5GCLUHLQ5GIvjklr18s4Elap_in_L"
              },
              {
                "label": "handover - BOOK3C1 phần 1 - Hàm số câu 1-46 trong sách",
                "id": "1UMKdjHdio1o-PUv8TCIo1TSSqou-uZ9v"
              },
              {
                "label": "handover - BOOK3C1 phần 2 - hàm số câu 47-64 trong sách",
                "id": "1WK3hSdCXstj9IqR3Q3sHPLl-csFaF-ng"
              }
            ]
          },
          {
            "num": 19,
            "title": "BOOK3C1 phần 5 - hàm số - C1.4 và C1.5 câu 47-64",
            "topicTitle": "BOOK3C1 - Ứng dung đạo hàm khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "1NyXKXrhRc77ynpp5V0MSsaaNq1OlHrtk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C1 - Hàm số",
                "id": "1JRN4W4K_I72U1LSjajVHojCS-TRbOjxo"
              },
              {
                "label": "BTVN BOOK3C1 - bản cách dòng",
                "id": "1wLzqPBhydQF7XZCBdAFHdrmp5pD5pYNg"
              },
              {
                "label": "BTVN BOOK3C1 - bản thường",
                "id": "1Wlu5GCLUHLQ5GIvjklr18s4Elap_in_L"
              },
              {
                "label": "handover - BOOK3C1 phần 1 - Hàm số câu 1-46 trong sách",
                "id": "1UMKdjHdio1o-PUv8TCIo1TSSqou-uZ9v"
              },
              {
                "label": "handover - BOOK3C1 phần 2 - hàm số câu 47-64 trong sách",
                "id": "1WK3hSdCXstj9IqR3Q3sHPLl-csFaF-ng"
              }
            ]
          },
          {
            "num": 20,
            "title": "BOOK3C2.1 phần 1 - phần trong sách",
            "topicTitle": "BOOK3C2 - Vectơ trong không gian",
            "videoId": "1QJr8-YfqDZ4OrQ5PVhw_Uz6rYUH6jxWr",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C2 - Vectơ trong không gian - phần trong sách",
                "id": "1MaZK97Mi_5Bp5SKXA1Wx2L9MgMvitzPi"
              },
              {
                "label": "BOOK3C2.1 - Vecto trong không gian - phần BTVN",
                "id": "13JcchUgwqlN7qvfhvZnq6AYM3uOOhN9x"
              },
              {
                "label": "BOOK3C2.2 - Toạ độ vectơ và toán thực tế - phần BTVN",
                "id": "1cr9kDS74NZbKD5abX2VEDizvGf804dEi"
              },
              {
                "label": "handover - BOOK3C2.1 - vecto trong không gian - phần trong sách",
                "id": "1787Gq-rp_LUdqlvG0ccSB-xiLoqIAVMf"
              },
              {
                "label": "handover - BOOK3C2.1 - vectơ trong không gian - phần BTVN",
                "id": "1MZUGAzB7mCYbB7Lb7w8zVcMa2QpEKi1o"
              }
            ]
          },
          {
            "num": 21,
            "title": "BOOK3C2.1 phần 2.1 - Chữa BTVN câu 1-19",
            "topicTitle": "BOOK3C2 - Vectơ trong không gian",
            "videoId": "14kehkYyBl1rGwE0S7H28Rof6Su8F2lLF",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C2 - Vectơ trong không gian - phần trong sách",
                "id": "1MaZK97Mi_5Bp5SKXA1Wx2L9MgMvitzPi"
              },
              {
                "label": "BOOK3C2.1 - Vecto trong không gian - phần BTVN",
                "id": "13JcchUgwqlN7qvfhvZnq6AYM3uOOhN9x"
              },
              {
                "label": "BOOK3C2.2 - Toạ độ vectơ và toán thực tế - phần BTVN",
                "id": "1cr9kDS74NZbKD5abX2VEDizvGf804dEi"
              },
              {
                "label": "handover - BOOK3C2.1 - vecto trong không gian - phần trong sách",
                "id": "1787Gq-rp_LUdqlvG0ccSB-xiLoqIAVMf"
              },
              {
                "label": "handover - BOOK3C2.1 - vectơ trong không gian - phần BTVN",
                "id": "1MZUGAzB7mCYbB7Lb7w8zVcMa2QpEKi1o"
              }
            ]
          },
          {
            "num": 22,
            "title": "BOOK3C2.1 phần 2.2 - chữa btvn câu 20-25",
            "topicTitle": "BOOK3C2 - Vectơ trong không gian",
            "videoId": "1SoABpuTwkL6zWYoezlu0c8L_dXRb-Cya",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C2 - Vectơ trong không gian - phần trong sách",
                "id": "1MaZK97Mi_5Bp5SKXA1Wx2L9MgMvitzPi"
              },
              {
                "label": "BOOK3C2.1 - Vecto trong không gian - phần BTVN",
                "id": "13JcchUgwqlN7qvfhvZnq6AYM3uOOhN9x"
              },
              {
                "label": "BOOK3C2.2 - Toạ độ vectơ và toán thực tế - phần BTVN",
                "id": "1cr9kDS74NZbKD5abX2VEDizvGf804dEi"
              },
              {
                "label": "handover - BOOK3C2.1 - vecto trong không gian - phần trong sách",
                "id": "1787Gq-rp_LUdqlvG0ccSB-xiLoqIAVMf"
              },
              {
                "label": "handover - BOOK3C2.1 - vectơ trong không gian - phần BTVN",
                "id": "1MZUGAzB7mCYbB7Lb7w8zVcMa2QpEKi1o"
              }
            ]
          },
          {
            "num": 23,
            "title": "BOOK3C3 phần 1 - Nguyên hàm tích phân - Từ C3.1a đến C3.2a",
            "topicTitle": "BOOK3C3 - Nguyên hàm tích phân",
            "videoId": "1PxgNoriDRH6EgNFTNUI9Mo4gR96rHZGP",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C3 - Nguyên hàm tích phân",
                "id": "1SlB71rzoKsS-1lmuBwMcs2OeToCEqGPw"
              },
              {
                "label": "BTVN BOOK3C3 - Nguyên hàm tích phân - bản cách dòng",
                "id": "1biscQrgoUapfKOaEZl2cVQhZe2BQreD5"
              },
              {
                "label": "BTVN BOOK3C3 - Nguyên hàm tích phân - bản thường",
                "id": "1_yy_FiwREOOuycoxZQ5nrUiexTEnncYH"
              },
              {
                "label": "handover - BOOK3C3 phần 1 - Nguyên hàm tích phân",
                "id": "1kGo7mm2fukeHOB6FYVgTv3QVUSAP8qU3"
              }
            ]
          },
          {
            "num": 24,
            "title": "BOOK3C3 phần 2 - Nguyên hàm tích phân - Từ C3.2b đến C3.2c",
            "topicTitle": "BOOK3C3 - Nguyên hàm tích phân",
            "videoId": "1t-LHh2442_jHIAunaLmSI-K17QE1Ads7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C3 - Nguyên hàm tích phân",
                "id": "1SlB71rzoKsS-1lmuBwMcs2OeToCEqGPw"
              },
              {
                "label": "BTVN BOOK3C3 - Nguyên hàm tích phân - bản cách dòng",
                "id": "1biscQrgoUapfKOaEZl2cVQhZe2BQreD5"
              },
              {
                "label": "BTVN BOOK3C3 - Nguyên hàm tích phân - bản thường",
                "id": "1_yy_FiwREOOuycoxZQ5nrUiexTEnncYH"
              },
              {
                "label": "handover - BOOK3C3 phần 1 - Nguyên hàm tích phân",
                "id": "1kGo7mm2fukeHOB6FYVgTv3QVUSAP8qU3"
              }
            ]
          },
          {
            "num": 25,
            "title": "BOOK3C3 phần 3 - nguyên hàm tích phân - từ c3.2d và c3.2e",
            "topicTitle": "BOOK3C3 - Nguyên hàm tích phân",
            "videoId": "16wYD3V7mhEfTtLNJL3qwk0-RHv8HQw5u",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C3 - Nguyên hàm tích phân",
                "id": "1SlB71rzoKsS-1lmuBwMcs2OeToCEqGPw"
              },
              {
                "label": "BTVN BOOK3C3 - Nguyên hàm tích phân - bản cách dòng",
                "id": "1biscQrgoUapfKOaEZl2cVQhZe2BQreD5"
              },
              {
                "label": "BTVN BOOK3C3 - Nguyên hàm tích phân - bản thường",
                "id": "1_yy_FiwREOOuycoxZQ5nrUiexTEnncYH"
              },
              {
                "label": "handover - BOOK3C3 phần 1 - Nguyên hàm tích phân",
                "id": "1kGo7mm2fukeHOB6FYVgTv3QVUSAP8qU3"
              }
            ]
          },
          {
            "num": 26,
            "title": "BOOK3C3 phần 4 - nguyên hàm tích phân - c3.2f",
            "topicTitle": "BOOK3C3 - Nguyên hàm tích phân",
            "videoId": "1fZ8m9UcMvxWbbh3-l7Z0SC7LViwi0nRk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C3 - Nguyên hàm tích phân",
                "id": "1SlB71rzoKsS-1lmuBwMcs2OeToCEqGPw"
              },
              {
                "label": "BTVN BOOK3C3 - Nguyên hàm tích phân - bản cách dòng",
                "id": "1biscQrgoUapfKOaEZl2cVQhZe2BQreD5"
              },
              {
                "label": "BTVN BOOK3C3 - Nguyên hàm tích phân - bản thường",
                "id": "1_yy_FiwREOOuycoxZQ5nrUiexTEnncYH"
              },
              {
                "label": "handover - BOOK3C3 phần 1 - Nguyên hàm tích phân",
                "id": "1kGo7mm2fukeHOB6FYVgTv3QVUSAP8qU3"
              }
            ]
          },
          {
            "num": 27,
            "title": "BOOK3C4 - Oxyz",
            "topicTitle": "BOOK3C4 - Oxyz",
            "videoId": "1GW4qeKLya3NOHmV5xpy82ZVPgs944DGh",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3C4 - Oxyz",
                "id": "1P0cDsAkRMDZk1HXxmbaNqQS3IWgXs_qJ"
              },
              {
                "label": "BTVN BOOK3C4 - Oxyz - bản cách dòng",
                "id": "1xN8kvnRGahpCv_GqB4xfIsoa9FZdNcGN"
              },
              {
                "label": "BTVN BOOK3C4 - Oxyz - bản thường",
                "id": "1PN2gx7ZJrYyi0ewDBfZGSkLRklqFx0fh"
              },
              {
                "label": "handover - BOOK3C4 phần 1 - Oxyz - Câu 1-7",
                "id": "1NkClUAWupoM0vEA_yvhPkWZhPKFcxRZb"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_3_3",
        "title": "Chương 1 - Một số kiến thức Toán 10",
        "lessons": [
          {
            "num": 28,
            "title": "Phần 1 - Câu 1-17 - Ôn tập tập hợp",
            "topicTitle": "BOOK3-A1 - Tập hợp",
            "videoId": "11SbWNOFmOkHAnKrdJV1W6YoDrzrehwBA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "A1 - Tập hợp - bài tập về nhà",
                "id": "1vwi1rz5p8WdNkHzigu6sXuSsEUn4n1p9"
              },
              {
                "label": "handover - A1 - phần BTVN",
                "id": "1rV-7TpZwgcK9RBFUku6AVLrqcUCUdWYm"
              },
              {
                "label": "handover - A1 phần trong sách - tập hợp",
                "id": "1_IRvmLRYUMpYFDnvRv0aGLGCKLlgtpS0"
              },
              {
                "label": "Tài liệu",
                "id": "1hp5WBjN6_vRx3jGhxXUIgi2wZMye8iWm"
              }
            ]
          },
          {
            "num": 29,
            "title": "Phần 1 - tập hợp phần trong sách - BOOK3-A1",
            "topicTitle": "BOOK3-A1 - Tập hợp",
            "videoId": "1sOhpMm0JHlxC7Ogv_PpDep7Opd3ZhTS8",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "A1 - Tập hợp - bài tập về nhà",
                "id": "1vwi1rz5p8WdNkHzigu6sXuSsEUn4n1p9"
              },
              {
                "label": "handover - A1 - phần BTVN",
                "id": "1rV-7TpZwgcK9RBFUku6AVLrqcUCUdWYm"
              },
              {
                "label": "handover - A1 phần trong sách - tập hợp",
                "id": "1_IRvmLRYUMpYFDnvRv0aGLGCKLlgtpS0"
              },
              {
                "label": "Tài liệu",
                "id": "1hp5WBjN6_vRx3jGhxXUIgi2wZMye8iWm"
              }
            ]
          },
          {
            "num": 30,
            "title": "Phần 2 - câu 18-24",
            "topicTitle": "BOOK3-A1 - Tập hợp",
            "videoId": "1IBS8SKPBO-tKXIaDxw13-PDCLuzoHwJS",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "A1 - Tập hợp - bài tập về nhà",
                "id": "1vwi1rz5p8WdNkHzigu6sXuSsEUn4n1p9"
              },
              {
                "label": "handover - A1 - phần BTVN",
                "id": "1rV-7TpZwgcK9RBFUku6AVLrqcUCUdWYm"
              },
              {
                "label": "handover - A1 phần trong sách - tập hợp",
                "id": "1_IRvmLRYUMpYFDnvRv0aGLGCKLlgtpS0"
              },
              {
                "label": "Tài liệu",
                "id": "1hp5WBjN6_vRx3jGhxXUIgi2wZMye8iWm"
              }
            ]
          },
          {
            "num": 31,
            "title": "BOOK3-A2 - BPT và hệ BPT bậc nhất hai ẩn",
            "topicTitle": "BOOK3-A2 - Bất phương trình và hệ bất phương trình bậc nhất hai ẩn",
            "videoId": "1Wsgq2_WozZAqEPdf1CkXZ8LOx_4qxlIz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BTVN -BOOK3-A2 - BPT và hệ BPT bậc nhất hai ẩn",
                "id": "1ud1qBhmohMtfTuQZtu0T4fzdWOV-Ufgi"
              },
              {
                "label": "handover - BOOK3-A2 - BPT và hệ BPT bậc nhất hai ẩn",
                "id": "1oqLDa-L-pWgc6hAw0invST_FCYJ2vbaY"
              },
              {
                "label": "handover - BTVN BOOK3-A2 - Phần 1 - câu 1-21",
                "id": "1D0OAOfgtY-QvBJ-4zBvSqfN_KcUq0ujh"
              },
              {
                "label": "Tài liệu",
                "id": "1ElSyKIQWqGpwoV2IEIV5uRqKs0woPr_n"
              }
            ]
          },
          {
            "num": 32,
            "title": "BOOK3-A2 Phần BTVN - P1 - Câu 1-16",
            "topicTitle": "BOOK3-A2 - Bất phương trình và hệ bất phương trình bậc nhất hai ẩn",
            "videoId": "15cprN0-QP_PWqfVAgLPkGbfB9n6uCzvW",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BTVN -BOOK3-A2 - BPT và hệ BPT bậc nhất hai ẩn",
                "id": "1ud1qBhmohMtfTuQZtu0T4fzdWOV-Ufgi"
              },
              {
                "label": "handover - BOOK3-A2 - BPT và hệ BPT bậc nhất hai ẩn",
                "id": "1oqLDa-L-pWgc6hAw0invST_FCYJ2vbaY"
              },
              {
                "label": "handover - BTVN BOOK3-A2 - Phần 1 - câu 1-21",
                "id": "1D0OAOfgtY-QvBJ-4zBvSqfN_KcUq0ujh"
              },
              {
                "label": "Tài liệu",
                "id": "1ElSyKIQWqGpwoV2IEIV5uRqKs0woPr_n"
              }
            ]
          },
          {
            "num": 33,
            "title": "BOOK3-A2 Phần BTVN - P2 - Câu 17-21",
            "topicTitle": "BOOK3-A2 - Bất phương trình và hệ bất phương trình bậc nhất hai ẩn",
            "videoId": "17hSAJa9hfi-pJT8tzngZRHWSQFzkm86a",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BTVN -BOOK3-A2 - BPT và hệ BPT bậc nhất hai ẩn",
                "id": "1ud1qBhmohMtfTuQZtu0T4fzdWOV-Ufgi"
              },
              {
                "label": "handover - BOOK3-A2 - BPT và hệ BPT bậc nhất hai ẩn",
                "id": "1oqLDa-L-pWgc6hAw0invST_FCYJ2vbaY"
              },
              {
                "label": "handover - BTVN BOOK3-A2 - Phần 1 - câu 1-21",
                "id": "1D0OAOfgtY-QvBJ-4zBvSqfN_KcUq0ujh"
              },
              {
                "label": "Tài liệu",
                "id": "1ElSyKIQWqGpwoV2IEIV5uRqKs0woPr_n"
              }
            ]
          },
          {
            "num": 34,
            "title": "BOOK3-A3 - Phần 1 - Hệ thức lượng trong tam giác và vecto",
            "topicTitle": "BOOK3-A3 - Hệ thức lượng trọng tam giác và vecto trong mặt phẳng",
            "videoId": "1lp-OBYgnTvwZ35oBzyIlT14QrO4056YS",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A3 phần 2 - BTVN bản cách dòng",
                "id": "1PRc4E-Ct4xOXjS0vD5rE7zB4w-SFeDWs"
              },
              {
                "label": "BOOK3A3 phần 2 - BTVN bản thường",
                "id": "1RXokC_rTTuo_qrpn5UBUBQZHsUb_3KOg"
              },
              {
                "label": "handover - BOOK3A3 - hệ thức lượng và vecto trong mặt phẳng",
                "id": "18etvq6quXlAJPtQJjodMCYfjJPITnIcq"
              },
              {
                "label": "handover - BOOK3A3 - Phần 1",
                "id": "16F6b603UK7kjEzTFD7GEJ_8-MbP7PDaK"
              },
              {
                "label": "Tài liệu",
                "id": "1hgsr-6HY8Ynqax0X9Vsec-W887uL_yTh"
              }
            ]
          },
          {
            "num": 35,
            "title": "BOOK3A3 phần 1.2 - phần trong sách",
            "topicTitle": "BOOK3-A3 - Hệ thức lượng trọng tam giác và vecto trong mặt phẳng",
            "videoId": "1zb9dQ7NndtixeZiOheWE-chVfz2njCZW",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A3 phần 2 - BTVN bản cách dòng",
                "id": "1PRc4E-Ct4xOXjS0vD5rE7zB4w-SFeDWs"
              },
              {
                "label": "BOOK3A3 phần 2 - BTVN bản thường",
                "id": "1RXokC_rTTuo_qrpn5UBUBQZHsUb_3KOg"
              },
              {
                "label": "handover - BOOK3A3 - hệ thức lượng và vecto trong mặt phẳng",
                "id": "18etvq6quXlAJPtQJjodMCYfjJPITnIcq"
              },
              {
                "label": "handover - BOOK3A3 - Phần 1",
                "id": "16F6b603UK7kjEzTFD7GEJ_8-MbP7PDaK"
              },
              {
                "label": "Tài liệu",
                "id": "1hgsr-6HY8Ynqax0X9Vsec-W887uL_yTh"
              }
            ]
          },
          {
            "num": 36,
            "title": "BOOK3A3 phần 2.1 BTVN - câu 1-8",
            "topicTitle": "BOOK3-A3 - Hệ thức lượng trọng tam giác và vecto trong mặt phẳng",
            "videoId": "1zu6KtyQ7D0WkkwH4Rn6l7r7nnCvidcpe",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A3 phần 2 - BTVN bản cách dòng",
                "id": "1PRc4E-Ct4xOXjS0vD5rE7zB4w-SFeDWs"
              },
              {
                "label": "BOOK3A3 phần 2 - BTVN bản thường",
                "id": "1RXokC_rTTuo_qrpn5UBUBQZHsUb_3KOg"
              },
              {
                "label": "handover - BOOK3A3 - hệ thức lượng và vecto trong mặt phẳng",
                "id": "18etvq6quXlAJPtQJjodMCYfjJPITnIcq"
              },
              {
                "label": "handover - BOOK3A3 - Phần 1",
                "id": "16F6b603UK7kjEzTFD7GEJ_8-MbP7PDaK"
              },
              {
                "label": "Tài liệu",
                "id": "1hgsr-6HY8Ynqax0X9Vsec-W887uL_yTh"
              }
            ]
          },
          {
            "num": 37,
            "title": "BOOK3A3 phần 2.2 BTVN - câu 9-32",
            "topicTitle": "BOOK3-A3 - Hệ thức lượng trọng tam giác và vecto trong mặt phẳng",
            "videoId": "1VG8zO85c3Z9zQ2q_ivfzN_i-sbg4WvQo",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A3 phần 2 - BTVN bản cách dòng",
                "id": "1PRc4E-Ct4xOXjS0vD5rE7zB4w-SFeDWs"
              },
              {
                "label": "BOOK3A3 phần 2 - BTVN bản thường",
                "id": "1RXokC_rTTuo_qrpn5UBUBQZHsUb_3KOg"
              },
              {
                "label": "handover - BOOK3A3 - hệ thức lượng và vecto trong mặt phẳng",
                "id": "18etvq6quXlAJPtQJjodMCYfjJPITnIcq"
              },
              {
                "label": "handover - BOOK3A3 - Phần 1",
                "id": "16F6b603UK7kjEzTFD7GEJ_8-MbP7PDaK"
              },
              {
                "label": "Tài liệu",
                "id": "1hgsr-6HY8Ynqax0X9Vsec-W887uL_yTh"
              }
            ]
          },
          {
            "num": 38,
            "title": "BOOK3A4 phần 1 - câu 1-14",
            "topicTitle": "BOOK3A4 - Hàm số và đồ thị",
            "videoId": "1rWCTUl_N8HwRUoDpFIf5jtcYRofcrEvQ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A4 - Hàm số và đồ thị - Phần trong sách",
                "id": "1lalc8I25YCqmOaj0PYdyXPFWy43abCVg"
              },
              {
                "label": "BOOK3A4 phần 2 - BTVN bản cách dòng",
                "id": "1l1oAbmkgqcYJQKQygZ8EnHRdo5Lc-W_H"
              },
              {
                "label": "BOOK3A4 phần 2 - BTVN bản thường",
                "id": "10vR-GkHV9gIhfsGRkRvCGID330RoOqhb"
              },
              {
                "label": "handover - BOOK3A4 phần 1",
                "id": "1x_BoC1AnRnc5qbp1zNp9rF9_FAeoXVtS"
              }
            ]
          },
          {
            "num": 39,
            "title": "BOOK3A4 phần 1 - câu 15-20",
            "topicTitle": "BOOK3A4 - Hàm số và đồ thị",
            "videoId": "1CPOAzXTUtooqTIdp-OMdh24pB4U70ldt",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A4 - Hàm số và đồ thị - Phần trong sách",
                "id": "1lalc8I25YCqmOaj0PYdyXPFWy43abCVg"
              },
              {
                "label": "BOOK3A4 phần 2 - BTVN bản cách dòng",
                "id": "1l1oAbmkgqcYJQKQygZ8EnHRdo5Lc-W_H"
              },
              {
                "label": "BOOK3A4 phần 2 - BTVN bản thường",
                "id": "10vR-GkHV9gIhfsGRkRvCGID330RoOqhb"
              },
              {
                "label": "handover - BOOK3A4 phần 1",
                "id": "1x_BoC1AnRnc5qbp1zNp9rF9_FAeoXVtS"
              }
            ]
          },
          {
            "num": 40,
            "title": "BOOK3A4 phần 2.1 - BTVN câu 1-13",
            "topicTitle": "BOOK3A4 - Hàm số và đồ thị",
            "videoId": "165b6V1GUlSVok-dT-bkum1DszlTbQhFT",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A4 - Hàm số và đồ thị - Phần trong sách",
                "id": "1lalc8I25YCqmOaj0PYdyXPFWy43abCVg"
              },
              {
                "label": "BOOK3A4 phần 2 - BTVN bản cách dòng",
                "id": "1l1oAbmkgqcYJQKQygZ8EnHRdo5Lc-W_H"
              },
              {
                "label": "BOOK3A4 phần 2 - BTVN bản thường",
                "id": "10vR-GkHV9gIhfsGRkRvCGID330RoOqhb"
              },
              {
                "label": "handover - BOOK3A4 phần 1",
                "id": "1x_BoC1AnRnc5qbp1zNp9rF9_FAeoXVtS"
              }
            ]
          },
          {
            "num": 41,
            "title": "BOOK3A5 phần 1 trong sách - Phương pháp tọa độ trong mặt phẳng",
            "topicTitle": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng",
            "videoId": "1HLPgxiLpnrt5cYk7HZCVDm7BxK1YEoaf",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng - phần trong sách",
                "id": "1eC-QjTkC4vhQZ7A36Cum2uiqHdPOMu3E"
              },
              {
                "label": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng",
                "id": "18wuzk74V3SXg5iNeMZ9wCY8CClQyiTov"
              },
              {
                "label": "BOOK3A5 phần 2 - Bản cách dòng",
                "id": "1xEx7E3v0OGTkeHjimM1c0vpD4XebdZcO"
              },
              {
                "label": "BOOK3A5 phần 2 - Bản thường",
                "id": "1LsSpR5ZjI3rZTMYLGL-ZNLYHXg6g4ui3"
              },
              {
                "label": "handover - BOOK3A5 - Phương pháp tọa độ trong mặt phẳng (btvn)",
                "id": "1W5-6e_VqU0TO5BF0VossgYqbCjCEjiy7"
              },
              {
                "label": "handover - BOOK3A5 phần trong sách - Phương pháp tọa độ trong mặt phẳng",
                "id": "1qwixxq6yFfY1olfa-hpRazdu9HhYNsWA"
              }
            ]
          },
          {
            "num": 42,
            "title": "BOOK3A5 phần 2 trong sách - Phương pháp tọa độ trong mặt phẳng",
            "topicTitle": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng",
            "videoId": "1NvIMt3PUxqlcXOy6191yHrBBrWRo9Pa5",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng - phần trong sách",
                "id": "1eC-QjTkC4vhQZ7A36Cum2uiqHdPOMu3E"
              },
              {
                "label": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng",
                "id": "18wuzk74V3SXg5iNeMZ9wCY8CClQyiTov"
              },
              {
                "label": "BOOK3A5 phần 2 - Bản cách dòng",
                "id": "1xEx7E3v0OGTkeHjimM1c0vpD4XebdZcO"
              },
              {
                "label": "BOOK3A5 phần 2 - Bản thường",
                "id": "1LsSpR5ZjI3rZTMYLGL-ZNLYHXg6g4ui3"
              },
              {
                "label": "handover - BOOK3A5 - Phương pháp tọa độ trong mặt phẳng (btvn)",
                "id": "1W5-6e_VqU0TO5BF0VossgYqbCjCEjiy7"
              },
              {
                "label": "handover - BOOK3A5 phần trong sách - Phương pháp tọa độ trong mặt phẳng",
                "id": "1qwixxq6yFfY1olfa-hpRazdu9HhYNsWA"
              }
            ]
          },
          {
            "num": 43,
            "title": "BOOK3A5 phần 3 trong sách - Phương pháp tọa độ trong mặt phẳng",
            "topicTitle": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng",
            "videoId": "1BSquid14ttibwR12C_8-LnbvuYHMT2je",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng - phần trong sách",
                "id": "1eC-QjTkC4vhQZ7A36Cum2uiqHdPOMu3E"
              },
              {
                "label": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng",
                "id": "18wuzk74V3SXg5iNeMZ9wCY8CClQyiTov"
              },
              {
                "label": "BOOK3A5 phần 2 - Bản cách dòng",
                "id": "1xEx7E3v0OGTkeHjimM1c0vpD4XebdZcO"
              },
              {
                "label": "BOOK3A5 phần 2 - Bản thường",
                "id": "1LsSpR5ZjI3rZTMYLGL-ZNLYHXg6g4ui3"
              },
              {
                "label": "handover - BOOK3A5 - Phương pháp tọa độ trong mặt phẳng (btvn)",
                "id": "1W5-6e_VqU0TO5BF0VossgYqbCjCEjiy7"
              },
              {
                "label": "handover - BOOK3A5 phần trong sách - Phương pháp tọa độ trong mặt phẳng",
                "id": "1qwixxq6yFfY1olfa-hpRazdu9HhYNsWA"
              }
            ]
          },
          {
            "num": 44,
            "title": "BOOK3A5 phần 4 trong sách - Phương pháp tọa độ trong mặt phẳng",
            "topicTitle": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng",
            "videoId": "1J7gNmUr3NP444IHSa8cRGJeyzm4vXRqT",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng - phần trong sách",
                "id": "1eC-QjTkC4vhQZ7A36Cum2uiqHdPOMu3E"
              },
              {
                "label": "BOOK3A5 - Phương pháp tọa độ trong mặt phẳng",
                "id": "18wuzk74V3SXg5iNeMZ9wCY8CClQyiTov"
              },
              {
                "label": "BOOK3A5 phần 2 - Bản cách dòng",
                "id": "1xEx7E3v0OGTkeHjimM1c0vpD4XebdZcO"
              },
              {
                "label": "BOOK3A5 phần 2 - Bản thường",
                "id": "1LsSpR5ZjI3rZTMYLGL-ZNLYHXg6g4ui3"
              },
              {
                "label": "handover - BOOK3A5 - Phương pháp tọa độ trong mặt phẳng (btvn)",
                "id": "1W5-6e_VqU0TO5BF0VossgYqbCjCEjiy7"
              },
              {
                "label": "handover - BOOK3A5 phần trong sách - Phương pháp tọa độ trong mặt phẳng",
                "id": "1qwixxq6yFfY1olfa-hpRazdu9HhYNsWA"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_3_4",
        "title": "Chương 3 - Một số kiến thức Toán 12",
        "lessons": [
          {
            "num": 45,
            "title": "Book3-C2.1 - Chữa BTVN phần 1 - Câu 1-19",
            "topicTitle": "C2.1 - Vectơ trong không gian",
            "videoId": "14f6Ltp5k9XJMUl0bS5sI4hsCpFcVR0YJ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "C2.1 - Vecto trong không gian - BTVN",
                "id": "1UEq-bY32F0AVfOb54080yoGN3S_ngQJJ"
              },
              {
                "label": "handover - BOOK3-C2.1 - BTVN Vectơ trong không gian",
                "id": "1VR-Db1zc8T3hOgmfhcX97H1EPgNwegEW"
              },
              {
                "label": "handover - BOOK3-C2.1 - Vecto trong không gian - phần trong sách",
                "id": "1wtJz_szkXUQqP0A42lxI-CE_oHecOydZ"
              },
              {
                "label": "PDF BOOK3-C2 - Tọa độ vecto - Tài liệu trong sách",
                "id": "1Gk2uVtrrHcw8ub3rra0huEKaArH9ZrvD"
              }
            ]
          },
          {
            "num": 46,
            "title": "BOOK3-C2.1 - chữa btvn phần 2 - câu 20-25",
            "topicTitle": "C2.1 - Vectơ trong không gian",
            "videoId": "13s8OBlQIvem3auVs8iyrszrR1UoJVwWT",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "C2.1 - Vecto trong không gian - BTVN",
                "id": "1UEq-bY32F0AVfOb54080yoGN3S_ngQJJ"
              },
              {
                "label": "handover - BOOK3-C2.1 - BTVN Vectơ trong không gian",
                "id": "1VR-Db1zc8T3hOgmfhcX97H1EPgNwegEW"
              },
              {
                "label": "handover - BOOK3-C2.1 - Vecto trong không gian - phần trong sách",
                "id": "1wtJz_szkXUQqP0A42lxI-CE_oHecOydZ"
              },
              {
                "label": "PDF BOOK3-C2 - Tọa độ vecto - Tài liệu trong sách",
                "id": "1Gk2uVtrrHcw8ub3rra0huEKaArH9ZrvD"
              }
            ]
          },
          {
            "num": 47,
            "title": "BOOK3-C2.1 - Vecto trong không gian - Phần trong sách",
            "topicTitle": "C2.1 - Vectơ trong không gian",
            "videoId": "14QUAcNtlRH0_gw9w_QuF8i0dAt3jI8Qy",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "C2.1 - Vecto trong không gian - BTVN",
                "id": "1UEq-bY32F0AVfOb54080yoGN3S_ngQJJ"
              },
              {
                "label": "handover - BOOK3-C2.1 - BTVN Vectơ trong không gian",
                "id": "1VR-Db1zc8T3hOgmfhcX97H1EPgNwegEW"
              },
              {
                "label": "handover - BOOK3-C2.1 - Vecto trong không gian - phần trong sách",
                "id": "1wtJz_szkXUQqP0A42lxI-CE_oHecOydZ"
              },
              {
                "label": "PDF BOOK3-C2 - Tọa độ vecto - Tài liệu trong sách",
                "id": "1Gk2uVtrrHcw8ub3rra0huEKaArH9ZrvD"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_3_5",
        "title": "MỘT SỐ CHUYÊN ĐỀ BỔ TRỢ",
        "lessons": [
          {
            "num": 48,
            "title": "BỔ TRỢ 1 - LẤY GỐC GIỚI HẠN, HÀM SỐ LIÊN TỤC",
            "topicTitle": "BỔ TRỢ 1 - LẤY GỐC GIỚI HẠN, HÀM SỐ LIÊN TỤC",
            "videoId": "1lSkJ3FVA3pds1uBdNs24eNQ8u5Ees1IT",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BỔ TRỢ 1 - Lấy gốc giới hạn, hàm số liên tục",
                "id": "1WRQkYyOyEj0QATQYpM8ayeBP_TWhirGw"
              },
              {
                "label": "handover - BỔ TRỢ 1 - Lấy gốc giới hạn, hàm số liên tục",
                "id": "1BzjZwEo2G4-9VVw2KnDRz7KsIXl76hPE"
              }
            ]
          },
          {
            "num": 49,
            "title": "BỔ TRỢ 2 phần 1 lý thuyết - lấy gốc đạo hàm",
            "topicTitle": "BỔ TRỢ 2 - Lấy gốc đạo hàm",
            "videoId": "1NKquqSAiBpW90lfEYTbUTShcc5d4Gh_W",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BỔ TRỢ 2 - Lấy gốc đạo hàm",
                "id": "1weMbi-P6BUHJLXm8gxuauk9cV1MZUd_T"
              },
              {
                "label": "handover - BỔ TRỢ 2 - Lấy gốc đạo hàm",
                "id": "1xXaan1P3mFfAZxnCYqRWeQs7S-a9SwmS"
              }
            ]
          },
          {
            "num": 50,
            "title": "BỔ TRỢ 2 phần 2 bài tập - lấy gốc đạo hàm",
            "topicTitle": "BỔ TRỢ 2 - Lấy gốc đạo hàm",
            "videoId": "1LdF0gZr-dRC60pJRro8ia1RFL94O64vm",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BỔ TRỢ 2 - Lấy gốc đạo hàm",
                "id": "1weMbi-P6BUHJLXm8gxuauk9cV1MZUd_T"
              },
              {
                "label": "handover - BỔ TRỢ 2 - Lấy gốc đạo hàm",
                "id": "1xXaan1P3mFfAZxnCYqRWeQs7S-a9SwmS"
              }
            ]
          },
          {
            "num": 51,
            "title": "BỔ TRỢ 3 - Kiến thức nền tảng hàm số 12 buổi 1 (T2X1)",
            "topicTitle": "BỔ TRỢ 3 - Kiến thức nền tảng hàm số 12 buổi 1 (T2X1)",
            "videoId": "12Va04k14ngFqacTAz629MzTLja7I68VX",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BỔ TRỢ 3 - Bổ trợ kiến thức nền tảng hàm số 12",
                "id": "1621dt55s7fPCrWAx_uBiP7upCmtV_JYt"
              },
              {
                "label": "handover - Bổ trợ 3 - Bổ trợ kiến thức nền tảng hàm số 12",
                "id": "18VAalngVuxKsNhS5LkdY7toitjCz4mhV"
              }
            ]
          },
          {
            "num": 52,
            "title": "BỔ TRỢ 4 phần 1 - 20 bài toán thực tế hàm số - câu 1-10",
            "topicTitle": "BỔ TRỢ 4 - 20 bài toán thực tế hàm số",
            "videoId": "1PQkqnQp8uUtSW8oBlIfqIZEoYmF-va6M",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BỔ TRỢ 4 - 20 bài toán thực tế hàm số",
                "id": "1pawE71Y15jBl3vyeVvcOEKMrua7yT7dN"
              },
              {
                "label": "handover - BỔ TRỢ 4 - 20 bài toán thực tế hàm số",
                "id": "1ABU6lxEO2oN5F62CMAeVZkCDIje-eg36"
              }
            ]
          },
          {
            "num": 53,
            "title": "BỔ TRỢ 4 phần 2 - 20 bài toán thực tế hàm số - câu 11-20",
            "topicTitle": "BỔ TRỢ 4 - 20 bài toán thực tế hàm số",
            "videoId": "1MwvgoFNNzEWc6BHlMDWMN6wX4e203xbH",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BỔ TRỢ 4 - 20 bài toán thực tế hàm số",
                "id": "1pawE71Y15jBl3vyeVvcOEKMrua7yT7dN"
              },
              {
                "label": "handover - BỔ TRỢ 4 - 20 bài toán thực tế hàm số",
                "id": "1ABU6lxEO2oN5F62CMAeVZkCDIje-eg36"
              }
            ]
          },
          {
            "num": 54,
            "title": "BỔ TRỢ 5 - Tổng ôn 86 bài toán hàm số",
            "topicTitle": "BỔ TRỢ 5 - Tổng ôn 86 bài toán hàm số",
            "videoId": "1zjP9unTV3uht9bc82XTRDdcX3tlFp0Ar",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BỔ TRỢ 5 - Tổng ôn 86 bài toán hàm số",
                "id": "1O5b24FvjyRuon8mEbzO856kg-uChOP7E"
              },
              {
                "label": "handover - BỔ TRỢ 5 - Tổng ôn 86 bài toán hàm số",
                "id": "1PAwdzqOefsZO1EjKU5O1QgFXgqSaB0iY"
              }
            ]
          },
          {
            "num": 55,
            "title": "BỔ TRỢ 6 - Luyện tập 30 bài toán tọa độ vectơ",
            "topicTitle": "BỔ TRỢ 6 - Luyện tập 30 bài toán tọa độ vectơ",
            "videoId": "1yspd_5GdG7gAbR1fNRFaaYT7CZUoOuxe",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BỔ TRỢ 6 - 30 bài toán về tọa độ vectơ",
                "id": "1OeCRW8IYP9STEU_cxVbGccl98Kl6hg7i"
              },
              {
                "label": "handover - BỔ TRỢ 6 - 30 bài toán về tọa độ vectơ",
                "id": "1ANuawZ_n4PlXCgTtda3Za-d0DgG-WknX"
              }
            ]
          },
          {
            "num": 56,
            "title": "BỔ TRỢ 7 - 10 bài toán thực tế cắt ghép hình",
            "topicTitle": "BỔ TRỢ 7 - 10 bài toán thực tế cắt ghép hình",
            "videoId": "1NswO-ArJ7FqxIKTBFeoS3704y2phjz-N",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BỔ TRỢ 7 - 10 bài toán thực tế cắt ghép hình",
                "id": "1MF_co0ePXUDwpD7y8FLuJLXnt298JQv3"
              },
              {
                "label": "handover - BỔ TRỢ 7 - 10 bài toán thực tế cắt ghép hình",
                "id": "1yangRG-tpHynWlrL5LlgWOu55qv9sb09"
              }
            ]
          },
          {
            "num": 57,
            "title": "BỔ TRỢ 8 - 10 bài toán phương trình mặt cầu có yếu tố vận tốc, quãng đường",
            "topicTitle": "BỔ TRỢ 8 - 10 bài toán phương trình mặt cầu có yếu tố vận tốc, quãng đường",
            "videoId": "1MG6BLnE3Qm-6kjMKdnTg5eE9ydKZsmlu",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BỔ TRỢ 8 - Phương trình mặt cầu có yếu tố vận tốc - Bản cách dòng",
                "id": "1ZC0HnsXsDce3dAA8_vqLbF8Pc3YMdjeO"
              },
              {
                "label": "BỔ TRỢ 8 - Phương trình mặt cầu có yếu tố vận tốc - Bản thường",
                "id": "1ZX52Uvd__ibuCH6aXKO0JnnQJSNzN-Zi"
              },
              {
                "label": "handover - BỔ TRỢ 8 - Phương trình mặt cầu bài toán vận tốc quãng đường",
                "id": "1ryA3ZIKeCq8UJgoLm1meozduotewppNq"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "c4",
    "groupTitle": "BOOK1 - Hành trình chinh phục Toán 12 tập 1",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--khoa-sach-hanh-trinh-chinh-phuc-toan-12--book1-hanh-trinh-chinh-phuc-toan-12-tap-1",
    "chapters": [
      {
        "id": "ch_toan_dvd_4_1",
        "title": "Chương 1 - Hàm số",
        "lessons": [
          {
            "num": 1,
            "title": "Bài giảng BOOK1-A1 - phần 1 lý thuyết",
            "topicTitle": "BOOK1-A1 - Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1ldYYfPCCtACn_Ifp9qWLrR-LN_nqWeLJ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài 1 - Nền tảng về tính đơn điệu và cực trị của hàm số",
                "id": "105iI8xgA6eREmj3clmSxKB6HQWgmYikN"
              },
              {
                "label": "handover - BOOK1-A1 - Nền tảng về tính đơn điệu và cực trị của hàm số",
                "id": "1bDzEsKeI_VX20S5wzl7tNXOW68ChLBYD"
              }
            ]
          },
          {
            "num": 2,
            "title": "Bài giảng BOOK1-A1 - phần 2 bài tập",
            "topicTitle": "BOOK1-A1 - Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1KW5mMaUCCD6D137bdc8b3Y4QM5dom6Jn",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài 1 - Nền tảng về tính đơn điệu và cực trị của hàm số",
                "id": "105iI8xgA6eREmj3clmSxKB6HQWgmYikN"
              },
              {
                "label": "handover - BOOK1-A1 - Nền tảng về tính đơn điệu và cực trị của hàm số",
                "id": "1bDzEsKeI_VX20S5wzl7tNXOW68ChLBYD"
              }
            ]
          },
          {
            "num": 3,
            "title": "BOOK1-A2 Phần 1 - Câu 1-42",
            "topicTitle": "BOOK1-A2 - Bài tập bổ trợ nền tảng đơn điệu và cực trị hàm số",
            "videoId": "1wVj0X9P8Op-qvL4_y6iVlJcCpfyWbxvk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-A2. Bài tập bổ trợ nền tảng đơn điệu cực trị",
                "id": "1Ir4UmlAHzrlsHQFS17tfkSwKRflcw_7w"
              },
              {
                "label": "handover - BOOK1-A2 - Bài tập bổ trợ nền tảng về tính đơn điệu và cực trị của hàm số",
                "id": "1Nce95ugzvGGpbAb2cRugbAEx5EswJltm"
              }
            ]
          },
          {
            "num": 4,
            "title": "BOOK1-A2 Phần 2 - Câu 43-59",
            "topicTitle": "BOOK1-A2 - Bài tập bổ trợ nền tảng đơn điệu và cực trị hàm số",
            "videoId": "1y3AW3b9nPE3lY6Gt8WMEEDdrcv604bGl",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-A2. Bài tập bổ trợ nền tảng đơn điệu cực trị",
                "id": "1Ir4UmlAHzrlsHQFS17tfkSwKRflcw_7w"
              },
              {
                "label": "handover - BOOK1-A2 - Bài tập bổ trợ nền tảng về tính đơn điệu và cực trị của hàm số",
                "id": "1Nce95ugzvGGpbAb2cRugbAEx5EswJltm"
              }
            ]
          },
          {
            "num": 5,
            "title": "BOOK1-A3 - P1 - Lý thuyết",
            "topicTitle": "BOOK1-A3 - Nền tảng về min max của hàm số",
            "videoId": "1PavEJtvXQgk0BcqquKLycCbY1JB8i1II",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-A3. Nền tảng về min max hàm số",
                "id": "1CPTYCEw28OEIGTNyzasD81MQPrvJT6mW"
              },
              {
                "label": "handover - BOOK1A3 - Nền tảng min max hàm số",
                "id": "1wBtVz0H5JfmxSpdz9e0E0UNzCCg-cDjy"
              }
            ]
          },
          {
            "num": 6,
            "title": "BOOK1-A3 - P2 - Bài tập",
            "topicTitle": "BOOK1-A3 - Nền tảng về min max của hàm số",
            "videoId": "1ZavYNaGZ7b-gDP3UTf9iDw1hlRjX9Q2j",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-A3. Nền tảng về min max hàm số",
                "id": "1CPTYCEw28OEIGTNyzasD81MQPrvJT6mW"
              },
              {
                "label": "handover - BOOK1A3 - Nền tảng min max hàm số",
                "id": "1wBtVz0H5JfmxSpdz9e0E0UNzCCg-cDjy"
              }
            ]
          },
          {
            "num": 7,
            "title": "BOOK1A4 - phần 1 - Bài tập rèn luyện min max",
            "topicTitle": "BOOK1-A4 - Bài tập bổ trợ nền tảng min max hàm số",
            "videoId": "1y2fCFTdj5qHVdBr1HwgMeWPAfyJQzxoE",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-A4. Bài tập bổ trợ nền tảng min max",
                "id": "1yxjGHAPIIU-hbQDL1obYnMV613xF2iDI"
              },
              {
                "label": "handover - BOOK1A4 - Bài tập bổ trợ nền tảng về min max",
                "id": "1VI6VdOBERYBSVstx9YGo7zsh2IoLy98c"
              }
            ]
          },
          {
            "num": 8,
            "title": "BOOK1A4 - phần 2 - Bài tập rèn luyện min max",
            "topicTitle": "BOOK1-A4 - Bài tập bổ trợ nền tảng min max hàm số",
            "videoId": "1XBFGJ73XkELOUlE5xN0xHTchm-Qkiw4e",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-A4. Bài tập bổ trợ nền tảng min max",
                "id": "1yxjGHAPIIU-hbQDL1obYnMV613xF2iDI"
              },
              {
                "label": "handover - BOOK1A4 - Bài tập bổ trợ nền tảng về min max",
                "id": "1VI6VdOBERYBSVstx9YGo7zsh2IoLy98c"
              }
            ]
          },
          {
            "num": 9,
            "title": "BOOK1A5 - Phần 1 - Lý thuyết",
            "topicTitle": "BOOK1-A5 - Tiệm cận của đồ thị hàm số",
            "videoId": "1qkNdggCCPDU8TNbcDlHbMiLhoII4EUiQ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-A5. Tiệm cận của đồ thị hàm số",
                "id": "162goqgro4IstE4imG6HL1eYyFdok6LIG"
              },
              {
                "label": "handover - BOOK1A5 - Nền tảng về tiệm cận của đồ thị hàm số",
                "id": "1jGSoGSJ8zcR3i8kFz8pLmz-Wjm5Bpz1y"
              }
            ]
          },
          {
            "num": 10,
            "title": "BOOK1A5 - Phần 2 - Câu 1-21",
            "topicTitle": "BOOK1-A5 - Tiệm cận của đồ thị hàm số",
            "videoId": "1Tx9E_juvMrVS6pH7kPd_iSyngCEkFH2Q",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-A5. Tiệm cận của đồ thị hàm số",
                "id": "162goqgro4IstE4imG6HL1eYyFdok6LIG"
              },
              {
                "label": "handover - BOOK1A5 - Nền tảng về tiệm cận của đồ thị hàm số",
                "id": "1jGSoGSJ8zcR3i8kFz8pLmz-Wjm5Bpz1y"
              }
            ]
          },
          {
            "num": 11,
            "title": "BOOK1A5 - Phần 3 - Câu 22-38",
            "topicTitle": "BOOK1-A5 - Tiệm cận của đồ thị hàm số",
            "videoId": "1hF-0_EaSuV7AHUc1SGi5Wt335VCFCM-o",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-A5. Tiệm cận của đồ thị hàm số",
                "id": "162goqgro4IstE4imG6HL1eYyFdok6LIG"
              },
              {
                "label": "handover - BOOK1A5 - Nền tảng về tiệm cận của đồ thị hàm số",
                "id": "1jGSoGSJ8zcR3i8kFz8pLmz-Wjm5Bpz1y"
              }
            ]
          },
          {
            "num": 12,
            "title": "BOOK1A6 - Phần 1 - lý thuyết",
            "topicTitle": "BOOK1-A6 - Đồ thị hàm bậc ba",
            "videoId": "1DnZ87cDMr33-Uo2yctwcnmvsxrp8pAEL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1.A6 - Đồ thị hàm bậc ba",
                "id": "1vMihxHIDH_SHJCtnD7R6Xo92VdqQNXK_"
              },
              {
                "label": "handover - BOOK1A6 - Đồ thị hàm số bậc ba",
                "id": "1uqONbgxiH1dt5jA3XSfcesghqoqmV2Xa"
              }
            ]
          },
          {
            "num": 13,
            "title": "BOOK1A6 - Phần 2 - Bài tập",
            "topicTitle": "BOOK1-A6 - Đồ thị hàm bậc ba",
            "videoId": "16BBvhndwDoMc6JyKgJy5Vspjf4CI1dgk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1.A6 - Đồ thị hàm bậc ba",
                "id": "1vMihxHIDH_SHJCtnD7R6Xo92VdqQNXK_"
              },
              {
                "label": "handover - BOOK1A6 - Đồ thị hàm số bậc ba",
                "id": "1uqONbgxiH1dt5jA3XSfcesghqoqmV2Xa"
              }
            ]
          },
          {
            "num": 14,
            "title": "BOOK1-A7 - Bài tập bổ trợ đồ thị hàm bậc ba",
            "topicTitle": "BOOK1-A7 - Bài tập bổ trợ đồ thị hàm bậc ba",
            "videoId": "1n4pYjFKdm1ZW59lkEWzp_4EIJD1xBnF3",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1.A7 - Bài tập bổ trợ đồ thị hàm bậc ba",
                "id": "1AliwSiw9MVjo_i6IkWM0NgFXdJmINTTH"
              },
              {
                "label": "handover - BOOK1A7 - BTBR đồ thị hàm bậc ba",
                "id": "1c4lttBQdi1UAh-OdHio015m4L7QpKp_n"
              }
            ]
          },
          {
            "num": 15,
            "title": "BOOK1A8 - P1 lý thuyết - Đồ thị hàm số B1 trên B1",
            "topicTitle": "BOOK1-A8 - Đồ thị hàm số bậc nhất trên bậc nhất",
            "videoId": "1VtkYExX8jyoxNzLsD9GEb4Dnf8M5dBUt",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1.A8 - Đồ thị hàm số bậc nhất trên bậc nhất",
                "id": "178WFRWrK4PkoBZMhF4UwWFOvk_DLjBPB"
              },
              {
                "label": "handover - BOOK1A8 - Đồ thị hàm số bậc nhất trên bậc nhất",
                "id": "1ga2XE0FN8KTlpbN-yjZ6fI3uO9ZG-0GA"
              }
            ]
          },
          {
            "num": 16,
            "title": "BOOK1A8 - P2 bài tập - Đồ thị hàm số B1 trên B1",
            "topicTitle": "BOOK1-A8 - Đồ thị hàm số bậc nhất trên bậc nhất",
            "videoId": "1uZ8BJaKNErkZPSVHXsbsCxJnP-7W2eJi",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1.A8 - Đồ thị hàm số bậc nhất trên bậc nhất",
                "id": "178WFRWrK4PkoBZMhF4UwWFOvk_DLjBPB"
              },
              {
                "label": "handover - BOOK1A8 - Đồ thị hàm số bậc nhất trên bậc nhất",
                "id": "1ga2XE0FN8KTlpbN-yjZ6fI3uO9ZG-0GA"
              }
            ]
          },
          {
            "num": 17,
            "title": "BOOK1A9 - Phần 1 - Câu 1-23",
            "topicTitle": "BOOK1-A9 - Bài tập bổ trợ đồ thị hàm số b1 trên b1",
            "videoId": "1GVFHBrVKnPGZ6MKukmB5gOBUdfjlUat2",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A9 - BTRL đồ thị hàm số b1 trên b1",
                "id": "1pC6_rBoSudvgDeWrro5WvFOYw4i9Ihy0"
              },
              {
                "label": "handover - BOOK1A9 - BTRL đồ thị b1 trên b1",
                "id": "1GgWdg1YBvwjPbzXCU1AVc75ZUFdppLuY"
              }
            ]
          },
          {
            "num": 18,
            "title": "BOOK1A9 - Phần 2 - Câu 24-32",
            "topicTitle": "BOOK1-A9 - Bài tập bổ trợ đồ thị hàm số b1 trên b1",
            "videoId": "1IkeZbcFLX43i06KSQuPtzTMOhhFTDP0G",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A9 - BTRL đồ thị hàm số b1 trên b1",
                "id": "1pC6_rBoSudvgDeWrro5WvFOYw4i9Ihy0"
              },
              {
                "label": "handover - BOOK1A9 - BTRL đồ thị b1 trên b1",
                "id": "1GgWdg1YBvwjPbzXCU1AVc75ZUFdppLuY"
              }
            ]
          },
          {
            "num": 19,
            "title": "BOOK1A10 - Phần 1 - Lý thuyết",
            "topicTitle": "BOOK1-A10 - Đồ thị hàm số bậc hai trên bậc nhất",
            "videoId": "1h_mo6O0n7w8bXQOoeFI05PrgSdVppv6V",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A10 - Đồ thị hàm số bậc hai trên bậc nhất",
                "id": "1o_DYQgYO4dUi4z6qkDwcb2FSPfY556aQ"
              },
              {
                "label": "handover - BOOK1A10 - Đồ thị hàm số b2 trên b1",
                "id": "1MnbDx2znxtI4kJuoA8z4GQyYLlsMxvVt"
              }
            ]
          },
          {
            "num": 20,
            "title": "BOOK1A10 - Phần 2 - Câu 1-10",
            "topicTitle": "BOOK1-A10 - Đồ thị hàm số bậc hai trên bậc nhất",
            "videoId": "1JD0dpA7LzzmlLpeBSHW24GnjVv0T37Aq",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A10 - Đồ thị hàm số bậc hai trên bậc nhất",
                "id": "1o_DYQgYO4dUi4z6qkDwcb2FSPfY556aQ"
              },
              {
                "label": "handover - BOOK1A10 - Đồ thị hàm số b2 trên b1",
                "id": "1MnbDx2znxtI4kJuoA8z4GQyYLlsMxvVt"
              }
            ]
          },
          {
            "num": 21,
            "title": "BOOK1A10 - Phần 3 - Câu 11-20",
            "topicTitle": "BOOK1-A10 - Đồ thị hàm số bậc hai trên bậc nhất",
            "videoId": "1i_rKFPMVEZa3vgfOiybF5H8kbu2BrqZs",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A10 - Đồ thị hàm số bậc hai trên bậc nhất",
                "id": "1o_DYQgYO4dUi4z6qkDwcb2FSPfY556aQ"
              },
              {
                "label": "handover - BOOK1A10 - Đồ thị hàm số b2 trên b1",
                "id": "1MnbDx2znxtI4kJuoA8z4GQyYLlsMxvVt"
              }
            ]
          },
          {
            "num": 22,
            "title": "BOOK1A11 - Phần 1 - Câu 1-14",
            "topicTitle": "BOOK1-A11 - BTRL Đồ thị hàm số b2 trên b1",
            "videoId": "1i0An04Xc2QsqerJVprU038TLV67TiD5R",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A11 - BTRL Đồ thị hàm số b2 trên b1",
                "id": "1JYP73tsa8IZhbftHQe6yNqbftQoE6eSi"
              },
              {
                "label": "handover - BOOK1A11 - BTRL đồ thị hàm số b2 trên b1",
                "id": "1pktFXHSqpRe6mdE1TJfNoi-Oi83L3y5W"
              }
            ]
          },
          {
            "num": 23,
            "title": "BOOK1A11 - Phần 2 - Câu 15-27",
            "topicTitle": "BOOK1-A11 - BTRL Đồ thị hàm số b2 trên b1",
            "videoId": "1FthB6qokeF0cYOleVeSd1_4TBkf3cTMx",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A11 - BTRL Đồ thị hàm số b2 trên b1",
                "id": "1JYP73tsa8IZhbftHQe6yNqbftQoE6eSi"
              },
              {
                "label": "handover - BOOK1A11 - BTRL đồ thị hàm số b2 trên b1",
                "id": "1pktFXHSqpRe6mdE1TJfNoi-Oi83L3y5W"
              }
            ]
          },
          {
            "num": 24,
            "title": "BOOK1A12 - Phần 1 - Ví dụ",
            "topicTitle": "BOOK1-A12 - Các dạng toán thực tế hàm số hay gặp",
            "videoId": "1PkWKbP4GeTE1NuS8-B_00SGe0AIhG-dz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A12 - Các dạng toán thực tế hàm số hay gặp",
                "id": "187UKH5TnH2IuAwR1urO5bPhQ1LhEBK27"
              },
              {
                "label": "handover - BOOK1A12 - Các dạng toán thực tế hàm số hay gặp",
                "id": "1O1LbPtWLaIrStaInuWEmQg_MUdplJh0m"
              }
            ]
          },
          {
            "num": 25,
            "title": "BOOK1A12 - Phần 2 - Câu 1-17",
            "topicTitle": "BOOK1-A12 - Các dạng toán thực tế hàm số hay gặp",
            "videoId": "1VqMSArSWf_55XhTImjyofRETFMztsW7c",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A12 - Các dạng toán thực tế hàm số hay gặp",
                "id": "187UKH5TnH2IuAwR1urO5bPhQ1LhEBK27"
              },
              {
                "label": "handover - BOOK1A12 - Các dạng toán thực tế hàm số hay gặp",
                "id": "1O1LbPtWLaIrStaInuWEmQg_MUdplJh0m"
              }
            ]
          },
          {
            "num": 26,
            "title": "BOOK1A12 - Phần 3 - Câu 18-34",
            "topicTitle": "BOOK1-A12 - Các dạng toán thực tế hàm số hay gặp",
            "videoId": "1KjVTrZzATcHx79r51IUFPMwhBcukdIvB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A12 - Các dạng toán thực tế hàm số hay gặp",
                "id": "187UKH5TnH2IuAwR1urO5bPhQ1LhEBK27"
              },
              {
                "label": "handover - BOOK1A12 - Các dạng toán thực tế hàm số hay gặp",
                "id": "1O1LbPtWLaIrStaInuWEmQg_MUdplJh0m"
              }
            ]
          },
          {
            "num": 27,
            "title": "BOOK1A12 - Phần 4 - Câu 35-39",
            "topicTitle": "BOOK1-A12 - Các dạng toán thực tế hàm số hay gặp",
            "videoId": "1ondKRD2y3o_kfK52J548EtuYCNOowBvb",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1A12 - Các dạng toán thực tế hàm số hay gặp",
                "id": "187UKH5TnH2IuAwR1urO5bPhQ1LhEBK27"
              },
              {
                "label": "handover - BOOK1A12 - Các dạng toán thực tế hàm số hay gặp",
                "id": "1O1LbPtWLaIrStaInuWEmQg_MUdplJh0m"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_4_2",
        "title": "Chương 2 - Tọa độ vecto",
        "lessons": [
          {
            "num": 28,
            "title": "BOOK1B1 phần 1 - Lý thuyết và câu 1-11",
            "topicTitle": "BOOK1-B1 - VECTƠ TRONG KHÔNG GIAN",
            "videoId": "10KBVqh4mNl5wzMWdil5BqhXMmj_KPc3h",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B1 - Vectơ trong không gian",
                "id": "1jwd1g2arU88v8po-pgRKuKkvhyHR-Vi6"
              },
              {
                "label": "handover - BOOK1B1 - Vectơ trong không gian",
                "id": "1JIqSwwCRDk901ccuitLlhJxvg0QqxYyg"
              }
            ]
          },
          {
            "num": 29,
            "title": "BOOK1B1 Phần 2 - Bài tập câu 12-24",
            "topicTitle": "BOOK1-B1 - VECTƠ TRONG KHÔNG GIAN",
            "videoId": "1IpAx1GLOHLmxkQ5UdiqpqYSpd1OFywM0",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B1 - Vectơ trong không gian",
                "id": "1jwd1g2arU88v8po-pgRKuKkvhyHR-Vi6"
              },
              {
                "label": "handover - BOOK1B1 - Vectơ trong không gian",
                "id": "1JIqSwwCRDk901ccuitLlhJxvg0QqxYyg"
              }
            ]
          },
          {
            "num": 30,
            "title": "BOOK1B1 phần 3 - Câu 25-34",
            "topicTitle": "BOOK1-B1 - VECTƠ TRONG KHÔNG GIAN",
            "videoId": "1IdJyQldOGFJqBoqh83q2H3p0X6hYp2rH",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B1 - Vectơ trong không gian",
                "id": "1jwd1g2arU88v8po-pgRKuKkvhyHR-Vi6"
              },
              {
                "label": "handover - BOOK1B1 - Vectơ trong không gian",
                "id": "1JIqSwwCRDk901ccuitLlhJxvg0QqxYyg"
              }
            ]
          },
          {
            "num": 31,
            "title": "BOOK1B2 phần 2 câu 5 14",
            "topicTitle": "BOOK1-B2 - HỆ TRỤC TỌA ĐỘ OXYZ - TỌA ĐỘ VECTƠ",
            "videoId": "1TZbb6zh7iLwvi7vE0F5vA3gsMFDPGRuk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B2 - Hệ trục tọa độ Oxyz tọa độ vectơ",
                "id": "113YvHo6Onmqbpt2zfKDOpW4ptmXO5Lgf"
              },
              {
                "label": "handover - BOOK1B2 - Hệ trục tọa độ Oxyz tọa độ vectơ",
                "id": "1Z32KLf5CvnMOMas-zBA2oLxWjgo1GKz8"
              }
            ]
          },
          {
            "num": 32,
            "title": "BOOK1B2 phần 1 - Lý thuyết và câu 1-4",
            "topicTitle": "BOOK1-B2 - HỆ TRỤC TỌA ĐỘ OXYZ - TỌA ĐỘ VECTƠ",
            "videoId": "1bLLB3G7v6-dbhRCYCWiuMpTB47iWR2hE",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B2 - Hệ trục tọa độ Oxyz tọa độ vectơ",
                "id": "113YvHo6Onmqbpt2zfKDOpW4ptmXO5Lgf"
              },
              {
                "label": "handover - BOOK1B2 - Hệ trục tọa độ Oxyz tọa độ vectơ",
                "id": "1Z32KLf5CvnMOMas-zBA2oLxWjgo1GKz8"
              }
            ]
          },
          {
            "num": 33,
            "title": "BOOK1B4 phần 1 - lý thuyết và câu 1-3",
            "topicTitle": "BOOK1-B4 - Biểu thức tọa độ các phép toán vectơ",
            "videoId": "17qTFJDhG5b_hyOdRAMj9SKfmNBr_W95L",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B4 - Biểu thức tọa độ các phép toán vectơ",
                "id": "1RsjUuR7vuUD5KeGbLpnZc-vStcQeribI"
              },
              {
                "label": "handover - BOOK1B4 - Biểu thức tọa độ các phép toán vectơ",
                "id": "1bsCEsAOPyipRV30vf_WW5jEqI5E54D3p"
              }
            ]
          },
          {
            "num": 34,
            "title": "BOOK1B4 phần 2 - câu 4-12",
            "topicTitle": "BOOK1-B4 - Biểu thức tọa độ các phép toán vectơ",
            "videoId": "1DXCbb3y5jlN3oSv54Ot9oiwox_LYXUNl",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B4 - Biểu thức tọa độ các phép toán vectơ",
                "id": "1RsjUuR7vuUD5KeGbLpnZc-vStcQeribI"
              },
              {
                "label": "handover - BOOK1B4 - Biểu thức tọa độ các phép toán vectơ",
                "id": "1bsCEsAOPyipRV30vf_WW5jEqI5E54D3p"
              }
            ]
          },
          {
            "num": 35,
            "title": "BOOK1B3 - BÀI TẬP BỔ TRỢ HỆ TRỤC TỌA ĐỘ OXYZ",
            "topicTitle": "BOOK1B3 - BÀI TẬP BỔ TRỢ HỆ TRỤC TỌA ĐỘ OXYZ",
            "videoId": "1KvoYZ5iIpvI1hsA9_JauN8gSuIB3NxVb",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B3 - Bài tập bổ trợ hệ trục tọa độ Oxyz - tọa độ vecto",
                "id": "17JfHyMQHbmo0i7w7A7avHQiuPG-U0XoC"
              },
              {
                "label": "handover - BOOK1B3 - Bài tập bổ trợ hệ trục tọa độ Oxyz - tọa độ vecto",
                "id": "1vvz33JcOGOMQtpQ3hA9_Hud9yIoK4C4Y"
              }
            ]
          },
          {
            "num": 36,
            "title": "BOOK1B5 phần 1 Câu 1 15",
            "topicTitle": "BOOK1B5 - Bài tập bổ trợ biểu thức tọa độ các phép toán vectơ",
            "videoId": "1Spq4268ARUU61rFs6ZCocBArs0Lh7-MC",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B5 - Bài tập bổ trợ biểu thức tọa độ các phép toán vecto",
                "id": "1c0EpGeg-qIX8TfqBodb6o7TJYupD57vl"
              },
              {
                "label": "handover - BOOK1B5",
                "id": "1n-ouMkGoBhn1PzzTUUdWT71N9XRquriR"
              }
            ]
          },
          {
            "num": 37,
            "title": "BOOK1B5 phần 2 - câu 16-21",
            "topicTitle": "BOOK1B5 - Bài tập bổ trợ biểu thức tọa độ các phép toán vectơ",
            "videoId": "1oTcTcwzc4dky1lEEiOFlcCXzXKwdBO7m",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B5 - Bài tập bổ trợ biểu thức tọa độ các phép toán vecto",
                "id": "1c0EpGeg-qIX8TfqBodb6o7TJYupD57vl"
              },
              {
                "label": "handover - BOOK1B5",
                "id": "1n-ouMkGoBhn1PzzTUUdWT71N9XRquriR"
              }
            ]
          },
          {
            "num": 38,
            "title": "BOOK1B5 phần 3 - câu 22-44",
            "topicTitle": "BOOK1B5 - Bài tập bổ trợ biểu thức tọa độ các phép toán vectơ",
            "videoId": "1TaiCb_B1dPKoE379wp6ObzonezCTK_-p",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B5 - Bài tập bổ trợ biểu thức tọa độ các phép toán vecto",
                "id": "1c0EpGeg-qIX8TfqBodb6o7TJYupD57vl"
              },
              {
                "label": "handover - BOOK1B5",
                "id": "1n-ouMkGoBhn1PzzTUUdWT71N9XRquriR"
              }
            ]
          },
          {
            "num": 39,
            "title": "BOOK1B6 Phần 1 - câu 1-6",
            "topicTitle": "BOOK1B6 - Toán thực tế vectơ, tọa độ vectơ",
            "videoId": "1cVqLuxHYrfA6szFZp99acXeWs5mmNTw7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B6 - Toán thực tế vectơ - tọa độ vectơ",
                "id": "1W9RVN6mWC8GUY1iGI9q4U5zdP0bXjnVR"
              },
              {
                "label": "handover - BOOK1B6",
                "id": "1un8YmooA9Ma8IfNyYFcL9A54dXeTrxeR"
              }
            ]
          },
          {
            "num": 40,
            "title": "BOOK1B6 phần 2 - Câu 7-17",
            "topicTitle": "BOOK1B6 - Toán thực tế vectơ, tọa độ vectơ",
            "videoId": "1pA2sLhTyqT8tUYufxdJiW5PuQu6HEllz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1B6 - Toán thực tế vectơ - tọa độ vectơ",
                "id": "1W9RVN6mWC8GUY1iGI9q4U5zdP0bXjnVR"
              },
              {
                "label": "handover - BOOK1B6",
                "id": "1un8YmooA9Ma8IfNyYFcL9A54dXeTrxeR"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_4_3",
        "title": "Chương 3 - Thống kê",
        "lessons": [
          {
            "num": 41,
            "title": "BOOK1C1 - Khoảng biến thiên và khoảng tứ phân vị",
            "topicTitle": "BOOK1C1 - Khoảng biến thiên và khoảng tứ phân vị",
            "videoId": "1djWajZt_Eh3LHY4un9elgdfqqBcEqI6V",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1C1 - Khoảng biến thiên và khoảng tứ phân vị",
                "id": "1I5QuNIcn1PrYm1LV2tdZTqLNt_pc4zDW"
              },
              {
                "label": "handover - BOOK1C1 - Khoảng biến thiên và khoảng tứ phân vị",
                "id": "1VBvPRHGp-GB7YbfIUNJOU0aG7U_c7aaL"
              }
            ]
          },
          {
            "num": 42,
            "title": "BOOK1C2 phần 1 - Lý thuyết và câu 1-6",
            "topicTitle": "BOOK1C2 - Phương sai và độ lệch chuẩn",
            "videoId": "1Byf0KInyi-Lo_MSyFWqJBtzbV16CC3cg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1C2 - Phương sai và độ lệch chuẩn",
                "id": "1z43A7_P7M9KllDfCA1uM2rAz7LJ4AGY7"
              },
              {
                "label": "handover - BOOK1C2 - phần 1",
                "id": "1MFRwrUrslxVHW8ohjWkZsKjGk7Ude6lE"
              },
              {
                "label": "handover - BOOK1C2 - phần 2",
                "id": "1o9BRw85AsO8rZbaM7pIuhjOUisNrKxNM"
              }
            ]
          },
          {
            "num": 43,
            "title": "BOOK1C2 phần 2 - câu 7-16",
            "topicTitle": "BOOK1C2 - Phương sai và độ lệch chuẩn",
            "videoId": "1IjkLtEL1Jphm_QPSBho2lqLmu3NoPRkU",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1C2 - Phương sai và độ lệch chuẩn",
                "id": "1z43A7_P7M9KllDfCA1uM2rAz7LJ4AGY7"
              },
              {
                "label": "handover - BOOK1C2 - phần 1",
                "id": "1MFRwrUrslxVHW8ohjWkZsKjGk7Ude6lE"
              },
              {
                "label": "handover - BOOK1C2 - phần 2",
                "id": "1o9BRw85AsO8rZbaM7pIuhjOUisNrKxNM"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_4_4",
        "title": "Chương 4 - Một số chuyên đề",
        "lessons": [
          {
            "num": 44,
            "title": "BOOK1-CHUYÊN ĐỀ 1 - phần 1 lý thuyết",
            "topicTitle": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
            "videoId": "10qjM5nzKvdHJ59BbaD8Cmts62vG1Bu8b",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
                "id": "1qkBNbheKWHOTvrYHNJg4gIInWOQDWPdK"
              },
              {
                "label": "handover - BOOK1-CHUYÊN ĐỀ 1",
                "id": "1dU8G5e2fNoXnU4AwXIYn8X-C7GgqWOPM"
              }
            ]
          },
          {
            "num": 45,
            "title": "BOOK1-CHUYÊN ĐỀ 1 - phần 2 lý thuyết",
            "topicTitle": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
            "videoId": "1UESN9C7ncHJsbA-jgmrXEHLJf298Xzjm",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
                "id": "1qkBNbheKWHOTvrYHNJg4gIInWOQDWPdK"
              },
              {
                "label": "handover - BOOK1-CHUYÊN ĐỀ 1",
                "id": "1dU8G5e2fNoXnU4AwXIYn8X-C7GgqWOPM"
              }
            ]
          },
          {
            "num": 46,
            "title": "BOOK1-CHUYÊN ĐỀ 1 - phần 3 câu 1-10",
            "topicTitle": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
            "videoId": "1cXAANu8nbT_CUqxmcI6oZ9KN4lcXSSl6",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
                "id": "1qkBNbheKWHOTvrYHNJg4gIInWOQDWPdK"
              },
              {
                "label": "handover - BOOK1-CHUYÊN ĐỀ 1",
                "id": "1dU8G5e2fNoXnU4AwXIYn8X-C7GgqWOPM"
              }
            ]
          },
          {
            "num": 47,
            "title": "BOOK1-CHUYÊN ĐỀ 1 - phần 4 câu 11-23",
            "topicTitle": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
            "videoId": "129fH3MHT_EzjzQpsoqp9cuW2j0xeFc3A",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK1-CHUYÊN ĐỀ 1 - Bài toán quy hoạch tuyến tính",
                "id": "1qkBNbheKWHOTvrYHNJg4gIInWOQDWPdK"
              },
              {
                "label": "handover - BOOK1-CHUYÊN ĐỀ 1",
                "id": "1dU8G5e2fNoXnU4AwXIYn8X-C7GgqWOPM"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_4_5",
        "title": "Bài học",
        "lessons": [
          {
            "num": 48,
            "title": "Hướng dẫn học",
            "topicTitle": "Hướng dẫn học",
            "videoId": "1gKKUnxBYd-zfE1HAcXKm5CjqMtNfdBFm",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      }
    ]
  },
  {
    "key": "c5",
    "groupTitle": "BOOK2 - Hành trình chinh phục Toán 12 tập 2",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--khoa-sach-hanh-trinh-chinh-phuc-toan-12--book2-hanh-trinh-chinh-phuc-toan-12-tap-2",
    "chapters": [
      {
        "id": "ch_toan_dvd_5_1",
        "title": "Chương 5 - Nguyên hàm tích phân",
        "lessons": [
          {
            "num": 1,
            "title": "BOOK2D1 phần 1 Lý thuyết và câu 1 19 mp4",
            "topicTitle": "BOOK2D1 – Mở đầu về nguyên hàm",
            "videoId": "1Tl9RAXt--iU3en8CYJBLp5hHewRupUfM",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D1",
                "id": "1XrK56ypu6C76gyeZJbfUhwIgtNtZBpFd"
              },
              {
                "label": "handover - BOOK2D1",
                "id": "1sKD5tTtxbkxdMoG0U6WAw4iw_IvfFj-4"
              }
            ]
          },
          {
            "num": 2,
            "title": "BOOK2D1 phần 2 câu 20 30 mp4",
            "topicTitle": "BOOK2D1 – Mở đầu về nguyên hàm",
            "videoId": "150pFaiooiRE0etAR3YLJ7rwj88JbjBEt",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D1",
                "id": "1XrK56ypu6C76gyeZJbfUhwIgtNtZBpFd"
              },
              {
                "label": "handover - BOOK2D1",
                "id": "1sKD5tTtxbkxdMoG0U6WAw4iw_IvfFj-4"
              }
            ]
          },
          {
            "num": 3,
            "title": "BOOK2D2 phần 1 lý thuyết Nguyên hàm của một số hàm số sơ cấp mp4",
            "topicTitle": "BOOK2D2 – Nguyên hàm của một số hàm số sơ cấp",
            "videoId": "1SZb7pW4u84a2w3j8NKV7rKbDYmoWORQq",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D2",
                "id": "1l22sjWDTVUkrMjruq_aUO4Ga3UcE04_W"
              },
              {
                "label": "handover",
                "id": "1J7c_D1xsk0NfyfS0ItvHRCqiPfIhLdSk"
              }
            ]
          },
          {
            "num": 4,
            "title": "BOOK2D2 phần 2 bài tập Nguyên hàm của một số hàm số sơ cấp mp4",
            "topicTitle": "BOOK2D2 – Nguyên hàm của một số hàm số sơ cấp",
            "videoId": "1Q64dB4__wzi6S9P7-Y_eaEmbOvFJ5XRD",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D2",
                "id": "1l22sjWDTVUkrMjruq_aUO4Ga3UcE04_W"
              },
              {
                "label": "handover",
                "id": "1J7c_D1xsk0NfyfS0ItvHRCqiPfIhLdSk"
              }
            ]
          },
          {
            "num": 5,
            "title": "BOOK2D3 – Mở đầu về tích phân",
            "topicTitle": "BOOK2D3 – Mở đầu về tích phân",
            "videoId": "1Xc2ZtEUGDiKx2auHDR86aUq_L4vrsfqu",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D3",
                "id": "1tFDKQglu7zKeaSPpAukisQbkFeOSaez7"
              },
              {
                "label": "handover - BOOK2D3",
                "id": "123PrBI-BFpLeeL5Q0JpQMrFDfgiObr_a"
              }
            ]
          },
          {
            "num": 6,
            "title": "BOOK2D4 phần 1 câu 1 10 Bài tập bổ trợ mở đầu về tích phân mp4",
            "topicTitle": "BOOK2D4 – Bài tập bổ trợ mở đầu về tích phân",
            "videoId": "1EgYzSlnxDPa-h-jJPuN2lGRGzpX_2s4C",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D4",
                "id": "19zGlnMmkkai3LIKV5MHocEiNyp7BVHTu"
              },
              {
                "label": "handover",
                "id": "1z703MikbRcgbS2FOI4CKdhBnrOCjZ9qk"
              }
            ]
          },
          {
            "num": 7,
            "title": "BOOK2D4 phần 2 câu 11 22 Bài tập bổ trợ mở đầu về tích phân mp4",
            "topicTitle": "BOOK2D4 – Bài tập bổ trợ mở đầu về tích phân",
            "videoId": "1ZCHVCTMjjxvzE88xzVa5TndyWWlOL7i9",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D4",
                "id": "19zGlnMmkkai3LIKV5MHocEiNyp7BVHTu"
              },
              {
                "label": "handover",
                "id": "1z703MikbRcgbS2FOI4CKdhBnrOCjZ9qk"
              }
            ]
          },
          {
            "num": 8,
            "title": "BOOK2D4 phần 3 câu 23 32 Bài tập bổ trợ mở đầu về tích phân mp4",
            "topicTitle": "BOOK2D4 – Bài tập bổ trợ mở đầu về tích phân",
            "videoId": "11rf9E17Ql4a1leLmIxi-KdFtiFKGLfH4",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D4",
                "id": "19zGlnMmkkai3LIKV5MHocEiNyp7BVHTu"
              },
              {
                "label": "handover",
                "id": "1z703MikbRcgbS2FOI4CKdhBnrOCjZ9qk"
              }
            ]
          },
          {
            "num": 9,
            "title": "BOOK2D5 phần 1 câu 1 12 Bài kiểm tra tích phân mp4",
            "topicTitle": "BOOK2D5 – Bài kiểm tra tích phân",
            "videoId": "1eVK_qpGuwUuJbokolHjPWF9iq5vepBII",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1fKPSOqp9x_00gPl_dZJhq4Y36nzdJrT0"
              }
            ]
          },
          {
            "num": 10,
            "title": "BOOK2D5 phần 2 câu 13 22 Bài kiểm tra tích phân mp4",
            "topicTitle": "BOOK2D5 – Bài kiểm tra tích phân",
            "videoId": "16enmAz_CM_AE63EYD793lozupcblY6py",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1fKPSOqp9x_00gPl_dZJhq4Y36nzdJrT0"
              }
            ]
          },
          {
            "num": 11,
            "title": "BOOK2D6 phần 1 câu 1 9 ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D6 – Ứng dụng tích phân tính diện tích",
            "videoId": "1izZizPN9xow2ABtCDaN0nNe6MsbW-K4Y",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1iBqSELtkduAA9c3qXzWH3UlI7X6kglvr"
              }
            ]
          },
          {
            "num": 12,
            "title": "BOOK2D6 phần 2 câu 10 15 ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D6 – Ứng dụng tích phân tính diện tích",
            "videoId": "1btFISgxOQuRH6r9h75V5ApiRVgcy0e3O",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1iBqSELtkduAA9c3qXzWH3UlI7X6kglvr"
              }
            ]
          },
          {
            "num": 13,
            "title": "BOOK2D6 phần 3 câu 16 23 ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D6 – Ứng dụng tích phân tính diện tích",
            "videoId": "1p9cCvcKFPX2wwKv1FHM2gmKcb1v1Ym4R",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1iBqSELtkduAA9c3qXzWH3UlI7X6kglvr"
              }
            ]
          },
          {
            "num": 14,
            "title": "BOOK2D7 phần 1 câu 1 17 Bổ trợ ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D7 – Bổ trợ ứng dụng tích phân tính diện tích",
            "videoId": "1LjkuWOmS8iFayAKha1dKwehssqzSFa2H",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1i7EcDXrYs6jllnK-QVQL9g0GOnLB75ow"
              }
            ]
          },
          {
            "num": 15,
            "title": "BOOK2D7 phần 2 câu 18 24 Bổ trợ ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D7 – Bổ trợ ứng dụng tích phân tính diện tích",
            "videoId": "1_iAeXDV1IyP2viPN-4-KWhtzFXTFpllI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1i7EcDXrYs6jllnK-QVQL9g0GOnLB75ow"
              }
            ]
          },
          {
            "num": 16,
            "title": "BOOK2D7 phần 3 câu 25 30 Bổ trợ ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D7 – Bổ trợ ứng dụng tích phân tính diện tích",
            "videoId": "17Kqws_6hh206ICUUOLwsco3bNpTv6_8X",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1i7EcDXrYs6jllnK-QVQL9g0GOnLB75ow"
              }
            ]
          },
          {
            "num": 17,
            "title": "BOOK2D7 phần 4 câu 31 40 Bổ trợ ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D7 – Bổ trợ ứng dụng tích phân tính diện tích",
            "videoId": "1GrYvokvrlC7PqF4IDQEBiiat7S9b1Lai",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1i7EcDXrYs6jllnK-QVQL9g0GOnLB75ow"
              }
            ]
          },
          {
            "num": 18,
            "title": "BOOK2D8 phần 1 câu 1 16 Xử lý giả thiết bài toán chứa tích phân mp4",
            "topicTitle": "BOOK2D8 – Xử lý bài toán giả thiết chứa tích phân",
            "videoId": "17B0_kx7D1YJazg1ETOwQJgriM3OEK85K",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D8",
                "id": "1eFA4MJ-qxVsTCmdq-bP2p2v0dXQa8K_V"
              },
              {
                "label": "handover",
                "id": "1mRI43p52amqNpBj-6i-fx1Zotf8h1GJ3"
              }
            ]
          },
          {
            "num": 19,
            "title": "BOOK2D8 phần 2 câu 17 23 Xử lý giả thiết bài toán chứa tích phân mp4",
            "topicTitle": "BOOK2D8 – Xử lý bài toán giả thiết chứa tích phân",
            "videoId": "1US_Nvh_u8CHQhu2h_koPO5w2pFSF9Pz2",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D8",
                "id": "1eFA4MJ-qxVsTCmdq-bP2p2v0dXQa8K_V"
              },
              {
                "label": "handover",
                "id": "1mRI43p52amqNpBj-6i-fx1Zotf8h1GJ3"
              }
            ]
          },
          {
            "num": 20,
            "title": "BOOK2D9 phần 1 câu 1 17 TTT ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D9 – TTT ứng dụng tích phân tính diện tích",
            "videoId": "1rIQm3lgzvKuGRrdO8_IWPUdmqskquE4U",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D9",
                "id": "14Yl_hfVB3xN3z2DsdphMpaM0Q5mr3fVi"
              },
              {
                "label": "handover",
                "id": "1azRfQJ_Qa85MuOgcrBXOl4ffBE_g_lQA"
              }
            ]
          },
          {
            "num": 21,
            "title": "BOOK2D9 phần 2 câu 18 22 TTT ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D9 – TTT ứng dụng tích phân tính diện tích",
            "videoId": "1h7OKZV62ITMbzEW57Q4gbSh-nXbi86Yb",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D9",
                "id": "14Yl_hfVB3xN3z2DsdphMpaM0Q5mr3fVi"
              },
              {
                "label": "handover",
                "id": "1azRfQJ_Qa85MuOgcrBXOl4ffBE_g_lQA"
              }
            ]
          },
          {
            "num": 22,
            "title": "BOOK2D9 phần 2 câu 18 22 TTT ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D9 – TTT ứng dụng tích phân tính diện tích",
            "videoId": "1-evwEp0paXzgTGIFP-nrC8MyFkHctKtI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D9",
                "id": "14Yl_hfVB3xN3z2DsdphMpaM0Q5mr3fVi"
              },
              {
                "label": "handover",
                "id": "1azRfQJ_Qa85MuOgcrBXOl4ffBE_g_lQA"
              }
            ]
          },
          {
            "num": 23,
            "title": "BOOK2D9 phần 3 câu 23 31 TTT ứng dụng tích phân tính diện tích mp4",
            "topicTitle": "BOOK2D9 – TTT ứng dụng tích phân tính diện tích",
            "videoId": "1PrAvArQdJ7zHuq0K5SWNab6xMQz1SCpF",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D9",
                "id": "14Yl_hfVB3xN3z2DsdphMpaM0Q5mr3fVi"
              },
              {
                "label": "handover",
                "id": "1azRfQJ_Qa85MuOgcrBXOl4ffBE_g_lQA"
              }
            ]
          },
          {
            "num": 24,
            "title": "BOOK2D10 phần 1 câu 1 8 Ứng dụng tích phân tính thể tích",
            "topicTitle": "BOOK2D10 – Ứng dụng tích phân tính thể tích các khối hình bằng định nghĩa",
            "videoId": "1CpG6zV11O6XTDUaQ8aFjWwVLo0PTjyEP",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D10",
                "id": "1Dw8yWYGwVAN2rgduOqRHKRHQpiMk1s--"
              },
              {
                "label": "handover",
                "id": "1CEvlf8pUZ9xMZh1VEZXDmOYRfBMtdQn9"
              }
            ]
          },
          {
            "num": 25,
            "title": "BOOK2D10 phần 2 câu 9 11 Ứng dụng tích phân tính thể tích các khối hình bằng định nghĩa mp4",
            "topicTitle": "BOOK2D10 – Ứng dụng tích phân tính thể tích các khối hình bằng định nghĩa",
            "videoId": "1v_sjaN6M8rtePPs3WzKXKopqSbN8e1vR",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D10",
                "id": "1Dw8yWYGwVAN2rgduOqRHKRHQpiMk1s--"
              },
              {
                "label": "handover",
                "id": "1CEvlf8pUZ9xMZh1VEZXDmOYRfBMtdQn9"
              }
            ]
          },
          {
            "num": 26,
            "title": "BOOK2D11 phần 1 câu 1 13 Bổ trợ ứng dụng tích phân tính",
            "topicTitle": "BOOK2D11 – Bổ trợ ứng dụng tích phân tính thể tích bằng định nghĩa",
            "videoId": "1jowLUiKnTeDprtmi3-0u-kv4VWt-sexV",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D11",
                "id": "1AfNUNFK7GVCLwY3d_0vEGhyMMIcniuoQ"
              },
              {
                "label": "handover",
                "id": "1DBW5LnvRVsxqB8awrUXUo_piRKE2uQ_r"
              }
            ]
          },
          {
            "num": 27,
            "title": "BOOK2D11 phần 2 câu 14 20 Bổ trợ ứng dụng tích phân tính",
            "topicTitle": "BOOK2D11 – Bổ trợ ứng dụng tích phân tính thể tích bằng định nghĩa",
            "videoId": "1rvLTKhLckaisVRPl1c3Y1ljssp2Z_P3K",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "BOOK2D11",
                "id": "1AfNUNFK7GVCLwY3d_0vEGhyMMIcniuoQ"
              },
              {
                "label": "handover",
                "id": "1DBW5LnvRVsxqB8awrUXUo_piRKE2uQ_r"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "c6",
    "groupTitle": "KHOÁ T NỀN TẢNG TOÁN 12",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--khoa-t-nen-tang-toan-12",
    "chapters": [
      {
        "id": "ch_toan_dvd_6_1",
        "title": "BÀI HỌC & TÀI LIỆU CHUNG",
        "lessons": [
          {
            "num": 1,
            "title": "HƯỚNG DẪN HỌC VÀ THÔNG TIN QUAN TRỌNG",
            "topicTitle": "HƯỚNG DẪN HỌC VÀ THÔNG TIN QUAN TRỌNG",
            "videoId": "1Ab918ysevz3LP8vmAkfVE3bVNTfRGUC6",
            "durationSeconds": 4473,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_toan_dvd_6_2",
        "title": "TOÁN 11 - CHƯƠNG 5 - GIỚI HẠN",
        "lessons": [
          {
            "num": 2,
            "title": "Phần 1 - Lý thuyết + Câu 1-25 - T1-Toán",
            "topicTitle": "T1-Toán 11-Bài 5.1 - Tổng ôn giới hạn, h",
            "videoId": "14iSMX_3QjXadjiY6cSeW-fWlDmiQH0aN",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-Toán 11 - Bài 5.1",
                "id": "1SsLDiBTlsWyLglolMey_SdWfe8gKDJrE"
              },
              {
                "label": "Tài liệu",
                "id": "1e_6iNHQ3vpr8GFPMt7FZBRQbcFwZpOxM"
              }
            ]
          },
          {
            "num": 3,
            "title": "T1-Toán 11 - Tổng ôn giới hạn hàm số - hàm số liên tục - Phần 2 - Chữa bài tập",
            "topicTitle": "T1-Toán 11-Bài 5.1 - Tổng ôn giới hạn, h",
            "videoId": "19FysVUaap3DfwN37vZpOwHB1fMh4Kgux",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-Toán 11 - Bài 5.1",
                "id": "1SsLDiBTlsWyLglolMey_SdWfe8gKDJrE"
              },
              {
                "label": "Tài liệu",
                "id": "1e_6iNHQ3vpr8GFPMt7FZBRQbcFwZpOxM"
              }
            ]
          },
          {
            "num": 4,
            "title": "Phần 2 - Bài tập - T1-Toán 11-Bài 9.1",
            "topicTitle": "T1-Toán 11-Bài 9.1 - Tổng ôn đạo hàm",
            "videoId": "1ZCDW1lD-GMZUQGcnPDw0FILeknlcqNB_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-Toán 11 - Bài 9.1",
                "id": "1xo51Bh2Thnyqf-KNpibNGWW7Ft74TB5U"
              },
              {
                "label": "T1-Toán 11 - Chương 9.1 - Tổng ôn đạo hàm",
                "id": "1SuovSg7EsA_aYCe9vAwBCVDbzbBJFmxR"
              }
            ]
          },
          {
            "num": 5,
            "title": "T1-Toán 11 - Chương 9.1 - Tổng ôn đạo hàm - phần 1",
            "topicTitle": "T1-Toán 11-Bài 9.1 - Tổng ôn đạo hàm",
            "videoId": "1vlm5MF-Cz_gkN3_kcR563NG1ZcTsSp5D",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-Toán 11 - Bài 9.1",
                "id": "1xo51Bh2Thnyqf-KNpibNGWW7Ft74TB5U"
              },
              {
                "label": "T1-Toán 11 - Chương 9.1 - Tổng ôn đạo hàm",
                "id": "1SuovSg7EsA_aYCe9vAwBCVDbzbBJFmxR"
              }
            ]
          },
          {
            "num": 6,
            "title": "T1-Toán 11 - Buổi 9.2 - Tổng ôn tiếp tuyến (phần bài tập)",
            "topicTitle": "T1-Toán 11-Bài 9.2 - Tổng ôn tiếp tuyến",
            "videoId": "1u-fgQA00-Cjy089raHssxhJ7-eOTIWDl",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "14rcbBZ1PDcE06g1-HvlKorLu3ZLFPFsH"
              }
            ]
          },
          {
            "num": 7,
            "title": "T1-Toán 11 - Buổi 9.2 - Tổng ôn tiếp tuyến của đồ thị hàm số",
            "topicTitle": "T1-Toán 11-Bài 9.2 - Tổng ôn tiếp tuyến",
            "videoId": "1wiYwd5zeMp2JwsmjE3juUyEPbZ3e14ZA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "14rcbBZ1PDcE06g1-HvlKorLu3ZLFPFsH"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_6_3",
        "title": "CHƯƠNG 1 - HÀM SỐ",
        "lessons": [
          {
            "num": 8,
            "title": "Chương T1-A1 – Phần 1.1 - Lý thuyết+ví dụ - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1-x_ejpkBxUqYiW54if-jNidLspYPUFAU",
            "durationSeconds": 5650,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1Sllr84FOEXv9GJlD0SmJjGMQyi5JeVeg"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1J0SiIjXlRz5U5zSQL59PVnz-umZ-UwNN"
              },
              {
                "label": "Tài liệu",
                "id": "18EfDYSuN6RXqD8wlJtEUwEVjZ7zeSCua"
              }
            ]
          },
          {
            "num": 9,
            "title": "Chương T1-A1 – Phần 2 - Bổ trợ 1 - Định nghĩa đạo hàm - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1gsSXbkfx9p7Ffk2EHn8lIcbPVSOirvsi",
            "durationSeconds": 5613,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1Sllr84FOEXv9GJlD0SmJjGMQyi5JeVeg"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1J0SiIjXlRz5U5zSQL59PVnz-umZ-UwNN"
              },
              {
                "label": "Tài liệu",
                "id": "18EfDYSuN6RXqD8wlJtEUwEVjZ7zeSCua"
              }
            ]
          },
          {
            "num": 10,
            "title": "Chương T1-A1 – Phần 3 - Bổ trợ 2 - Các quy tắc tính đạo hàm - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1AtcfN_kHTgAMaYmHfjMpD-CP6-IhAOVj",
            "durationSeconds": 4430,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1Sllr84FOEXv9GJlD0SmJjGMQyi5JeVeg"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1J0SiIjXlRz5U5zSQL59PVnz-umZ-UwNN"
              },
              {
                "label": "Tài liệu",
                "id": "18EfDYSuN6RXqD8wlJtEUwEVjZ7zeSCua"
              }
            ]
          },
          {
            "num": 11,
            "title": "Chương T1-A1 – Phần 4 - Bổ trợ 3 - Kĩ năng xét dấu đạo hàm - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1nLTg6RzIvuiMqKkthkR0IbKMvmLWHr7l",
            "durationSeconds": 1452,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1Sllr84FOEXv9GJlD0SmJjGMQyi5JeVeg"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1J0SiIjXlRz5U5zSQL59PVnz-umZ-UwNN"
              },
              {
                "label": "Tài liệu",
                "id": "18EfDYSuN6RXqD8wlJtEUwEVjZ7zeSCua"
              }
            ]
          },
          {
            "num": 12,
            "title": "Phần 1.2 - Câu 1-9 - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1vRnJVz7dEpm7BFPns2Wb6u2VTg4cnw60",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1Sllr84FOEXv9GJlD0SmJjGMQyi5JeVeg"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1J0SiIjXlRz5U5zSQL59PVnz-umZ-UwNN"
              },
              {
                "label": "Tài liệu",
                "id": "18EfDYSuN6RXqD8wlJtEUwEVjZ7zeSCua"
              }
            ]
          },
          {
            "num": 13,
            "title": "Phần 1.3 - Câu 10-19 - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1_a6jRyDWwZmXrR2RL8GV4pcSiNl1p12T",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1Sllr84FOEXv9GJlD0SmJjGMQyi5JeVeg"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1J0SiIjXlRz5U5zSQL59PVnz-umZ-UwNN"
              },
              {
                "label": "Tài liệu",
                "id": "18EfDYSuN6RXqD8wlJtEUwEVjZ7zeSCua"
              }
            ]
          },
          {
            "num": 14,
            "title": "Chương T1-A2 – Bổ trợ - Kĩ năng chọn điểm rơi trong bất đẳng thức AM-GM - T1-A2",
            "topicTitle": "T1-A2 – Nền tảng về Min Max của hàm số",
            "videoId": "1PfQCs2HGSdWgZWo5zmElMeIDCF9UOPBB",
            "durationSeconds": 2725,
            "docs": [
              {
                "label": "Bản viết tay - Bổ trợ",
                "id": "1SKxSeZoI8H7DPOvrvQp0CSEQ9XvTVtXm"
              },
              {
                "label": "Bản viết tay - T1-A2",
                "id": "1wYd51kT3CJaXaZ9XHl1iOxchBB32on0j"
              },
              {
                "label": "Tài liệu (#1)",
                "id": "1LZLeF5z3EJFFv4EoLhTuhTDzcSkTXQXj"
              },
              {
                "label": "Tài liệu (#2)",
                "id": "1nFch4gJKJvykv66ZnKG4ruhGx4TCiicR"
              }
            ]
          },
          {
            "num": 15,
            "title": "Chương T1-A2 – Phần 1 - Lý thuyết - T1-A2",
            "topicTitle": "T1-A2 – Nền tảng về Min Max của hàm số",
            "videoId": "1bQ2ZtRyHf__zg1vzsF0vGMZqKbJXfTlh",
            "durationSeconds": 2699,
            "docs": [
              {
                "label": "Bản viết tay - Bổ trợ",
                "id": "1SKxSeZoI8H7DPOvrvQp0CSEQ9XvTVtXm"
              },
              {
                "label": "Bản viết tay - T1-A2",
                "id": "1wYd51kT3CJaXaZ9XHl1iOxchBB32on0j"
              },
              {
                "label": "Tài liệu (#1)",
                "id": "1LZLeF5z3EJFFv4EoLhTuhTDzcSkTXQXj"
              },
              {
                "label": "Tài liệu (#2)",
                "id": "1nFch4gJKJvykv66ZnKG4ruhGx4TCiicR"
              }
            ]
          },
          {
            "num": 16,
            "title": "Chương T1-A2 – Phần 2 - Câu 1-6 - T1-A2",
            "topicTitle": "T1-A2 – Nền tảng về Min Max của hàm số",
            "videoId": "1cNTOmt2QTObgQ-mZlbPeYrUrhO--Kh50",
            "durationSeconds": 2824,
            "docs": [
              {
                "label": "Bản viết tay - Bổ trợ",
                "id": "1SKxSeZoI8H7DPOvrvQp0CSEQ9XvTVtXm"
              },
              {
                "label": "Bản viết tay - T1-A2",
                "id": "1wYd51kT3CJaXaZ9XHl1iOxchBB32on0j"
              },
              {
                "label": "Tài liệu (#1)",
                "id": "1LZLeF5z3EJFFv4EoLhTuhTDzcSkTXQXj"
              },
              {
                "label": "Tài liệu (#2)",
                "id": "1nFch4gJKJvykv66ZnKG4ruhGx4TCiicR"
              }
            ]
          },
          {
            "num": 17,
            "title": "Chương T1-A2 – Phần 3 - Câu 7-12 - T1-A2",
            "topicTitle": "T1-A2 – Nền tảng về Min Max của hàm số",
            "videoId": "1XBHRHmhsLFboHuDPuFe9T5nvmiXaBorR",
            "durationSeconds": 3653,
            "docs": [
              {
                "label": "Bản viết tay - Bổ trợ",
                "id": "1SKxSeZoI8H7DPOvrvQp0CSEQ9XvTVtXm"
              },
              {
                "label": "Bản viết tay - T1-A2",
                "id": "1wYd51kT3CJaXaZ9XHl1iOxchBB32on0j"
              },
              {
                "label": "Tài liệu (#1)",
                "id": "1LZLeF5z3EJFFv4EoLhTuhTDzcSkTXQXj"
              },
              {
                "label": "Tài liệu (#2)",
                "id": "1nFch4gJKJvykv66ZnKG4ruhGx4TCiicR"
              }
            ]
          },
          {
            "num": 18,
            "title": "Chương T1-A3 – Phần 1 - Lý thuyết - T1-A3",
            "topicTitle": "T1-A3 – Nền tảng về tiệm cận của đồ thị hàm số",
            "videoId": "1h79KtVoGVlXNCy23TfWsmZ59JY6htJYE",
            "durationSeconds": 3589,
            "docs": [
              {
                "label": "Bản viết tay - T1-A3",
                "id": "1FA7XMXoGLqSFb6JbnuCZOg1h_Rf7vY_t"
              },
              {
                "label": "Tài liệu",
                "id": "1cAAYx-AJdEnupgHJn-akss0JOdIOjKpU"
              }
            ]
          },
          {
            "num": 19,
            "title": "Chương T1-A3 – Phần 2 - Bài tập - T1-A3",
            "topicTitle": "T1-A3 – Nền tảng về tiệm cận của đồ thị hàm số",
            "videoId": "1rwi_izPrRHB25DXFgllSBB5w4lIUoKlo",
            "durationSeconds": 4503,
            "docs": [
              {
                "label": "Bản viết tay - T1-A3",
                "id": "1FA7XMXoGLqSFb6JbnuCZOg1h_Rf7vY_t"
              },
              {
                "label": "Tài liệu",
                "id": "1cAAYx-AJdEnupgHJn-akss0JOdIOjKpU"
              }
            ]
          },
          {
            "num": 20,
            "title": "Chương T1-A4 – Phần 1 - Lý thuyết - T1-A4",
            "topicTitle": "T1-A4 – Khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "1YqlQtM4ZK0u8x_N6dAagEi6Noc-FcXOF",
            "durationSeconds": 4648,
            "docs": [
              {
                "label": "Bản viết tay - T1-A4",
                "id": "1wk9uS2xyAezI6Vel-ge-1Bx2I97s39M1"
              },
              {
                "label": "Tài liệu",
                "id": "1VuEXosueonzaD9FiW8j-Uktm9TfPC4uu"
              }
            ]
          },
          {
            "num": 21,
            "title": "Phần 2 - Câu 1-5 - T1-A4",
            "topicTitle": "T1-A4 – Khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "1WnoY_sGE2_SLZpEbkJFNBHo7kGkvS_zT",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-A4",
                "id": "1wk9uS2xyAezI6Vel-ge-1Bx2I97s39M1"
              },
              {
                "label": "Tài liệu",
                "id": "1VuEXosueonzaD9FiW8j-Uktm9TfPC4uu"
              }
            ]
          },
          {
            "num": 22,
            "title": "Phần 3 - Câu 6-15 - T1-A4",
            "topicTitle": "T1-A4 – Khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "1_EGA8OgZ5LUhpdwkdxQSdnDIeCPLj7yg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-A4",
                "id": "1wk9uS2xyAezI6Vel-ge-1Bx2I97s39M1"
              },
              {
                "label": "Tài liệu",
                "id": "1VuEXosueonzaD9FiW8j-Uktm9TfPC4uu"
              }
            ]
          },
          {
            "num": 23,
            "title": "Phần 2 - Câu 3-10 - T1-A5",
            "topicTitle": "T1-A5 - Ứng dụng đạo hàm giải toán thực tiễn",
            "videoId": "1PgkG5NdcMfOxilyaXRLaqQ9eag45ZBh2",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-A5",
                "id": "1n2YnEpA44pAPC-0rdCt3OHhxhATI7Qgk"
              },
              {
                "label": "Tài liệu",
                "id": "1PgDP5jwCj9Fp2ibHqRlmP1Hyac06mmfR"
              }
            ]
          },
          {
            "num": 24,
            "title": "T1-A5 – Phần 1 - Lý thuyết + câu 1-2 - T1-A5",
            "topicTitle": "T1-A5 - Ứng dụng đạo hàm giải toán thực tiễn",
            "videoId": "1wVBYyTGvRwqUpUlNptayiD-ORu3F6BF-",
            "durationSeconds": 3827,
            "docs": [
              {
                "label": "Bản viết tay - T1-A5",
                "id": "1n2YnEpA44pAPC-0rdCt3OHhxhATI7Qgk"
              },
              {
                "label": "Tài liệu",
                "id": "1PgDP5jwCj9Fp2ibHqRlmP1Hyac06mmfR"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_6_4",
        "title": "CHƯƠNG 2 - TỌA ĐỘ VECTO",
        "lessons": [
          {
            "num": 25,
            "title": "Phần 1 - Lý thuyết - T1-B1",
            "topicTitle": "T1-B1 - Vecto trong không gian",
            "videoId": "1fwWaqn1WFk1yVGglN6km-51CZkwKm7lC",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B1",
                "id": "1Q9zs3339TyXyIVqmQVUaJ_3pt9NrPVYf"
              },
              {
                "label": "Tài liệu",
                "id": "12aLXuJvNk6h3ve_ZpVVh27PZCX4A6Amm"
              }
            ]
          },
          {
            "num": 26,
            "title": "Phần 2 - Bài tập T1-B1",
            "topicTitle": "T1-B1 - Vecto trong không gian",
            "videoId": "1dfgg329la8TiSr4KKy605_ll9UFMk8z9",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B1",
                "id": "1Q9zs3339TyXyIVqmQVUaJ_3pt9NrPVYf"
              },
              {
                "label": "Tài liệu",
                "id": "12aLXuJvNk6h3ve_ZpVVh27PZCX4A6Amm"
              }
            ]
          },
          {
            "num": 27,
            "title": "Phần 3 - Bài tập T1-B1 - Câu 19-27",
            "topicTitle": "T1-B1 - Vecto trong không gian",
            "videoId": "1_k4Elmgx6PjqT2bniLusZnt0kiYPgdx6",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B1",
                "id": "1Q9zs3339TyXyIVqmQVUaJ_3pt9NrPVYf"
              },
              {
                "label": "Tài liệu",
                "id": "12aLXuJvNk6h3ve_ZpVVh27PZCX4A6Amm"
              }
            ]
          },
          {
            "num": 28,
            "title": "Phần 1 - Lý thuyết - T1-B2",
            "topicTitle": "T1-B2 - Tọa độ vecto",
            "videoId": "1xhJqM_-YEVuAAIyd8WMvmtgaj9e-nWRe",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B2",
                "id": "12RR01P-W5vf-Ar2T0WNd6Kd2fE4Alur3"
              },
              {
                "label": "Tài liệu",
                "id": "12sIv6IOJeRlnizcaZEENthltvrkaH2ZH"
              }
            ]
          },
          {
            "num": 29,
            "title": "Phần 2 bài tập - T1-B2",
            "topicTitle": "T1-B2 - Tọa độ vecto",
            "videoId": "1rnfo8RgMx7TbxXjO0CnqoCq-RqVTizGg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B2",
                "id": "12RR01P-W5vf-Ar2T0WNd6Kd2fE4Alur3"
              },
              {
                "label": "Tài liệu",
                "id": "12sIv6IOJeRlnizcaZEENthltvrkaH2ZH"
              }
            ]
          },
          {
            "num": 30,
            "title": "Phần 1 - lý thuyết - T1-B3",
            "topicTitle": "T1-B3 BIỂU THỨC TỌA ĐỘ CÁC PHÉP TOÁN VEC",
            "videoId": "193lqew-1iU0UXrrHDdEdpgw4bNrVeCaw",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B3",
                "id": "1ZHJjMmkuN8b9uMZR-3N8y9lt4yksInrp"
              },
              {
                "label": "Tài liệu",
                "id": "1EnjOr6OXm_wlr607a9P23LRKy_ku0WCG"
              }
            ]
          },
          {
            "num": 31,
            "title": "Phần 2 - Bài tập - T1-B3",
            "topicTitle": "T1-B3 BIỂU THỨC TỌA ĐỘ CÁC PHÉP TOÁN VEC",
            "videoId": "1vvhqsl8zo7ZViis1VNMM7cllAw0ze1kn",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B3",
                "id": "1ZHJjMmkuN8b9uMZR-3N8y9lt4yksInrp"
              },
              {
                "label": "Tài liệu",
                "id": "1EnjOr6OXm_wlr607a9P23LRKy_ku0WCG"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_6_5",
        "title": "CHƯƠNG 3 - THỐNG KÊ",
        "lessons": [
          {
            "num": 32,
            "title": "T1-C1 - Phần 1 - Lý thuyết",
            "topicTitle": "T1-C1 Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm",
            "videoId": "11MVEwYbdfFQO1K5Ke-jaApW-fBSxoiZl",
            "durationSeconds": 4801,
            "docs": [
              {
                "label": "Bản viết tay - T1-C1 - Phần 1 - Lý thuyết",
                "id": "1OTo5OhvvvRXkwPaCM89vZSahfjJ-62lT"
              },
              {
                "label": "Bản viết tay T1-C1 - Phần 2 bài tập",
                "id": "1OCUyJE3Ql-nxKPNsS6IIoQzBkvzmZyeS"
              },
              {
                "label": "T1-C1 - Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm",
                "id": "1CcCFlx4cGpIFXJ0wiXLSrZB3F1v0yNAO"
              }
            ]
          },
          {
            "num": 33,
            "title": "T1-C1 Phần 2 - bài tập",
            "topicTitle": "T1-C1 Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm",
            "videoId": "1lhdUXj63NlNzOQKYZtlUAbWt_NehNsBk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-C1 - Phần 1 - Lý thuyết",
                "id": "1OTo5OhvvvRXkwPaCM89vZSahfjJ-62lT"
              },
              {
                "label": "Bản viết tay T1-C1 - Phần 2 bài tập",
                "id": "1OCUyJE3Ql-nxKPNsS6IIoQzBkvzmZyeS"
              },
              {
                "label": "T1-C1 - Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm",
                "id": "1CcCFlx4cGpIFXJ0wiXLSrZB3F1v0yNAO"
              }
            ]
          },
          {
            "num": 34,
            "title": "T1-C2 - Phần 1 - Lý thuyết + ví dụ",
            "topicTitle": "T1-C2 Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm",
            "videoId": "1CCiSTAgWScf0LUdOcI4kCv65Dwam7JwQ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-C2 - Phần 1",
                "id": "1jMQX5ubUUQ9XI7SErct0IqGwu-tcxx_B"
              },
              {
                "label": "Bản viết tay T1-C2 - Phần 2",
                "id": "1UPLemYBpwiVV3Vc0Zmw3nsSNqo4rclM1"
              },
              {
                "label": "T1-C2 - Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm",
                "id": "1B40N8CBEV3gysY_afwtO0w31znJgvBl3"
              }
            ]
          },
          {
            "num": 35,
            "title": "T1-C2 - Phần 2 - Bài tập",
            "topicTitle": "T1-C2 Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm",
            "videoId": "1CN01XMvPq2PJkmgKJZVNBpcBSnl9KU91",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-C2 - Phần 1",
                "id": "1jMQX5ubUUQ9XI7SErct0IqGwu-tcxx_B"
              },
              {
                "label": "Bản viết tay T1-C2 - Phần 2",
                "id": "1UPLemYBpwiVV3Vc0Zmw3nsSNqo4rclM1"
              },
              {
                "label": "T1-C2 - Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm",
                "id": "1B40N8CBEV3gysY_afwtO0w31znJgvBl3"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_6_6",
        "title": "CHƯƠNG 4 - NGUYÊN HÀM TÍCH PHÂN",
        "lessons": [
          {
            "num": 36,
            "title": "Phần 1 - Lý thuyết - T1-D1",
            "topicTitle": "T1-D1 - Mở đầu về nguyên hàm tích phân",
            "videoId": "1oEfgcMieelYLmopWTO18H2od0w6zm0Qk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1ZY1Gu1gpC2-qlqa5X6gY1gFxHT3Hyvoa"
              },
              {
                "label": "T1-D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1bqea3DYYlBzBAf--agOzN-jC6qDuuB-r"
              }
            ]
          },
          {
            "num": 37,
            "title": "Phần 2 - Tích phân - T1-D1",
            "topicTitle": "T1-D1 - Mở đầu về nguyên hàm tích phân",
            "videoId": "1kKIjn7xHyc1l73tBvZwIEitRida_MeWl",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1ZY1Gu1gpC2-qlqa5X6gY1gFxHT3Hyvoa"
              },
              {
                "label": "T1-D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1bqea3DYYlBzBAf--agOzN-jC6qDuuB-r"
              }
            ]
          },
          {
            "num": 38,
            "title": "Phần 3 - T1-D1",
            "topicTitle": "T1-D1 - Mở đầu về nguyên hàm tích phân",
            "videoId": "1YRVpg8y2bVfxpOssc1WfmAA0TFmDpdDg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1ZY1Gu1gpC2-qlqa5X6gY1gFxHT3Hyvoa"
              },
              {
                "label": "T1-D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1bqea3DYYlBzBAf--agOzN-jC6qDuuB-r"
              }
            ]
          },
          {
            "num": 39,
            "title": "Phần 4 - Câu 12-18 - T1D1",
            "topicTitle": "T1-D1 - Mở đầu về nguyên hàm tích phân",
            "videoId": "1i1A8YhZ_BEjsJStqr8XMoubQfGFqStmP",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1ZY1Gu1gpC2-qlqa5X6gY1gFxHT3Hyvoa"
              },
              {
                "label": "T1-D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1bqea3DYYlBzBAf--agOzN-jC6qDuuB-r"
              }
            ]
          },
          {
            "num": 40,
            "title": "Bổ trợ T1-D1 - Ôn tập về nguyên hàm tích phân",
            "topicTitle": "Bổ trợ T1-D1 - Ôn tập về nguyên hàm tích phân",
            "videoId": "1PAS_OapIGJVmA1misTvJj_rYbn1LkS14",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "[Bổ trợ T1-D1] – 1. Tài liệu – Bổ trợ T1-D1",
                "id": "1AMJru78rC8TjhFgV3kamrzP3Bs_soDgO"
              },
              {
                "label": "[Bổ trợ T1-D1] – 2. Bản viết tay – Bổ trợ T1-D1",
                "id": "169y7Y7UniX3Rj1M3wdIZt_o_hsWC82gh"
              }
            ]
          },
          {
            "num": 41,
            "title": "Phần 1 - Diện tích - T1-D2",
            "topicTitle": "T1-D2 - Ứng dụng hình học của tích phân",
            "videoId": "1QuixXBDxCRRVeLWXrva-aDIqSeT_ULqU",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-D2 - Ứng dụng hình học của tích phân",
                "id": "1-S9xnxK0zYCQo7DQ-lD1tT1W_Mo5F5bz"
              },
              {
                "label": "T1-D2 - Ứng dụng hình học của tích phân",
                "id": "15LCJUAw8EIU4owvTq9ljA6lAS0L2agaN"
              }
            ]
          },
          {
            "num": 42,
            "title": "Phần 2 - Lý thuyết thể tích - T1-D2",
            "topicTitle": "T1-D2 - Ứng dụng hình học của tích phân",
            "videoId": "1A1bRarp31ouCO5igR1buY39bemo67lU9",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-D2 - Ứng dụng hình học của tích phân",
                "id": "1-S9xnxK0zYCQo7DQ-lD1tT1W_Mo5F5bz"
              },
              {
                "label": "T1-D2 - Ứng dụng hình học của tích phân",
                "id": "15LCJUAw8EIU4owvTq9ljA6lAS0L2agaN"
              }
            ]
          },
          {
            "num": 43,
            "title": "Phần 3 - Bài tập - T1-D2",
            "topicTitle": "T1-D2 - Ứng dụng hình học của tích phân",
            "videoId": "1wgyOAU_rFF2kcDKmACOYuJJn6FESAm4t",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-D2 - Ứng dụng hình học của tích phân",
                "id": "1-S9xnxK0zYCQo7DQ-lD1tT1W_Mo5F5bz"
              },
              {
                "label": "T1-D2 - Ứng dụng hình học của tích phân",
                "id": "15LCJUAw8EIU4owvTq9ljA6lAS0L2agaN"
              }
            ]
          },
          {
            "num": 44,
            "title": "Bổ trợ - T1-D2",
            "topicTitle": "Bổ trợ - T1-D2",
            "videoId": "1Ks8nLOOzagIHVwZqexOOMopt94SFHLs_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đề ôn tập T1-D2",
                "id": "1BSi3WbhP60kB26O-9zyGK93cP10u8yOF"
              },
              {
                "label": "handout - Bổ trợ T1-D2 đề 01",
                "id": "10MKFfocnnCjVifopgjbFSVCVi5OLLJ_I"
              }
            ]
          },
          {
            "num": 45,
            "title": "Bổ trợ T1-D2 (đề 2) - Ứng dụng hình học của tích phân",
            "topicTitle": "Bổ trợ T1-D2 (đề 2) - Ứng dụng hình học của tích phân",
            "videoId": "1Ba9feu_vHhneoIQVq94dDdaXvVifOxmX",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bổ trợ T1-D2 đề 02 - Ứng dụng hình học của tích phân",
                "id": "10GIPpjVaKTPt0PXqAMgmgS1EU8Qimain"
              },
              {
                "label": "handover - Bài tập bổ trợ T1-D2 phần 2",
                "id": "1v7qrsoPF0LjbdayfrrDhwghSQcPEbWWb"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_6_7",
        "title": "CHƯƠNG 5 - OXYZ",
        "lessons": [
          {
            "num": 46,
            "title": "Ôn tập T1-E1 - Phương trình mặt phẳng",
            "topicTitle": "Ôn tập T1-E1 - Phương trình mặt phẳng",
            "videoId": "1E3OvDwrwZrlo_-pg4uaPr-Wli77FWPGa",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - Ôn tập T1-E1",
                "id": "1Dn4tCJ-GhV2z4c1IEOO2VW4moHZMo2bW"
              },
              {
                "label": "Ôn tập T1-E1 - Phương trình mặt phẳng",
                "id": "1nNDCRPZV5ETTtMOPV88P7ksWB6Tqnf-s"
              }
            ]
          },
          {
            "num": 47,
            "title": "Ôn tập T1-E2 - Phương trình đường thẳng",
            "topicTitle": "Ôn tập T1-E2 - Phương trình đường thẳng",
            "videoId": "1QQdBX_FxrQnZ6LsDpiUtjKB5f1w5jUeA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - ôn tập T1E2 - Phương trình đường thẳng",
                "id": "11hwDEI3qjZ1JeT5qhuLZtl7UTnP4STa5"
              },
              {
                "label": "Ôn tập T1E2 - Phương trình đường thẳng",
                "id": "1Dozh3hv4K9RbNo-OEy_IYU0WCwRySeJp"
              }
            ]
          },
          {
            "num": 48,
            "title": "T1-E1 - Phương trình mặt phẳng - Phần 1 - Lý thuyết và câu 1-8",
            "topicTitle": "T1-E1: Phương trình mặt phẳng",
            "videoId": "1T3EqjRfm2atZttVyMhGIorAZn7Z4SM60",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E1 - Phương trình mặt phẳng",
                "id": "1xhfijV4G9muXTd2mrNGC8YFchEdMGpUr"
              },
              {
                "label": "Tài liệu",
                "id": "19jqGamTtOknBlQlo5YYuA-WRtOfb6Mc3"
              }
            ]
          },
          {
            "num": 49,
            "title": "T1-E1 - Phương trình mặt phẳng - phần 2 - câu 9-20",
            "topicTitle": "T1-E1: Phương trình mặt phẳng",
            "videoId": "1HOsroVsA4OStunJmuWm-Z9kswyOwYIOi",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E1 - Phương trình mặt phẳng",
                "id": "1xhfijV4G9muXTd2mrNGC8YFchEdMGpUr"
              },
              {
                "label": "Tài liệu",
                "id": "19jqGamTtOknBlQlo5YYuA-WRtOfb6Mc3"
              }
            ]
          },
          {
            "num": 50,
            "title": "T1-E1 - Phương trình mặt phẳng - Phần 1 - Lý thuyết và câu 1-8",
            "topicTitle": "T1-E1: Phương trình mặt phẳng",
            "videoId": "1j15tQjTYaQGT3uFiD-A5K1bWicxSaFKJ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E1 - Phương trình mặt phẳng",
                "id": "16ZuRfxWQWlP_fmrbeMlccS8Zf7XfV8L_"
              },
              {
                "label": "Tài liệu",
                "id": "1oOzf_2fMsBEBbuXimuLN9Wyq7XBiQqGL"
              }
            ]
          },
          {
            "num": 51,
            "title": "T1-E1 - Phương trình mặt phẳng - phần 2 - câu 9-20",
            "topicTitle": "T1-E1: Phương trình mặt phẳng",
            "videoId": "1wjAnN4cJDPdjthmL94ss-TAlaB9Etvek",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E1 - Phương trình mặt phẳng",
                "id": "16ZuRfxWQWlP_fmrbeMlccS8Zf7XfV8L_"
              },
              {
                "label": "Tài liệu",
                "id": "1oOzf_2fMsBEBbuXimuLN9Wyq7XBiQqGL"
              }
            ]
          },
          {
            "num": 52,
            "title": "Phần 1 - Lý thuyết và câu 1-10 - T1-E2",
            "topicTitle": "T1-E2: Phương trình đường thẳng",
            "videoId": "1fAdYGCezfIIC2Vui3NEjmEb5NZSXERlf",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E2 - Phương trình đường thẳng",
                "id": "1wfKw4xpm2Ms3Wnk2r2O-VnWwz03smY_O"
              },
              {
                "label": "Tài liệu",
                "id": "1rvTBb1cC746UUbQT6hF7vhENzZOmDS9_"
              }
            ]
          },
          {
            "num": 53,
            "title": "Phần 2 - Câu 11-20 - T1E2",
            "topicTitle": "T1-E2: Phương trình đường thẳng",
            "videoId": "1gEk_bKcBWtENATwCjL2nc8OqWOvoZrRr",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E2 - Phương trình đường thẳng",
                "id": "1wfKw4xpm2Ms3Wnk2r2O-VnWwz03smY_O"
              },
              {
                "label": "Tài liệu",
                "id": "1rvTBb1cC746UUbQT6hF7vhENzZOmDS9_"
              }
            ]
          },
          {
            "num": 54,
            "title": "Phần 1 - Lý thuyết và câu 1-10 - T1-E2",
            "topicTitle": "T1-E2: Phương trình đường thẳng",
            "videoId": "1cYDeYWOWwby7mHfJ47BqyR2XV-hBVrZU",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E2 - Phương trình đường thẳng",
                "id": "1d1xJSMtVEqKgYD1NIQRtcWsUPjA_9U_C"
              },
              {
                "label": "Tài liệu",
                "id": "1-EniHy-sLjJnVDSHvf3uP4umVwim43Mw"
              }
            ]
          },
          {
            "num": 55,
            "title": "Phần 2 - Câu 11-20 - T1E2",
            "topicTitle": "T1-E2: Phương trình đường thẳng",
            "videoId": "1BwEFkGfra7dIvxeVQH4cPjmGjCkcf2jy",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E2 - Phương trình đường thẳng",
                "id": "1d1xJSMtVEqKgYD1NIQRtcWsUPjA_9U_C"
              },
              {
                "label": "Tài liệu",
                "id": "1-EniHy-sLjJnVDSHvf3uP4umVwim43Mw"
              }
            ]
          },
          {
            "num": 56,
            "title": "T1-E3 - Công thức tính góc trong không gian",
            "topicTitle": "T1-E3 - Công thức tính góc trong không gian",
            "videoId": "1G3Tjusc-YGMCsrB14fxK6ppZdevakDw4",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1E3 - Công thức tính góc trong không gian",
                "id": "1nB5VDPWpCpttkDzth-i5HUy3qQsuXs9X"
              },
              {
                "label": "T1-E3 - Công thức tính góc trong không gian",
                "id": "1UbTMbGvhl_iz5pu6q6NDRERvCKzvDAp5"
              }
            ]
          },
          {
            "num": 57,
            "title": "T1-E4 - Phương trình mặt cầu",
            "topicTitle": "T1-E4 - Phương trình mặt cầu",
            "videoId": "1P3-i7aU4OHKAtSVj0mkPAYyyvcTM7Gy0",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1E4 - Phương trình mặt cầu",
                "id": "1fuZMg8MfSu-IJ92qyWay3H85UWYAJvzo"
              },
              {
                "label": "T1-E4 - Phương trình mặt cầu",
                "id": "1B7m6pVEhGwKbD59-kpqW6YG0t3CFpvdU"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_6_8",
        "title": "CHƯƠNG 6 - XÁC SUẤT CÓ ĐIỀU KIỆN (MÃ F)",
        "lessons": [
          {
            "num": 58,
            "title": "T1F1 - Phần 1 - Xác suất có điều kiện",
            "topicTitle": "T1-F1 - Xác suất có điều kiện",
            "videoId": "1nmNHv96CnM9QD0yLx-HAZafLJztIjClM",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1F1 - Xác suất có điều kiện",
                "id": "1lsdvrYcKX-99yYpMVbNS376c28utNXG1"
              },
              {
                "label": "T1-F1 - Xác suất có điều kiện",
                "id": "1b-4535UqjXQQQqw4xpBzV0Isgl_IAL3D"
              }
            ]
          },
          {
            "num": 59,
            "title": "T1F1 - Phần 2 - Xác suất có điều kiện",
            "topicTitle": "T1-F1 - Xác suất có điều kiện",
            "videoId": "1x2xVAtB5tcSn5iZT4kASb4DL-zfIthdU",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1F1 - Xác suất có điều kiện",
                "id": "1lsdvrYcKX-99yYpMVbNS376c28utNXG1"
              },
              {
                "label": "T1-F1 - Xác suất có điều kiện",
                "id": "1b-4535UqjXQQQqw4xpBzV0Isgl_IAL3D"
              }
            ]
          },
          {
            "num": 60,
            "title": "T1F2_P01_Lý thuyết_Công thức Bayes",
            "topicTitle": "T1-F2 - Công thức xác suất toàn phần, công thức Bayes",
            "videoId": "1kPNIzBm6uN3rB48y6qMAY-zYfE1h3_JQ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1F2 - Công thức Bayes",
                "id": "1HRw0bZhsZcsl7byA0Lz_gdn7E1D_Nh-0"
              },
              {
                "label": "T1-F2 - Công thức xác suất toàn phần và công thức Bayes",
                "id": "13wecQ7XMYhZwygTJmFhHPT9fIMIo81eq"
              }
            ]
          },
          {
            "num": 61,
            "title": "T1F2_P02_Bài tập_Công thức Bayes",
            "topicTitle": "T1-F2 - Công thức xác suất toàn phần, công thức Bayes",
            "videoId": "1hpjKeZqHqbxvN48TgDmGCSocPnDcAyD8",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1F2 - Công thức Bayes",
                "id": "1HRw0bZhsZcsl7byA0Lz_gdn7E1D_Nh-0"
              },
              {
                "label": "T1-F2 - Công thức xác suất toàn phần và công thức Bayes",
                "id": "13wecQ7XMYhZwygTJmFhHPT9fIMIo81eq"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_6_9",
        "title": "X. CHƯƠNG X - TEST",
        "lessons": [
          {
            "num": 62,
            "title": "T1-X1 - Test đơn điệu, cực trị, Min Max",
            "topicTitle": "T1-X1 - Test đơn điệu, cực trị, Min Max",
            "videoId": "1iuQ4tz36XyvOAkHCUiZIy0ufhhHh4GYH",
            "durationSeconds": 2248,
            "docs": [
              {
                "label": "Bản viết tay - T1-X1",
                "id": "1XODtbmS2RGhluMB09m8hRp1zTCgAszg0"
              },
              {
                "label": "Tài liệu",
                "id": "1Ls8UCME_ykTA4GGWA5BBCFTSIg63wYIn"
              }
            ]
          },
          {
            "num": 63,
            "title": "T1-X2 - Test tổng ôn Hàm Số",
            "topicTitle": "T1-X2 - Test tổng ôn Hàm Số",
            "videoId": "10dqLxI5JON2whjz9QhMKNrl-x7NyfaWw",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X2",
                "id": "1c7Pagy8jKS1Lu4UO2MVw-2hwgbr7oUT0"
              },
              {
                "label": "Tài liệu",
                "id": "1oO9EbonuYMRt1jkz4WzgdlFnEyDnMT5Y"
              }
            ]
          },
          {
            "num": 64,
            "title": "T1-X3 - Kiểm tra KSCL Hè tháng 5 năm 202",
            "topicTitle": "T1-X3 - Kiểm tra KSCL Hè tháng 5 năm 202",
            "videoId": "1HbC8MIWkxgPTHUYKcDpK3MHvkpVLqYtM",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X3",
                "id": "1xKlcRwIQ8uEFd14IzonSlK_M_LGIgMul"
              },
              {
                "label": "Tài liệu - T1-X3pdf",
                "id": "1AopeM05HebI3dW6f2zOAFczav5bqk6wm"
              }
            ]
          },
          {
            "num": 65,
            "title": "T1-X4 - Kiểm tra hàm số",
            "topicTitle": "T1-X4 - Kiểm tra hàm số",
            "videoId": "1dFjLd32cph9Y-EqnyrjLo-Y19UtYz91m",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X4",
                "id": "11F6MMkog245rLZRHHHHJ-yypBWekFNa5"
              },
              {
                "label": "Đề kiểm tra - T1-X4",
                "id": "19viIeR2NXfo8XI1D63zNSEOJOCT7HTkR"
              }
            ]
          },
          {
            "num": 66,
            "title": "T1-X5 - Kiểm tra tháng 6 - Hàm số 12 - Phần 2",
            "topicTitle": "T1-X5 - Kiểm tra tháng 6 - Hàm số 12 - Phần 2",
            "videoId": "1VxmgoWsrgt-1f5BzF5qLMb-J17v4BwoU",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X5",
                "id": "1_1ZR-Odtyx0Uaystds7fKbYZ8JyRpAmV"
              },
              {
                "label": "Tài liệu",
                "id": "1AdTyj6A4HazicDXnNikPwWU7R4lbuyHR"
              }
            ]
          },
          {
            "num": 67,
            "title": "T1-X6 - Kiểm tra 20 câu Tổ Hợp Xác Suất cơ bản",
            "topicTitle": "T1-X6 - Kiểm tra 20 câu Tổ Hợp Xác Suất cơ bản",
            "videoId": "1NtkeDe6dcLJRSJ3ym-M4xtrA81x_5DY2",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X6",
                "id": "1q_zJuJ3Z1DKujhP-Tfqmpd6rrS1Vz9RM"
              },
              {
                "label": "Đề thi - T1-X6",
                "id": "17h8JJ41GpsmW5b8Cov7bRjm9aNkcm5dX"
              }
            ]
          },
          {
            "num": 68,
            "title": "T1-X7 - Kiểm tra 20 bài toán tổ hợp xác suất",
            "topicTitle": "T1-X7 - Kiểm tra 20 bài toán tổ hợp xác suất",
            "videoId": "1KPi33QruFkaHgbmg3mdokPQ0ZaqfX6md",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay T1-X7",
                "id": "17BkH4AJ1oka7Ht863_q2zTeT5MzgBs7R"
              },
              {
                "label": "Đề thi T1-X7",
                "id": "12MpWE42BoYKa04R16xY9p3glMguwdPRr"
              }
            ]
          },
          {
            "num": 69,
            "title": "T1-X8 - Đề thi thử KSCL Toán 12 lần 1",
            "topicTitle": "T1-X8 - Đề thi thử KSCL Toán 12 lần 1",
            "videoId": "1pZ6kOX9FQUzHwc_hduvaZxjj51moH0hL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X8",
                "id": "1veBj5dmlasVrz6WHKSBBD5GAbhyWddeb"
              },
              {
                "label": "Tài liệu",
                "id": "1SAHkQYVtD6AuJmJO03J7pCsQk0KWRau-"
              }
            ]
          },
          {
            "num": 70,
            "title": "T1-X9 - Đề thi thử KSCL Toán 12 lần 2",
            "topicTitle": "T1-X9 - Đề thi thử KSCL Toán 12 lần 2",
            "videoId": "1gUSeBZMujraaw7T6Qz1gJ28mFGiAdzR_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X9",
                "id": "1MLafXmnB7gTVXD7Qg2LPhKWUAigaeMfL"
              },
              {
                "label": "Tài liệu",
                "id": "1vYvHoTSClpDto1EBi7_IQxkUQk1Ga-gu"
              }
            ]
          },
          {
            "num": 71,
            "title": "T1-X10 - Đề thi thử KSCL Toán 12 lần 3",
            "topicTitle": "T1-X10 - Đề thi thử KSCL Toán 12 lần 3",
            "videoId": "1H7k4evKGSP4g8p--4pNq5zAcmJxwMV01",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-X10 - Đề thi khảo sát chất lượng Toán 12 Lần 3",
                "id": "1pFM_rM_E7ANpSChIQLex9pNxNbMv1o-t"
              },
              {
                "label": "T1-X10 - Đề thi khảo sát chất lượng Toán 12 Lần 3",
                "id": "1fEJig4Fle1OAygXgBYxA-kuOTx9YQAO5"
              }
            ]
          },
          {
            "num": 72,
            "title": "T1-X11 - Đề thi thử KSCL Toán 12 lần 4",
            "topicTitle": "T1-X11 - Đề thi thử KSCL Toán 12 lần 4",
            "videoId": "1BQ9OaYzVhAqnUuQZ1MZFHx7ml8MGIpkf",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1X11 - Thi thử lần 4",
                "id": "1FlJfxP6i2KgoIZQDlHsH9vg58aOwAI6X"
              },
              {
                "label": "T1X11 - Đề thi thử khảo sát chất lượng lớp 12 - Lần 4",
                "id": "1vKozpnjezYsuhaYnIbWs2TSPnr5x3EQS"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "c7",
    "groupTitle": "KHOÁ T1 NỀN TẢNG TOÁN 12",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--khoa-t1-nen-tang-toan-12",
    "chapters": [
      {
        "id": "ch_toan_dvd_7_1",
        "title": "TOÁN 11 - CHƯƠNG 5 - GIỚI HẠN",
        "lessons": [
          {
            "num": 1,
            "title": "Phần 1 - Lý thuyết + Câu 1-25 - T1-Toán",
            "topicTitle": "T1-Toán 11-Bài 5.1 - Tổng ôn giới hạn, h",
            "videoId": "1LnwWFEbo79c7ISKBu3K9BKd9sijYca7A",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-Toán 11 - Bài 5.1",
                "id": "11IMbdQrZGR1J4WxrEBfxZBEpwDemnq3H"
              },
              {
                "label": "Tài liệu",
                "id": "1p99qzPfTRDuImSdDb9D6faZ6LVthOpoa"
              }
            ]
          },
          {
            "num": 2,
            "title": "T1-Toán 11 - Tổng ôn giới hạn hàm số - hàm số liên tục - Phần 2 - Chữa bài tập",
            "topicTitle": "T1-Toán 11-Bài 5.1 - Tổng ôn giới hạn, h",
            "videoId": "1RsMqXeXg8JmBZR90zn3rSsWYL-3HfjFF",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-Toán 11 - Bài 5.1",
                "id": "11IMbdQrZGR1J4WxrEBfxZBEpwDemnq3H"
              },
              {
                "label": "Tài liệu",
                "id": "1p99qzPfTRDuImSdDb9D6faZ6LVthOpoa"
              }
            ]
          },
          {
            "num": 3,
            "title": "Phần 2 - Bài tập - T1-Toán 11-Bài 9.1",
            "topicTitle": "T1-Toán 11-Bài 9.1 - Tổng ôn đạo hàm",
            "videoId": "1MeRsViXDkf9p1fQ2NO74J2EXL8hSGhE8",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-Toán 11 - Bài 9.1",
                "id": "1tEY27vZzm9OiewVAXv0c-lYd3kWXUy3i"
              },
              {
                "label": "T1-Toán 11 - Chương 9.1 - Tổng ôn đạo hàm",
                "id": "1aOqAF274oETw-UsIS-8gxrSG6ImJHMdc"
              }
            ]
          },
          {
            "num": 4,
            "title": "T1-Toán 11 - Chương 9.1 - Tổng ôn đạo hàm - phần 1",
            "topicTitle": "T1-Toán 11-Bài 9.1 - Tổng ôn đạo hàm",
            "videoId": "1uEV51Ze3zz6lBvrEVY9BTyAYH2Azok8K",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-Toán 11 - Bài 9.1",
                "id": "1tEY27vZzm9OiewVAXv0c-lYd3kWXUy3i"
              },
              {
                "label": "T1-Toán 11 - Chương 9.1 - Tổng ôn đạo hàm",
                "id": "1aOqAF274oETw-UsIS-8gxrSG6ImJHMdc"
              }
            ]
          },
          {
            "num": 5,
            "title": "T1-Toán 11 - Buổi 9.2 - Tổng ôn tiếp tuyến (phần bài tập)",
            "topicTitle": "T1-Toán 11-Bài 9.2 - Tổng ôn tiếp tuyến",
            "videoId": "18mHoFivKYMWp3w2Jw3pUMqD7ANsY7akv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1v8MlpNbD-7KSGJchZSgKX4nw8JIFlSmV"
              }
            ]
          },
          {
            "num": 6,
            "title": "T1-Toán 11 - Buổi 9.2 - Tổng ôn tiếp tuyến của đồ thị hàm số",
            "topicTitle": "T1-Toán 11-Bài 9.2 - Tổng ôn tiếp tuyến",
            "videoId": "10XmtsQeiF7koP028_e_ziLDWRPZIwc9y",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1v8MlpNbD-7KSGJchZSgKX4nw8JIFlSmV"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_7_2",
        "title": "CHƯƠNG 1 - HÀM SỐ",
        "lessons": [
          {
            "num": 7,
            "title": "Chương T1-A1 – Phần 1.1 - Lý thuyết+ví dụ - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1GWO8jiZ7PJwmKq6BFAGgs66vxG3j78e6",
            "durationSeconds": 5650,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1OHHAFEzj-2MKRHt4a6mw_w8NE22H-Vjl"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1_bVddAOWXT2mYTGIcI_IKoBJrhJvYv7-"
              },
              {
                "label": "Tài liệu",
                "id": "16epltJXVnX2iKbzlj-WspYObg2wGBEAe"
              }
            ]
          },
          {
            "num": 8,
            "title": "Chương T1-A1 – Phần 2 - Bổ trợ 1 - Định nghĩa đạo hàm - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1zFG3TUh_T3T-2q2XFdo7lFy5hu4DMnAL",
            "durationSeconds": 5613,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1OHHAFEzj-2MKRHt4a6mw_w8NE22H-Vjl"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1_bVddAOWXT2mYTGIcI_IKoBJrhJvYv7-"
              },
              {
                "label": "Tài liệu",
                "id": "16epltJXVnX2iKbzlj-WspYObg2wGBEAe"
              }
            ]
          },
          {
            "num": 9,
            "title": "Chương T1-A1 – Phần 3 - Bổ trợ 2 - Các quy tắc tính đạo hàm - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1edRi7VFTwMJjBw3mT9YkKFEa7Mhns3vX",
            "durationSeconds": 4430,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1OHHAFEzj-2MKRHt4a6mw_w8NE22H-Vjl"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1_bVddAOWXT2mYTGIcI_IKoBJrhJvYv7-"
              },
              {
                "label": "Tài liệu",
                "id": "16epltJXVnX2iKbzlj-WspYObg2wGBEAe"
              }
            ]
          },
          {
            "num": 10,
            "title": "Chương T1-A1 – Phần 4 - Bổ trợ 3 - Kĩ năng xét dấu đạo hàm - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1vwhJT42pwleTKdcFAMeymjxNj5GKMUEq",
            "durationSeconds": 1452,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1OHHAFEzj-2MKRHt4a6mw_w8NE22H-Vjl"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1_bVddAOWXT2mYTGIcI_IKoBJrhJvYv7-"
              },
              {
                "label": "Tài liệu",
                "id": "16epltJXVnX2iKbzlj-WspYObg2wGBEAe"
              }
            ]
          },
          {
            "num": 11,
            "title": "Phần 1.2 - Câu 1-9 - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "1SsTNmirKuI10OlykP8cvnKnpoVWBBoDO",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1OHHAFEzj-2MKRHt4a6mw_w8NE22H-Vjl"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1_bVddAOWXT2mYTGIcI_IKoBJrhJvYv7-"
              },
              {
                "label": "Tài liệu",
                "id": "16epltJXVnX2iKbzlj-WspYObg2wGBEAe"
              }
            ]
          },
          {
            "num": 12,
            "title": "Phần 1.3 - Câu 10-19 - T1-A1",
            "topicTitle": "T1-A1 – Nền tảng về tính đơn điệu và cực trị của hàm số",
            "videoId": "13N8hHlJpkkNCyjvNe6EfvJs54smLtwWV",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-A1 - Phần 1.2+1.3",
                "id": "1OHHAFEzj-2MKRHt4a6mw_w8NE22H-Vjl"
              },
              {
                "label": "Bản viết tay - T1-A1 - Phần 1",
                "id": "1_bVddAOWXT2mYTGIcI_IKoBJrhJvYv7-"
              },
              {
                "label": "Tài liệu",
                "id": "16epltJXVnX2iKbzlj-WspYObg2wGBEAe"
              }
            ]
          },
          {
            "num": 13,
            "title": "Chương T1-A2 – Bổ trợ - Kĩ năng chọn điểm rơi trong bất đẳng thức AM-GM - T1-A2",
            "topicTitle": "T1-A2 – Nền tảng về Min Max của hàm số",
            "videoId": "18mDolyEiCQZBjNMo1WjpyJHI9pU7hytp",
            "durationSeconds": 2725,
            "docs": [
              {
                "label": "Bản viết tay - Bổ trợ",
                "id": "1CUlujj2mFYNR2aiNn0Mb4GAoMuCWk5We"
              },
              {
                "label": "Bản viết tay - T1-A2",
                "id": "1qvzcnyUbPedjichvNlNY2l-91ctR5cbE"
              },
              {
                "label": "Tài liệu (#1)",
                "id": "1U9s960jgDG1Lrdd4nVsSBm_oayEMtiag"
              },
              {
                "label": "Tài liệu (#2)",
                "id": "17cJaN8epzFozHYLZTbp9DfjQQgPzcHTV"
              }
            ]
          },
          {
            "num": 14,
            "title": "Chương T1-A2 – Phần 1 - Lý thuyết - T1-A2",
            "topicTitle": "T1-A2 – Nền tảng về Min Max của hàm số",
            "videoId": "1jNk8eUaM2kslt8gLz-eMgzRln9-9jgfb",
            "durationSeconds": 2699,
            "docs": [
              {
                "label": "Bản viết tay - Bổ trợ",
                "id": "1CUlujj2mFYNR2aiNn0Mb4GAoMuCWk5We"
              },
              {
                "label": "Bản viết tay - T1-A2",
                "id": "1qvzcnyUbPedjichvNlNY2l-91ctR5cbE"
              },
              {
                "label": "Tài liệu (#1)",
                "id": "1U9s960jgDG1Lrdd4nVsSBm_oayEMtiag"
              },
              {
                "label": "Tài liệu (#2)",
                "id": "17cJaN8epzFozHYLZTbp9DfjQQgPzcHTV"
              }
            ]
          },
          {
            "num": 15,
            "title": "Chương T1-A2 – Phần 2 - Câu 1-6 - T1-A2",
            "topicTitle": "T1-A2 – Nền tảng về Min Max của hàm số",
            "videoId": "13sxdxcRP0ovUqVwtn9UL5YnsVwffDTdS",
            "durationSeconds": 2824,
            "docs": [
              {
                "label": "Bản viết tay - Bổ trợ",
                "id": "1CUlujj2mFYNR2aiNn0Mb4GAoMuCWk5We"
              },
              {
                "label": "Bản viết tay - T1-A2",
                "id": "1qvzcnyUbPedjichvNlNY2l-91ctR5cbE"
              },
              {
                "label": "Tài liệu (#1)",
                "id": "1U9s960jgDG1Lrdd4nVsSBm_oayEMtiag"
              },
              {
                "label": "Tài liệu (#2)",
                "id": "17cJaN8epzFozHYLZTbp9DfjQQgPzcHTV"
              }
            ]
          },
          {
            "num": 16,
            "title": "Chương T1-A2 – Phần 3 - Câu 7-12 - T1-A2",
            "topicTitle": "T1-A2 – Nền tảng về Min Max của hàm số",
            "videoId": "1wfGeRjkeOBUsFyacG4cDLc015_0YAao1",
            "durationSeconds": 3653,
            "docs": [
              {
                "label": "Bản viết tay - Bổ trợ",
                "id": "1CUlujj2mFYNR2aiNn0Mb4GAoMuCWk5We"
              },
              {
                "label": "Bản viết tay - T1-A2",
                "id": "1qvzcnyUbPedjichvNlNY2l-91ctR5cbE"
              },
              {
                "label": "Tài liệu (#1)",
                "id": "1U9s960jgDG1Lrdd4nVsSBm_oayEMtiag"
              },
              {
                "label": "Tài liệu (#2)",
                "id": "17cJaN8epzFozHYLZTbp9DfjQQgPzcHTV"
              }
            ]
          },
          {
            "num": 17,
            "title": "Chương T1-A3 – Phần 1 - Lý thuyết - T1-A3",
            "topicTitle": "T1-A3 – Nền tảng về tiệm cận của đồ thị hàm số",
            "videoId": "1rxaudAlQQ_W2moZVQIDoZu4r8dfWJLbE",
            "durationSeconds": 3589,
            "docs": [
              {
                "label": "Bản viết tay - T1-A3",
                "id": "1QUQCojg1jQqZD8QBjoYzbF_My8iX3yoe"
              },
              {
                "label": "Tài liệu",
                "id": "1df3kraonzJ8qN4quJZFPT-TFA99MoSoV"
              }
            ]
          },
          {
            "num": 18,
            "title": "Chương T1-A3 – Phần 2 - Bài tập - T1-A3",
            "topicTitle": "T1-A3 – Nền tảng về tiệm cận của đồ thị hàm số",
            "videoId": "1oZKvzmlaFGeQyzdHWSfV3sAfCMJJasRG",
            "durationSeconds": 4503,
            "docs": [
              {
                "label": "Bản viết tay - T1-A3",
                "id": "1QUQCojg1jQqZD8QBjoYzbF_My8iX3yoe"
              },
              {
                "label": "Tài liệu",
                "id": "1df3kraonzJ8qN4quJZFPT-TFA99MoSoV"
              }
            ]
          },
          {
            "num": 19,
            "title": "Chương T1-A4 – Phần 1 - Lý thuyết - T1-A4",
            "topicTitle": "T1-A4 – Khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "102ADHL65mK2POZzKxXaTiZn8K4kSxHaz",
            "durationSeconds": 4648,
            "docs": [
              {
                "label": "Bản viết tay - T1-A4",
                "id": "1rBTvMHFKR1BslOYDIjRDePNW4uTg98XO"
              },
              {
                "label": "Tài liệu",
                "id": "15bZGs3sy0fcXeHEq6vj9yUvkSFPNuCMu"
              }
            ]
          },
          {
            "num": 20,
            "title": "Phần 2 - Câu 1-5 - T1-A4",
            "topicTitle": "T1-A4 – Khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "1HNL_9GadUfaQgV5tR9dM814h5NfIC-n-",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-A4",
                "id": "1rBTvMHFKR1BslOYDIjRDePNW4uTg98XO"
              },
              {
                "label": "Tài liệu",
                "id": "15bZGs3sy0fcXeHEq6vj9yUvkSFPNuCMu"
              }
            ]
          },
          {
            "num": 21,
            "title": "Phần 3 - Câu 6-15 - T1-A4",
            "topicTitle": "T1-A4 – Khảo sát sự biến thiên và vẽ đồ thị hàm số",
            "videoId": "1N2-hnFHIJvs0C3hcPpmJ8EALCU8gxD6P",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-A4",
                "id": "1rBTvMHFKR1BslOYDIjRDePNW4uTg98XO"
              },
              {
                "label": "Tài liệu",
                "id": "15bZGs3sy0fcXeHEq6vj9yUvkSFPNuCMu"
              }
            ]
          },
          {
            "num": 22,
            "title": "Phần 2 - Câu 3-10 - T1-A5",
            "topicTitle": "T1-A5 - Ứng dụng đạo hàm giải toán thực tiễn",
            "videoId": "1PKRSHMTPVTnBieQhyYfEmIq8gXOHqRpi",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-A5",
                "id": "1PMZsAiVTmYptXLcEpeOI9UQFOSbssA1q"
              },
              {
                "label": "Tài liệu",
                "id": "1Ot7vhlw8gpM_SJ1t3pzUndLEysiQ7-gd"
              }
            ]
          },
          {
            "num": 23,
            "title": "T1-A5 – Phần 1 - Lý thuyết + câu 1-2 - T1-A5",
            "topicTitle": "T1-A5 - Ứng dụng đạo hàm giải toán thực tiễn",
            "videoId": "1CiBKXyXdtr_v6cBXlkR6OMdkjdLc0Wed",
            "durationSeconds": 3827,
            "docs": [
              {
                "label": "Bản viết tay - T1-A5",
                "id": "1PMZsAiVTmYptXLcEpeOI9UQFOSbssA1q"
              },
              {
                "label": "Tài liệu",
                "id": "1Ot7vhlw8gpM_SJ1t3pzUndLEysiQ7-gd"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_7_3",
        "title": "CHƯƠNG 2 - TỌA ĐỘ VECTO",
        "lessons": [
          {
            "num": 24,
            "title": "Phần 1 - Lý thuyết - T1-B1",
            "topicTitle": "T1-B1 - Vecto trong không gian",
            "videoId": "1DQeU8fQ8sIAAX3fDOvPgy_cs4s3FkXVy",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B1",
                "id": "15aFU58b5XKWMXOboanx0HieXShlaBSP8"
              },
              {
                "label": "Tài liệu",
                "id": "19RtfEX-0hsNp_33YHi1S8ZDCCV7DVYyE"
              }
            ]
          },
          {
            "num": 25,
            "title": "Phần 2 - Bài tập T1-B1",
            "topicTitle": "T1-B1 - Vecto trong không gian",
            "videoId": "11WGcjWaS2M-DdG9B_sm3WLrCGitEXTT4",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B1",
                "id": "15aFU58b5XKWMXOboanx0HieXShlaBSP8"
              },
              {
                "label": "Tài liệu",
                "id": "19RtfEX-0hsNp_33YHi1S8ZDCCV7DVYyE"
              }
            ]
          },
          {
            "num": 26,
            "title": "Phần 3 - Bài tập T1-B1 - Câu 19-27",
            "topicTitle": "T1-B1 - Vecto trong không gian",
            "videoId": "1K1Dr8SZ4t00jChuaheknKRvq640vJBcT",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B1",
                "id": "15aFU58b5XKWMXOboanx0HieXShlaBSP8"
              },
              {
                "label": "Tài liệu",
                "id": "19RtfEX-0hsNp_33YHi1S8ZDCCV7DVYyE"
              }
            ]
          },
          {
            "num": 27,
            "title": "Phần 1 - Lý thuyết - T1-B2",
            "topicTitle": "T1-B2 - Tọa độ vecto",
            "videoId": "1kDKx1Ec4aEVN-4eOBGwsWl7ET9PaEMjv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B2",
                "id": "1HvWXZPeOOHSsU34UWF8o4h_AWH7jt4ub"
              },
              {
                "label": "Tài liệu",
                "id": "1hWPekMF6nU1SKjQkOzsyaLh5B5KEgMxJ"
              }
            ]
          },
          {
            "num": 28,
            "title": "Phần 2 bài tập - T1-B2",
            "topicTitle": "T1-B2 - Tọa độ vecto",
            "videoId": "1aDjpRSRwmW5I5lxuFQO_OWbeV3pFDcgn",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B2",
                "id": "1HvWXZPeOOHSsU34UWF8o4h_AWH7jt4ub"
              },
              {
                "label": "Tài liệu",
                "id": "1hWPekMF6nU1SKjQkOzsyaLh5B5KEgMxJ"
              }
            ]
          },
          {
            "num": 29,
            "title": "Phần 1 - lý thuyết - T1-B3",
            "topicTitle": "T1-B3 BIỂU THỨC TỌA ĐỘ CÁC PHÉP TOÁN VEC",
            "videoId": "1DFD1ZDcvo7BCEDq2qcsblLfVk9Xcg2nF",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B3",
                "id": "1l2NZXcEpzT4ie-SvO5CiCD8ErAKAZ4Fc"
              },
              {
                "label": "Tài liệu",
                "id": "18MnFXSHWcasLpU_RmpP0q4QApq8RL7VG"
              }
            ]
          },
          {
            "num": 30,
            "title": "Phần 2 - Bài tập - T1-B3",
            "topicTitle": "T1-B3 BIỂU THỨC TỌA ĐỘ CÁC PHÉP TOÁN VEC",
            "videoId": "14eJnbcb8Xgs2DOxT9Iv_JqcrfLl2IMmZ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-B3",
                "id": "1l2NZXcEpzT4ie-SvO5CiCD8ErAKAZ4Fc"
              },
              {
                "label": "Tài liệu",
                "id": "18MnFXSHWcasLpU_RmpP0q4QApq8RL7VG"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_7_4",
        "title": "CHƯƠNG 3 - THỐNG KÊ",
        "lessons": [
          {
            "num": 31,
            "title": "T1-C1 - Phần 1 - Lý thuyết",
            "topicTitle": "T1-C1 Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm",
            "videoId": "1Qf94tXspm-2uMTVahlommSkUz5hkngoE",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-C1 - Phần 1 - Lý thuyết",
                "id": "1YI8TG3yg_apncZITPYvuLcwDmq2909RU"
              },
              {
                "label": "Bản viết tay T1-C1 - Phần 2 bài tập",
                "id": "1UA0RAE3hfwoVQyHMih8jAa5NYE60H6bN"
              },
              {
                "label": "T1-C1 - Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm",
                "id": "14i8SORzzgC9ee7XMw2Sgqwkb6cfPnxVK"
              }
            ]
          },
          {
            "num": 32,
            "title": "T1-C1 Phần 2 - bài tập",
            "topicTitle": "T1-C1 Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm",
            "videoId": "1lPb22qhSGxd1SLJh2rYMXAP83QtCf3ql",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-C1 - Phần 1 - Lý thuyết",
                "id": "1YI8TG3yg_apncZITPYvuLcwDmq2909RU"
              },
              {
                "label": "Bản viết tay T1-C1 - Phần 2 bài tập",
                "id": "1UA0RAE3hfwoVQyHMih8jAa5NYE60H6bN"
              },
              {
                "label": "T1-C1 - Các số đặc trưng đo xu thế trung tâm của mẫu số liệu ghép nhóm",
                "id": "14i8SORzzgC9ee7XMw2Sgqwkb6cfPnxVK"
              }
            ]
          },
          {
            "num": 33,
            "title": "T1-C2 - Phần 1 - Lý thuyết + ví dụ",
            "topicTitle": "T1-C2 Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm",
            "videoId": "1kjUaK0BCw4_c_VicOOZf8Ez0lbtx5NSz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-C2 - Phần 1",
                "id": "1tFLgKTLJdg7nLlPyY_OUVkhL60TjBMs5"
              },
              {
                "label": "Bản viết tay T1-C2 - Phần 2",
                "id": "1YhO3DoUUyH2mjGQQviNN0iwz5MCG6KHu"
              },
              {
                "label": "T1-C2 - Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm",
                "id": "1hr6TUv92f2ahUSaOy5fuEtwmVO0Bw4kf"
              }
            ]
          },
          {
            "num": 34,
            "title": "T1-C2 - Phần 2 - Bài tập",
            "topicTitle": "T1-C2 Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm",
            "videoId": "19eostsGjImQT-bMrVm78xr4VtfAyWprs",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-C2 - Phần 1",
                "id": "1tFLgKTLJdg7nLlPyY_OUVkhL60TjBMs5"
              },
              {
                "label": "Bản viết tay T1-C2 - Phần 2",
                "id": "1YhO3DoUUyH2mjGQQviNN0iwz5MCG6KHu"
              },
              {
                "label": "T1-C2 - Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm",
                "id": "1hr6TUv92f2ahUSaOy5fuEtwmVO0Bw4kf"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_7_5",
        "title": "CHƯƠNG 4 - NGUYÊN HÀM TÍCH PHÂN",
        "lessons": [
          {
            "num": 35,
            "title": "Phần 1 - Lý thuyết - T1-D1",
            "topicTitle": "T1-D1 - Mở đầu về nguyên hàm tích phân",
            "videoId": "1-ODkkJawJ40j4abmi2hoKVp4FbED1Rt-",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1Jl9yXm3LLE-_1pXuOM1ywtvMLwf2VLX7"
              },
              {
                "label": "T1-D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1sm70-V_Pc2ZjBvbB7Q6qdvdg3kXXv3Tz"
              }
            ]
          },
          {
            "num": 36,
            "title": "Phần 2 - Tích phân - T1-D1",
            "topicTitle": "T1-D1 - Mở đầu về nguyên hàm tích phân",
            "videoId": "1YmCH-HgUErtR2PNyZdqWS-c6U9RhrTjr",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1Jl9yXm3LLE-_1pXuOM1ywtvMLwf2VLX7"
              },
              {
                "label": "T1-D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1sm70-V_Pc2ZjBvbB7Q6qdvdg3kXXv3Tz"
              }
            ]
          },
          {
            "num": 37,
            "title": "Phần 3 - T1-D1",
            "topicTitle": "T1-D1 - Mở đầu về nguyên hàm tích phân",
            "videoId": "1kziZpLF99wk_cUQ-BLTbXP1-wVFevyvV",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1Jl9yXm3LLE-_1pXuOM1ywtvMLwf2VLX7"
              },
              {
                "label": "T1-D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1sm70-V_Pc2ZjBvbB7Q6qdvdg3kXXv3Tz"
              }
            ]
          },
          {
            "num": 38,
            "title": "Phần 4 - Câu 12-18 - T1D1",
            "topicTitle": "T1-D1 - Mở đầu về nguyên hàm tích phân",
            "videoId": "10uLYG9fcZ_oEqZxfkDG58_CPXGZa93OD",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1Jl9yXm3LLE-_1pXuOM1ywtvMLwf2VLX7"
              },
              {
                "label": "T1-D1 - Mở đầu về nguyên hàm tích phân",
                "id": "1sm70-V_Pc2ZjBvbB7Q6qdvdg3kXXv3Tz"
              }
            ]
          },
          {
            "num": 39,
            "title": "Bổ trợ T1-D1 - Ôn tập về nguyên hàm tích phân",
            "topicTitle": "Bổ trợ T1-D1 - Ôn tập về nguyên hàm tích phân",
            "videoId": "1DL8e98JG9avuNe5cST0nBPkpqDEjxguA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "[Bổ trợ T1-D1] – 1. Tài liệu – Bổ trợ T1-D1",
                "id": "1gAs5kz8oQsVbynr_EL3RFS1rmb7TOK6g"
              },
              {
                "label": "[Bổ trợ T1-D1] – 2. Bản viết tay – Bổ trợ T1-D1",
                "id": "1X8m3xyAdOMGBBrBxey0LdvrwIHNvyKDw"
              }
            ]
          },
          {
            "num": 40,
            "title": "Phần 1 - Diện tích - T1-D2",
            "topicTitle": "T1-D2 - Ứng dụng hình học của tích phân",
            "videoId": "1DnRYOFtOL5y0ZAjHFjXYzWN-kt-6xvho",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-D2 - Ứng dụng hình học của tích phân",
                "id": "1ucK1jEKkRjgoyOh9Ov1T_wrUy0UQh0Ky"
              },
              {
                "label": "T1-D2 - Ứng dụng hình học của tích phân",
                "id": "1xsmZJBsE794x9Wv5NdYF70oyhwV1Mkhm"
              }
            ]
          },
          {
            "num": 41,
            "title": "Phần 2 - Lý thuyết thể tích - T1-D2",
            "topicTitle": "T1-D2 - Ứng dụng hình học của tích phân",
            "videoId": "1HqbQOto12Sa1wt4Y8XiMLfQSPoNPFEuP",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-D2 - Ứng dụng hình học của tích phân",
                "id": "1ucK1jEKkRjgoyOh9Ov1T_wrUy0UQh0Ky"
              },
              {
                "label": "T1-D2 - Ứng dụng hình học của tích phân",
                "id": "1xsmZJBsE794x9Wv5NdYF70oyhwV1Mkhm"
              }
            ]
          },
          {
            "num": 42,
            "title": "Phần 3 - Bài tập - T1-D2",
            "topicTitle": "T1-D2 - Ứng dụng hình học của tích phân",
            "videoId": "15o8YmmF7mhU_ZOf7YkXqJuZvXNQoqIlG",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-D2 - Ứng dụng hình học của tích phân",
                "id": "1ucK1jEKkRjgoyOh9Ov1T_wrUy0UQh0Ky"
              },
              {
                "label": "T1-D2 - Ứng dụng hình học của tích phân",
                "id": "1xsmZJBsE794x9Wv5NdYF70oyhwV1Mkhm"
              }
            ]
          },
          {
            "num": 43,
            "title": "Bổ trợ - T1-D2",
            "topicTitle": "Bổ trợ - T1-D2",
            "videoId": "1wD3knPhbKrO2lsvJJ3D16NjoL6f2Z3ol",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đề ôn tập T1-D2",
                "id": "1q2jrZuy0y3g-FuH482d0pQiQxjHiEzeY"
              },
              {
                "label": "handout - Bổ trợ T1-D2 đề 01",
                "id": "1fG29LpIMsyq4dwcmAH9kzNZLdU0woA8R"
              }
            ]
          },
          {
            "num": 44,
            "title": "Bổ trợ T1-D2 (đề 2) - Ứng dụng hình học của tích phân",
            "topicTitle": "Bổ trợ T1-D2 (đề 2) - Ứng dụng hình học của tích phân",
            "videoId": "1PKbYGiSXasApwNL5WzbJhbPJ1Wp_nfoK",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bổ trợ T1-D2 đề 02 - Ứng dụng hình học của tích phân",
                "id": "1dF0LELvJDEPUiPj_epRajWe3_jjYoM9Y"
              },
              {
                "label": "handover - Bài tập bổ trợ T1-D2 phần 2",
                "id": "1jtvooqKUbycC1I8UCxw5MFkN1HAoMZAN"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_7_6",
        "title": "CHƯƠNG 5 - OXYZ",
        "lessons": [
          {
            "num": 45,
            "title": "Ôn tập T1-E1 - Phương trình mặt phẳng",
            "topicTitle": "Ôn tập T1-E1 - Phương trình mặt phẳng",
            "videoId": "1qMVpUZax6wwN_pPKuNbE64HRkpN8mryo",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - Ôn tập T1-E1",
                "id": "1Y0uOS1jwCaS7_J6-dvIMRBvJBv3NbBN4"
              },
              {
                "label": "Ôn tập T1-E1 - Phương trình mặt phẳng",
                "id": "1_JVbqy2QJA8d9NSJhgQIIkNx5jJJICS8"
              }
            ]
          },
          {
            "num": 46,
            "title": "Ôn tập T1-E2 - Phương trình đường thẳng",
            "topicTitle": "Ôn tập T1-E2 - Phương trình đường thẳng",
            "videoId": "19jlHIGFecDL30SV2KhrDFSy8s8qCeIgy",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - ôn tập T1E2 - Phương trình đường thẳng",
                "id": "1JztqacRgDZLtLFFUq23hgl2H1zWRmC0E"
              },
              {
                "label": "Ôn tập T1E2 - Phương trình đường thẳng",
                "id": "1fOiR6nar2668bUw1H_WYtTl6VqY7fzZ8"
              }
            ]
          },
          {
            "num": 47,
            "title": "T1-E1 - Phương trình mặt phẳng - Phần 1 - Lý thuyết và câu 1-8",
            "topicTitle": "T1-E1: Phương trình mặt phẳng",
            "videoId": "1JHCJCD44kCdLrK8_UCGCLE9HXJpooJ4T",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E1 - Phương trình mặt phẳng",
                "id": "1rouTt2C4cJyGt4zFqZimMcKcP_L9cFlw"
              },
              {
                "label": "Tài liệu",
                "id": "100HcJdYa49SwZODcDaHDmIQc-iGEJpFu"
              }
            ]
          },
          {
            "num": 48,
            "title": "T1-E1 - Phương trình mặt phẳng - phần 2 - câu 9-20",
            "topicTitle": "T1-E1: Phương trình mặt phẳng",
            "videoId": "1JnOJ30ucL_tf5qfIWpuav2yWmeKeUu5I",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E1 - Phương trình mặt phẳng",
                "id": "1rouTt2C4cJyGt4zFqZimMcKcP_L9cFlw"
              },
              {
                "label": "Tài liệu",
                "id": "100HcJdYa49SwZODcDaHDmIQc-iGEJpFu"
              }
            ]
          },
          {
            "num": 49,
            "title": "Phần 1 - Lý thuyết và câu 1-10 - T1-E2",
            "topicTitle": "T1-E2: Phương trình đường thẳng",
            "videoId": "1TgGkt0j7BoCWnR3ppBNBxr3Jp53fe97Y",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E2 - Phương trình đường thẳng",
                "id": "1G4ODGQQ5mZJwtDCHI631DodVNHaFme-o"
              },
              {
                "label": "Tài liệu",
                "id": "1VDInOWsrCYcVRQbhLgco2N2sAodzg-17"
              }
            ]
          },
          {
            "num": 50,
            "title": "Phần 2 - Câu 11-20 - T1E2",
            "topicTitle": "T1-E2: Phương trình đường thẳng",
            "videoId": "166vHY9TeGMWtE88uJl5pUuVxNN0aG_9J",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-E2 - Phương trình đường thẳng",
                "id": "1G4ODGQQ5mZJwtDCHI631DodVNHaFme-o"
              },
              {
                "label": "Tài liệu",
                "id": "1VDInOWsrCYcVRQbhLgco2N2sAodzg-17"
              }
            ]
          },
          {
            "num": 51,
            "title": "T1-E3 - Công thức tính góc trong không gian",
            "topicTitle": "T1-E3 - Công thức tính góc trong không gian",
            "videoId": "1VZBtXpY1WX68s3N_zSwf0kUbyBkDS4fE",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1E3 - Công thức tính góc trong không gian",
                "id": "1de01CexcBvv-OMr3x9hnsrdQkuAmwmhn"
              },
              {
                "label": "T1-E3 - Công thức tính góc trong không gian",
                "id": "1XPMAKyJfxyR2ICdO03w9dxY63E441WDv"
              }
            ]
          },
          {
            "num": 52,
            "title": "T1-E4 - Phương trình mặt cầu",
            "topicTitle": "T1-E4 - Phương trình mặt cầu",
            "videoId": "1jEqYjdmqw5O6rLyY_0g-ejyrjwZpBqyw",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1E4 - Phương trình mặt cầu",
                "id": "1cDmTiPIR3DyB29PzTyNg49R44tdaN9OY"
              },
              {
                "label": "T1-E4 - Phương trình mặt cầu",
                "id": "1ZBEUQXD46MToDf6Zstc-Zax9MT_orH4z"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_7_7",
        "title": "CHƯƠNG 6 - XÁC SUẤT CÓ ĐIỀU KIỆN (MÃ F)",
        "lessons": [
          {
            "num": 53,
            "title": "T1F1 - Phần 1 - Xác suất có điều kiện",
            "topicTitle": "T1-F1 - Xác suất có điều kiện",
            "videoId": "1w5wj6CMcsD_qZZAL2lQmeNbjoviYM3Vq",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1F1 - Xác suất có điều kiện",
                "id": "1u_836kFt4DFyauhU948ANQ8qWNSf5gPZ"
              },
              {
                "label": "T1-F1 - Xác suất có điều kiện",
                "id": "1WdoYeeumiOiLdDCCZN-BB-IQi9QeCk_M"
              }
            ]
          },
          {
            "num": 54,
            "title": "T1F1 - Phần 2 - Xác suất có điều kiện",
            "topicTitle": "T1-F1 - Xác suất có điều kiện",
            "videoId": "1w2BDKIWYrGOGCzE0-ZL7NTOsIu8eQfLL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1F1 - Xác suất có điều kiện",
                "id": "1u_836kFt4DFyauhU948ANQ8qWNSf5gPZ"
              },
              {
                "label": "T1-F1 - Xác suất có điều kiện",
                "id": "1WdoYeeumiOiLdDCCZN-BB-IQi9QeCk_M"
              }
            ]
          },
          {
            "num": 55,
            "title": "T1F2_P01_Lý thuyết_Công thức Bayes",
            "topicTitle": "T1-F2 - Công thức xác suất toàn phần, công thức Bayes",
            "videoId": "1RCwgHg87abMPTx_nFAEKRLUujsSqBopu",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1F2 - Công thức Bayes",
                "id": "140hvvDkFC0C31klEnixYfjCiyA0Vat2Z"
              },
              {
                "label": "T1-F2 - Công thức xác suất toàn phần và công thức Bayes",
                "id": "1XGQOzLqaEBNakri89FfSJMrEfzar3vbV"
              }
            ]
          },
          {
            "num": 56,
            "title": "T1F2_P02_Bài tập_Công thức Bayes",
            "topicTitle": "T1-F2 - Công thức xác suất toàn phần, công thức Bayes",
            "videoId": "1t8jEppZ5kxNE5OW0FkQOavrCClGiciDx",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1F2 - Công thức Bayes",
                "id": "140hvvDkFC0C31klEnixYfjCiyA0Vat2Z"
              },
              {
                "label": "T1-F2 - Công thức xác suất toàn phần và công thức Bayes",
                "id": "1XGQOzLqaEBNakri89FfSJMrEfzar3vbV"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_7_8",
        "title": "X. CHƯƠNG X - TEST",
        "lessons": [
          {
            "num": 57,
            "title": "T1-X1 - Test đơn điệu, cực trị, Min Max",
            "topicTitle": "T1-X1 - Test đơn điệu, cực trị, Min Max",
            "videoId": "1FfMq1uREMMwuAsSkyToYJ93MI60Fp_Li",
            "durationSeconds": 2248,
            "docs": [
              {
                "label": "Bản viết tay - T1-X1",
                "id": "1mHtAZ41TYjw0wEhsCDXWtoxfcghHTGIC"
              },
              {
                "label": "Tài liệu",
                "id": "1XWbuSY5Dld3qVXcRZK2P-v9jv6zl40r9"
              }
            ]
          },
          {
            "num": 58,
            "title": "T1-X2 - Test tổng ôn Hàm Số",
            "topicTitle": "T1-X2 - Test tổng ôn Hàm Số",
            "videoId": "1lWiI1KNAuFw26yewGakhJPpQJmPW00hF",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X2",
                "id": "1BMf1F_siG_9iLAj5072wls4Z4IQyvFIt"
              },
              {
                "label": "Tài liệu",
                "id": "1aMJ9JD5f-f74017FL5Mr5ptb1CpNi_tp"
              }
            ]
          },
          {
            "num": 59,
            "title": "T1-X3 - Kiểm tra KSCL Hè tháng 5 năm 202",
            "topicTitle": "T1-X3 - Kiểm tra KSCL Hè tháng 5 năm 202",
            "videoId": "1nXVMqxcgu4GwJkpoKERu6WOCioFg2FSs",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X3",
                "id": "1PX_M5cxeHWdh62m35WCgb4wdtny8y1s7"
              },
              {
                "label": "Tài liệu",
                "id": "1rdYWl3CAENggp2wO7knEie8tqDiiHcal"
              }
            ]
          },
          {
            "num": 60,
            "title": "T1-X4 - Kiểm tra hàm số",
            "topicTitle": "T1-X4 - Kiểm tra hàm số",
            "videoId": "11aigtvEogkqDRN1-Mxp9DsggtxYB_PEv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X4",
                "id": "1OJ2UrZBHDZUp--NRMWKzp1NFcyLo-dRe"
              },
              {
                "label": "Đề kiểm tra - T1-X4",
                "id": "15y-dWN-gys-ifY0bGkbjglfDbkXinkUi"
              }
            ]
          },
          {
            "num": 61,
            "title": "T1-X5 - Kiểm tra tháng 6 - Hàm số 12 - Phần 2",
            "topicTitle": "T1-X5 - Kiểm tra tháng 6 - Hàm số 12 - Phần 2",
            "videoId": "1CiwCO4N9wZUwe4FDYT10z7qMi6oNJEYD",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X5",
                "id": "1Xo61cqqk7Q0oYDrXr8gFJTqH8HEhkLyu"
              },
              {
                "label": "Tài liệu",
                "id": "1pyLlqCAoBdo4FNrcrqbVKbCyEjdmRPSz"
              }
            ]
          },
          {
            "num": 62,
            "title": "T1-X6 - Kiểm tra 20 câu Tổ Hợp Xác Suất cơ bản",
            "topicTitle": "T1-X6 - Kiểm tra 20 câu Tổ Hợp Xác Suất cơ bản",
            "videoId": "1hrvSjdZ6OTVcUe4K64Q3B1LMqP-6auRA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X6",
                "id": "1TmXgsSYI8XTvYdCrVjouA6i4-X8eiKo4"
              },
              {
                "label": "Đề thi - T1-X6",
                "id": "1NYIolqx5VskUVes2vTuhsN9gYqU-7GfE"
              }
            ]
          },
          {
            "num": 63,
            "title": "T1-X7 - Kiểm tra 20 bài toán tổ hợp xác suất",
            "topicTitle": "T1-X7 - Kiểm tra 20 bài toán tổ hợp xác suất",
            "videoId": "1wess661d1bFGZN3c01qL2VtCQzJupO7w",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay T1-X7",
                "id": "1NLX7_lJUyobcJvqWeXpAqyTuvMBTRpN5"
              },
              {
                "label": "Đề thi T1-X7",
                "id": "1gaZcCWJ20dfjuoUWgVQhnTdsj14sLaok"
              }
            ]
          },
          {
            "num": 64,
            "title": "T1-X8 - Đề thi thử KSCL Toán 12 lần 1",
            "topicTitle": "T1-X8 - Đề thi thử KSCL Toán 12 lần 1",
            "videoId": "1hDOoWRTRaOISwIuu0XCb66_ZhxSE2scG",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X8",
                "id": "1LN9yVo3VvsKENRXk8X8EmQwZmVzA073A"
              },
              {
                "label": "Tài liệu",
                "id": "1Be_OtjABrOYkdt688Ir2ExB3y0Bwg2P9"
              }
            ]
          },
          {
            "num": 65,
            "title": "T1-X9 - Đề thi thử KSCL Toán 12 lần 2",
            "topicTitle": "T1-X9 - Đề thi thử KSCL Toán 12 lần 2",
            "videoId": "1a8w80x6CnvT2wVR38MMIbqKMmeLtPINb",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay - T1-X9",
                "id": "13PPZkjyDhAtvo4w7RSU3zHsObffTkY9v"
              },
              {
                "label": "Tài liệu",
                "id": "10xVCqsUcmhu2GmDyjGPBZJizhaTGGplu"
              }
            ]
          },
          {
            "num": 66,
            "title": "T1-X10 - Đề thi thử KSCL Toán 12 lần 3",
            "topicTitle": "T1-X10 - Đề thi thử KSCL Toán 12 lần 3",
            "videoId": "1X8bKKjMjfcSGGY3fqd-wcUvVpX5hTUu5",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1-X10 - Đề thi khảo sát chất lượng Toán 12 Lần 3",
                "id": "1mqol_0NhVHgCZeJBi9ixYZtMCZcaQhGv"
              },
              {
                "label": "T1-X10 - Đề thi khảo sát chất lượng Toán 12 Lần 3",
                "id": "1B-yPTThqY6AmEbbNZZMfJnINAWVI7U_M"
              }
            ]
          },
          {
            "num": 67,
            "title": "T1-X11 - Đề thi thử KSCL Toán 12 lần 4",
            "topicTitle": "T1-X11 - Đề thi thử KSCL Toán 12 lần 4",
            "videoId": "137PVWxBSv_1DR_SDBRL4-F6NP6Ai3kZg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - T1X11 - Thi thử lần 4",
                "id": "1enQzPNhyqnXu5-lOHEgy3ydT90V5eysM"
              },
              {
                "label": "T1X11 - Đề thi thử khảo sát chất lượng lớp 12 - Lần 4",
                "id": "1r9NVzYWAUHqYBOIvqaw9z3j4NKzUHejN"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "c8",
    "groupTitle": "LỘ TRÌNH T2 - THÔNG HIỂU VÀ VẬN DỤNG",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--lo-trinh-t2-thong-hieu-va-van-dung-2",
    "chapters": [
      {
        "id": "ch_toan_dvd_8_1",
        "title": "BÀI HỌC & TÀI LIỆU CHUNG",
        "lessons": [
          {
            "num": 1,
            "title": "Hướng dẫn học và thông tin quan trọng cần nắm",
            "topicTitle": "Hướng dẫn học và thông tin quan trọng cần nắm",
            "videoId": "1oAF1QZJKy7Ni0lXpGFga5bt4vlhCMAhc",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_toan_dvd_8_2",
        "title": "CHƯƠNG 1 - HÀM SỐ",
        "lessons": [
          {
            "num": 2,
            "title": "Kĩ năng T2-A1.1 - Xét dấu tam thức bậc hai",
            "topicTitle": "T2-A1 Tính đơn điệu và cực trị của hàm số",
            "videoId": "1wKhybP6EZ-3Vwnxe-3ZSJlyzY0mtwm1I",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A1 từ 1 tới 4",
                "id": "1Kh8wx_zj1_nIf5_c0EpPV4sT9zZj_3fO"
              },
              {
                "label": "Phần 1",
                "id": "1qkVWannRsgV96wOlMmu6D34A5nnbUxBn"
              },
              {
                "label": "Phần 2",
                "id": "1MD5-tHGshjBDYG9U8fulAD6cSyWFSCGO"
              },
              {
                "label": "Phần 3",
                "id": "1NtCtSso30WBrbC5QIQBkhetNgHzBtf6R"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1npTumI73khEl0aNoIUfoLjfh4B4FxLFW"
              }
            ]
          },
          {
            "num": 3,
            "title": "Kĩ năng T2-A1.2 - Xét dấu tích các nhị thức bậc nhất",
            "topicTitle": "T2-A1 Tính đơn điệu và cực trị của hàm số",
            "videoId": "1W3twC48Pw5i9llOlRFjgt7TWvCyhS4GB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A1 từ 1 tới 4",
                "id": "1Kh8wx_zj1_nIf5_c0EpPV4sT9zZj_3fO"
              },
              {
                "label": "Phần 1",
                "id": "1qkVWannRsgV96wOlMmu6D34A5nnbUxBn"
              },
              {
                "label": "Phần 2",
                "id": "1MD5-tHGshjBDYG9U8fulAD6cSyWFSCGO"
              },
              {
                "label": "Phần 3",
                "id": "1NtCtSso30WBrbC5QIQBkhetNgHzBtf6R"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1npTumI73khEl0aNoIUfoLjfh4B4FxLFW"
              }
            ]
          },
          {
            "num": 4,
            "title": "Kĩ năng T2-A1.3 - Phác họa đồ thị trị tuyệt đối tổng",
            "topicTitle": "T2-A1 Tính đơn điệu và cực trị của hàm số",
            "videoId": "1vV3XrNOOPi-pP-QcUMjlWYvtcNsPx33F",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A1 từ 1 tới 4",
                "id": "1Kh8wx_zj1_nIf5_c0EpPV4sT9zZj_3fO"
              },
              {
                "label": "Phần 1",
                "id": "1qkVWannRsgV96wOlMmu6D34A5nnbUxBn"
              },
              {
                "label": "Phần 2",
                "id": "1MD5-tHGshjBDYG9U8fulAD6cSyWFSCGO"
              },
              {
                "label": "Phần 3",
                "id": "1NtCtSso30WBrbC5QIQBkhetNgHzBtf6R"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1npTumI73khEl0aNoIUfoLjfh4B4FxLFW"
              }
            ]
          },
          {
            "num": 5,
            "title": "Kĩ năng T2-A1.4 - Đồ thị hàm số trị tuyệt đối",
            "topicTitle": "T2-A1 Tính đơn điệu và cực trị của hàm số",
            "videoId": "1aIzho54C0bJ-C-VsxGcKTi7VVsxnaY2o",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A1 từ 1 tới 4",
                "id": "1Kh8wx_zj1_nIf5_c0EpPV4sT9zZj_3fO"
              },
              {
                "label": "Phần 1",
                "id": "1qkVWannRsgV96wOlMmu6D34A5nnbUxBn"
              },
              {
                "label": "Phần 2",
                "id": "1MD5-tHGshjBDYG9U8fulAD6cSyWFSCGO"
              },
              {
                "label": "Phần 3",
                "id": "1NtCtSso30WBrbC5QIQBkhetNgHzBtf6R"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1npTumI73khEl0aNoIUfoLjfh4B4FxLFW"
              }
            ]
          },
          {
            "num": 6,
            "title": "T2-A1 - Phần 2 - Các dạng toán và bài tập trên lớp",
            "topicTitle": "T2-A1 Tính đơn điệu và cực trị của hàm số",
            "videoId": "1mUAmp3E1R1EK1Uf7l6Od5YhwmGP6w2Rd",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A1 từ 1 tới 4",
                "id": "1Kh8wx_zj1_nIf5_c0EpPV4sT9zZj_3fO"
              },
              {
                "label": "Phần 1",
                "id": "1qkVWannRsgV96wOlMmu6D34A5nnbUxBn"
              },
              {
                "label": "Phần 2",
                "id": "1MD5-tHGshjBDYG9U8fulAD6cSyWFSCGO"
              },
              {
                "label": "Phần 3",
                "id": "1NtCtSso30WBrbC5QIQBkhetNgHzBtf6R"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1npTumI73khEl0aNoIUfoLjfh4B4FxLFW"
              }
            ]
          },
          {
            "num": 7,
            "title": "T2-A1 - Phần 3.1 - Chữa đề 1",
            "topicTitle": "T2-A1 Tính đơn điệu và cực trị của hàm số",
            "videoId": "1bkj2sohmYr8Fzbnua9N10nm83EY0h31B",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A1 từ 1 tới 4",
                "id": "1Kh8wx_zj1_nIf5_c0EpPV4sT9zZj_3fO"
              },
              {
                "label": "Phần 1",
                "id": "1qkVWannRsgV96wOlMmu6D34A5nnbUxBn"
              },
              {
                "label": "Phần 2",
                "id": "1MD5-tHGshjBDYG9U8fulAD6cSyWFSCGO"
              },
              {
                "label": "Phần 3",
                "id": "1NtCtSso30WBrbC5QIQBkhetNgHzBtf6R"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1npTumI73khEl0aNoIUfoLjfh4B4FxLFW"
              }
            ]
          },
          {
            "num": 8,
            "title": "T2-A1 - Phần 3.2 - Chữa đề 2",
            "topicTitle": "T2-A1 Tính đơn điệu và cực trị của hàm số",
            "videoId": "1xesCRJVVB7uSTrq-eo-bdImq8RfJSZHG",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A1 từ 1 tới 4",
                "id": "1Kh8wx_zj1_nIf5_c0EpPV4sT9zZj_3fO"
              },
              {
                "label": "Phần 1",
                "id": "1qkVWannRsgV96wOlMmu6D34A5nnbUxBn"
              },
              {
                "label": "Phần 2",
                "id": "1MD5-tHGshjBDYG9U8fulAD6cSyWFSCGO"
              },
              {
                "label": "Phần 3",
                "id": "1NtCtSso30WBrbC5QIQBkhetNgHzBtf6R"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1npTumI73khEl0aNoIUfoLjfh4B4FxLFW"
              }
            ]
          },
          {
            "num": 9,
            "title": "T2-A1- Phần 1 - Lý thuyết + ví dụ",
            "topicTitle": "T2-A1 Tính đơn điệu và cực trị của hàm số",
            "videoId": "1COtdSwZrGsXHHqJ7yjK-S--ygr0hlwrB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A1 từ 1 tới 4",
                "id": "1Kh8wx_zj1_nIf5_c0EpPV4sT9zZj_3fO"
              },
              {
                "label": "Phần 1",
                "id": "1qkVWannRsgV96wOlMmu6D34A5nnbUxBn"
              },
              {
                "label": "Phần 2",
                "id": "1MD5-tHGshjBDYG9U8fulAD6cSyWFSCGO"
              },
              {
                "label": "Phần 3",
                "id": "1NtCtSso30WBrbC5QIQBkhetNgHzBtf6R"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1npTumI73khEl0aNoIUfoLjfh4B4FxLFW"
              }
            ]
          },
          {
            "num": 10,
            "title": "Kĩ năng T2-A2.1 - Đúng với mọi và có nghiệm",
            "topicTitle": "T2-A2 Giá trị lớn nhất và nhỏ nhất của hàm số",
            "videoId": "1LdaHCSI4uJxWoPCPiZGA4fuydQQlcikA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "phần 1 và phần 2",
                "id": "1LVPFyGplz2vfkEeb9OY-m1LRI8eDxmEZ"
              },
              {
                "label": "Phần 1 và phần 2",
                "id": "1CmQNoChOZwT2za2MFM3M7730TaWAOaLg"
              },
              {
                "label": "Phần 3",
                "id": "1Cm7QoMIwfBKfGB3n1sgdIKYg80ABAXmf"
              },
              {
                "label": "T2-A2",
                "id": "1u6gWZH-T3bIs_REEyHqhBKRh84pHX5Mp"
              }
            ]
          },
          {
            "num": 11,
            "title": "Kĩ năng T2-A2.2 - chức năng table và ddx của casio",
            "topicTitle": "T2-A2 Giá trị lớn nhất và nhỏ nhất của hàm số",
            "videoId": "1tt2m21ILeh82abSBQQp7BJUZNOGYWCyu",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "phần 1 và phần 2",
                "id": "1LVPFyGplz2vfkEeb9OY-m1LRI8eDxmEZ"
              },
              {
                "label": "Phần 1 và phần 2",
                "id": "1CmQNoChOZwT2za2MFM3M7730TaWAOaLg"
              },
              {
                "label": "Phần 3",
                "id": "1Cm7QoMIwfBKfGB3n1sgdIKYg80ABAXmf"
              },
              {
                "label": "T2-A2",
                "id": "1u6gWZH-T3bIs_REEyHqhBKRh84pHX5Mp"
              }
            ]
          },
          {
            "num": 12,
            "title": "T2-A2 - Phần 1 - Lý thuyết + ví dụ",
            "topicTitle": "T2-A2 Giá trị lớn nhất và nhỏ nhất của hàm số",
            "videoId": "1eOaI1GQ58gDHGAkKb1TRkxKkY3LRhGiX",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "phần 1 và phần 2",
                "id": "1LVPFyGplz2vfkEeb9OY-m1LRI8eDxmEZ"
              },
              {
                "label": "Phần 1 và phần 2",
                "id": "1CmQNoChOZwT2za2MFM3M7730TaWAOaLg"
              },
              {
                "label": "Phần 3",
                "id": "1Cm7QoMIwfBKfGB3n1sgdIKYg80ABAXmf"
              },
              {
                "label": "T2-A2",
                "id": "1u6gWZH-T3bIs_REEyHqhBKRh84pHX5Mp"
              }
            ]
          },
          {
            "num": 13,
            "title": "T2-A2 - Phần 2 - Bài tập trên lớp",
            "topicTitle": "T2-A2 Giá trị lớn nhất và nhỏ nhất của hàm số",
            "videoId": "1krzRpJCKKMjxfREliXlODSLcdkjdOJsz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "phần 1 và phần 2",
                "id": "1LVPFyGplz2vfkEeb9OY-m1LRI8eDxmEZ"
              },
              {
                "label": "Phần 1 và phần 2",
                "id": "1CmQNoChOZwT2za2MFM3M7730TaWAOaLg"
              },
              {
                "label": "Phần 3",
                "id": "1Cm7QoMIwfBKfGB3n1sgdIKYg80ABAXmf"
              },
              {
                "label": "T2-A2",
                "id": "1u6gWZH-T3bIs_REEyHqhBKRh84pHX5Mp"
              }
            ]
          },
          {
            "num": 14,
            "title": "T2-A2 - Phần 3.1 - Chữa đề 1",
            "topicTitle": "T2-A2 Giá trị lớn nhất và nhỏ nhất của hàm số",
            "videoId": "1lyGhW7YZDcWtsSUCBbVj6YV6931AKt8m",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "phần 1 và phần 2",
                "id": "1LVPFyGplz2vfkEeb9OY-m1LRI8eDxmEZ"
              },
              {
                "label": "Phần 1 và phần 2",
                "id": "1CmQNoChOZwT2za2MFM3M7730TaWAOaLg"
              },
              {
                "label": "Phần 3",
                "id": "1Cm7QoMIwfBKfGB3n1sgdIKYg80ABAXmf"
              },
              {
                "label": "T2-A2",
                "id": "1u6gWZH-T3bIs_REEyHqhBKRh84pHX5Mp"
              }
            ]
          },
          {
            "num": 15,
            "title": "T2-A2 - Phần 3.2 - Chữa đề 2",
            "topicTitle": "T2-A2 Giá trị lớn nhất và nhỏ nhất của hàm số",
            "videoId": "1O4Jfdp0aZa-OlIRQo3nURdv3A2eNsd_S",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "phần 1 và phần 2",
                "id": "1LVPFyGplz2vfkEeb9OY-m1LRI8eDxmEZ"
              },
              {
                "label": "Phần 1 và phần 2",
                "id": "1CmQNoChOZwT2za2MFM3M7730TaWAOaLg"
              },
              {
                "label": "Phần 3",
                "id": "1Cm7QoMIwfBKfGB3n1sgdIKYg80ABAXmf"
              },
              {
                "label": "T2-A2",
                "id": "1u6gWZH-T3bIs_REEyHqhBKRh84pHX5Mp"
              }
            ]
          },
          {
            "num": 16,
            "title": "Kĩ năng T2-A3.1 - Chia đa thức và quy tắ",
            "topicTitle": "T2-A3 Tiệm cận của đồ thị hàm số",
            "videoId": "1eRRfvil8i2HxhpO1jSjMHAL4LL6Q-8D7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-A3",
                "id": "143fMVitJ2R1CVqj7IE99Hux2VCP-P3HH"
              },
              {
                "label": "Đề rèn luyện 1",
                "id": "1AwYFRqUx7pH8nzRLEbPTA3pbdr3xkiI3"
              },
              {
                "label": "Phần 1 và Phần 2",
                "id": "1MPnoSB8ABos5zcirGw68LaK9ptA7CRrS"
              },
              {
                "label": "Phần 1",
                "id": "1m_rX0GKAuPtgs-6luHl9nJkFoyeOAWDC"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1y5fEzLsljez6TJ8dOIZWmHjOH_YhBq1T"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1ZUkSGE9qG_0HOgHa7j_k6e0uzi006z-x"
              }
            ]
          },
          {
            "num": 17,
            "title": "Kĩ năng T2-A3.2 - Tiệm cận xiên hàm căn",
            "topicTitle": "T2-A3 Tiệm cận của đồ thị hàm số",
            "videoId": "1UHKZHIVYw1xfRczmOXPZIH8XnkWxgEjf",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-A3",
                "id": "143fMVitJ2R1CVqj7IE99Hux2VCP-P3HH"
              },
              {
                "label": "Đề rèn luyện 1",
                "id": "1AwYFRqUx7pH8nzRLEbPTA3pbdr3xkiI3"
              },
              {
                "label": "Phần 1 và Phần 2",
                "id": "1MPnoSB8ABos5zcirGw68LaK9ptA7CRrS"
              },
              {
                "label": "Phần 1",
                "id": "1m_rX0GKAuPtgs-6luHl9nJkFoyeOAWDC"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1y5fEzLsljez6TJ8dOIZWmHjOH_YhBq1T"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1ZUkSGE9qG_0HOgHa7j_k6e0uzi006z-x"
              }
            ]
          },
          {
            "num": 18,
            "title": "T2-A3 - Phần 2 - Bài tập trên lớp",
            "topicTitle": "T2-A3 Tiệm cận của đồ thị hàm số",
            "videoId": "1vsPg4RI5ELSnZObtEB8K1nwRIklVFcP9",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-A3",
                "id": "143fMVitJ2R1CVqj7IE99Hux2VCP-P3HH"
              },
              {
                "label": "Đề rèn luyện 1",
                "id": "1AwYFRqUx7pH8nzRLEbPTA3pbdr3xkiI3"
              },
              {
                "label": "Phần 1 và Phần 2",
                "id": "1MPnoSB8ABos5zcirGw68LaK9ptA7CRrS"
              },
              {
                "label": "Phần 1",
                "id": "1m_rX0GKAuPtgs-6luHl9nJkFoyeOAWDC"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1y5fEzLsljez6TJ8dOIZWmHjOH_YhBq1T"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1ZUkSGE9qG_0HOgHa7j_k6e0uzi006z-x"
              }
            ]
          },
          {
            "num": 19,
            "title": "T2-A3 - Phần 3 - Đề rèn luyện 3.1",
            "topicTitle": "T2-A3 Tiệm cận của đồ thị hàm số",
            "videoId": "1w_T8UYOsxDk32RNT4wkuVAMqMk4hUMxu",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-A3",
                "id": "143fMVitJ2R1CVqj7IE99Hux2VCP-P3HH"
              },
              {
                "label": "Đề rèn luyện 1",
                "id": "1AwYFRqUx7pH8nzRLEbPTA3pbdr3xkiI3"
              },
              {
                "label": "Phần 1 và Phần 2",
                "id": "1MPnoSB8ABos5zcirGw68LaK9ptA7CRrS"
              },
              {
                "label": "Phần 1",
                "id": "1m_rX0GKAuPtgs-6luHl9nJkFoyeOAWDC"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1y5fEzLsljez6TJ8dOIZWmHjOH_YhBq1T"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1ZUkSGE9qG_0HOgHa7j_k6e0uzi006z-x"
              }
            ]
          },
          {
            "num": 20,
            "title": "T2-A3 - Tiệm cận của đồ thị hàm số - P1",
            "topicTitle": "T2-A3 Tiệm cận của đồ thị hàm số",
            "videoId": "1qCEgbOcLUz3MQVBV-Pk0z217dTaancVn",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-A3",
                "id": "143fMVitJ2R1CVqj7IE99Hux2VCP-P3HH"
              },
              {
                "label": "Đề rèn luyện 1",
                "id": "1AwYFRqUx7pH8nzRLEbPTA3pbdr3xkiI3"
              },
              {
                "label": "Phần 1 và Phần 2",
                "id": "1MPnoSB8ABos5zcirGw68LaK9ptA7CRrS"
              },
              {
                "label": "Phần 1",
                "id": "1m_rX0GKAuPtgs-6luHl9nJkFoyeOAWDC"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1y5fEzLsljez6TJ8dOIZWmHjOH_YhBq1T"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1ZUkSGE9qG_0HOgHa7j_k6e0uzi006z-x"
              }
            ]
          },
          {
            "num": 21,
            "title": "T2-A3 Phần 3.2",
            "topicTitle": "T2-A3 Tiệm cận của đồ thị hàm số",
            "videoId": "1h-qS_I097pnQhVtTYwvCrgU5wh4mPJfi",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-A3",
                "id": "143fMVitJ2R1CVqj7IE99Hux2VCP-P3HH"
              },
              {
                "label": "Đề rèn luyện 1",
                "id": "1AwYFRqUx7pH8nzRLEbPTA3pbdr3xkiI3"
              },
              {
                "label": "Phần 1 và Phần 2",
                "id": "1MPnoSB8ABos5zcirGw68LaK9ptA7CRrS"
              },
              {
                "label": "Phần 1",
                "id": "1m_rX0GKAuPtgs-6luHl9nJkFoyeOAWDC"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1y5fEzLsljez6TJ8dOIZWmHjOH_YhBq1T"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1ZUkSGE9qG_0HOgHa7j_k6e0uzi006z-x"
              }
            ]
          },
          {
            "num": 22,
            "title": "Kĩ năng T2-A4 - Sự tiếp xúc của hai đồ thị",
            "topicTitle": "T2-A4 Các dạng đồ thị hàm số điển hình",
            "videoId": "1KmtGKFa48l239omGagPPnQwXUBm3UILF",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A4",
                "id": "16FRl2g5mpxgGjPxDatbxSjtvghCUsreb"
              },
              {
                "label": "Phần 1 và phần 2 (#1)",
                "id": "18yhNe0E5tPwUf9M4dfXaQvlvHsBPbbja"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1vcZ_8IAjp0x-8MuBOTxka1R6skrgxSkv"
              },
              {
                "label": "Phần 1 và phần 2 (#2)",
                "id": "1dBack1e-FmJMPjKDZrBIGfw8H6V44pSm"
              },
              {
                "label": "2 đề rèn luyện",
                "id": "1MBDYGs4NBRLyoiGgZyded8WsJF-sFY8w"
              }
            ]
          },
          {
            "num": 23,
            "title": "T2-A4 - Phần 1 - Lý thuyết + ví dụ",
            "topicTitle": "T2-A4 Các dạng đồ thị hàm số điển hình",
            "videoId": "1cs1wZx0VFGEKsENgYrIhPJaXNNTbeabO",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A4",
                "id": "16FRl2g5mpxgGjPxDatbxSjtvghCUsreb"
              },
              {
                "label": "Phần 1 và phần 2 (#1)",
                "id": "18yhNe0E5tPwUf9M4dfXaQvlvHsBPbbja"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1vcZ_8IAjp0x-8MuBOTxka1R6skrgxSkv"
              },
              {
                "label": "Phần 1 và phần 2 (#2)",
                "id": "1dBack1e-FmJMPjKDZrBIGfw8H6V44pSm"
              },
              {
                "label": "2 đề rèn luyện",
                "id": "1MBDYGs4NBRLyoiGgZyded8WsJF-sFY8w"
              }
            ]
          },
          {
            "num": 24,
            "title": "T2-A4 - Phần 2 - Bài tập trên lớp",
            "topicTitle": "T2-A4 Các dạng đồ thị hàm số điển hình",
            "videoId": "1KjJ0HWgU27yHcHIYq8osSv3_HHUSStDq",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A4",
                "id": "16FRl2g5mpxgGjPxDatbxSjtvghCUsreb"
              },
              {
                "label": "Phần 1 và phần 2 (#1)",
                "id": "18yhNe0E5tPwUf9M4dfXaQvlvHsBPbbja"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1vcZ_8IAjp0x-8MuBOTxka1R6skrgxSkv"
              },
              {
                "label": "Phần 1 và phần 2 (#2)",
                "id": "1dBack1e-FmJMPjKDZrBIGfw8H6V44pSm"
              },
              {
                "label": "2 đề rèn luyện",
                "id": "1MBDYGs4NBRLyoiGgZyded8WsJF-sFY8w"
              }
            ]
          },
          {
            "num": 25,
            "title": "T2-A4 - Phần 3.1 - Chữa đề 1",
            "topicTitle": "T2-A4 Các dạng đồ thị hàm số điển hình",
            "videoId": "1S4Lt0HQpbPp5xI9HFJC0dhiL0-so4DWv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A4",
                "id": "16FRl2g5mpxgGjPxDatbxSjtvghCUsreb"
              },
              {
                "label": "Phần 1 và phần 2 (#1)",
                "id": "18yhNe0E5tPwUf9M4dfXaQvlvHsBPbbja"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1vcZ_8IAjp0x-8MuBOTxka1R6skrgxSkv"
              },
              {
                "label": "Phần 1 và phần 2 (#2)",
                "id": "1dBack1e-FmJMPjKDZrBIGfw8H6V44pSm"
              },
              {
                "label": "2 đề rèn luyện",
                "id": "1MBDYGs4NBRLyoiGgZyded8WsJF-sFY8w"
              }
            ]
          },
          {
            "num": 26,
            "title": "T2-A4 - Phần 3.2 - Chữa đề 2",
            "topicTitle": "T2-A4 Các dạng đồ thị hàm số điển hình",
            "videoId": "1JO4JG9FvF-Ecdxu0p4dEf5AogD30fVrj",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Kĩ năng T2-A4",
                "id": "16FRl2g5mpxgGjPxDatbxSjtvghCUsreb"
              },
              {
                "label": "Phần 1 và phần 2 (#1)",
                "id": "18yhNe0E5tPwUf9M4dfXaQvlvHsBPbbja"
              },
              {
                "label": "Đề rèn luyện",
                "id": "1vcZ_8IAjp0x-8MuBOTxka1R6skrgxSkv"
              },
              {
                "label": "Phần 1 và phần 2 (#2)",
                "id": "1dBack1e-FmJMPjKDZrBIGfw8H6V44pSm"
              },
              {
                "label": "2 đề rèn luyện",
                "id": "1MBDYGs4NBRLyoiGgZyded8WsJF-sFY8w"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_8_3",
        "title": "CHƯƠNG 2 - TỌA ĐỘ VECTO",
        "lessons": [
          {
            "num": 27,
            "title": "T2-B1 - Phần 1 - Lý thuyết + ví dụ",
            "topicTitle": "T2-B1 Tọa độ Vecto và kỹ năng tính góc giữa hai đường thẳng",
            "videoId": "1tbgdmahNyInwycTJTT9oyuMebFJkSJDq",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1 và phần 2",
                "id": "1-av_n984PFMEE4z8N0rxfW_lDxa6OXVh"
              },
              {
                "label": "Phần 3",
                "id": "1kRsDkBuMxPMOQyqWGfm5p1elfW36Tutl"
              },
              {
                "label": "Đề rèn luyện",
                "id": "10ygqBP2yYaHtoim8AEIA4zvRFR3VWM23"
              },
              {
                "label": "T2-B1",
                "id": "1evD1PvjfhW5yfeXCPqJ6dRTVGbwMKpDP"
              }
            ]
          },
          {
            "num": 28,
            "title": "T2-B1 - Phần 2 - Bài tập rèn luyện",
            "topicTitle": "T2-B1 Tọa độ Vecto và kỹ năng tính góc giữa hai đường thẳng",
            "videoId": "1-7U00ARDc1arI07tSYc3B-ydB5S0vAzx",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1 và phần 2",
                "id": "1-av_n984PFMEE4z8N0rxfW_lDxa6OXVh"
              },
              {
                "label": "Phần 3",
                "id": "1kRsDkBuMxPMOQyqWGfm5p1elfW36Tutl"
              },
              {
                "label": "Đề rèn luyện",
                "id": "10ygqBP2yYaHtoim8AEIA4zvRFR3VWM23"
              },
              {
                "label": "T2-B1",
                "id": "1evD1PvjfhW5yfeXCPqJ6dRTVGbwMKpDP"
              }
            ]
          },
          {
            "num": 29,
            "title": "T2-B1 - Phần 3.1 - Chữa đề 1",
            "topicTitle": "T2-B1 Tọa độ Vecto và kỹ năng tính góc giữa hai đường thẳng",
            "videoId": "1Qf_1nzxQMow1q49rUB6_JYF-tPI1eOir",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1 và phần 2",
                "id": "1-av_n984PFMEE4z8N0rxfW_lDxa6OXVh"
              },
              {
                "label": "Phần 3",
                "id": "1kRsDkBuMxPMOQyqWGfm5p1elfW36Tutl"
              },
              {
                "label": "Đề rèn luyện",
                "id": "10ygqBP2yYaHtoim8AEIA4zvRFR3VWM23"
              },
              {
                "label": "T2-B1",
                "id": "1evD1PvjfhW5yfeXCPqJ6dRTVGbwMKpDP"
              }
            ]
          },
          {
            "num": 30,
            "title": "T2-B1 Phần 3.2",
            "topicTitle": "T2-B1 Tọa độ Vecto và kỹ năng tính góc giữa hai đường thẳng",
            "videoId": "1XE7dAoMqhPyfP0R1ftSu_PTTf96gB8vL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1 và phần 2",
                "id": "1-av_n984PFMEE4z8N0rxfW_lDxa6OXVh"
              },
              {
                "label": "Phần 3",
                "id": "1kRsDkBuMxPMOQyqWGfm5p1elfW36Tutl"
              },
              {
                "label": "Đề rèn luyện",
                "id": "10ygqBP2yYaHtoim8AEIA4zvRFR3VWM23"
              },
              {
                "label": "T2-B1",
                "id": "1evD1PvjfhW5yfeXCPqJ6dRTVGbwMKpDP"
              }
            ]
          },
          {
            "num": 31,
            "title": "T2-B2 - Phần 1+2 - Lý thuyết và các dạng toán (phần 2)",
            "topicTitle": "T2-B2 Tâm tỷ cự, tích có hướng và xác định tọa độ các điểm đặc biệt",
            "videoId": "1kkTUZ3dJbnjCzylfr-bbCm4mNZ66YOHk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1+2",
                "id": "1E77iWh7aePV3wcMmQIvKVkw37Sp2yiQb"
              },
              {
                "label": "Đề rèn luyện (#1)",
                "id": "1XaLYoCHsOTz3ZrujBRI0Of75YX60Qc9q"
              },
              {
                "label": "Đề rèn luyện (#2)",
                "id": "1uvLpf5fJZtVXXOPWr8gZ8SPWWqZ6J1Eb"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1NL-YxWEtApAVJN4SwGTRUy-rAqBKJ2OU"
              }
            ]
          },
          {
            "num": 32,
            "title": "T2-B2 - Phần 1+2 - Lý thuyết và các dạng toán",
            "topicTitle": "T2-B2 Tâm tỷ cự, tích có hướng và xác định tọa độ các điểm đặc biệt",
            "videoId": "1YOlhNBlgY3oZpdCMJI6VLLhbtg0Iczgl",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1+2",
                "id": "1E77iWh7aePV3wcMmQIvKVkw37Sp2yiQb"
              },
              {
                "label": "Đề rèn luyện (#1)",
                "id": "1XaLYoCHsOTz3ZrujBRI0Of75YX60Qc9q"
              },
              {
                "label": "Đề rèn luyện (#2)",
                "id": "1uvLpf5fJZtVXXOPWr8gZ8SPWWqZ6J1Eb"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1NL-YxWEtApAVJN4SwGTRUy-rAqBKJ2OU"
              }
            ]
          },
          {
            "num": 33,
            "title": "T2-B2 - Phần 3.1 - Chữa đề 1",
            "topicTitle": "T2-B2 Tâm tỷ cự, tích có hướng và xác định tọa độ các điểm đặc biệt",
            "videoId": "1c4zu1ML2ZPXdcWQZpQSX72N1UNVLKRh-",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1+2",
                "id": "1E77iWh7aePV3wcMmQIvKVkw37Sp2yiQb"
              },
              {
                "label": "Đề rèn luyện (#1)",
                "id": "1XaLYoCHsOTz3ZrujBRI0Of75YX60Qc9q"
              },
              {
                "label": "Đề rèn luyện (#2)",
                "id": "1uvLpf5fJZtVXXOPWr8gZ8SPWWqZ6J1Eb"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1NL-YxWEtApAVJN4SwGTRUy-rAqBKJ2OU"
              }
            ]
          },
          {
            "num": 34,
            "title": "T2-B2 - phần 3.2 - chữa đề 2",
            "topicTitle": "T2-B2 Tâm tỷ cự, tích có hướng và xác định tọa độ các điểm đặc biệt",
            "videoId": "1-IhO6BM502Hk1MQ_ZUF95P_FSsN_ixW9",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1+2",
                "id": "1E77iWh7aePV3wcMmQIvKVkw37Sp2yiQb"
              },
              {
                "label": "Đề rèn luyện (#1)",
                "id": "1XaLYoCHsOTz3ZrujBRI0Of75YX60Qc9q"
              },
              {
                "label": "Đề rèn luyện (#2)",
                "id": "1uvLpf5fJZtVXXOPWr8gZ8SPWWqZ6J1Eb"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1NL-YxWEtApAVJN4SwGTRUy-rAqBKJ2OU"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_8_4",
        "title": "CHƯƠNG 4 - NGUYÊN HÀM TÍCH PHÂN (MÃ T2-D)",
        "lessons": [
          {
            "num": 35,
            "title": "T2-D1 - Đề ôn tập số 01",
            "topicTitle": "T2-D1 - Đề ôn tập số 01",
            "videoId": "1gVGwILIQiIdKc5qz1lv2YoJq9YCZIUqK",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "số 01",
                "id": "1FGBTs_b_UfidvgOe9zDmhfW3mNzVl1mj"
              },
              {
                "label": "Đề ôn tập T2D1 số 01",
                "id": "1wMEckEpJ6rHqWnkFEIhOeZ1Lyxr24xJ1"
              }
            ]
          },
          {
            "num": 36,
            "title": "T2-D1 - Đề ôn tập số 02",
            "topicTitle": "T2-D1 - Đề ôn tập số 02",
            "videoId": "1hxYi0TWRe9i7EP6YTpeOAFqq2MRqcExa",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "số 02",
                "id": "1wgOeYocVVpWHaZrZp4u-JU_zYbGlLje0"
              },
              {
                "label": "Đề ôn tập T2D1 số 02",
                "id": "1YC444iqJxoQU_cDgvzShqbvL5jWkx12O"
              }
            ]
          },
          {
            "num": 37,
            "title": "Phần 1 - Câu 1-19 - T2D1",
            "topicTitle": "T2-D1 - Nền tảng về nguyên hàm tích phân",
            "videoId": "1JBP5Kz5J6vWqtz7QzpsWX1VvnUxxAd82",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1VzE3GqMCiuNeExmieOALHwpCjTgmovPk"
              },
              {
                "label": "Tài liệu 2",
                "id": "1S_GdTWQIiAk4n7WorV52r2gL_DE6io9U"
              }
            ]
          },
          {
            "num": 38,
            "title": "Phần 2 - Câu 20-36 - T2D1",
            "topicTitle": "T2-D1 - Nền tảng về nguyên hàm tích phân",
            "videoId": "1f-Ft_vr7-GX6KWi1mVRMc63x6o5YX7SB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1VzE3GqMCiuNeExmieOALHwpCjTgmovPk"
              },
              {
                "label": "Tài liệu 2",
                "id": "1S_GdTWQIiAk4n7WorV52r2gL_DE6io9U"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_8_5",
        "title": "T2 - MÃ X: BỔ TRỢ KIẾN THỨC",
        "lessons": [
          {
            "num": 39,
            "title": "T2-X1 Bổ trợ kiến thức nền tảng Hàm Số 12 (Buổi 1)",
            "topicTitle": "T2-X1 Bổ trợ kiến thức nền tảng Hàm Số 12 (Buổi 1)",
            "videoId": "1iC9-UO7OwIj-3V2tMAiQAoQ85nqpMrWz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "X1",
                "id": "1qSnq9DNe2j6cgHuDcb0iAJ2U2yR80iO1"
              },
              {
                "label": "Buổi 1",
                "id": "1cD4B4DCTQtmx9Kcb_cenUcFRnJH8MuWF"
              }
            ]
          },
          {
            "num": 40,
            "title": "Bài giảng T2-X2 phần 1",
            "topicTitle": "T2-X2 - Luyện tập 20 bài toán thực tế Hàm Số",
            "videoId": "1It3D01js_KehS9ly19Qdk0jY91tacFbR",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X2 (#1)",
                "id": "1W2p45wNdj0aTay0nwj-mst8Nmk-i4Gim"
              },
              {
                "label": "T2-X2 (#2)",
                "id": "1SurL_Ai6rA2jorAlHK85mzVyxcOrUfTn"
              }
            ]
          },
          {
            "num": 41,
            "title": "Bài giảng T2-X2 phần 2",
            "topicTitle": "T2-X2 - Luyện tập 20 bài toán thực tế Hàm Số",
            "videoId": "1qISaxDBXEJECYQaZNyyg97yN9IVvcsAo",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X2 (#1)",
                "id": "1W2p45wNdj0aTay0nwj-mst8Nmk-i4Gim"
              },
              {
                "label": "T2-X2 (#2)",
                "id": "1SurL_Ai6rA2jorAlHK85mzVyxcOrUfTn"
              }
            ]
          },
          {
            "num": 42,
            "title": "T2-X3 Tổng ôn 86 bài toán Hàm Số",
            "topicTitle": "T2-X3 Tổng ôn 86 bài toán Hàm Số",
            "videoId": "1lMbc-LH_K3rHiC0L7oEzjTQdhpnj_rpk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X3 (#1)",
                "id": "1E3Qi1M6Tmp9udEoUDxcbrgzYTYRqAsIG"
              },
              {
                "label": "T2-X3 (#2)",
                "id": "1TXfI7uLrKRvfQ7Fd5J__0oXxfAAQ0TWz"
              }
            ]
          },
          {
            "num": 43,
            "title": "T2-X4 Luyện tập tọa độ Vecto",
            "topicTitle": "T2-X4 Luyện tập tọa độ Vecto",
            "videoId": "1MDTYLoXJ-Hfkw4Ub0fLzho7V40oVqJe0",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X4",
                "id": "1q2az0yTfxZBz6Jpp2QTRu9DYAhAmhH1a"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1PO7Xn5hih2l2UiotsOvN-8RVCVo5Cw1S"
              }
            ]
          },
          {
            "num": 44,
            "title": "T2-X5 Luyện tập 10 bài toán thực tế Hàm Số",
            "topicTitle": "T2-X5 Luyện tập 10 bài toán thực tế Hàm Số",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu bài học (#1)",
                "id": "19epOS0qeLLj6a7q8CWvnRHQsCKhOaInX"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1zl9jNVMD7gzRAqWmRKilpqNCMJEoIZp8"
              }
            ]
          },
          {
            "num": 45,
            "title": "T2-X6 Đề ôn giữa HK1 Toán 12 số 01",
            "topicTitle": "T2-X6 Đề ôn giữa HK1 Toán 12 số 01",
            "videoId": "1DxpWltTNQaeBSKA0QII3drSK7FwChLSv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X6 (#1)",
                "id": "17TkLgLqxHupzltjZrVmJxMCZIlbm2SFo"
              },
              {
                "label": "T2-X6 (#2)",
                "id": "1eTlq1zbt8-1eIxyRGFEr5C0paBDEd9pw"
              }
            ]
          },
          {
            "num": 46,
            "title": "T2-X7 - Đề ôn giữa HK1 Toán 12 số 02",
            "topicTitle": "T2-X7 - Đề ôn giữa HK1 Toán 12 số 02",
            "videoId": "1u9UFt6pPFb_eIXHIbEK9cfB2d7Z-18dF",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X7 (#1)",
                "id": "19TFWFHqFwmhi0WYZiHQnFyle8Tb8Tar4"
              },
              {
                "label": "T2-X7 (#2)",
                "id": "1KaxJXldUSyw2gbFxAX1hV6SALZHP1vDD"
              }
            ]
          },
          {
            "num": 47,
            "title": "T2-X8 - Các bài toán cắt ghép hình (Toán thực tế Hàm Số)",
            "topicTitle": "T2-X8 - Các bài toán cắt ghép hình (Toán thực tế Hàm Số)",
            "videoId": "1SYl9oIJ4J7H1BhxBRznJidsatbRxnWbt",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1Cw4SBfTpoqaxPmtepjfiJPEvPYmNxemO"
              },
              {
                "label": "T2X8",
                "id": "1onvaXEs-hQE27RWGZiwSWScNDdhKuicq"
              }
            ]
          },
          {
            "num": 48,
            "title": "T2-X9 - Phương trình mặt cầu có yếu tố vận tốc, quãng đường",
            "topicTitle": "T2-X9 - Phương trình mặt cầu có yếu tố vận tốc, quãng đường",
            "videoId": "1NOOzTY-GLAkNf-rFdeAqqToJaE1eoIhX",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "PTMC luyện tập",
                "id": "15XPLBvwICJCtSRfq1Tjf-R8Zp0s2P2Ya"
              },
              {
                "label": "Bản cách dòng",
                "id": "1zM4BUZI_pusAzjAwm5wGkg12W1OdeyQj"
              },
              {
                "label": "Bản thường",
                "id": "1HLI6Tqi7E117C1VY8WNUweZxfiV5iub5"
              }
            ]
          },
          {
            "num": 49,
            "title": "T2-X1 Bổ trợ kiến thức nền tảng Hàm Số 12 (Buổi 1)",
            "topicTitle": "T2-X1 Bổ trợ kiến thức nền tảng Hàm Số 12 (Buổi 1)",
            "videoId": "12iLxpQdDvlN3wtwGXlD4XJNd1iPF63Ei",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "X1",
                "id": "1_Zi65pFoQ4OigVhXv0c5AOqilNuJ3Zuw"
              },
              {
                "label": "Buổi 1",
                "id": "1n_ohP7ok0eEJ5bIzIoXTktz66_ne9s7i"
              }
            ]
          },
          {
            "num": 50,
            "title": "Bài giảng T2-X2 phần 1",
            "topicTitle": "T2-X2 - Luyện tập 20 bài toán thực tế Hàm Số",
            "videoId": "1D6CmGMD5ofU7krbF9_0dyTlbjrbRIyeI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X2 (#1)",
                "id": "1CF6LgUcpsr39YcdOilfuoPG2jLv2wQUk"
              },
              {
                "label": "T2-X2 (#2)",
                "id": "1tf9-bPFglcSDewtrG6evAyTpx5n3caBX"
              }
            ]
          },
          {
            "num": 51,
            "title": "Bài giảng T2-X2 phần 2",
            "topicTitle": "T2-X2 - Luyện tập 20 bài toán thực tế Hàm Số",
            "videoId": "10E4TLFuP6tc2CJ1ZNDCUog3Sm-E0Xbla",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X2 (#1)",
                "id": "1CF6LgUcpsr39YcdOilfuoPG2jLv2wQUk"
              },
              {
                "label": "T2-X2 (#2)",
                "id": "1tf9-bPFglcSDewtrG6evAyTpx5n3caBX"
              }
            ]
          },
          {
            "num": 52,
            "title": "T2-X3 Tổng ôn 86 bài toán Hàm Số",
            "topicTitle": "T2-X3 Tổng ôn 86 bài toán Hàm Số",
            "videoId": "1705wQO_ZhO_sQxnPML7BSLNyMUIKIsbb",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X3 (#1)",
                "id": "1mocsXJVMOdRZeRma7f2tZGbXukNx0eAX"
              },
              {
                "label": "T2-X3 (#2)",
                "id": "1Q7anit_uJVsEn2PbXfO9Akvz45zyDGN5"
              }
            ]
          },
          {
            "num": 53,
            "title": "T2-X4 Luyện tập tọa độ Vecto",
            "topicTitle": "T2-X4 Luyện tập tọa độ Vecto",
            "videoId": "1n41MgJ_cr7TkH5Z0LaTmNtQfLdw_A5Jk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X4",
                "id": "1dBqicRumZMVTYKczSPGMuCuh3dKzddJz"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1YSxut7kAedwBXiKQ4Uh1OT2HVWwreXwf"
              }
            ]
          },
          {
            "num": 54,
            "title": "T2-X6 Đề ôn giữa HK1 Toán 12 số 01",
            "topicTitle": "T2-X6 Đề ôn giữa HK1 Toán 12 số 01",
            "videoId": "1UTbz7zOfvRWP6EYJOzUENCL1eviPxCP6",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X6 (#1)",
                "id": "1HaxizR42bsGo2VpxICn-1cRlG_Aoba6f"
              },
              {
                "label": "T2-X6 (#2)",
                "id": "1TXYeAnlxLl11HMuHb1OAe0HpYNkjfonw"
              }
            ]
          },
          {
            "num": 55,
            "title": "T2-X7 - Đề ôn giữa HK1 Toán 12 số 02",
            "topicTitle": "T2-X7 - Đề ôn giữa HK1 Toán 12 số 02",
            "videoId": "1JtWKai1Hs-6EPBrxlc7RD5Mzg0kLWXRQ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T2-X7 (#1)",
                "id": "1XhfdG9j36sC27MvYz_oQWtj9zzeTYDpx"
              },
              {
                "label": "T2-X7 (#2)",
                "id": "1w_7kWCYtSaCJ2D5DYoCSqwUKBPIt1ZUH"
              }
            ]
          },
          {
            "num": 56,
            "title": "T2-X8 - Các bài toán cắt ghép hình (Toán thực tế Hàm Số)",
            "topicTitle": "T2-X8 - Các bài toán cắt ghép hình (Toán thực tế Hàm Số)",
            "videoId": "1a9VZQEACvW5GkUhi2tZGmUgRx8-EaX0f",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1bcGhiQVpzxqEUsc7PEx6Tm8KDQSFd2Bn"
              },
              {
                "label": "T2X8",
                "id": "1XpYxXvIlcGcvXBA5IBdTw9c1FDDi4-7e"
              }
            ]
          },
          {
            "num": 57,
            "title": "T2-X9 - Phương trình mặt cầu có yếu tố vận tốc, quãng đường",
            "topicTitle": "T2-X9 - Phương trình mặt cầu có yếu tố vận tốc, quãng đường",
            "videoId": "1x_X0fYfDLtvz8ZtmMArYZCSNv4HSZEhK",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "PTMC luyện tập",
                "id": "1ehlmGcGKcPJhkV6VTaCFmWuth9P9WhH1"
              },
              {
                "label": "Bản cách dòng",
                "id": "1t2IfYI_RMne6PNH19hDxFbHnBRj9ECMk"
              },
              {
                "label": "Bản thường",
                "id": "1309e66WmgshTMnpHZ669YM8wZJXe6oOZ"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "c9",
    "groupTitle": "LỘ TRÌNH T3 - CHUYÊN ĐỀ TOÁN THỰC TẾ",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--lo-trinh-t3-chuyen-de-toan-thuc-te-2",
    "chapters": [
      {
        "id": "ch_toan_dvd_9_1",
        "title": "BÀI HỌC & TÀI LIỆU CHUNG",
        "lessons": [
          {
            "num": 1,
            "title": "HƯỚNG DẪN HỌC",
            "topicTitle": "HƯỚNG DẪN HỌC",
            "videoId": "1DuJ4SWyZpIaaxQWJ_j2HjslNsL19m6Mc",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_toan_dvd_9_2",
        "title": "T3$1 - Toán thực tế kinh tế, thuế và nguyên lý trò chơi",
        "lessons": [
          {
            "num": 2,
            "title": "T3$1 - phần 1 - TTT kinh tế",
            "topicTitle": "T3$1 - phần 1 - TTT kinh tế",
            "videoId": "1iXvJq4KyH88fbBJ3wtToZ9mCqqIn895R",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "TTT Kinh Tế",
                "id": "1a7bqRzMfEiJShN5TS_tpLA4DFj9B27TS"
              },
              {
                "label": "Bài tập",
                "id": "13Q8E_OyFM03uY4UF8Gc8lUCXXf6Wmi6x"
              },
              {
                "label": "01 bản thường",
                "id": "1VJP8uS1R7-wCPl8kWb7yzXoqh_DZpQpT"
              },
              {
                "label": "02 cách dòng",
                "id": "1399enVBeG8-3NRhzjiIQ37OFuJ_qGHqs"
              }
            ]
          },
          {
            "num": 3,
            "title": "T3$1 - Phần 2 - Bài tập",
            "topicTitle": "T3$1 - Phần 2 - Bài tập",
            "videoId": "1ORcmDUYT2BER6bE6tMPBvXUKxRK81tbH",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "TTT Kinh Tế",
                "id": "1a7bqRzMfEiJShN5TS_tpLA4DFj9B27TS"
              },
              {
                "label": "Bài tập",
                "id": "13Q8E_OyFM03uY4UF8Gc8lUCXXf6Wmi6x"
              },
              {
                "label": "01 bản thường",
                "id": "1VJP8uS1R7-wCPl8kWb7yzXoqh_DZpQpT"
              },
              {
                "label": "02 cách dòng",
                "id": "1399enVBeG8-3NRhzjiIQ37OFuJ_qGHqs"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_9_3",
        "title": "T3$2 - Toán thực tế tối ưu trong các mô hình hình học",
        "lessons": [
          {
            "num": 4,
            "title": "T3$2 phần 1 - TTT hình học",
            "topicTitle": "T3$2 phần 1 - TTT hình học",
            "videoId": "1MmuPqZq4frrEJcJxNIfwY_C3EiUxLomB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1pJ54IQ8FlmmHYcADyL8e4J0CSztG8w3x"
              },
              {
                "label": "01 Bản thường",
                "id": "1-i-Jy3g5An5UmTFaPvz3omp9kQGoxDcY"
              },
              {
                "label": "02 Bản cách dòng",
                "id": "1JnW3oXa7nk-_RsUxx7F6TL-w54zfhKT-"
              }
            ]
          },
          {
            "num": 5,
            "title": "T3$2 phần 2 - TTT hình học - Câu 1-8",
            "topicTitle": "T3$2 phần 2 - TTT hình học - Câu 1-8",
            "videoId": "1xoq1nOgTelDhiZy7pq_Lyw0PkatSW5cY",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1pJ54IQ8FlmmHYcADyL8e4J0CSztG8w3x"
              },
              {
                "label": "01 Bản thường",
                "id": "1-i-Jy3g5An5UmTFaPvz3omp9kQGoxDcY"
              },
              {
                "label": "02 Bản cách dòng",
                "id": "1JnW3oXa7nk-_RsUxx7F6TL-w54zfhKT-"
              }
            ]
          },
          {
            "num": 6,
            "title": "T3$2 phần 3 - TTT hình học - câu 9-22",
            "topicTitle": "T3$2 phần 3 - TTT hình học - câu 9-22",
            "videoId": "1V0_y1j8kNd-ADUi58Mv2sSrru-OEpp5_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1pJ54IQ8FlmmHYcADyL8e4J0CSztG8w3x"
              },
              {
                "label": "01 Bản thường",
                "id": "1-i-Jy3g5An5UmTFaPvz3omp9kQGoxDcY"
              },
              {
                "label": "02 Bản cách dòng",
                "id": "1JnW3oXa7nk-_RsUxx7F6TL-w54zfhKT-"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_9_4",
        "title": "T3$3 - Tốc độ biến thiên của các đại lượng liên quan",
        "lessons": [
          {
            "num": 7,
            "title": "T3$3 phần 1 - Lý thuyết và ví dụ",
            "topicTitle": "T3$3 phần 1 - Lý thuyết và ví dụ",
            "videoId": "1Xo18SwKLEH5863qx3XDk6XpCeSRGtgqf",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "13V1Ud-ERMaasoHpl8LWcrAD_yVBWiqwh"
              },
              {
                "label": "Bản cách dòng",
                "id": "1qn0f2mdStx_LPsL2U_GPuo_JhxnQoK6s"
              },
              {
                "label": "Bản thường",
                "id": "1CMGXngrWjgFaSpaurtBrLCGMmgbU3kga"
              }
            ]
          },
          {
            "num": 8,
            "title": "T3$3 phần 2 - câu 1-11",
            "topicTitle": "T3$3 phần 2 - câu 1-11",
            "videoId": "1ihLdTv74evtbhSpZvvM4DtwIY3ZR39Ig",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "13V1Ud-ERMaasoHpl8LWcrAD_yVBWiqwh"
              },
              {
                "label": "Bản cách dòng",
                "id": "1qn0f2mdStx_LPsL2U_GPuo_JhxnQoK6s"
              },
              {
                "label": "Bản thường",
                "id": "1CMGXngrWjgFaSpaurtBrLCGMmgbU3kga"
              }
            ]
          },
          {
            "num": 9,
            "title": "T3$3 phần 3 - câu 12-15",
            "topicTitle": "T3$3 phần 3 - câu 12-15",
            "videoId": "1dj6ZuPmv6c3bz2Gxl2oHmeieJWHz0RON",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "13V1Ud-ERMaasoHpl8LWcrAD_yVBWiqwh"
              },
              {
                "label": "Bản cách dòng",
                "id": "1qn0f2mdStx_LPsL2U_GPuo_JhxnQoK6s"
              },
              {
                "label": "Bản thường",
                "id": "1CMGXngrWjgFaSpaurtBrLCGMmgbU3kga"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_9_5",
        "title": "T3$4 - Chuyển động tối ưu khoảng cách nguyên lý phản xạ",
        "lessons": [
          {
            "num": 10,
            "title": "T3$4 phần 1 - Chuyển động tối ưu và nguyên lý phản xạ",
            "topicTitle": "T3$4 phần 1 - Chuyển động tối ưu và nguyên lý phản xạ",
            "videoId": "1hUq897maX4ykU-AkeDmmL5fdYYMxA7OD",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "câu 1-11",
                "id": "1M45fKa328xD5AkVBXsgVdFRAVNuk0fPM"
              },
              {
                "label": "Bản cách dòng",
                "id": "1P3VcfuCdFYGjEL2KVnEmhpzWfUqeXGHK"
              },
              {
                "label": "Bản thường",
                "id": "1FvWCDc6I_82sKqcP3eey-1XjiFGLSWxT"
              }
            ]
          },
          {
            "num": 11,
            "title": "T3$4 phần 2 - câu 1-11",
            "topicTitle": "T3$4 phần 2 - câu 1-11",
            "videoId": "1a6U8qylzOzwwWB--T7o-IiWoLAjRBhDN",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "câu 1-11",
                "id": "1M45fKa328xD5AkVBXsgVdFRAVNuk0fPM"
              },
              {
                "label": "Bản cách dòng",
                "id": "1P3VcfuCdFYGjEL2KVnEmhpzWfUqeXGHK"
              },
              {
                "label": "Bản thường",
                "id": "1FvWCDc6I_82sKqcP3eey-1XjiFGLSWxT"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_9_6",
        "title": "T3$5 – Nguyên hàm tích phân liên hệ thực tế",
        "lessons": [
          {
            "num": 12,
            "title": "T3 5 phần 1 lý thuyết Nguyên hàm tích phân liên hệ thực tế",
            "topicTitle": "T3 5 phần 1 lý thuyết Nguyên hàm tích phân liên hệ thực tế",
            "videoId": "1tDqm1YOXQv5y8DYeOYRK5g2xJHzT8tBL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T3$5 phần 1",
                "id": "1nT-9h4VIsFl8PzFj15WKFHdfY0enL5ot"
              },
              {
                "label": "Bản cách dòng",
                "id": "1girvcE7U7uCvahZXU8khMKWwPgNu7o9E"
              },
              {
                "label": "Bản thường",
                "id": "15ovslUNgpRC0eLTvh7j2Ne-3ghuhZ-59"
              }
            ]
          },
          {
            "num": 13,
            "title": "T3 5 phần 2 bài tập nguyên hàm tích phân liên hệ thực tế",
            "topicTitle": "T3 5 phần 2 bài tập nguyên hàm tích phân liên hệ thực tế",
            "videoId": "1JC6cXTS4eSRj1eduKhT7wu_K2Dr1_ga2",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "T3$5 phần 1",
                "id": "1nT-9h4VIsFl8PzFj15WKFHdfY0enL5ot"
              },
              {
                "label": "Bản cách dòng",
                "id": "1girvcE7U7uCvahZXU8khMKWwPgNu7o9E"
              },
              {
                "label": "Bản thường",
                "id": "15ovslUNgpRC0eLTvh7j2Ne-3ghuhZ-59"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_9_7",
        "title": "T3$6 – Vectơ vận tốc",
        "lessons": [
          {
            "num": 14,
            "title": "T3$6 phần 1 lý thuyết - Vectơ vận tốc",
            "topicTitle": "T3$6 phần 1 lý thuyết - Vectơ vận tốc",
            "videoId": "1kus5t7OA8sfKlETTtpOKRWhrman66SAq",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Vectơ vận tốc",
                "id": "1fTg3AfK1ESiVnNu9HRHfDFO1uql7IBIP"
              },
              {
                "label": "bản cách dòng",
                "id": "1Ar03PsMG-hKT1-XEVpy6sAPqsNYkw6dl"
              },
              {
                "label": "bản thường",
                "id": "1udSeff7dmZ9Dd9cHGnFFnWT--c6YyZzd"
              }
            ]
          },
          {
            "num": 15,
            "title": "T3$6 phần 2 bài tập - Vectơ vận tốc",
            "topicTitle": "T3$6 phần 2 bài tập - Vectơ vận tốc",
            "videoId": "1ztTc_3RIufvFt2BKRCdZ9jhMnvpkWNyB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Vectơ vận tốc",
                "id": "1fTg3AfK1ESiVnNu9HRHfDFO1uql7IBIP"
              },
              {
                "label": "bản cách dòng",
                "id": "1Ar03PsMG-hKT1-XEVpy6sAPqsNYkw6dl"
              },
              {
                "label": "bản thường",
                "id": "1udSeff7dmZ9Dd9cHGnFFnWT--c6YyZzd"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_9_8",
        "title": "T3$7 – Tọa độ vectơ – Bài toán phương hướng và bài toán tổng hợp lực",
        "lessons": [
          {
            "num": 16,
            "title": "T3 7 phần 1 Bài toán phương hướng và tổng hợp lực",
            "topicTitle": "T3 7 phần 1 Bài toán phương hướng và tổng hợp lực",
            "videoId": "1xvykMO2x6cFYcz8QWjb39B9ZRwYiCxlQ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover (#1)",
                "id": "1efrUWaXpNsbaGowjr3bqA2GS80EdG3Jb"
              },
              {
                "label": "handover (#2)",
                "id": "1KndTcgkIW3s_2oXaPP--pp8eRZ_awHKJ"
              },
              {
                "label": "Bản cách dòng",
                "id": "1ETl-lWoGFhV_DFqpY6Q63dDUAvyKnrvd"
              },
              {
                "label": "Bản thường",
                "id": "1_GyAeDUGcrO99DaNICokzjEPy-VCHCTa"
              }
            ]
          },
          {
            "num": 17,
            "title": "T3$7 phần 2 - Bài toán phương hướng và tổng hợp lực",
            "topicTitle": "T3$7 phần 2 - Bài toán phương hướng và tổng hợp lực",
            "videoId": "1Tga0uld5LmTe-fJzDU1obZKSoN7Dhakh",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover (#1)",
                "id": "1efrUWaXpNsbaGowjr3bqA2GS80EdG3Jb"
              },
              {
                "label": "handover (#2)",
                "id": "1KndTcgkIW3s_2oXaPP--pp8eRZ_awHKJ"
              },
              {
                "label": "Bản cách dòng",
                "id": "1ETl-lWoGFhV_DFqpY6Q63dDUAvyKnrvd"
              },
              {
                "label": "Bản thường",
                "id": "1_GyAeDUGcrO99DaNICokzjEPy-VCHCTa"
              }
            ]
          },
          {
            "num": 18,
            "title": "T3$7 phần 3 - bài toán phương hướng và tổng hợp lực -chữa bài tập",
            "topicTitle": "T3$7 phần 3 - bài toán phương hướng và tổng hợp lực -chữa bài tập",
            "videoId": "14vjfDMZIOgzXL3tutpH4PSIhsYLq9cXX",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover (#1)",
                "id": "1efrUWaXpNsbaGowjr3bqA2GS80EdG3Jb"
              },
              {
                "label": "handover (#2)",
                "id": "1KndTcgkIW3s_2oXaPP--pp8eRZ_awHKJ"
              },
              {
                "label": "Bản cách dòng",
                "id": "1ETl-lWoGFhV_DFqpY6Q63dDUAvyKnrvd"
              },
              {
                "label": "Bản thường",
                "id": "1_GyAeDUGcrO99DaNICokzjEPy-VCHCTa"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_9_9",
        "title": "T3$8 – Ứng dụng tích phân tính diện tích bằng cách lắp hệ trục tọa độ",
        "lessons": [
          {
            "num": 19,
            "title": "T3$8 phần 1 - Ứng dụng tích phân tính diện tích - LT",
            "topicTitle": "T3$8 phần 1 - Ứng dụng tích phân tính diện tích - LT",
            "videoId": "109mz64T8yZQzebYIpWdCEJbJmFmLpMUG",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1PCduo7n1pzhtAxiZoVt-0Yqt3N-QS2XG"
              },
              {
                "label": "Bản cách dòng",
                "id": "1uojk_UIHO1pukbdrHmAQ2x08Ltn2sgYG"
              },
              {
                "label": "Bản thường",
                "id": "1QTUCO3LkbOYh113uuSRsRS_3TTSd71ZB"
              }
            ]
          },
          {
            "num": 20,
            "title": "T3$8 phần 2 - Ứng dung tích phân tính diện tích - Dạng 1, 2, 3",
            "topicTitle": "T3$8 phần 2 - Ứng dung tích phân tính diện tích - Dạng 1, 2, 3",
            "videoId": "1V-3wekpLYpOrawij9pEpdsef7kEqvNNV",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1PCduo7n1pzhtAxiZoVt-0Yqt3N-QS2XG"
              },
              {
                "label": "Bản cách dòng",
                "id": "1uojk_UIHO1pukbdrHmAQ2x08Ltn2sgYG"
              },
              {
                "label": "Bản thường",
                "id": "1QTUCO3LkbOYh113uuSRsRS_3TTSd71ZB"
              }
            ]
          },
          {
            "num": 21,
            "title": "T3$8 phần 3 - Ứng dụng tích phân tính diện itsch - Dạng 4",
            "topicTitle": "T3$8 phần 3 - Ứng dụng tích phân tính diện itsch - Dạng 4",
            "videoId": "1T0Z3_rLIEbjgbqRhQkrTH7YaKnjEHN8C",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1PCduo7n1pzhtAxiZoVt-0Yqt3N-QS2XG"
              },
              {
                "label": "Bản cách dòng",
                "id": "1uojk_UIHO1pukbdrHmAQ2x08Ltn2sgYG"
              },
              {
                "label": "Bản thường",
                "id": "1QTUCO3LkbOYh113uuSRsRS_3TTSd71ZB"
              }
            ]
          },
          {
            "num": 22,
            "title": "T3$8 phần 4 - Ứng dụng tích phân tính diện tích - Chữa BTVN",
            "topicTitle": "T3$8 phần 4 - Ứng dụng tích phân tính diện tích - Chữa BTVN",
            "videoId": "1q6cCpKlov53qqQNiGB7iMIHumNaEd3px",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1PCduo7n1pzhtAxiZoVt-0Yqt3N-QS2XG"
              },
              {
                "label": "Bản cách dòng",
                "id": "1uojk_UIHO1pukbdrHmAQ2x08Ltn2sgYG"
              },
              {
                "label": "Bản thường",
                "id": "1QTUCO3LkbOYh113uuSRsRS_3TTSd71ZB"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "c10",
    "groupTitle": "KHOÁ E CHUYÊN ĐỀ CHUYÊN SÂU",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--khoa-e-chuyen-de-chuyen-sau",
    "chapters": [
      {
        "id": "ch_toan_dvd_10_1",
        "title": "CHƯƠNG C1 - HÀM SỐ",
        "lessons": [
          {
            "num": 1,
            "title": "KHAI GIẢNG KHÓA E - BUỔI 0",
            "topicTitle": "KHAI GIẢNG KHÓA E - BUỔI 0",
            "videoId": "18bNEt_7Fu16Jhbael5OrnjlnpHuRbFgY",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 2,
            "title": "Bổ trợ EC2.1 - Ôn tập đơn điệu cực trị hàm bậc ba",
            "topicTitle": "Bổ trợ EC2.1 - Ôn tập đơn điệu cực trị hàm bậc ba",
            "videoId": "1TjXF9pgDdjoXJOaSKU5U8EQz3tbogemK",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay- Bổ trợ EC2.1",
                "id": "178oNLpgHDeg_gei8WG5n-wGfrHwmnrq5"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1Q0r9A2yfz4SxTM2rYij21xxHOyvyKVzS"
              }
            ]
          },
          {
            "num": 3,
            "title": "EC1 - Cực trị hàm bậc ba có tham số và mối quan hệ với đạo hàm cấp hai",
            "topicTitle": "EC1 - Cực trị hàm bậc ba có tham số và mối quan hệ với đạo hàm cấp hai",
            "videoId": "1I3g7qIFaJLe5VyWFosE3akaTOY2fLgMt",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1",
                "id": "1LPBzFiqjS7obbe5H6d4vfqSEF7-qd5OO"
              },
              {
                "label": "EC1",
                "id": "1KL7m8TaIByd4MVJfOR2uQpd-O1J-abEy"
              },
              {
                "label": "Tài liệu bài học",
                "id": "15-93viA-nR96Ijxgdq6Irk6sMOZC9Dsv"
              }
            ]
          },
          {
            "num": 4,
            "title": "EC1 - Phần 1 - Lý thuyết + ví dụ",
            "topicTitle": "EC1 - Cực trị hàm bậc ba có tham số và mối quan hệ với đạo hàm cấp hai",
            "videoId": "1iPov9nO5ZwwytQMjIJBdT0kvrLwYL3qk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1",
                "id": "1LPBzFiqjS7obbe5H6d4vfqSEF7-qd5OO"
              },
              {
                "label": "EC1",
                "id": "1KL7m8TaIByd4MVJfOR2uQpd-O1J-abEy"
              },
              {
                "label": "Tài liệu bài học",
                "id": "15-93viA-nR96Ijxgdq6Irk6sMOZC9Dsv"
              }
            ]
          },
          {
            "num": 5,
            "title": "Kĩ năng - EC1",
            "topicTitle": "EC1 - Cực trị hàm bậc ba có tham số và mối quan hệ với đạo hàm cấp hai",
            "videoId": "146AAq8cCAPqCqTLowRIk2nm6xhweBd9i",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Phần 1",
                "id": "1LPBzFiqjS7obbe5H6d4vfqSEF7-qd5OO"
              },
              {
                "label": "EC1",
                "id": "1KL7m8TaIByd4MVJfOR2uQpd-O1J-abEy"
              },
              {
                "label": "Tài liệu bài học",
                "id": "15-93viA-nR96Ijxgdq6Irk6sMOZC9Dsv"
              }
            ]
          },
          {
            "num": 6,
            "title": "EC2 - Phần 1 - Lý thuyết + ví dụ",
            "topicTitle": "EC2 - Tính đơn điệu của hàm số có tham số",
            "videoId": "1J4ObXndyTtwlb-zYTVnQT19k2YOu24zT",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC2",
                "id": "1uIhaBjyBXUTMWFRE7FlwjLsTl9QqpY0z"
              },
              {
                "label": "Bản cách dòng",
                "id": "1RisHuIig7aw3P5ikNu_2X8uiuHukriV-"
              },
              {
                "label": "Tài liệu bài học",
                "id": "15clmRTohnvUw_k1FNO-Wwi8qorlf3YjI"
              }
            ]
          },
          {
            "num": 7,
            "title": "EC2 - Phần 2 - Câu 27-36",
            "topicTitle": "EC2 - Tính đơn điệu của hàm số có tham số",
            "videoId": "18r3PDoBfW-x0u4TJ-MIAMIm3gqL7r28U",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC2",
                "id": "1uIhaBjyBXUTMWFRE7FlwjLsTl9QqpY0z"
              },
              {
                "label": "Bản cách dòng",
                "id": "1RisHuIig7aw3P5ikNu_2X8uiuHukriV-"
              },
              {
                "label": "Tài liệu bài học",
                "id": "15clmRTohnvUw_k1FNO-Wwi8qorlf3YjI"
              }
            ]
          },
          {
            "num": 8,
            "title": "EC2 - Phần 2",
            "topicTitle": "EC2 - Tính đơn điệu của hàm số có tham số",
            "videoId": "1AX45-e30JV6s2sy7nTZCT1As4-iaP3QP",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC2",
                "id": "1uIhaBjyBXUTMWFRE7FlwjLsTl9QqpY0z"
              },
              {
                "label": "Bản cách dòng",
                "id": "1RisHuIig7aw3P5ikNu_2X8uiuHukriV-"
              },
              {
                "label": "Tài liệu bài học",
                "id": "15clmRTohnvUw_k1FNO-Wwi8qorlf3YjI"
              }
            ]
          },
          {
            "num": 9,
            "title": "Kĩ năng EC2 - Tính nhanh đạo hàm hàm phân thức",
            "topicTitle": "EC2 - Tính đơn điệu của hàm số có tham số",
            "videoId": "1epaFZ9OKvNc2TMSMVAq2AWwu-fdpTVYT",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC2",
                "id": "1uIhaBjyBXUTMWFRE7FlwjLsTl9QqpY0z"
              },
              {
                "label": "Bản cách dòng",
                "id": "1RisHuIig7aw3P5ikNu_2X8uiuHukriV-"
              },
              {
                "label": "Tài liệu bài học",
                "id": "15clmRTohnvUw_k1FNO-Wwi8qorlf3YjI"
              }
            ]
          },
          {
            "num": 10,
            "title": "EC3 - Phần 1 - Câu 1-20",
            "topicTitle": "EC3 - Min Max hàm số trong kỳ thi Đánh Giá Năng Lực",
            "videoId": "1u_VNTZ-RIHr_GJE5_f3POhO_hm_b09Tc",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC3",
                "id": "1cNwbfzjnV9kbI05J8uSjCwwFsFj3Hp6b"
              },
              {
                "label": "File cách dòng",
                "id": "1dUmunYmaR5vjvbk3D2gweKMEfOHvkVKb"
              },
              {
                "label": "File thường",
                "id": "1szWMmIFDo6U6iVnhsGDDdhacZFVc50cy"
              }
            ]
          },
          {
            "num": 11,
            "title": "EC3 - Phần 2 - Câu 21-36",
            "topicTitle": "EC3 - Min Max hàm số trong kỳ thi Đánh Giá Năng Lực",
            "videoId": "1UGF_RTB-Fg4JmWr-NnEEnETSQyDND8JL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC3",
                "id": "1cNwbfzjnV9kbI05J8uSjCwwFsFj3Hp6b"
              },
              {
                "label": "File cách dòng",
                "id": "1dUmunYmaR5vjvbk3D2gweKMEfOHvkVKb"
              },
              {
                "label": "File thường",
                "id": "1szWMmIFDo6U6iVnhsGDDdhacZFVc50cy"
              }
            ]
          },
          {
            "num": 12,
            "title": "EC4 - Phần 1 - Câu 1-27",
            "topicTitle": "EC4 - Tương giao đồ thị",
            "videoId": "1YvE9nTnZJ8n9GJVQspyKZwBCHCTuoFBC",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC4",
                "id": "1j7WHH0eoooXcgf3ZAIyoXyhiVlyUU1im"
              },
              {
                "label": "File cách dòng",
                "id": "1yShLObMgS93oEq9p49zf0RDZjFKSZQkK"
              },
              {
                "label": "File thường",
                "id": "17OYvfqF4EZveAsIWbQ2dSAmWnmw1w7lZ"
              }
            ]
          },
          {
            "num": 13,
            "title": "EC4 - Phần 2 - Câu 28-40",
            "topicTitle": "EC4 - Tương giao đồ thị",
            "videoId": "1U5SQLGAyGkyAwHWOyoa6llVZbCgSrbVI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC4",
                "id": "1j7WHH0eoooXcgf3ZAIyoXyhiVlyUU1im"
              },
              {
                "label": "File cách dòng",
                "id": "1yShLObMgS93oEq9p49zf0RDZjFKSZQkK"
              },
              {
                "label": "File thường",
                "id": "17OYvfqF4EZveAsIWbQ2dSAmWnmw1w7lZ"
              }
            ]
          },
          {
            "num": 14,
            "title": "Phần 1 - Lý thuyết + ví dụ - EC5",
            "topicTitle": "EC5 - HÀM HỢP VÀ PHƯƠNG PHÁP GHÉP TRỤC",
            "videoId": "10gTPibSOLSMMjSGGUS7PwFCkZyLrSUcu",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC5",
                "id": "16Y2mantJqEou2Qs4vjtkUZ2XkRONa4wu"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "14WxmS6a386hNZnGxAtas4IueuFXfb75K"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1qF90HzQ0PLiLokeNjLSePYZ5DSK-XOH3"
              }
            ]
          },
          {
            "num": 15,
            "title": "Phần 2 - Câu 1-11 - EC5",
            "topicTitle": "EC5 - HÀM HỢP VÀ PHƯƠNG PHÁP GHÉP TRỤC",
            "videoId": "1WRn7krWHqNZcB01_EvzY1Qcz7-7jCUHr",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC5",
                "id": "16Y2mantJqEou2Qs4vjtkUZ2XkRONa4wu"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "14WxmS6a386hNZnGxAtas4IueuFXfb75K"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1qF90HzQ0PLiLokeNjLSePYZ5DSK-XOH3"
              }
            ]
          },
          {
            "num": 16,
            "title": "EC6 - Cực trị hàm hợp có tham số - phần 2",
            "topicTitle": "EC6 - Cực trị hàm hợp có tham số",
            "videoId": "1wRhrcb5-F8GahxuywOfTgwQNVeJai8Z7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC6",
                "id": "1B91vmb8SJKHQSKm1mYn5D3_Nw9GM2I9V"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "1Q2VFomaK7QO3xnlUNGZ6A0QSMSxSD4A0"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1E-SeQRomgFPASCd6ZAXpnxK_Xtcr4ZZ3"
              }
            ]
          },
          {
            "num": 17,
            "title": "Phần 1 - Lý thuyết + ví dụ - EC6",
            "topicTitle": "EC6 - Cực trị hàm hợp có tham số",
            "videoId": "1-qmBvBAJgYTemGEHYrLUkFeoQwa0-L-F",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EC6",
                "id": "1B91vmb8SJKHQSKm1mYn5D3_Nw9GM2I9V"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "1Q2VFomaK7QO3xnlUNGZ6A0QSMSxSD4A0"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1E-SeQRomgFPASCd6ZAXpnxK_Xtcr4ZZ3"
              }
            ]
          },
          {
            "num": 18,
            "title": "Phần 1 - Lý thuyết + câu 1-3 - EC7",
            "topicTitle": "EC7 - Đơn điệu hàm hợp có tham số",
            "videoId": "1sz8MTL9SOWoKBzxkPg342ATbBA4Wvh_S",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1_Uf9ur7glUQoP9uoWvGHmA0Ic64rdmGp"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "1RTFyO4CDmAx69SBA5yF-DKWzwko_4tG6"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1CbBPyLFi7y0ODod-OpNQIa56CQ313CEh"
              }
            ]
          },
          {
            "num": 19,
            "title": "Phần 2 - Câu 4-12 - EC7",
            "topicTitle": "EC7 - Đơn điệu hàm hợp có tham số",
            "videoId": "188nOZvfX183LRd5nCTbplrNRMa35-XIO",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "1_Uf9ur7glUQoP9uoWvGHmA0Ic64rdmGp"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "1RTFyO4CDmAx69SBA5yF-DKWzwko_4tG6"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1CbBPyLFi7y0ODod-OpNQIa56CQ313CEh"
              }
            ]
          },
          {
            "num": 20,
            "title": "EC8 - Chữa Bài Tập Cực Trị Hàm Trị Tuyệt Đối",
            "topicTitle": "EC8 - Cực trị hàm trị tuyệt đối",
            "videoId": "1e7mJBgCW5cFV5nIDjNyZSs4KhW22rV8X",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "189sNKSk0KByepmDAMiADOGQJwuFT2NJw"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "1JRejF_uVmnILPiguMwDCmVskvEz5qg50"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1y_P_xJFJMmFhECpjiETp-FtHjmLvQfTj"
              }
            ]
          },
          {
            "num": 21,
            "title": "Phần 1 - Lý thuyết và ví dụ - EC8",
            "topicTitle": "EC8 - Cực trị hàm trị tuyệt đối",
            "videoId": "1myBCHjj0Nn736ZPs3F7-l_gKCeF9lufK",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "189sNKSk0KByepmDAMiADOGQJwuFT2NJw"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "1JRejF_uVmnILPiguMwDCmVskvEz5qg50"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1y_P_xJFJMmFhECpjiETp-FtHjmLvQfTj"
              }
            ]
          },
          {
            "num": 22,
            "title": "EC9 - phần 1 lý thuyết",
            "topicTitle": "EC9 - Đơn điệu hàm trị tuyệt đối",
            "videoId": "1g4Xh5DrGcJ7NopzGC9mh6RFApwXID3ot",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "14zBi1_zOdMFGAgaQhwV4kVLTx4he1OLY"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "1nMsCkigXp1Y1y7Y44RWtft3uglQ7fj4r"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1h-KQNQGj7J2IguKn0PxoHjc4m57k0XHy"
              }
            ]
          },
          {
            "num": 23,
            "title": "EC9 - phần 2 - bài tập",
            "topicTitle": "EC9 - Đơn điệu hàm trị tuyệt đối",
            "videoId": "1_PWxqqvwl26Dk5qG-_KxhlP1qtRhVGNC",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover",
                "id": "14zBi1_zOdMFGAgaQhwV4kVLTx4he1OLY"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "1nMsCkigXp1Y1y7Y44RWtft3uglQ7fj4r"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1h-KQNQGj7J2IguKn0PxoHjc4m57k0XHy"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_10_2",
        "title": "CHƯƠNG B8 - GÓC VÀ KHOẢNG CÁCH",
        "lessons": [
          {
            "num": 24,
            "title": "E1-B8-Buổi 1 – Phần 1 - Lý thuyết",
            "topicTitle": "E1-B8-Buổi 1 - Kỹ năng tìm khoảng cách từ chân đường vuông góc tới mặt bên và kỹ năng đổi điểm",
            "videoId": "12haA-Er8dCVLkMXTRjgcDmSD_BiAIHQW",
            "durationSeconds": 3356,
            "docs": [
              {
                "label": "E1-B8-Buổi 1",
                "id": "1KNFL5RW7-c6XSMTQcIbUieqhhjRBwI7m"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1kXrr5D_yJ98zQCxESPBm78emUAutVE_T"
              }
            ]
          },
          {
            "num": 25,
            "title": "E1-B8-Buổi 1 – Phần 2 - Câu 1-8",
            "topicTitle": "E1-B8-Buổi 1 - Kỹ năng tìm khoảng cách từ chân đường vuông góc tới mặt bên và kỹ năng đổi điểm",
            "videoId": "1meKckYPV4IYZ-EuLKuy_awKlFq93KtFR",
            "durationSeconds": 2073,
            "docs": [
              {
                "label": "E1-B8-Buổi 1",
                "id": "1KNFL5RW7-c6XSMTQcIbUieqhhjRBwI7m"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1kXrr5D_yJ98zQCxESPBm78emUAutVE_T"
              }
            ]
          },
          {
            "num": 26,
            "title": "E1-B8-Buổi 1 – Phần 3 - Câu 9-20",
            "topicTitle": "E1-B8-Buổi 1 - Kỹ năng tìm khoảng cách từ chân đường vuông góc tới mặt bên và kỹ năng đổi điểm",
            "videoId": "1L9GsjDuiatb6__NgFxzHAHl1t9YN6P1E",
            "durationSeconds": 4623,
            "docs": [
              {
                "label": "E1-B8-Buổi 1",
                "id": "1KNFL5RW7-c6XSMTQcIbUieqhhjRBwI7m"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1kXrr5D_yJ98zQCxESPBm78emUAutVE_T"
              }
            ]
          },
          {
            "num": 27,
            "title": "E1-B8-Buổi 2 - Tạo mặt phẳng song song tìm khoảng cách giữa hai đường thẳng chéo nhau",
            "topicTitle": "E1-B8-Buổi 2 - Tạo mặt phẳng song song tìm khoảng cách giữa hai đường thẳng chéo nhau",
            "videoId": "10BTkw9UlrAUdHIyzNN3drs9TCbcPL-Gx",
            "durationSeconds": 3099,
            "docs": [
              {
                "label": "E1-B8-Buổi 2",
                "id": "1WPxfuToh24gAaEEotr1q30YfWRpkJAs4"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1MStybxOMH5Z5a4M5OPKPSPMqiL38OGPd"
              }
            ]
          },
          {
            "num": 28,
            "title": "Phần 1 - Câu 1-12 - Bổ trợ 1 - E1-B8-Buổ",
            "topicTitle": "E1-B8-Buổi 3 - Bổ trợ 20 bài toán khoảng cách giữa 2 đường thẳng chéo nhau",
            "videoId": "1yBbFyRIQUoNyLL3K1rPuLTxhF9AfpsGr",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1-B8-Buổi 3",
                "id": "1zW-pRSVTU07UAEVJfIk-RaVen1UmZwyu"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1eNWTcYH9EljhrSw9rk-68YjAFgpPaSJ-"
              }
            ]
          },
          {
            "num": 29,
            "title": "Phần 2 - Câu 13-20 - Bổ trợ 1 - E1-B8-Bu",
            "topicTitle": "E1-B8-Buổi 3 - Bổ trợ 20 bài toán khoảng cách giữa 2 đường thẳng chéo nhau",
            "videoId": "1giOxZWfK-iwoT5B3EhMaRchp2VwYEhrE",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1-B8-Buổi 3",
                "id": "1zW-pRSVTU07UAEVJfIk-RaVen1UmZwyu"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1eNWTcYH9EljhrSw9rk-68YjAFgpPaSJ-"
              }
            ]
          },
          {
            "num": 30,
            "title": "E1-B8-Buổi 3 – Phần 1 - Lý thuyết + câu 1-9",
            "topicTitle": "E1-B8-Buổi 3 - Sơ đồ ĐKH và công thức ĐKH",
            "videoId": "1N7EGzxdVO-vuzoRgaraEtmW3oNhFpypU",
            "durationSeconds": 4992,
            "docs": [
              {
                "label": "E1-B8-Buổi 3",
                "id": "1aKoauuL7X37Nv8cRL2l_pbOyL_OkSm1Z"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1yzAFbPmo7RBxJg9EnjMXFkAx6rlVNjpr"
              }
            ]
          },
          {
            "num": 31,
            "title": "Phần 2- Câu 11-14 - E1-B8-Buổi 3",
            "topicTitle": "E1-B8-Buổi 3 - Sơ đồ ĐKH và công thức ĐKH",
            "videoId": "1iy4fOJmdw-VKw66liw2GpbXL-MEiOVfk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1-B8-Buổi 3",
                "id": "1aKoauuL7X37Nv8cRL2l_pbOyL_OkSm1Z"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1yzAFbPmo7RBxJg9EnjMXFkAx6rlVNjpr"
              }
            ]
          },
          {
            "num": 32,
            "title": "E1-B8-Buổi 4 – Phần 1 - Lý thuyết + câu 1",
            "topicTitle": "E1-B8-Buổi 4 - Kỹ năng tìm góc qua khoảng cách",
            "videoId": "1ypWvUPOtKUb0vaC5Jj0KORgKfugP_Pba",
            "durationSeconds": 3296,
            "docs": [
              {
                "label": "E1-B8-Buổi 4",
                "id": "1dMsMLjSOAq_lTJd4c6eQkUKEePCiF8Aa"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1u7KiHQfqxpqH79uhEC-UeAcOZVKiiDLt"
              }
            ]
          },
          {
            "num": 33,
            "title": "Phần 2 - Câu 2-3 - E1-B8-Buổi 4",
            "topicTitle": "E1-B8-Buổi 4 - Kỹ năng tìm góc qua khoảng cách",
            "videoId": "1FOb_Ldrk9E56AfYbVo28FV7PtjvRxNPg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1-B8-Buổi 4",
                "id": "1dMsMLjSOAq_lTJd4c6eQkUKEePCiF8Aa"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1u7KiHQfqxpqH79uhEC-UeAcOZVKiiDLt"
              }
            ]
          },
          {
            "num": 34,
            "title": "Phần 1 - Câu 1-10 - E1-B8-Buổi 5 - Bổ tr",
            "topicTitle": "E1-B8-Buổi 5 - Bổ trợ 20 bài toán góc nhị diện",
            "videoId": "1pyO0CZuYeUzYMrSzBw-Fc0CRz0TQAWC4",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay",
                "id": "1kLPV0XUZZ-nzfMHTMonCGCovotgYtcZi"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1o2WIv4v2MCQrcgmum3c-XFS1ClhOJwRH"
              }
            ]
          },
          {
            "num": 35,
            "title": "Phần 2 - Câu 11-20 - E1-B8-Buổi 5 - Bổ t",
            "topicTitle": "E1-B8-Buổi 5 - Bổ trợ 20 bài toán góc nhị diện",
            "videoId": "17bCtC7wL0kvLjsLOejtIMOpLp7E_PxTD",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản viết tay",
                "id": "1kLPV0XUZZ-nzfMHTMonCGCovotgYtcZi"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1o2WIv4v2MCQrcgmum3c-XFS1ClhOJwRH"
              }
            ]
          },
          {
            "num": 36,
            "title": "E1-B8-Buổi 5 - Góc nhị diện và tính số đo góc nhị diện",
            "topicTitle": "E1-B8-Buổi 5 - Góc nhị diện và tính số đo góc nhị diện",
            "videoId": "16RLEfBpjrW37CPU6EuLFjODcRLsfn0wX",
            "durationSeconds": 3250,
            "docs": [
              {
                "label": "E1-B8-Buổi 5",
                "id": "1JnN8B7GmOTTLQw_5fn40UYkCNREZEkX8"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1rcWBqykqwyvUn5xksoz0NR6f4vdAd6nq"
              }
            ]
          },
          {
            "num": 37,
            "title": "Phần 1 - Lý thuyết - E1-B8-Buổi 6",
            "topicTitle": "E1-B8-Buổi 6 - Thể tích và tỉ lệ thể tích hình chóp đáy là tam giác",
            "videoId": "1P1WWFShCrWOC5R4zDhnr5LoFcYUzoiOk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1-B8-Buổi 6",
                "id": "1FPUSrmsC90TfSLqztqEwJJk9Or4_eF_q"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1LwlMv4K-jueO_pN59Deu-7l3Ve-5iGWo"
              }
            ]
          },
          {
            "num": 38,
            "title": "Phần 2 - Câu 1-20 - E1-B8-Buổi 6",
            "topicTitle": "E1-B8-Buổi 6 - Thể tích và tỉ lệ thể tích hình chóp đáy là tam giác",
            "videoId": "1mfr5AIMTgMcMNfitpn4zZ13s58fcs6cg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1-B8-Buổi 6",
                "id": "1FPUSrmsC90TfSLqztqEwJJk9Or4_eF_q"
              },
              {
                "label": "Tài liệu bài học",
                "id": "1LwlMv4K-jueO_pN59Deu-7l3Ve-5iGWo"
              }
            ]
          },
          {
            "num": 39,
            "title": "Phần 1 - Câu 1-14 - E1-B8-Buổi 7 - Bổ tr",
            "topicTitle": "E1-B8-Buổi 7 - Bổ trợ 20 bài toán thể tích, tỉ lệ thể tích",
            "videoId": "1bgc7ZB6NrGzQJ40GRqoG9dR7vR-J_veE",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bổ trợ",
                "id": "1jVv5O7G6C_9d6EkGm_ig1oyFQkTuFIZA"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "1-EowPhcjW9mlE4FTmatLbDZwmBKKocrg"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1jCoPmloNXz4eS1m3mUWibBB7TChJcPdZ"
              }
            ]
          },
          {
            "num": 40,
            "title": "Phần 2 - Câu 15-20 - E1-B8-Buổi 7 - Bổ t",
            "topicTitle": "E1-B8-Buổi 7 - Bổ trợ 20 bài toán thể tích, tỉ lệ thể tích",
            "videoId": "1XSrqAQAh4R9qcwaQbdidnBrG9PBHrpUk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bổ trợ",
                "id": "1jVv5O7G6C_9d6EkGm_ig1oyFQkTuFIZA"
              },
              {
                "label": "Tài liệu bài học (#1)",
                "id": "1-EowPhcjW9mlE4FTmatLbDZwmBKKocrg"
              },
              {
                "label": "Tài liệu bài học (#2)",
                "id": "1jCoPmloNXz4eS1m3mUWibBB7TChJcPdZ"
              }
            ]
          },
          {
            "num": 41,
            "title": "Phần 1 - Lý thuyết - E1-B8-Buổi 7",
            "topicTitle": "E1-B8-Buổi 7 - Ti lệ thể tích hình chóp đáy là hình bình hành",
            "videoId": "1bn2ncsqII5P_nGvxRlQ7lPvAP3lXt7DX",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1-B8-Buổi 7 (#1)",
                "id": "1LkFfuWLiIXzAxfJDIFjkQ3PPN1Nv3dlH"
              },
              {
                "label": "E1-B8-Buổi 7 (#2)",
                "id": "1XmhkOYnVaLkJfOqjRPN8LBSQdhz_7yIZ"
              }
            ]
          },
          {
            "num": 42,
            "title": "Phần 2 - Bài tập - E1-B8-Buổi 7",
            "topicTitle": "E1-B8-Buổi 7 - Ti lệ thể tích hình chóp đáy là hình bình hành",
            "videoId": "1OdPONH_L_qFe_7WNWYBA7H4SHQCxInpY",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1-B8-Buổi 7 (#1)",
                "id": "1LkFfuWLiIXzAxfJDIFjkQ3PPN1Nv3dlH"
              },
              {
                "label": "E1-B8-Buổi 7 (#2)",
                "id": "1XmhkOYnVaLkJfOqjRPN8LBSQdhz_7yIZ"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_10_3",
        "title": "EX - LUYỆN ĐỀ",
        "lessons": [
          {
            "num": 43,
            "title": "EX1 - Luyện Đề thi HSG TP Hà Nội năm 2025-2026 (Bảng A)",
            "topicTitle": "EX1 - Luyện Đề thi HSG TP Hà Nội năm 2025-2026 (Bảng A)",
            "videoId": "1c5YiQhMyNR87IQ_ZiuLjVRPD4RrRJVLg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "EX1",
                "id": "17h8WBazWmdW_YjrsRpxh-vD9SI__Fz_X"
              },
              {
                "label": "EX1 -File đề",
                "id": "1E0FJCiZZCKlMANAItXe621prz2I3d-0a"
              }
            ]
          },
          {
            "num": 44,
            "title": "EX4 - Đề thi HSG TP Hà Nội năm 2026-2027",
            "topicTitle": "EX4 - Đề thi HSG TP Hà Nội năm 2026-2027",
            "videoId": "1Ki_USuBGhMiApWokrkViMhaztJe2LiYc",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bảng A",
                "id": "1hoy-TuvVWVWZYa3f9A2hW1ZBp-GXu5Q-"
              },
              {
                "label": "handover",
                "id": "1zR-QBNGb-tVT5o0N_0yho4LTr4N5lJK9"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_10_4",
        "title": "CHƯƠNG B2 - DÃY SỐ - CẤP SỐ CỘNG - CẤP SỐ NHÂN",
        "lessons": [
          {
            "num": 45,
            "title": "EB0 - Tiếp cận phương pháp tính nhanh công thức tổng quát dãy số",
            "topicTitle": "E1B2.1 - Xác định công thức tổng quát của dãy số",
            "videoId": "1j5f4njvtz0dvr894UwqIG1gDuogMPyeM",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản cách dòng",
                "id": "1bGZuBwEvpS-1wIgkJ5YyckvL4Q-cYXv2"
              },
              {
                "label": "Bản thường",
                "id": "1i4R4NFXIm-3kkPxc3R4rDHUZDA6yWiY3"
              },
              {
                "label": "handover (#1)",
                "id": "1PWjg_Yg67LneYonQF_NM9hMG9kFEEht5"
              },
              {
                "label": "handover (#2)",
                "id": "1H-MwislYbRgy0QQ9WGQjqvvkmVxBLGUQ"
              }
            ]
          },
          {
            "num": 46,
            "title": "EB1 - Phần 1 Lý thuyết - Công thức tổng quát dãy số",
            "topicTitle": "E1B2.1 - Xác định công thức tổng quát của dãy số",
            "videoId": "1ahwnPHD2eJwgNHiVcYYf7mOKk6WXzuZu",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản cách dòng",
                "id": "1bGZuBwEvpS-1wIgkJ5YyckvL4Q-cYXv2"
              },
              {
                "label": "Bản thường",
                "id": "1i4R4NFXIm-3kkPxc3R4rDHUZDA6yWiY3"
              },
              {
                "label": "handover (#1)",
                "id": "1PWjg_Yg67LneYonQF_NM9hMG9kFEEht5"
              },
              {
                "label": "handover (#2)",
                "id": "1H-MwislYbRgy0QQ9WGQjqvvkmVxBLGUQ"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_10_5",
        "title": "CHƯƠNG B5 - CHINH PHỤC TỔ HỢP XÁC SUẤT",
        "lessons": [
          {
            "num": 47,
            "title": "E1B5_phần 1_câu 1-14",
            "topicTitle": "E1-B5-Buổi 1 - Quy tắc cộng, quy tắc nhân, hoán vị, chỉnh hợp, tổ hợp",
            "videoId": "1llICszONODGWkwh5nl9VpoKCe2z9XM1L",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.1",
                "id": "1D8QseON-zOv7h4gjesyVRTJFU6x6mFzf"
              },
              {
                "label": "Xác suất buổi 1",
                "id": "1LcKvhxsPnCcsvovFNbjt_FSWCi0COwm0"
              }
            ]
          },
          {
            "num": 48,
            "title": "E1B5_phần 1_câu 15-41",
            "topicTitle": "E1-B5-Buổi 1 - Quy tắc cộng, quy tắc nhân, hoán vị, chỉnh hợp, tổ hợp",
            "videoId": "1TXf_eJ6iGUkNwXuaJdBwkNfOGBf9xDFr",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.1",
                "id": "1D8QseON-zOv7h4gjesyVRTJFU6x6mFzf"
              },
              {
                "label": "Xác suất buổi 1",
                "id": "1LcKvhxsPnCcsvovFNbjt_FSWCi0COwm0"
              }
            ]
          },
          {
            "num": 49,
            "title": "E1B5.2 phần 1 - Câu 1-12",
            "topicTitle": "E1-B5-Buổi 2 - Hoán vị lặp, hoán vị sai chỗ, hoán vị vòng tròn, lùa cừa vào chuồng, phầ",
            "videoId": "1WfhR6CWDklnXSGfWnTUlRReQdQGgKFI_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.2",
                "id": "1HTkSgYwpfPGzZT2g1Pun4JP1L3GeWLGv"
              },
              {
                "label": "handover",
                "id": "1HuokFjE8bPSjrz_FS8xQluCDQ2VqfqOq"
              }
            ]
          },
          {
            "num": 50,
            "title": "E1B5.2 phần 2 - Câu 13-29",
            "topicTitle": "E1-B5-Buổi 2 - Hoán vị lặp, hoán vị sai chỗ, hoán vị vòng tròn, lùa cừa vào chuồng, phầ",
            "videoId": "17LmA2euj6LFKpTZj6ifJQN-N79zbiN5S",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.2",
                "id": "1HTkSgYwpfPGzZT2g1Pun4JP1L3GeWLGv"
              },
              {
                "label": "handover",
                "id": "1HuokFjE8bPSjrz_FS8xQluCDQ2VqfqOq"
              }
            ]
          },
          {
            "num": 51,
            "title": "E1B5.2 phần 3 - Câu 30-41",
            "topicTitle": "E1-B5-Buổi 2 - Hoán vị lặp, hoán vị sai chỗ, hoán vị vòng tròn, lùa cừa vào chuồng, phầ",
            "videoId": "14NEJrzyB_gDibB0LRQZQXEVXs_PYTDrB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.2",
                "id": "1HTkSgYwpfPGzZT2g1Pun4JP1L3GeWLGv"
              },
              {
                "label": "handover",
                "id": "1HuokFjE8bPSjrz_FS8xQluCDQ2VqfqOq"
              }
            ]
          },
          {
            "num": 52,
            "title": "E1B5.3 phần 1 - câu 1-13",
            "topicTitle": "E1B5.3 - Bó phần tử, vách ngăn, chia kẹo Euler và định lý Kaplansky",
            "videoId": "1RQ0yiu84McU-y1HVMSa8pNHPL2IjxjGt",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.3",
                "id": "1IyipP623pUlYaHCBhxHQ3AfIA-pB_rCi"
              },
              {
                "label": "handover",
                "id": "1NwApWvHsTVAI7q-RfLwPm0hGNDqek1--"
              }
            ]
          },
          {
            "num": 53,
            "title": "E1B5.3 phần 2 - câu 14-26 Bài toán chia kẹo Euler",
            "topicTitle": "E1B5.3 - Bó phần tử, vách ngăn, chia kẹo Euler và định lý Kaplansky",
            "videoId": "128YeBr0snc0_Q_bkB6V-ooUSA05annz4",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.3",
                "id": "1IyipP623pUlYaHCBhxHQ3AfIA-pB_rCi"
              },
              {
                "label": "handover",
                "id": "1NwApWvHsTVAI7q-RfLwPm0hGNDqek1--"
              }
            ]
          },
          {
            "num": 54,
            "title": "E1B5.3 phần 3 - Kaplansky",
            "topicTitle": "E1B5.3 - Bó phần tử, vách ngăn, chia kẹo Euler và định lý Kaplansky",
            "videoId": "1KzQLtj5n6PLcZmBikveZkaVpPEJah0FW",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.3",
                "id": "1IyipP623pUlYaHCBhxHQ3AfIA-pB_rCi"
              },
              {
                "label": "handover",
                "id": "1NwApWvHsTVAI7q-RfLwPm0hGNDqek1--"
              }
            ]
          },
          {
            "num": 55,
            "title": "E1B5.4 phần 1 - Bao hàm loại trừ",
            "topicTitle": "E1B5.4 - Bao hàm loại trừ, đa giác đều, vết dầu loang, tô màu",
            "videoId": "1X0cbagDRxgd0UbuXhyAAcAW0ApM4zYYe",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.4",
                "id": "1ObsGjc5TVsxGKE0d4-dW8gofAVBzFqQN"
              },
              {
                "label": "handover",
                "id": "1q10gyZXrxDW231pthl-8apBRvCJeJCE3"
              }
            ]
          },
          {
            "num": 56,
            "title": "E1B5.4 phần 2 - Đếm trong đa giác đều",
            "topicTitle": "E1B5.4 - Bao hàm loại trừ, đa giác đều, vết dầu loang, tô màu",
            "videoId": "1Kybhq386xL_U9R33G9rblx0s8j-nzUZc",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.4",
                "id": "1ObsGjc5TVsxGKE0d4-dW8gofAVBzFqQN"
              },
              {
                "label": "handover",
                "id": "1q10gyZXrxDW231pthl-8apBRvCJeJCE3"
              }
            ]
          },
          {
            "num": 57,
            "title": "E1B5.4 phần 3 - Vết dầu loang",
            "topicTitle": "E1B5.4 - Bao hàm loại trừ, đa giác đều, vết dầu loang, tô màu",
            "videoId": "17Sj0dfkdAC-Kv3_OXvuiDsHY1Mk_fHI2",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.4",
                "id": "1ObsGjc5TVsxGKE0d4-dW8gofAVBzFqQN"
              },
              {
                "label": "handover",
                "id": "1q10gyZXrxDW231pthl-8apBRvCJeJCE3"
              }
            ]
          },
          {
            "num": 58,
            "title": "E1B5.4 phần 4 - tô màu",
            "topicTitle": "E1B5.4 - Bao hàm loại trừ, đa giác đều, vết dầu loang, tô màu",
            "videoId": "1CjKiGAiU7u02WkSOhUJcJpVz53jS4ACa",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E1B5.4",
                "id": "1ObsGjc5TVsxGKE0d4-dW8gofAVBzFqQN"
              },
              {
                "label": "handover",
                "id": "1q10gyZXrxDW231pthl-8apBRvCJeJCE3"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_10_6",
        "title": "PHẦN 2 - ĐỀ THI KHẢO SÁT CHẤT LƯỢNG, ĐỀ GIỮA HỌC KÌ, CUỐI HỌC KÌ",
        "lessons": [
          {
            "num": 59,
            "title": "E2P2.7 - Đề thi giữa HK1 toán 12 lần 3 - Thầy Đức cho thi và live",
            "topicTitle": "E2P2.7 - Đề thi giữa HK1 toán 12 lần 3 - Thầy Đức cho thi và live",
            "videoId": "1KpsobJHclME5sQkX28iKrmS0GPKdVJdu",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E2P2.7",
                "id": "1E3aEXstuBe--mmgLzCVrow-JQ3CDeWRf"
              },
              {
                "label": "handover",
                "id": "1mG7sLmvFc_sf1GG_xYVdE09bSy_VVp-Q"
              }
            ]
          },
          {
            "num": 60,
            "title": "E2P2.8 - Đề KSCL Toán 12 lần 5",
            "topicTitle": "E2P2.8 - Đề KSCL Toán 12 lần 5",
            "videoId": "1XOyJHnZwjJkPFVcJcUKDTawITy_NHBMB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đề KSCL Toán 12 lần 5 (#1)",
                "id": "1pvPJNT_gh4unZ9VslqJaguefO6ITbIr1"
              },
              {
                "label": "Đề KSCL Toán 12 lần 5 (#2)",
                "id": "1HQU6xvSkudXFnRGfsbzj7z81FeOuiiIu"
              }
            ]
          },
          {
            "num": 61,
            "title": "E2P2.9 – Đề giữa HK1 Toán 12 lần 4",
            "topicTitle": "E2P2.9 – Đề giữa HK1 Toán 12 lần 4",
            "videoId": "1GUvTA_91fzp4ZCMFGSx18ch_KuxNmB69",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E2P2.9",
                "id": "1Nz2FJd-03qnlgM2Oq-Vd-juqgSQ6imQ3"
              },
              {
                "label": "handover",
                "id": "1-tSX4l20jbaKsPGEYHyWDJcoPvRCsgER"
              }
            ]
          },
          {
            "num": 62,
            "title": "E2P2.10 – Đề giữa HK1 Toán 12 lần 5",
            "topicTitle": "E2P2.10 – Đề giữa HK1 Toán 12 lần 5",
            "videoId": "1y_HovTyv_O5YGh7KzaqlQ6Gr_yYgnuoh",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E2P2.10",
                "id": "19e-FW8rgkcVScZm7aJFeVWWj6L3g5eIl"
              },
              {
                "label": "handover",
                "id": "1bUzZrxPN2itOIhi_63JEPZ9K9nQnEKW2"
              }
            ]
          },
          {
            "num": 63,
            "title": "E2P2.11 – Đề giữa HK1 toán 12 lần 6",
            "topicTitle": "E2P2.11 – Đề giữa HK1 toán 12 lần 6",
            "videoId": "1YDwuz7DsEs4v7LNrX_6F0uxjLMB4rRK1",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E2P2.11",
                "id": "1Yx0mBSNcnA_knggyYuDcXDNIeyP_qR83"
              },
              {
                "label": "handover",
                "id": "1-gyTvMPkeZ5b5iorSoGOl_1XToFi4q_4"
              }
            ]
          },
          {
            "num": 64,
            "title": "E2P2.12 – Đề giữa HK1 toán 12 Empire số 01",
            "topicTitle": "E2P2.12 – Đề giữa HK1 toán 12 Empire số 01",
            "videoId": "1t2umOesEnyR2a-0QChPhdQcoGPJhx8lx",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E2P2.12",
                "id": "112wJa78IZZkizt5bMAkfgdR5h2X6LjUL"
              },
              {
                "label": "handover",
                "id": "1_Oo2o_o01hE-kStY4jZOcRdnWDHHBha_"
              }
            ]
          },
          {
            "num": 65,
            "title": "E2P2.13 – Đề giữa HK1 toán 12 Empire số 02",
            "topicTitle": "E2P2.13 – Đề giữa HK1 toán 12 Empire số 02",
            "videoId": "1YHe9qt38taGJzdIZzmTgjysAvkvBqtLH",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "E2P2.13",
                "id": "1G__0_M6vzurpXrQP7_s7HpgGsxL9J7CI"
              },
              {
                "label": "handover",
                "id": "15Lbj3oo6mekGYtWGCLIdK1uJwohzgw4q"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "c11",
    "groupTitle": "KHOÁ NS THỰC CHIẾN LUYỆN ĐỀ VÀ TỔNG ÔN TRỌNG ĐIỂM",
    "sourceSlug": "toan-toan-thay-do-van-duc-tens-2k9--khoa-ns-thuc-chien-luyen-de-va-tong-on-trong-diem",
    "chapters": [
      {
        "id": "ch_toan_dvd_11_1",
        "title": "NS0 - TƯ VẤN HỌC",
        "lessons": [
          {
            "num": 1,
            "title": "NS0A.1 - Cách điểm danh",
            "topicTitle": "NS0A.1 - Cách điểm danh",
            "videoId": "17rK9xM2dNUq-9EzlM5Bu64YvwC-z15pX",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 2,
            "title": "NS0B.1 - Lộ trình khóa~8cd4",
            "topicTitle": "NS0B.1 - Lộ trình khóa~8cd4",
            "videoId": "1uzl9IvvQDBujAqGwEubGbyD_emy8w7ZL",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_toan_dvd_11_2",
        "title": "NS0A - Điểm danh và số báo danh",
        "lessons": [
          {
            "num": 3,
            "title": "NS0A.1 - Cách điểm danh",
            "topicTitle": "NS0A.1 - Cách điểm danh",
            "videoId": "1UfBtfnLUBFosftciHahws6ztqvgDGtpc",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_toan_dvd_11_3",
        "title": "NS0B - Tư vấn lộ trình buổi ngày 20-11-2026",
        "lessons": [
          {
            "num": 4,
            "title": "NS0B.1 - Lộ trình khóa~8cd4",
            "topicTitle": "NS0B.1 - Lộ trình khóa~8cd4",
            "videoId": "1M3UCKik6iNuDQhz0_XNxyi9ft7k9yN63",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_toan_dvd_11_4",
        "title": "NS1 - 9 CHUYÊN ĐỀ TRỌNG TÂM KÌ THI TN THPT",
        "lessons": [
          {
            "num": 5,
            "title": "NS1A.1 - Bài toán quy hoạch tuyến tính",
            "topicTitle": "NS1A.1 - Bài toán quy hoạch tuyến tính",
            "videoId": "1g3bWX_KJU9WXcP8wZ_43HB-KZkSO4Nk7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xGWh8XCdDT3u3yjfBdGFR-_SU6BWoMq4"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_11_5",
        "title": "NS2 - LUYỆN ĐỀ THI TN THPT 2027",
        "lessons": [
          {
            "num": 6,
            "title": "NS2A.0 - Đề~1c27",
            "topicTitle": "NS2A.0 - Đề~1c27",
            "videoId": "18TVAWMQhzEtHxzvI_agR38f49R9f3s1p",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - NS2A.0 - Đề ch~2552",
                "id": "13sTJQ1i-u24McM72zcw8jr3_1DgeR8Mu"
              },
              {
                "label": "NS2A.0 - Đề chính thức lầ~ce26",
                "id": "1v0VKFjJMDi04w2zfVLTNteHdBm_O7iU0"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_11_6",
        "title": "NS2A - 10 đề cơ bản phát triển từ đề chính thức (Sách tư duy giải đề)",
        "lessons": [
          {
            "num": 7,
            "title": "NS2A.0 - Đề~1c27",
            "topicTitle": "NS2A.0 - Đề~1c27",
            "videoId": "1UDTnLEZoBdiW-lAoOoPYrCMBfuMKpeJ2",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - NS2A.0 - Đề ch~2552",
                "id": "1cYgxakPSp5GaKxsAJ9t6ZONkgFA_kT3t"
              },
              {
                "label": "NS2A.0 - Đề chính thức lầ~ce26",
                "id": "1Eat6qlvuFYYaxqp6FwCe0C9Jbvgv2D12"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_11_7",
        "title": "NS3 - LUYỆN ĐỀ CÁC KỲ THI KHÁC MÔN TOÁN",
        "lessons": [
          {
            "num": 8,
            "title": "NS3A.1 - Đề ôn tập TSA số 01 môn Toán (33 câu)",
            "topicTitle": "NS3A.1 - Đề ôn tập TSA số 01 môn Toán (33 câu)",
            "videoId": "1sSQNohztZdQ1sgoGrXWru7Qzm4J5s8Fi",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 9,
            "title": "NS3A.2 - Đề ôn tập TSA số 02 môn Toán (40 câu)",
            "topicTitle": "NS3A.2 - Đề ôn tập TSA số 02 môn Toán (40 câu)",
            "videoId": "1_u4J0s9KtIHLVu4fosQ4JlWQ2ejIYUJm",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - NA3A.2 - Đề ôn tập TSA số 02 mô~1a2b",
                "id": "1q8SvP2Dmrmr4rtfDobW9flrqqdlPCFi7"
              },
              {
                "label": "NA3A.2 - Đề ôn tập TSA số 02 môn Toán",
                "id": "19CM4Zv9tN6QPK87wJzpbrEm-viv4zu1v"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_11_8",
        "title": "NS3A - Đề TSA môn Toán",
        "lessons": [
          {
            "num": 10,
            "title": "NS3A.1 - Đề ôn tập TSA số 01 môn Toán (33 câu)",
            "topicTitle": "NS3A.1 - Đề ôn tập TSA số 01 môn Toán (33 câu)",
            "videoId": "1tF8t7rIdleLiY1a65oxhDxmGiBl9ysU7",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_toan_dvd_11_9",
        "title": "NS4 - BỔ TRỢ LUYỆN ĐỀ GIỮA KÌ, CUỐI KÌ, KSCL, HSG, CHUYÊN ĐỀ",
        "lessons": [
          {
            "num": 11,
            "title": "NS4D.1 - Đề thi HK1 Toán 12 THPT~5d0e",
            "topicTitle": "NS4D.1 - Đề thi HK1 Toán 12 THPT~5d0e",
            "videoId": "1a7spodebBL40AjP--yvzDUkyOmSjz58Z",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 12,
            "title": "NS4D.2 - Đề HK1 toán 12 lần 1 - thầy Đỗ Văn Đức",
            "topicTitle": "NS4D.2 - Đề HK1 toán 12 lần 1 - thầy Đỗ Văn Đức",
            "videoId": "1_ktJ9xgyHxCQai9hGl4Oaklr6EAU4aFy",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "handover - NS4D.2 - Đề HK1 số 1 môn Toán~a91e",
                "id": "1vAbBXuCKdzZrzkdDb3SqwFHTv1JHZtaY"
              },
              {
                "label": "NS4D.2 - Đề thi cuối HK1 toán 12 năm 202~a3c0",
                "id": "13uNSe6V9ujWgPn733BoZM_3zPCYD8hnd"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_toan_dvd_11_10",
        "title": "NS4D - BỔ TRỢ LUYỆN ĐỀ CUỐI KỲ 1",
        "lessons": [
          {
            "num": 13,
            "title": "NS4D.1 - Đề thi HK1 Toán 12 THPT~5d0e",
            "topicTitle": "NS4D.1 - Đề thi HK1 Toán 12 THPT~5d0e",
            "videoId": "1nPKl5H_yXzpPBoC5Tw1k0UtvLLn76f84",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      }
    ]
  }
];

function buildDriveViewUrl(driveId: string): string {
  return `https://drive.google.com/file/d/${driveId}/view`;
}

function buildSafePdfFilename(label: string): string {
  const cleaned = label
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.toLowerCase().endsWith(".pdf") ? cleaned : `${cleaned}.pdf`;
}

let cachedToanSeedPayload: BuiltinCourseSeedPayload | null = null;

/**
 * Builds the complete, deterministic seed payload for Thầy Đỗ Văn Đức's Toán 12 (TENS) course:
 * - Sanitized `Course` document (ZERO videoUrl / material URLs in outline; topic-deduplicated outline material badges to stay ~310 KB, well under Firestore's 1 MiB ceiling)
 * - Protected `CourseLesson[]` subcollection documents (with full Google Drive video & PDF URLs on every lesson)
 */
export function getToanDoVanDucCourseSeed(): BuiltinCourseSeedPayload {
  if (cachedToanSeedPayload) return cachedToanSeedPayload;

  const seedTimestamp = "2026-12-03T10:00:00.000Z";
  const chapters: CourseChapter[] = [];
  const lessons: CourseLesson[] = [];
  const lessonOutline: CourseLessonOutlineItem[] = [];

  let globalOrder = 0;
  let chapterOrder = 0;
  let freeLessonCount = 0;
  let paidLessonCount = 0;
  let videoLessonCount = 0;
  let docOnlyLessonCount = 0;
  let totalMaterialsCount = 0;
  let totalDurationSeconds = 0;
  let totalPaidLessonsPriceVnd = 0;

  for (const group of RAW_TOAN_DUC_GROUPS) {
    for (const rawCh of group.chapters) {
      chapters.push({
        id: rawCh.id,
        groupTitle: group.groupTitle,
        title: rawCh.title,
        order: chapterOrder++,
      });

      const seenOutlineTopicMatIds = new Map<string, Set<string>>();

      for (const rawLes of rawCh.lessons) {
        const lessonId = `toan_dvd_${group.key}_${rawLes.num}`;
        const hasVideo = Boolean(rawLes.videoId);
        const videoUrl = rawLes.videoId ? buildDriveViewUrl(rawLes.videoId) : "";
        const durationSeconds = hasVideo ? Math.max(0, Math.round(rawLes.durationSeconds || 0)) : 0;
        const durationMinutes = durationSeconds > 0 ? Math.max(1, Math.round(durationSeconds / 60)) : 0;

        const materials: CourseLessonMaterial[] = (rawLes.docs || []).map((d) => ({
          id: `mat_${d.id}`,
          label: d.label,
          type: "file",
          url: buildDriveViewUrl(d.id),
          fileName: buildSafePdfFilename(d.label),
        }));

        const topicDedupKey = `${rawCh.id}__${rawLes.topicTitle || rawLes.title}`;
        let seenMatSet = seenOutlineTopicMatIds.get(topicDedupKey);
        if (!seenMatSet) {
          seenMatSet = new Set<string>();
          seenOutlineTopicMatIds.set(topicDedupKey, seenMatSet);
        }

        const outlineMaterialItems: CourseOutlineMaterialItem[] = [];
        for (const m of materials) {
          if (seenMatSet.has(m.id)) continue;
          seenMatSet.add(m.id);
          outlineMaterialItems.push({
            id: m.id,
            label: m.label,
            type: m.type,
          });
        }

        totalMaterialsCount += materials.length;
        totalDurationSeconds += durationSeconds;

        // Per-video pricing: 49đ per video lesson; document-only lessons (no video) are free (0đ)
        const accessType = hasVideo ? "inherit_first_n" : "free";
        const isFreeEffective = !hasVideo;
        const priceVnd = hasVideo ? TOAN_DO_VAN_DUC_VIDEO_PRICE_VND : 0;

        if (hasVideo) {
          videoLessonCount++;
          paidLessonCount++;
          totalPaidLessonsPriceVnd += priceVnd;
        } else {
          docOnlyLessonCount++;
          freeLessonCount++;
        }

        const lesson: CourseLesson = {
          id: lessonId,
          courseId: TOAN_DO_VAN_DUC_COURSE_ID,
          chapterId: rawCh.id,
          topicTitle: rawLes.topicTitle,
          title: rawLes.title,
          description: hasVideo
            ? `${group.groupTitle} • ${rawCh.title}`
            : `Tài liệu PDF đính kèm (${materials.length} tệp) — ${group.groupTitle}`,
          order: globalOrder,
          durationMinutes,
          ...(durationSeconds > 0 ? { durationSeconds } : {}),
          videoType: "iframe",
          videoUrl,
          materials,
          accessType,
          priceVnd,
          includedInCourseUnlock: true,
          createdAt: seedTimestamp,
          updatedAt: seedTimestamp,
        };
        lessons.push(lesson);

        const outlineItem: CourseLessonOutlineItem = {
          id: lessonId,
          chapterId: rawCh.id,
          topicTitle: rawLes.topicTitle,
          title: rawLes.title,
          description: hasVideo ? "" : `Tài liệu PDF (${materials.length} tệp)`,
          order: globalOrder,
          durationMinutes,
          ...(durationSeconds > 0 ? { durationSeconds } : {}),
          videoType: "iframe",
          videoHostLabel: hasVideo ? "Kho lưu Drive" : "Tài liệu PDF",
          accessType,
          isFreeEffective,
          priceVnd,
          includedInCourseUnlock: true,
          hasMaterials: materials.length > 0,
          materialsCount: materials.length,
          ...(outlineMaterialItems.length > 0 ? { materialItems: outlineMaterialItems } : {}),
        };
        lessonOutline.push(outlineItem);

        globalOrder++;
      }
    }
  }

  const totalDurationMinutes =
    totalDurationSeconds > 0 ? Math.max(1, Math.round(totalDurationSeconds / 60)) : 0;

  const course: Course = {
    id: TOAN_DO_VAN_DUC_COURSE_ID,
    title: "TOÁN 12 2K9 — THẦY ĐỖ VĂN ĐỨC (TENS)",
    code: "TOAN-12-DO-VAN-DUC",
    description:
      "Trọn bộ hệ thống 11 khóa học Toán 12 & Luyện thi THPT Quốc gia Thầy Đỗ Văn Đức (TENS): Sách Hành trình chinh phục Toán 12 (BOOK 1, BOOK 2, BOOK 3, BOOK 4), Nền tảng Gốc Toán 12 (I), Toán 12 Nâng cao IMOE (M), Luyện đề Trọng tâm (O), Tổng ôn Trọng điểm (E), Nền tảng vận dụng thực tế (T2-X) cùng khóa Tặng kèm Toán 10 & Toán 11. Tổng 11 phần, 64 chương, 522 bài học (521 video bài giảng + 1,316 tài liệu PDF & handover viết tay). Học phí tính lẻ theo từng video chỉ 49đ/video (mục chỉ chứa tài liệu PDF miễn phí). Hai khóa BONUS 2K8 chưa khai giảng có thể được Admin bổ sung trực tiếp trong trình quản trị.",
    thumbnailUrl: "/images/subjects/math.jpg",
    subject: "TOÁN HỌC",
    gradeCategory: "Lớp 12",
    instructorName: "Thầy Đỗ Văn Đức (TENS)",
    status: "published",
    isFeatured: true,
    accessMode: "per_video",
    priceVnd: 0,
    defaultLessonPriceVnd: TOAN_DO_VAN_DUC_VIDEO_PRICE_VND,
    salesEnabled: true,
    unlockFullPolicy: "unlock_all_videos",
    freePreviewCount: 0,
    allowSingleLessonPurchase: true,
    unlockResourcesWithVideo: true,
    unlockMaterialsWithVideo: true,
    unlockExamsWithVideo: true,
    resourceUnlockScope: "any_video_in_topic",
    chapters,
    lessonOutline,
    lessonCount: lessons.length,
    freeLessonCount,
    paidLessonCount,
    minPaidLessonPriceVnd: TOAN_DO_VAN_DUC_VIDEO_PRICE_VND,
    totalPaidLessonsPriceVnd,
    totalFullCourseCostVnd: totalPaidLessonsPriceVnd,
    totalDurationMinutes,
    totalDurationSeconds,
    createdAt: seedTimestamp,
    updatedAt: seedTimestamp,
    createdBy: "builtin_seed",
    updatedBy: "builtin_seed",
  };

  cachedToanSeedPayload = {
    courseId: TOAN_DO_VAN_DUC_COURSE_ID,
    seedVersion: TOAN_DO_VAN_DUC_SEED_VERSION,
    course,
    lessons,
    stats: {
      groupCount: RAW_TOAN_DUC_GROUPS.length,
      chapterCount: chapters.length,
      lessonCount: lessons.length,
      videoLessonCount,
      docOnlyLessonCount,
      materialsCount: totalMaterialsCount,
      totalDurationSeconds,
      totalFullCourseCostVnd: totalPaidLessonsPriceVnd,
    },
  };

  return cachedToanSeedPayload;
}

/**
 * Returns ONLY the sanitized public Course document (ZERO videoUrl and ZERO material URLs).
 */
export function getSanitizedToanDoVanDucCourse(): Course {
  return getToanDoVanDucCourseSeed().course;
}
