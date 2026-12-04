import type {
  Course,
  CourseChapter,
  CourseLesson,
  CourseLessonMaterial,
  CourseLessonOutlineItem,
  CourseOutlineMaterialItem,
} from "../../src/types/course.js";
import type { BuiltinCourseSeedPayload } from "./lichSuHuongSenCourseSeed.js";

export const VAT_LY_VU_NGOC_ANH_COURSE_ID = "course_vat_ly_vu_ngoc_anh_2k9";
export const VAT_LY_VU_NGOC_ANH_SEED_VERSION = "2.1.7";
export const VAT_LY_VU_NGOC_ANH_VIDEO_PRICE_VND = 49;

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

const RAW_VAT_LY_VNA_GROUPS: RawSeedGroup[] = [
  {
    "key": "vna_1",
    "groupTitle": "LIVE I — Chuyên đề Cơ bản Vật lí 12",
    "sourceSlug": "vat-ly-ly-thay-vu-ngoc-anh-mapstudy-2k9--live-i-chuyen-de-co-ban",
    "chapters": [
      {
        "id": "ch_vl_vna_1_1",
        "title": "ÔN TẬP VẬT LÍ LỚP 10 VÀ LỚP 11",
        "lessons": [
          {
            "num": 1,
            "title": "1. Video lý thuyết Chuyển động thẳng đều",
            "topicTitle": "Lớp 10 - Bài toán chuyển động",
            "videoId": "1ZSxrfAcetHzJknfCEPv6JnTif8yvcqJH",
            "durationSeconds": 266,
            "docs": [
              {
                "label": "1001 – 1. Tài liệu - Bài 1001 Bài toán chuyển động",
                "id": "1N5m3eNI_AtsDp7Olb_nHsiO-YRMwlJOt"
              },
              {
                "label": "1001 – 2. Bản viết tay - Bài 1001 Bài toán chuyển động",
                "id": "14uEYJQuPCT97TL-fJmxBGEDqpGChQ5x7"
              }
            ]
          },
          {
            "num": 2,
            "title": "2. Video lý thuyết Chuyển động thẳng biến đổi đều",
            "topicTitle": "Lớp 10 - Bài toán chuyển động",
            "videoId": "1fOmCc2_JoVPEruu6ltacYqauGoPlLudB",
            "durationSeconds": 705,
            "docs": [
              {
                "label": "1001 – 1. Tài liệu - Bài 1001 Bài toán chuyển động",
                "id": "1N5m3eNI_AtsDp7Olb_nHsiO-YRMwlJOt"
              },
              {
                "label": "1001 – 2. Bản viết tay - Bài 1001 Bài toán chuyển động",
                "id": "14uEYJQuPCT97TL-fJmxBGEDqpGChQ5x7"
              }
            ]
          },
          {
            "num": 3,
            "title": "3. Video bài tập minh họa (câu 1-3)",
            "topicTitle": "Lớp 10 - Bài toán chuyển động",
            "videoId": "1-gUbYfNw2BU8wkgG7f1m1gFNVb_mdtya",
            "durationSeconds": 981,
            "docs": [
              {
                "label": "1001 – 1. Tài liệu - Bài 1001 Bài toán chuyển động",
                "id": "1N5m3eNI_AtsDp7Olb_nHsiO-YRMwlJOt"
              },
              {
                "label": "1001 – 2. Bản viết tay - Bài 1001 Bài toán chuyển động",
                "id": "14uEYJQuPCT97TL-fJmxBGEDqpGChQ5x7"
              }
            ]
          },
          {
            "num": 4,
            "title": "4. Video lý thuyết Rơi tự do",
            "topicTitle": "Lớp 10 - Bài toán chuyển động",
            "videoId": "1YAhxjt_sjY5cLQ_G765x65HEKKBU4wgR",
            "durationSeconds": 281,
            "docs": [
              {
                "label": "1001 – 1. Tài liệu - Bài 1001 Bài toán chuyển động",
                "id": "1N5m3eNI_AtsDp7Olb_nHsiO-YRMwlJOt"
              },
              {
                "label": "1001 – 2. Bản viết tay - Bài 1001 Bài toán chuyển động",
                "id": "14uEYJQuPCT97TL-fJmxBGEDqpGChQ5x7"
              }
            ]
          },
          {
            "num": 5,
            "title": "5. Video bài tập minh họa (câu 4)",
            "topicTitle": "Lớp 10 - Bài toán chuyển động",
            "videoId": "1T4l4Mrb24bYIO18q4VZl0qt5EZ_YD-uL",
            "durationSeconds": 348,
            "docs": [
              {
                "label": "1001 – 1. Tài liệu - Bài 1001 Bài toán chuyển động",
                "id": "1N5m3eNI_AtsDp7Olb_nHsiO-YRMwlJOt"
              },
              {
                "label": "1001 – 2. Bản viết tay - Bài 1001 Bài toán chuyển động",
                "id": "14uEYJQuPCT97TL-fJmxBGEDqpGChQ5x7"
              }
            ]
          },
          {
            "num": 6,
            "title": "6. Video lý thuyết Chuyển động ném ngang",
            "topicTitle": "Lớp 10 - Bài toán chuyển động",
            "videoId": "1U6MVbtcvpm2f0MGbjw66zoWHn8TpIYsE",
            "durationSeconds": 558,
            "docs": [
              {
                "label": "1001 – 1. Tài liệu - Bài 1001 Bài toán chuyển động",
                "id": "1N5m3eNI_AtsDp7Olb_nHsiO-YRMwlJOt"
              },
              {
                "label": "1001 – 2. Bản viết tay - Bài 1001 Bài toán chuyển động",
                "id": "14uEYJQuPCT97TL-fJmxBGEDqpGChQ5x7"
              }
            ]
          },
          {
            "num": 7,
            "title": "7. Video bài tập minh họa (câu 5)",
            "topicTitle": "Lớp 10 - Bài toán chuyển động",
            "videoId": "1SXA8gEFpswJYFREOruRpsZSNvCNCAuA4",
            "durationSeconds": 442,
            "docs": [
              {
                "label": "1001 – 1. Tài liệu - Bài 1001 Bài toán chuyển động",
                "id": "1N5m3eNI_AtsDp7Olb_nHsiO-YRMwlJOt"
              },
              {
                "label": "1001 – 2. Bản viết tay - Bài 1001 Bài toán chuyển động",
                "id": "14uEYJQuPCT97TL-fJmxBGEDqpGChQ5x7"
              }
            ]
          },
          {
            "num": 8,
            "title": "8. Video chữa chi tiết Bài tập tự luyện",
            "topicTitle": "Lớp 10 - Bài toán chuyển động",
            "videoId": "1G9qgPp8W6ZpDq3kDgVIP28B2PGGYyCWQ",
            "durationSeconds": 831,
            "docs": [
              {
                "label": "1001 – 1. Tài liệu - Bài 1001 Bài toán chuyển động",
                "id": "1N5m3eNI_AtsDp7Olb_nHsiO-YRMwlJOt"
              },
              {
                "label": "1001 – 2. Bản viết tay - Bài 1001 Bài toán chuyển động",
                "id": "14uEYJQuPCT97TL-fJmxBGEDqpGChQ5x7"
              }
            ]
          },
          {
            "num": 9,
            "title": "1. Video lý thuyết Định luật 1 Newton",
            "topicTitle": "Lớp 10 - Ba định luật Newton",
            "videoId": "12WjdTS4UxHDPU3q5dSMXmvtRV5Ur1oYi",
            "durationSeconds": 1246,
            "docs": [
              {
                "label": "1002 – 1. Tài liệu - Bài 1002 Bài tập tự luyện",
                "id": "1us4Zf2_QtTWQIG0pmnwkI18I81nbJZ-C"
              },
              {
                "label": "1002 – 2. Tài liệu - Bài 1002 Bài tập về nhà",
                "id": "1jwFVUxeF0vQT__anyb9fKmL9spdHlMkq"
              }
            ]
          },
          {
            "num": 10,
            "title": "2. Video lý thuyết Định luật 2 Newton",
            "topicTitle": "Lớp 10 - Ba định luật Newton",
            "videoId": "1wqYzilkSRLntXHyvF6CWBb_R8vZSNRgH",
            "durationSeconds": 229,
            "docs": [
              {
                "label": "1002 – 1. Tài liệu - Bài 1002 Bài tập tự luyện",
                "id": "1us4Zf2_QtTWQIG0pmnwkI18I81nbJZ-C"
              },
              {
                "label": "1002 – 2. Tài liệu - Bài 1002 Bài tập về nhà",
                "id": "1jwFVUxeF0vQT__anyb9fKmL9spdHlMkq"
              }
            ]
          },
          {
            "num": 11,
            "title": "3. Video lý thuyết Định luật 3 Newton",
            "topicTitle": "Lớp 10 - Ba định luật Newton",
            "videoId": "1Us1P9_KG7qCf6IhY3YIlDHkI4Wh0x7BP",
            "durationSeconds": 877,
            "docs": [
              {
                "label": "1002 – 1. Tài liệu - Bài 1002 Bài tập tự luyện",
                "id": "1us4Zf2_QtTWQIG0pmnwkI18I81nbJZ-C"
              },
              {
                "label": "1002 – 2. Tài liệu - Bài 1002 Bài tập về nhà",
                "id": "1jwFVUxeF0vQT__anyb9fKmL9spdHlMkq"
              }
            ]
          },
          {
            "num": 12,
            "title": "4. Video chữa chi tiết Bài tập tự luyện",
            "topicTitle": "Lớp 10 - Ba định luật Newton",
            "videoId": "1AbK7cjhvwmL0Px8_Juht7Paoy0BpJzxO",
            "durationSeconds": 1195,
            "docs": [
              {
                "label": "1002 – 1. Tài liệu - Bài 1002 Bài tập tự luyện",
                "id": "1us4Zf2_QtTWQIG0pmnwkI18I81nbJZ-C"
              },
              {
                "label": "1002 – 2. Tài liệu - Bài 1002 Bài tập về nhà",
                "id": "1jwFVUxeF0vQT__anyb9fKmL9spdHlMkq"
              }
            ]
          },
          {
            "num": 13,
            "title": "5. Video chữa chi tiết Bài tập về nhà",
            "topicTitle": "Lớp 10 - Ba định luật Newton",
            "videoId": "13lHQs3X2iAEUpTkne2WFUMUL1Gw911AD",
            "durationSeconds": 2262,
            "docs": [
              {
                "label": "1002 – 1. Tài liệu - Bài 1002 Bài tập tự luyện",
                "id": "1us4Zf2_QtTWQIG0pmnwkI18I81nbJZ-C"
              },
              {
                "label": "1002 – 2. Tài liệu - Bài 1002 Bài tập về nhà",
                "id": "1jwFVUxeF0vQT__anyb9fKmL9spdHlMkq"
              }
            ]
          },
          {
            "num": 14,
            "title": "1. Video lý thuyết Lực",
            "topicTitle": "Lớp 10 - Phân tích lực, Tổng hợp lực, Điều kiện cân bằng vật rắn",
            "videoId": "1PR3kunBjCzlkyOLNawRy9CZJau98837y",
            "durationSeconds": 839,
            "docs": []
          },
          {
            "num": 15,
            "title": "2. Video lý thuyết Phân tích lực",
            "topicTitle": "Lớp 10 - Phân tích lực, Tổng hợp lực, Điều kiện cân bằng vật rắn",
            "videoId": "1YgBJMeU81iBOqNwG0iXdBp20CBaSWJxu",
            "durationSeconds": 1148,
            "docs": []
          },
          {
            "num": 16,
            "title": "3. Video lý thuyết Tổng hợp lực - Điều kiện cân bằng",
            "topicTitle": "Lớp 10 - Phân tích lực, Tổng hợp lực, Điều kiện cân bằng vật rắn",
            "videoId": "1sPYbL23zwZeofF5HNN1fu69vFdYbquTV",
            "durationSeconds": 973,
            "docs": []
          },
          {
            "num": 17,
            "title": "4. Video chữa chi tiết Bài tập minh họa (câu 1-3)",
            "topicTitle": "Lớp 10 - Phân tích lực, Tổng hợp lực, Điều kiện cân bằng vật rắn",
            "videoId": "1PpWfHENKyRncMVc6Y0eGpL4JWJRM4Vwo",
            "durationSeconds": 1278,
            "docs": []
          },
          {
            "num": 18,
            "title": "5. Video chữa chi tiết Bài tập minh họa (câu 4-5)",
            "topicTitle": "Lớp 10 - Phân tích lực, Tổng hợp lực, Điều kiện cân bằng vật rắn",
            "videoId": "1uCRHQ5F4tmhwzpwns6tcpt5vvkfSGL1K",
            "durationSeconds": 2038,
            "docs": []
          },
          {
            "num": 19,
            "title": "6. Video chữa chi tiết Bài tập tự luyện (câu 1-4)",
            "topicTitle": "Lớp 10 - Phân tích lực, Tổng hợp lực, Điều kiện cân bằng vật rắn",
            "videoId": "1Sc1VoEibICJSR5RypB2DyFmhl5z3x2Nh",
            "durationSeconds": 2017,
            "docs": []
          },
          {
            "num": 20,
            "title": "1. Video lý thuyết Chuyển động tròn đều - Lực hướng tâm",
            "topicTitle": "Lớp 10 - Chuyển động tròn đều và Lực hướng tâm",
            "videoId": "1SpxTeILbX4pAa6asrPp0K81AebqIYY_W",
            "durationSeconds": 1372,
            "docs": []
          },
          {
            "num": 21,
            "title": "2. Video chữa chi tiết Bài tập minh họa",
            "topicTitle": "Lớp 10 - Chuyển động tròn đều và Lực hướng tâm",
            "videoId": "1JG8MHfgx00u947Pu5WYqeGzcBPZ_6lSS",
            "durationSeconds": 1893,
            "docs": []
          },
          {
            "num": 22,
            "title": "1. Video lý thuyết Khái niệm moment lực",
            "topicTitle": "Lớp 10 - Moment lực và cân bằng vật rắn",
            "videoId": "1MbC9tixzAbAzA_CV-UJdZTxOjxQI2GOa",
            "durationSeconds": 2341,
            "docs": []
          },
          {
            "num": 23,
            "title": "2. Video lý thuyết Cân bằng của vật rắn",
            "topicTitle": "Lớp 10 - Moment lực và cân bằng vật rắn",
            "videoId": "1_eA5E-jEkib0L3UlwXM_NP7P4tbp2syp",
            "durationSeconds": 1778,
            "docs": []
          },
          {
            "num": 24,
            "title": "3. Video chữa chi tiết Ví dụ minh họa",
            "topicTitle": "Lớp 10 - Moment lực và cân bằng vật rắn",
            "videoId": "1ztMeob4J0k4SDc0Kc1bhyOmfbzIl3KJA",
            "durationSeconds": 1399,
            "docs": []
          },
          {
            "num": 25,
            "title": "Lớp 12 – Lực ma sát",
            "topicTitle": "ÔN TẬP VẬT LÍ LỚP 10 VÀ LỚP 11",
            "videoId": "1sbbDD5M5AAuOfe7TZv0edWKgE_l2Jb6s",
            "durationSeconds": 2625,
            "docs": []
          },
          {
            "num": 26,
            "title": "Chuyển động tròn đều",
            "topicTitle": "ÔN TẬP VẬT LÍ LỚP 10 VÀ LỚP 11",
            "videoId": "1XtICGML_8hcUUp4NXHGc4Dju5_qm8ict",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 27,
            "title": "Sóng",
            "topicTitle": "ÔN TẬP VẬT LÍ LỚP 10 VÀ LỚP 11",
            "videoId": "1DqTVuItwG4ubMYENNOPSqj2viED4PnY8",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 28,
            "title": "Củng cố nền tảng Vật Lí – Buổi 1",
            "topicTitle": "ÔN TẬP VẬT LÍ LỚP 10 VÀ LỚP 11",
            "videoId": "1L0PWCyrz84iRl6m0Skser7xzRUizoMzD",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 29,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 1. [Video lí thuyết] Sự rơi trong không khí",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "1F_UFE18kK8d5ouxt-DQeHogMjHOmK7YZ",
            "durationSeconds": 1923,
            "docs": []
          },
          {
            "num": 30,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 2. [Video lí thuyết] Sự rơi tự do",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "1mJVi-_mmlFYg17A8cPKBfh8zuS-BEAEm",
            "durationSeconds": 988,
            "docs": []
          },
          {
            "num": 31,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 3. [Video lí thuyết] Công thức bài toán rơi tự do",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "18QdMOrA0XM-iMvjr3TYTp036ZPSCrlcj",
            "durationSeconds": 1028,
            "docs": []
          },
          {
            "num": 32,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 4. [Video bài tập minh họa] Chuyển động rơi tự do",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "1aH3-F3w3LeU-PtL9gqHTwIh0uMWPFdLn",
            "durationSeconds": 901,
            "docs": []
          },
          {
            "num": 33,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 5. [Video lí thuyết] Nhắc lại kiến thức – Chuyển động ném ngang",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "18SJtY2mDWwcAh8orGPwhyzLsrF3i8DkD",
            "durationSeconds": 321,
            "docs": []
          },
          {
            "num": 34,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 6. [Video lí thuyết] Quan sát chuyển động ném ngang",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "1ud4Wie7rmNosBdYzajXNlx23VVo-0DdK",
            "durationSeconds": 856,
            "docs": []
          },
          {
            "num": 35,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 7. [Video lí thuyết] Chuyển động ném ngang",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "1WPos58qc3TjiwGnQZaYPAXlLc0dqj8u7",
            "durationSeconds": 3816,
            "docs": []
          },
          {
            "num": 36,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 8. [Video bài tập minh họa] Chuyển động ném ngang",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "1yj6rl0YBbZyMFvdz7Fv5Md-MTU7PNfv5",
            "durationSeconds": 3311,
            "docs": []
          },
          {
            "num": 37,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 9. [Video lí thuyết] Các vấn đề liên quan – Chuyển động ném xiên",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "1Voe1A_w0zXsQJErICqTUCKnjtIN4irxW",
            "durationSeconds": 3178,
            "docs": []
          },
          {
            "num": 38,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 10. [Video lí thuyết] Chuyển động ném xiên",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "1j-Pjt48wQLb37drjJXpRLe1GZ2h-C44Q",
            "durationSeconds": 2385,
            "docs": []
          },
          {
            "num": 39,
            "title": "[Tổng ôn chuyển động rơi và chuyển động ném] – 11. [Video bài tập minh họa] Chuyển động ném xiên",
            "topicTitle": "Tổng ôn chuyển động rơi và chuyển động ném",
            "videoId": "1yHkSMQP7JAXzqv-XWAE_DY-SLqmLwcOC",
            "durationSeconds": 1754,
            "docs": []
          },
          {
            "num": 40,
            "title": "Lớp 12 – Lực ma sát",
            "topicTitle": "ÔN TẬP VẬT LÍ LỚP 10 VÀ LỚP 11",
            "videoId": "1lmN9vbwJ5U3ebqJK7K3iM26hSwZS61tH",
            "durationSeconds": 2625,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_1_2",
        "title": "CHƯƠNG 1: VẬT LÝ NHIỆT",
        "lessons": [
          {
            "num": 41,
            "title": "Cấu trúc của chất – 1. Các thông tin cần biết",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "1Wi9TJu4a_nyVLTycntCi5FnF9Er6HHPA",
            "durationSeconds": 856,
            "docs": [
              {
                "label": "0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1JErPdyHbpgwg2e46SLzOH6hq6KBwxlcW"
              },
              {
                "label": "0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1Lng6829teKgKrJEWXmUMDjXso_gHukRW"
              }
            ]
          },
          {
            "num": 42,
            "title": "Cấu trúc của chất – 2. Video lý thuyết- Mô hình động học phân tử về cấu tạo chất",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "188r717xCoT_PtL0tzv07HqekUnAsFO57",
            "durationSeconds": 2192,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 43,
            "title": "Cấu trúc của chất – 3. Video lý thuyết- Chuyển động Brown",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "1N4O_2H9ugPLIaS5rGUw4nfUtvqvn7x9n",
            "durationSeconds": 989,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 44,
            "title": "Cấu trúc của chất – 4. Video lý thuyết- Cấu tạo của chất rắn, chất lỏng, chất khí",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "1e8HDqShx185hcl6v-3j0jDUALIPwDe44",
            "durationSeconds": 1121,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 45,
            "title": "Cấu trúc của chất – 5. Video chữa chi tiết- Bài tập tự luyện",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "1DqemNY-c2WMdhHBP9EzIOI7utYUc8WeX",
            "durationSeconds": 1449,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 46,
            "title": "Cấu trúc của chất – 6. Video chữa chi tiết- Bài thi online",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "1-KG58YwQqWsao46wesHis6aooB6wRk1C",
            "durationSeconds": 1884,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 47,
            "title": "Sự chuyển thể – 1. Video lý thuyết- Sự chuyển thể",
            "topicTitle": "Sự chuyển thể",
            "videoId": "1nbf_MuTU30C42yLBnotervJQ2J65tx0D",
            "durationSeconds": 3095,
            "docs": [
              {
                "label": "0102 - Sự chuyển thể – 1. Tài liệu – 0102 – Sự chuyển thể",
                "id": "1BVNVMHtQfwNpwlgTzCbVnH4r4iWUd4bJ"
              },
              {
                "label": "0102 - Sự chuyển thể – 1. Thi online – 0102 – Sự chuyển thể",
                "id": "1-fPwVcKiHgponLXsdPCoNia6kK4Z7_nh"
              }
            ]
          },
          {
            "num": 48,
            "title": "Sự chuyển thể – 2. Video lý thuyết- Sự nóng chảy của chất rắn",
            "topicTitle": "Sự chuyển thể",
            "videoId": "1h6ujYGMJEqHbpvqmN7xpwr2wMUz_QRiK",
            "durationSeconds": 757,
            "docs": [
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Tài liệu – 0102 – Sự chuyển thể",
                "id": "1h7KVcFj0Dizo7fbvRw9S__ghStXM-8xv"
              },
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Thi online – 0102 – Sự chuyển thể",
                "id": "1ie-QoPXIFlhFgw6KnlH8gtRC3PPHp9xI"
              }
            ]
          },
          {
            "num": 49,
            "title": "Sự chuyển thể – 3. Video lý thuyết- Sự hoá hơi",
            "topicTitle": "Sự chuyển thể",
            "videoId": "18lm_cdKgCtyJQKLXHGMS6Lrhp_26QTNw",
            "durationSeconds": 1226,
            "docs": [
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Tài liệu – 0102 – Sự chuyển thể",
                "id": "1h7KVcFj0Dizo7fbvRw9S__ghStXM-8xv"
              },
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Thi online – 0102 – Sự chuyển thể",
                "id": "1ie-QoPXIFlhFgw6KnlH8gtRC3PPHp9xI"
              }
            ]
          },
          {
            "num": 50,
            "title": "Sự chuyển thể – 4. Video chữa chi tiết- Bài tập tự luyện",
            "topicTitle": "Sự chuyển thể",
            "videoId": "1Js2Vg23UWQzoLkg6taUaSKH_eQToKGhl",
            "durationSeconds": 3208,
            "docs": [
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Tài liệu – 0102 – Sự chuyển thể",
                "id": "1h7KVcFj0Dizo7fbvRw9S__ghStXM-8xv"
              },
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Thi online – 0102 – Sự chuyển thể",
                "id": "1ie-QoPXIFlhFgw6KnlH8gtRC3PPHp9xI"
              }
            ]
          },
          {
            "num": 51,
            "title": "Sự chuyển thể – 5. Video chữa chi tiết- Bài thi online",
            "topicTitle": "Sự chuyển thể",
            "videoId": "1bDaKKB6xWA_keddPJWQ8BSPNejzCEDO6",
            "durationSeconds": 1634,
            "docs": [
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Tài liệu – 0102 – Sự chuyển thể",
                "id": "1h7KVcFj0Dizo7fbvRw9S__ghStXM-8xv"
              },
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Thi online – 0102 – Sự chuyển thể",
                "id": "1ie-QoPXIFlhFgw6KnlH8gtRC3PPHp9xI"
              }
            ]
          },
          {
            "num": 52,
            "title": "Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Video lý thuyết- Nhiệt độ",
            "topicTitle": "Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1A-WdDNSFtzUgY-_v8z1ezMoDxUpL7IZl",
            "durationSeconds": 2544,
            "docs": [
              {
                "label": "0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Tài liệu – 0103 – Nhiệt độ, thang nhiệt độ, nhiệt kế",
                "id": "1MycmIeC_V3uZbfzMUg8Tja3NWFI64P4u"
              },
              {
                "label": "0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Thi online – 0103 – Nhiệt độ, thang nhiệt độ, nhiệ...",
                "id": "1awijffsCCy-_QSb3JgapLLlHO9M35x7P"
              }
            ]
          },
          {
            "num": 53,
            "title": "Nhiệt độ, thang nhiệt độ, nhiệt kế – 2. Video lý thuyết- Thang nhiệt độ",
            "topicTitle": "Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1HiAsLTE3vBdw7BvtNIzgIm4X3hiDrWMJ",
            "durationSeconds": 1788,
            "docs": [
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Tài liệu – 0103 – Nhiệt độ, thang nhiệt độ, nhiệt kế",
                "id": "1g3o9U30hHR1v5QVAunPjRU-tgFcRGTF9"
              },
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Thi online – 0103 – Nhiệt độ, thang nhiệt độ, nhiệ...",
                "id": "1IjxH_A4jzuZ9LCuXnp99Ch-DXYfwoKjW"
              }
            ]
          },
          {
            "num": 54,
            "title": "Nhiệt độ, thang nhiệt độ, nhiệt kế – 3. Video lý thuyết- Nhiệt kế",
            "topicTitle": "Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1xc4IAUkfTxga5vFpAcAU5LHw3yOA83bC",
            "durationSeconds": 447,
            "docs": [
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Tài liệu – 0103 – Nhiệt độ, thang nhiệt độ, nhiệt kế",
                "id": "1g3o9U30hHR1v5QVAunPjRU-tgFcRGTF9"
              },
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Thi online – 0103 – Nhiệt độ, thang nhiệt độ, nhiệ...",
                "id": "1IjxH_A4jzuZ9LCuXnp99Ch-DXYfwoKjW"
              }
            ]
          },
          {
            "num": 55,
            "title": "Nhiệt độ, thang nhiệt độ, nhiệt kế – 4. Video chữa chi tiết- Bài tập về nhà",
            "topicTitle": "Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1QVCIr7fmJSlfXHXatS0yL9JQ6OW17Gm2",
            "durationSeconds": 2691,
            "docs": [
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Tài liệu – 0103 – Nhiệt độ, thang nhiệt độ, nhiệt kế",
                "id": "1g3o9U30hHR1v5QVAunPjRU-tgFcRGTF9"
              },
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Thi online – 0103 – Nhiệt độ, thang nhiệt độ, nhiệ...",
                "id": "1IjxH_A4jzuZ9LCuXnp99Ch-DXYfwoKjW"
              }
            ]
          },
          {
            "num": 56,
            "title": "Nhiệt độ, thang nhiệt độ, nhiệt kế – 5. Video chữa chi tiết- Bài thi online",
            "topicTitle": "Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1KJqQ-BHogb4DWljZvHTmnZUVX5-UlmN6",
            "durationSeconds": 3393,
            "docs": [
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Tài liệu – 0103 – Nhiệt độ, thang nhiệt độ, nhiệt kế",
                "id": "1g3o9U30hHR1v5QVAunPjRU-tgFcRGTF9"
              },
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Thi online – 0103 – Nhiệt độ, thang nhiệt độ, nhiệ...",
                "id": "1IjxH_A4jzuZ9LCuXnp99Ch-DXYfwoKjW"
              }
            ]
          },
          {
            "num": 57,
            "title": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Video lí thuyết- Kiến thức cần nhớ",
            "topicTitle": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1FiGYlNNlgVh2KuFDyv9cZuGuKs7lQVos",
            "durationSeconds": 1591,
            "docs": []
          },
          {
            "num": 58,
            "title": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế – 2. Video bài tập minh họa",
            "topicTitle": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1eR9Vfl7jsMd4ak9x9KSf96hCjPaYdF8i",
            "durationSeconds": 2450,
            "docs": []
          },
          {
            "num": 59,
            "title": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế – 3. Video chữa chi tiết- Bài tập tự luyện",
            "topicTitle": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "13U71WVw_tZ1TvXBB0M7nLtsIvCAptYeN",
            "durationSeconds": 1898,
            "docs": []
          },
          {
            "num": 60,
            "title": "Nội năng, định luật I nhiệt động lực học – 1. Video lý thuyết- Nội năng",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1p7wgTRtHK7LJxzrLvEQ1U0-0NzXR32PK",
            "durationSeconds": 1714,
            "docs": [
              {
                "label": "0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1pvqrAbyBjc0GoBhr9MhnWliUp00GPHst"
              },
              {
                "label": "0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1lI-M_27-VUABicRUKpWYH10_amvO-ejQ"
              }
            ]
          },
          {
            "num": 61,
            "title": "Nội năng, định luật I nhiệt động lực học – 2. Video lý thuyết- Các cách thay đổi Nội Năng",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1moOC7GXKhma3_GfkyBI3rM3XN74HJY-L",
            "durationSeconds": 1098,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 62,
            "title": "Nội năng, định luật I nhiệt động lực học – 3. Video lý thuyết- Định luật 1 của nhiệt động lực học",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1Po00nsCQeGmyZiWNl0YJhyB7sGk5RThV",
            "durationSeconds": 524,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 63,
            "title": "Nội năng, định luật I nhiệt động lực học – 4. Video bài tập minh họa",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1FRZ-Vm5k6FtHafOnmZa5jgDqdp_r7xZ_",
            "durationSeconds": 925,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 64,
            "title": "Nội năng, định luật I nhiệt động lực học – 5. Video chữa chi tiết- Bài tập về nhà",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1izUF3CLgrZ0f6TJqKIqzgFDL9xU8YaCF",
            "durationSeconds": 1333,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 65,
            "title": "Nội năng, định luật I nhiệt động lực học – 6. Video chữa chi tiết- Bài thi online",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1xRbrCnmnXIs3o_Ie81YwZ9iMzGUfjPHm",
            "durationSeconds": 1401,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 66,
            "title": "Luyện tập - Nội năng, định luật I nhiệt động lực học – 1. Video chữa chi tiết- Trắc nghiệm ABCD (câu 1-5)",
            "topicTitle": "Luyện tập - Nội năng, định luật I nhiệt động lực học",
            "videoId": "1RxBTjRsPgruNq5AE10hgvI8EzT4aP9IY",
            "durationSeconds": 2178,
            "docs": []
          },
          {
            "num": 67,
            "title": "Luyện tập - Nội năng, định luật I nhiệt động lực học – 2. Video chữa chi tiết- Trắc nghiệm trả lời ngắn (câu 6-7)",
            "topicTitle": "Luyện tập - Nội năng, định luật I nhiệt động lực học",
            "videoId": "1A0TMJcQlLnU3igezTQVtWuXqouIThHkR",
            "durationSeconds": 880,
            "docs": []
          },
          {
            "num": 68,
            "title": "Luyện tập - Nội năng, định luật I nhiệt động lực học – 3. Video chữa chi tiết- Trắc nghiệm đúng sai (câu 8-10)",
            "topicTitle": "Luyện tập - Nội năng, định luật I nhiệt động lực học",
            "videoId": "1oG-KtjIMthp6o30vMPOJX7PFfUyfJocN",
            "durationSeconds": 2718,
            "docs": []
          },
          {
            "num": 69,
            "title": "Nhiệt dung riêng – 1. Video lý thuyết- Công thức nhiệt lượng và nhiệt dung riêng",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1w5qfuS9e3qVFcQm5tz6YyYf3FgulRjgD",
            "durationSeconds": 1081,
            "docs": [
              {
                "label": "0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "1kvTdnPqmcsxwLFfP-6A4WJWUc18IDKeP"
              },
              {
                "label": "0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "181PhyZUf03uPKEVSNF_wPXIOdYtLDpfI"
              }
            ]
          },
          {
            "num": 70,
            "title": "Nhiệt dung riêng – 2. Video lý thuyết- Bảng nhiệt dung riêng của một số chất",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1SMCY7ApNYFkHpr7kjEIyo_w74SPCiTDf",
            "durationSeconds": 595,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 71,
            "title": "Nhiệt dung riêng – 3. Video bài tập cơ bản (Bài 1-2)",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1eFRubY8jH6cohmw7hlbio0ipXyyH2UlJ",
            "durationSeconds": 326,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 72,
            "title": "Nhiệt dung riêng – 4. Video lý thuyết- Bình nhiệt lượng kế - Bếp điện",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1DwXYHRh9yjgdoH54nX26QaBV0EY7iSm2",
            "durationSeconds": 1072,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 73,
            "title": "Nhiệt dung riêng – 5. Video bài tập cơ bản (Bài 3)",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1N-yXFq5biFkvr8j0b5CmK83ooZ8VRpMQ",
            "durationSeconds": 311,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 74,
            "title": "Nhiệt dung riêng – 6. Video lý thuyết- Đồ thị nhiệt độ thay đổi theo thời gian",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1PA_4pmnOKpqQ9gtdzA8sAX4iBbhd3Lm9",
            "durationSeconds": 962,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 75,
            "title": "Nhiệt dung riêng – 7. Video bài tập minh họa đồ thị nhiệt độ",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1Eqo60w8muPcW820Hey4NYQem6WRqD1Oi",
            "durationSeconds": 774,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 76,
            "title": "Nhiệt dung riêng – 8. Video chữa bài tập",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1GciEgYMmsue1HRGJ6DTBJPdrCaNRQfcI",
            "durationSeconds": 4205,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 77,
            "title": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1) – 1. Video lý thuyết- Bài toán trao đổi nhiệt",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1)",
            "videoId": "1X_x_mNjuF2UzH1czsNvBLdlTCzateS_y",
            "durationSeconds": 1207,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1I7GTu-6h7P80aqK38rKSbPqq6sq_9Zdj"
              }
            ]
          },
          {
            "num": 78,
            "title": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1) – 2. Video chữa chi tiết- Ví dụ minh họa (Thầy VNA chế)",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1)",
            "videoId": "1-peoaPPk1oELIfbWZ8C-Qlo9UfZChpOC",
            "durationSeconds": 1039,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1KXP_0oVBoFL-B4l0d1FHdHUk3p7rVl52"
              }
            ]
          },
          {
            "num": 79,
            "title": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1) – 3. Video chữa chi tiết- Ví dụ minh họa (Trong file bài tập)",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1)",
            "videoId": "1LNRnK45CzRa4uo6xQMvs6_nqcW_2hhJ0",
            "durationSeconds": 1946,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1KXP_0oVBoFL-B4l0d1FHdHUk3p7rVl52"
              }
            ]
          },
          {
            "num": 80,
            "title": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1) – 4. Video chữa chi tiết- Bài tập về nhà",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1)",
            "videoId": "1LSUn7zrxl09N9hN3I-9uy0KxL0SL-xEm",
            "durationSeconds": 3563,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1KXP_0oVBoFL-B4l0d1FHdHUk3p7rVl52"
              }
            ]
          },
          {
            "num": 81,
            "title": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Video] Video chữa chi tiết- Bài tập minh hoạ",
            "topicTitle": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "videoId": "1HnvaOvNQ8ayImlKvzaeOO4PcgA0xc7sR",
            "durationSeconds": 463,
            "docs": [
              {
                "label": "Đáp án / Lời giải – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Đáp án] 0106 - Nhiệt nóng chảy riêng và Nh...",
                "id": "1YYTT65vjbx11JuqP4HZ7cRrY4bYAkoM5"
              },
              {
                "label": "Nhiệt nóng chả... – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Tài liệu] Tài liệu - 0106 - Nhiệt nóng chả...",
                "id": "19-lvOu8iMGS97FyNe1CNa6KzWFsGJm56"
              }
            ]
          },
          {
            "num": 82,
            "title": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Video] Video chữa chi tiết- Bài tập nhiệt hoá hơi riêng",
            "topicTitle": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "videoId": "13kK13eNT5u9Ae_mMNta1dJ-t_txWllCw",
            "durationSeconds": 1954,
            "docs": [
              {
                "label": "Đáp án / Lời giải – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Đáp án] 0106 - Nhiệt nóng chảy riêng và Nh...",
                "id": "1DTl_ZsIa4eXvqkHAnIUnsPOhPxuRyl0i"
              },
              {
                "label": "Nhiệt nóng chả... – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Tài liệu] Tài liệu - 0106 - Nhiệt nóng chả...",
                "id": "1xf_RBUHQgmZ_HDs2KMtxlMVsd1qUbtkd"
              }
            ]
          },
          {
            "num": 83,
            "title": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Video] Video chữa chi tiết- Bài tập nhiệt nóng chảy riêng",
            "topicTitle": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "videoId": "1FOtNaNHdIcywgy-4Yhjvf403Wb7MDGXX",
            "durationSeconds": 1929,
            "docs": [
              {
                "label": "Đáp án / Lời giải – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Đáp án] 0106 - Nhiệt nóng chảy riêng và Nh...",
                "id": "1DTl_ZsIa4eXvqkHAnIUnsPOhPxuRyl0i"
              },
              {
                "label": "Nhiệt nóng chả... – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Tài liệu] Tài liệu - 0106 - Nhiệt nóng chả...",
                "id": "1xf_RBUHQgmZ_HDs2KMtxlMVsd1qUbtkd"
              }
            ]
          },
          {
            "num": 84,
            "title": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Video] Video chữa chi tiết- Bài tập về nhà",
            "topicTitle": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "videoId": "1xvJQ_34fAal4LEW27Q3aM86UUe3KNH58",
            "durationSeconds": 3713,
            "docs": [
              {
                "label": "Đáp án / Lời giải – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Đáp án] 0106 - Nhiệt nóng chảy riêng và Nh...",
                "id": "1DTl_ZsIa4eXvqkHAnIUnsPOhPxuRyl0i"
              },
              {
                "label": "Nhiệt nóng chả... – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Tài liệu] Tài liệu - 0106 - Nhiệt nóng chả...",
                "id": "1xf_RBUHQgmZ_HDs2KMtxlMVsd1qUbtkd"
              }
            ]
          },
          {
            "num": 85,
            "title": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Video] Video lý thuyết- Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "topicTitle": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "videoId": "1tOXuV69ci5zTAKudDJQmeXVvgMMigMpU",
            "durationSeconds": 2063,
            "docs": [
              {
                "label": "Đáp án / Lời giải – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Đáp án] 0106 - Nhiệt nóng chảy riêng và Nh...",
                "id": "1DTl_ZsIa4eXvqkHAnIUnsPOhPxuRyl0i"
              },
              {
                "label": "Nhiệt nóng chả... – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Tài liệu] Tài liệu - 0106 - Nhiệt nóng chả...",
                "id": "1xf_RBUHQgmZ_HDs2KMtxlMVsd1qUbtkd"
              }
            ]
          },
          {
            "num": 86,
            "title": "Luyện tập – Bài toán biện luận chuyển pha – [Video bài giảng] 1. Video lý thuyết – Bài toán biện luận chuyển pha",
            "topicTitle": "Luyện tập – Bài toán biện luận chuyển pha",
            "videoId": "1C29HFG60inEdvMMWeThrXfA4dZI4jUPj",
            "durationSeconds": 2214,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1G5jxjNoM39sBlEpVl1QrN6adkI1Ko3Sx"
              }
            ]
          },
          {
            "num": 87,
            "title": "Luyện tập – Bài toán biện luận chuyển pha – [Video bài giảng] 2. Video bài tập minh họa (câu 1–5)",
            "topicTitle": "Luyện tập – Bài toán biện luận chuyển pha",
            "videoId": "1aoDFXIAou7VURRV0XfPi5Dc4H0xGu-9G",
            "durationSeconds": 2712,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1PGq27xSasfLKm7MQyqk3f_CajUyp6pCg"
              }
            ]
          },
          {
            "num": 88,
            "title": "Luyện tập – Bài toán biện luận chuyển pha – [Video bài giảng] 3. Video chữa bài tập",
            "topicTitle": "Luyện tập – Bài toán biện luận chuyển pha",
            "videoId": "16NpnN8Rsm-o7cBcSsaLeLhQnmnBulaer",
            "durationSeconds": 4655,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1PGq27xSasfLKm7MQyqk3f_CajUyp6pCg"
              }
            ]
          },
          {
            "num": 89,
            "title": "Luyện tập – Bài toán biện luận chuyển pha – [Video bài giảng] 4. Video chữa bài tập (8-12)",
            "topicTitle": "Luyện tập – Bài toán biện luận chuyển pha",
            "videoId": "1x-ANZbFTmRKfzqAsVhg4Mb1EVms8jh1R",
            "durationSeconds": 2531,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1PGq27xSasfLKm7MQyqk3f_CajUyp6pCg"
              }
            ]
          },
          {
            "num": 90,
            "title": "Luyện tập – Bài tập đồ thị sự chuyển thể",
            "topicTitle": "CHƯƠNG 1: VẬT LÝ NHIỆT",
            "videoId": "1BZs4RrmA1CYqjjzFd_IIJxFHJUFd8PfM",
            "durationSeconds": 4723,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1r1mB2_LuYBjmskfpa7DFgqwND01bfX6X"
              }
            ]
          },
          {
            "num": 91,
            "title": "Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – [Video bài giảng] 1. Chinh phục lí thuyết Vật Lí Nhiệt – Buổi 1",
            "topicTitle": "Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt",
            "videoId": "1WlNFqyGDyLSGBevyPamoVFd_7xQHZzew",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 1. Tài liệu – Chinh phục lí thuyết Vật Lí N...",
                "id": "1Z9HM56QI8WfXokZJFGwwmG4IveY5RrkN"
              },
              {
                "label": "Tài liệu 2 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 2. Bản viết tay – Chinh phục lí thuyết Vật ...",
                "id": "1noy1oxWRU5yvKaIavjHaCvzCql5NrZoe"
              },
              {
                "label": "Tài liệu 3 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 3. Tài liệu – Chinh phục lí thuyết Vật Lí N...",
                "id": "1qva6iIhTw0Jg3ZUWGjiHgL9qjKg873Cr"
              },
              {
                "label": "Tài liệu 4 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 4. Bản viết tay – Chinh phục lí thuyết Vật ...",
                "id": "1NY5ycb6BhmHSxVSKG4kG_Z9d88Fp5Cls"
              }
            ]
          },
          {
            "num": 92,
            "title": "Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – [Video bài giảng] 2. Chinh phục lí thuyết Vật Lí Nhiệt – Buổi 2",
            "topicTitle": "Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt",
            "videoId": "1xNhpb869NLyUgBTEkRX7bmArMzyBU2BL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 2. Bản viết tay – Chinh phục lí thuyết Vật ...",
                "id": "12cxo3-ZXO1aZKgYFlS-yO1ZCF2o7A--w"
              },
              {
                "label": "Tài liệu 2 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 4. Bản viết tay – Chinh phục lí thuyết Vật ...",
                "id": "1KgPnCRYXSdmDCyOGvT5298uaLN4tZIZQ"
              },
              {
                "label": "Tài liệu 3 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 1. Tài liệu – Chinh phục lí thuyết Vật Lí N...",
                "id": "1OIn6G0eBP1-hFuHwlh7LCVt8k2UzTejv"
              },
              {
                "label": "Tài liệu 4 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 3. Tài liệu – Chinh phục lí thuyết Vật Lí N...",
                "id": "1R3hg2HW7JPRVXl-ZqhE0cbt3QsbQs2Df"
              }
            ]
          },
          {
            "num": 93,
            "title": "Các bài toán Nhiệt nâng cao - Phần 1",
            "topicTitle": "CHƯƠNG 1: VẬT LÝ NHIỆT",
            "videoId": "12cI4Mh_3U3WVnEtFIDj1-boY1z0WaOyS",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Buổi 1 – Bản viết tay - Nâng cao Vật Lí Nhiệt - Buổi 1",
                "id": "1zYDhLCkTKl1Ph839dclj8XGHbjZxZWBn"
              },
              {
                "label": "Phần 1 – Các bài toán nhiệt nâng cao - Phần 1",
                "id": "1npSPMQ2M76xijkkq6XVOWsLhLzxzGJVo"
              }
            ]
          },
          {
            "num": 94,
            "title": "[Luyện tập – Bài toán trao đổi nhiệt (tiết 2)] – 2. Luyện tập – Bài toán trao đổi nhiệt – Tiết 2 (câu 6–9)",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 2)",
            "videoId": "1wBpTD4CMBAT9vrGg2vuioRmEzKAAETZh",
            "durationSeconds": 3047,
            "docs": [
              {
                "label": "[Trao doi nhiet – [Trao doi nhiet - Tiet 2]_Tai lieu_1. Tài liệu - Luyện tập bài toán trao đổi nhiệt",
                "id": "1RZ3lPKmwNCAfaPBcx-5jW4mRgxUcxMy4"
              },
              {
                "label": "[Trao doi nhiet – [Trao doi nhiet - Tiet 2]_Tài liệu_2. Bản viết tay - Luyện tập bài toán trao đổi nhiệt",
                "id": "15bWPEm5hm10BPzPeWWm3pPEIzthg6H0V"
              }
            ]
          },
          {
            "num": 95,
            "title": "[Trao doi nhiet - Tiet 2]_Video_1. Luyện tập - Bài toán trao đổi nhiệt (câu 1-5)",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 2)",
            "videoId": "1PXSi6pIMT9P7CezAzHTgZX6DywHv1iJ-",
            "durationSeconds": 2878,
            "docs": [
              {
                "label": "[Trao doi nhiet",
                "id": "1Wbo6XtFRzJ60JkVatxGbs8F0Hq5NskSh"
              },
              {
                "label": "[Trao doi nhiet",
                "id": "1DvI9adIlJyXTCHLnH98tLFjL-I4p_tQs"
              }
            ]
          },
          {
            "num": 96,
            "title": "[Trao doi nhiet - Tiet 2]_Video_2. Luyện tập - Bài toán trao đổi nhiệt (câu 10)",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 2)",
            "videoId": "1y4OdTSkpyV24SBWtULYdVg9AV5oZAD0K",
            "durationSeconds": 1816,
            "docs": [
              {
                "label": "[Trao doi nhiet",
                "id": "1Wbo6XtFRzJ60JkVatxGbs8F0Hq5NskSh"
              },
              {
                "label": "[Trao doi nhiet",
                "id": "1DvI9adIlJyXTCHLnH98tLFjL-I4p_tQs"
              }
            ]
          },
          {
            "num": 97,
            "title": "Luyện tập - Câu hỏi đúng sai",
            "topicTitle": "CHƯƠNG 1: VẬT LÝ NHIỆT",
            "videoId": "1Aae_rKMU3yEKeaz8r-MLTi5Y3beo-jS2",
            "durationSeconds": 4676,
            "docs": [
              {
                "label": "Tài liệu 1 – [Cau hoi dung sai]_Tai lieu_1. Tài liệu - Câu hỏi đúng sai vật lí nhiệt",
                "id": "10w2LVzKsrw1rufoefXDc4TlezaMlpSQb"
              },
              {
                "label": "Bài tập (BTVN) – [Cau hoi dung sai]_Tài liệu_2. BTVN và bản viết tay",
                "id": "1qLLjrTgqq15A_Y0pHx8amwOwhN1EsJbU"
              }
            ]
          },
          {
            "num": 98,
            "title": "z. Độc quyền học sinh lớp VIP",
            "topicTitle": "CHƯƠNG 1: VẬT LÝ NHIỆT",
            "videoId": null,
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 99,
            "title": "Cấu trúc của chất – 1. Các thông tin cần biết",
            "topicTitle": "Cấu trúc của chất",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 100,
            "title": "Cấu trúc của chất – 2. Video lý thuyết- Mô hình động học phân tử về cấu tạo chất",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "14ZJAEcg64lR_gxkCNvpzFV-tO_zp4EVA",
            "durationSeconds": 856,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 101,
            "title": "Cấu trúc của chất – 3. Video lý thuyết- Chuyển động Brown",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "1918Soybd5OpywUDAdbZbXTjcBeBBfZpk",
            "durationSeconds": 989,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 102,
            "title": "Cấu trúc của chất – 4. Video lý thuyết- Cấu tạo của chất rắn, chất lỏng, chất khí",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "1x5G4w3e_KANHIS5c_bNTWlV8C-J50jOS",
            "durationSeconds": 1121,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 103,
            "title": "Cấu trúc của chất – 5. Video chữa chi tiết- Bài tập tự luyện",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "1y-adXZP3QOn9ZpX1AobSTBwmOmhuSLXS",
            "durationSeconds": 1449,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 104,
            "title": "Cấu trúc của chất – 6. Video chữa chi tiết- Bài thi online",
            "topicTitle": "Cấu trúc của chất",
            "videoId": "1y-adXZP3QOn9ZpX1AobSTBwmOmhuSLXS",
            "durationSeconds": 1449,
            "docs": [
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. File tài liệu – 0101 – Cấu trúc của chất",
                "id": "1oi4EKD8IQ5VUd_TdtcncbvWbOTExj19_"
              },
              {
                "label": "0101 – 0101 - Cấu trúc của chất – 1. Thi online – 0101 – Cấu trúc của chất",
                "id": "1AZVAFR_SHGnglRP9C0h3244cSwKZ1tiG"
              }
            ]
          },
          {
            "num": 105,
            "title": "Sự chuyển thể – 1. Video lý thuyết- Sự chuyển thể",
            "topicTitle": "Sự chuyển thể",
            "videoId": "1XQK03nC19OKbGwSMdcppW4SNIcEb_XVw",
            "durationSeconds": 1884,
            "docs": [
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Tài liệu – 0102 – Sự chuyển thể",
                "id": "1h7KVcFj0Dizo7fbvRw9S__ghStXM-8xv"
              },
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Thi online – 0102 – Sự chuyển thể",
                "id": "1ie-QoPXIFlhFgw6KnlH8gtRC3PPHp9xI"
              }
            ]
          },
          {
            "num": 106,
            "title": "Sự chuyển thể – 2. Video lý thuyết- Sự nóng chảy của chất rắn",
            "topicTitle": "Sự chuyển thể",
            "videoId": "1TXY-GzqyUStFK8PGM5g0PuNEFCMn5OYr",
            "durationSeconds": 757,
            "docs": [
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Tài liệu – 0102 – Sự chuyển thể",
                "id": "1h7KVcFj0Dizo7fbvRw9S__ghStXM-8xv"
              },
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Thi online – 0102 – Sự chuyển thể",
                "id": "1ie-QoPXIFlhFgw6KnlH8gtRC3PPHp9xI"
              }
            ]
          },
          {
            "num": 107,
            "title": "Sự chuyển thể – 3. Video lý thuyết- Sự hoá hơi",
            "topicTitle": "Sự chuyển thể",
            "videoId": "1TwsUzgP6Nm6MzNn8YVXFKH_9DV7keiXI",
            "durationSeconds": 1226,
            "docs": [
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Tài liệu – 0102 – Sự chuyển thể",
                "id": "1h7KVcFj0Dizo7fbvRw9S__ghStXM-8xv"
              },
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Thi online – 0102 – Sự chuyển thể",
                "id": "1ie-QoPXIFlhFgw6KnlH8gtRC3PPHp9xI"
              }
            ]
          },
          {
            "num": 108,
            "title": "Sự chuyển thể – 4. Video chữa chi tiết- Bài tập tự luyện",
            "topicTitle": "Sự chuyển thể",
            "videoId": "1BL265tZ8kw9UmgY8pUy4lRwmvmiRy8-b",
            "durationSeconds": 3208,
            "docs": [
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Tài liệu – 0102 – Sự chuyển thể",
                "id": "1h7KVcFj0Dizo7fbvRw9S__ghStXM-8xv"
              },
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Thi online – 0102 – Sự chuyển thể",
                "id": "1ie-QoPXIFlhFgw6KnlH8gtRC3PPHp9xI"
              }
            ]
          },
          {
            "num": 109,
            "title": "Sự chuyển thể – 5. Video chữa chi tiết- Bài thi online",
            "topicTitle": "Sự chuyển thể",
            "videoId": "1j5WUrJPG0A0F67TNmoDliTa_G8J20Heu",
            "durationSeconds": 1634,
            "docs": [
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Tài liệu – 0102 – Sự chuyển thể",
                "id": "1h7KVcFj0Dizo7fbvRw9S__ghStXM-8xv"
              },
              {
                "label": "0102 – 0102 - Sự chuyển thể – 1. Thi online – 0102 – Sự chuyển thể",
                "id": "1ie-QoPXIFlhFgw6KnlH8gtRC3PPHp9xI"
              }
            ]
          },
          {
            "num": 110,
            "title": "Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Video lý thuyết- Nhiệt độ",
            "topicTitle": "Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1_gmMSQyhFvS9UH_60zS8y6OAk2gdCt7X",
            "durationSeconds": 2544,
            "docs": [
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Tài liệu – 0103 – Nhiệt độ, thang nhiệt độ, nhiệt kế",
                "id": "1g3o9U30hHR1v5QVAunPjRU-tgFcRGTF9"
              },
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Thi online – 0103 – Nhiệt độ, thang nhiệt độ, nhiệ...",
                "id": "1IjxH_A4jzuZ9LCuXnp99Ch-DXYfwoKjW"
              }
            ]
          },
          {
            "num": 111,
            "title": "Nhiệt độ, thang nhiệt độ, nhiệt kế – 2. Video lý thuyết- Thang nhiệt độ",
            "topicTitle": "Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "111WIajY3ZMgGqEnYJgnw13Sx8d1P45CE",
            "durationSeconds": 1788,
            "docs": [
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Tài liệu – 0103 – Nhiệt độ, thang nhiệt độ, nhiệt kế",
                "id": "1g3o9U30hHR1v5QVAunPjRU-tgFcRGTF9"
              },
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Thi online – 0103 – Nhiệt độ, thang nhiệt độ, nhiệ...",
                "id": "1IjxH_A4jzuZ9LCuXnp99Ch-DXYfwoKjW"
              }
            ]
          },
          {
            "num": 112,
            "title": "Nhiệt độ, thang nhiệt độ, nhiệt kế – 3. Video lý thuyết- Nhiệt kế",
            "topicTitle": "Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1SYq-Xik183FTRvIbIs4P5nxMHwKRjFq0",
            "durationSeconds": 447,
            "docs": [
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Tài liệu – 0103 – Nhiệt độ, thang nhiệt độ, nhiệt kế",
                "id": "1g3o9U30hHR1v5QVAunPjRU-tgFcRGTF9"
              },
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Thi online – 0103 – Nhiệt độ, thang nhiệt độ, nhiệ...",
                "id": "1IjxH_A4jzuZ9LCuXnp99Ch-DXYfwoKjW"
              }
            ]
          },
          {
            "num": 113,
            "title": "Nhiệt độ, thang nhiệt độ, nhiệt kế – 4. Video chữa chi tiết- Bài tập về nhà",
            "topicTitle": "Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1MguR9NoocnYByvIn_nuRUNDcHneNTsW8",
            "durationSeconds": 2691,
            "docs": [
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Tài liệu – 0103 – Nhiệt độ, thang nhiệt độ, nhiệt kế",
                "id": "1g3o9U30hHR1v5QVAunPjRU-tgFcRGTF9"
              },
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Thi online – 0103 – Nhiệt độ, thang nhiệt độ, nhiệ...",
                "id": "1IjxH_A4jzuZ9LCuXnp99Ch-DXYfwoKjW"
              }
            ]
          },
          {
            "num": 114,
            "title": "Nhiệt độ, thang nhiệt độ, nhiệt kế – 5. Video chữa chi tiết- Bài thi online",
            "topicTitle": "Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1bqXisbsIt5DPRw0K1ge0HdB19a2uRQ1A",
            "durationSeconds": 3393,
            "docs": [
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Tài liệu – 0103 – Nhiệt độ, thang nhiệt độ, nhiệt kế",
                "id": "1g3o9U30hHR1v5QVAunPjRU-tgFcRGTF9"
              },
              {
                "label": "0103 – 0103 - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Thi online – 0103 – Nhiệt độ, thang nhiệt độ, nhiệ...",
                "id": "1IjxH_A4jzuZ9LCuXnp99Ch-DXYfwoKjW"
              }
            ]
          },
          {
            "num": 115,
            "title": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế – 1. Video lí thuyết- Kiến thức cần nhớ",
            "topicTitle": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1CfRbAQ8D5JPkhuoS_FuDAt7D7TPsvi5t",
            "durationSeconds": 1591,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jS0A5w3PSPhvreW9_-fajbKJ3V8-ohcr"
              }
            ]
          },
          {
            "num": 116,
            "title": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế – 2. Video bài tập minh họa",
            "topicTitle": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "19-3dVNMrsXQdFDFi66An5xicrv2Fzw-b",
            "durationSeconds": 2450,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jS0A5w3PSPhvreW9_-fajbKJ3V8-ohcr"
              }
            ]
          },
          {
            "num": 117,
            "title": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế – 3. Video chữa chi tiết- Bài tập tự luyện",
            "topicTitle": "Luyện tập - Nhiệt độ, thang nhiệt độ, nhiệt kế",
            "videoId": "1T43nZBChEiJf1VymgZBC-iA3WR4EiTeQ",
            "durationSeconds": 1898,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jS0A5w3PSPhvreW9_-fajbKJ3V8-ohcr"
              }
            ]
          },
          {
            "num": 118,
            "title": "Nội năng, định luật I nhiệt động lực học – 1. Video lý thuyết- Nội năng",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1N1hhaDMIVXKvxB1JV14PRo9LSZRW_uxk",
            "durationSeconds": 1714,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 119,
            "title": "Nội năng, định luật I nhiệt động lực học – 2. Video lý thuyết- Các cách thay đổi Nội Năng",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1bk4ILCxkmXwzh-hYFxy8GIASjATXN93b",
            "durationSeconds": 1098,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 120,
            "title": "Nội năng, định luật I nhiệt động lực học – 3. Video lý thuyết- Định luật 1 của nhiệt động lực học",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1gPqz3-UjcKYSCFiJTNm0u5Iy7x_0RC2x",
            "durationSeconds": 524,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 121,
            "title": "Nội năng, định luật I nhiệt động lực học – 4. Video bài tập minh họa",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1NAKpvN1Ync6em0db803j5smuyoolz66y",
            "durationSeconds": 925,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 122,
            "title": "Nội năng, định luật I nhiệt động lực học – 5. Video chữa chi tiết- Bài tập về nhà",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1fvRj630oNB_GpmmZICP3vBcegRB98rZ-",
            "durationSeconds": 1333,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 123,
            "title": "Nội năng, định luật I nhiệt động lực học – 6. Video chữa chi tiết- Bài thi online",
            "topicTitle": "Nội năng, định luật I nhiệt động lực học",
            "videoId": "1pP_bj1sbTi3gPCyZKOiPW9xxHy2Et1M1",
            "durationSeconds": 1401,
            "docs": [
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Tài liệu – 0104 – Nội năng. Định luật 1 nhiệ...",
                "id": "1iAMD4sT_Fo6JoQjBhkV9XNPj95rwPov4"
              },
              {
                "label": "0104 – 0104 - Nội năng, định luật I nhiệt động lực học – 1. Thi online – 0104 – Nội năng. Định luật 1 nh...",
                "id": "1zKXBLSRuc33RGt9TLT1GQyyLoeEqbECo"
              }
            ]
          },
          {
            "num": 124,
            "title": "Luyện tập - Nội năng, định luật I nhiệt động lực học – 1. Video chữa chi tiết- Trắc nghiệm ABCD (câu 1-5)",
            "topicTitle": "Luyện tập - Nội năng, định luật I nhiệt động lực học",
            "videoId": "1Yih3zycq6d2P3tqeA3Czuj6j-CmJ4K_T",
            "durationSeconds": 2178,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1tM8Gbn-vljgcG9OmxzHlbrmMx-PGQrQX"
              }
            ]
          },
          {
            "num": 125,
            "title": "Luyện tập - Nội năng, định luật I nhiệt động lực học – 2. Video chữa chi tiết- Trắc nghiệm trả lời ngắn (câu 6-7)",
            "topicTitle": "Luyện tập - Nội năng, định luật I nhiệt động lực học",
            "videoId": "1bhWrypCsKrlZ3NmWlLfGfsrhbZ_AVzc_",
            "durationSeconds": 880,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1tM8Gbn-vljgcG9OmxzHlbrmMx-PGQrQX"
              }
            ]
          },
          {
            "num": 126,
            "title": "Luyện tập - Nội năng, định luật I nhiệt động lực học – 3. Video chữa chi tiết- Trắc nghiệm đúng sai (câu 8-10)",
            "topicTitle": "Luyện tập - Nội năng, định luật I nhiệt động lực học",
            "videoId": "1qqKyFKe_7CWslZJxY1ZvEyi1_rsU5V6n",
            "durationSeconds": 2718,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1tM8Gbn-vljgcG9OmxzHlbrmMx-PGQrQX"
              }
            ]
          },
          {
            "num": 127,
            "title": "Nhiệt dung riêng – 1. Video lý thuyết- Công thức nhiệt lượng và nhiệt dung riêng",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1RPljFlJKxxTyhJ0bcBcbIOu79uMiyaM7",
            "durationSeconds": 1081,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 128,
            "title": "Nhiệt dung riêng – 2. Video lý thuyết- Bảng nhiệt dung riêng của một số chất",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1CQhGvXEv0c6tJNTRR9pZFyV8H86iLcP_",
            "durationSeconds": 595,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 129,
            "title": "Nhiệt dung riêng – 3. Video bài tập cơ bản (Bài 1-2)",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1Ipi0JlBfH2Nc43gr9o0qqmwe7wtQCdpT",
            "durationSeconds": 326,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 130,
            "title": "Nhiệt dung riêng – 4. Video lý thuyết- Bình nhiệt lượng kế - Bếp điện",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1K59kp1N6ND_QnIHsupSwubY_Gqaa3wsl",
            "durationSeconds": 1072,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 131,
            "title": "Nhiệt dung riêng – 5. Video bài tập cơ bản (Bài 3)",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "12VjYc8_VoczlbdRAnBNe6XaPpgCKlvUO",
            "durationSeconds": 311,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 132,
            "title": "Nhiệt dung riêng – 6. Video lý thuyết- Đồ thị nhiệt độ thay đổi theo thời gian",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1vVhc3isZ2d8h6fv-2wsk3RveVv24BlqX",
            "durationSeconds": 962,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 133,
            "title": "Nhiệt dung riêng – 7. Video bài tập minh họa đồ thị nhiệt độ",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1z8V0a35ctnEpc5Npv0RhPdWhaLXJAaEu",
            "durationSeconds": 774,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 134,
            "title": "Nhiệt dung riêng – 8. Video chữa bài tập",
            "topicTitle": "Nhiệt dung riêng",
            "videoId": "1AYCEvRDvyQDqkMP1zOFzbz5-jvzhFw1o",
            "durationSeconds": 4205,
            "docs": [
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Tài liệu – 0105 – Nhiệt dung riêng",
                "id": "14TedSueH3eIlfyMYlj_2AcbQ-EVkphTc"
              },
              {
                "label": "0105 – 0105 - Nhiệt dung riêng – 1. Thi online – 0105 – Nhiệt dung riêng",
                "id": "11zJwkOxZlr-eLAjF0C_aD8Zm5awr4P0B"
              }
            ]
          },
          {
            "num": 135,
            "title": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1) – 1. Video lý thuyết- Bài toán trao đổi nhiệt",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1)",
            "videoId": "1LqsNaAcn-zByq7z1pzF_m6y975--Mmsn",
            "durationSeconds": 1207,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1KXP_0oVBoFL-B4l0d1FHdHUk3p7rVl52"
              }
            ]
          },
          {
            "num": 136,
            "title": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1) – 2. Video chữa chi tiết- Ví dụ minh họa (Thầy VNA chế)",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1)",
            "videoId": "1LDlo5xF2uyxz7vZdOEC9J8PqPvWUNYoi",
            "durationSeconds": 1039,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1KXP_0oVBoFL-B4l0d1FHdHUk3p7rVl52"
              }
            ]
          },
          {
            "num": 137,
            "title": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1) – 3. Video chữa chi tiết- Ví dụ minh họa (Trong file bài tập)",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1)",
            "videoId": "1BAoEy-oy1JC8oELL4-Wbr6IH197DhqJC",
            "durationSeconds": 1946,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1KXP_0oVBoFL-B4l0d1FHdHUk3p7rVl52"
              }
            ]
          },
          {
            "num": 138,
            "title": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1) – 4. Video chữa chi tiết- Bài tập về nhà",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 1)",
            "videoId": "1TTYPwv33Pcd0vYb8CITYskukBaqpp_lo",
            "durationSeconds": 3563,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1KXP_0oVBoFL-B4l0d1FHdHUk3p7rVl52"
              }
            ]
          },
          {
            "num": 139,
            "title": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Video] Video chữa chi tiết- Bài tập minh hoạ",
            "topicTitle": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "videoId": "1CpOzMcnpLXJH09vH5xcq8nMSQwPSnXlR",
            "durationSeconds": 463,
            "docs": [
              {
                "label": "Đáp án / Lời giải – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Đáp án] 0106 - Nhiệt nóng chảy riêng và Nh...",
                "id": "1DTl_ZsIa4eXvqkHAnIUnsPOhPxuRyl0i"
              },
              {
                "label": "Nhiệt nóng chả... – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Tài liệu] Tài liệu - 0106 - Nhiệt nóng chả...",
                "id": "1xf_RBUHQgmZ_HDs2KMtxlMVsd1qUbtkd"
              }
            ]
          },
          {
            "num": 140,
            "title": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Video] Video chữa chi tiết- Bài tập nhiệt hoá hơi riêng",
            "topicTitle": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "videoId": "1JOb3xplei5XQN-27irufGd63bgih80Ox",
            "durationSeconds": 1954,
            "docs": [
              {
                "label": "Đáp án / Lời giải – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Đáp án] 0106 - Nhiệt nóng chảy riêng và Nh...",
                "id": "1DTl_ZsIa4eXvqkHAnIUnsPOhPxuRyl0i"
              },
              {
                "label": "Nhiệt nóng chả... – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Tài liệu] Tài liệu - 0106 - Nhiệt nóng chả...",
                "id": "1xf_RBUHQgmZ_HDs2KMtxlMVsd1qUbtkd"
              }
            ]
          },
          {
            "num": 141,
            "title": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Video] Video chữa chi tiết- Bài tập nhiệt nóng chảy riêng",
            "topicTitle": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "videoId": "11-aWpFcoq3NgN-TjjUa-yzPP5Wmy3ieU",
            "durationSeconds": 1929,
            "docs": [
              {
                "label": "Đáp án / Lời giải – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Đáp án] 0106 - Nhiệt nóng chảy riêng và Nh...",
                "id": "1DTl_ZsIa4eXvqkHAnIUnsPOhPxuRyl0i"
              },
              {
                "label": "Nhiệt nóng chả... – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Tài liệu] Tài liệu - 0106 - Nhiệt nóng chả...",
                "id": "1xf_RBUHQgmZ_HDs2KMtxlMVsd1qUbtkd"
              }
            ]
          },
          {
            "num": 142,
            "title": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Video] Video chữa chi tiết- Bài tập về nhà",
            "topicTitle": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "videoId": "17nwyMOyhjhXChpvCcka6vpCoLDLZLBhQ",
            "durationSeconds": 3713,
            "docs": [
              {
                "label": "Đáp án / Lời giải – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Đáp án] 0106 - Nhiệt nóng chảy riêng và Nh...",
                "id": "1DTl_ZsIa4eXvqkHAnIUnsPOhPxuRyl0i"
              },
              {
                "label": "Nhiệt nóng chả... – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Tài liệu] Tài liệu - 0106 - Nhiệt nóng chả...",
                "id": "1xf_RBUHQgmZ_HDs2KMtxlMVsd1qUbtkd"
              }
            ]
          },
          {
            "num": 143,
            "title": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Video] Video lý thuyết- Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "topicTitle": "Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng",
            "videoId": "12AeQnmDfmv3R6Hx7YVURjfa4Z0_3qjgu",
            "durationSeconds": 2063,
            "docs": [
              {
                "label": "Đáp án / Lời giải – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Đáp án] 0106 - Nhiệt nóng chảy riêng và Nh...",
                "id": "1DTl_ZsIa4eXvqkHAnIUnsPOhPxuRyl0i"
              },
              {
                "label": "Nhiệt nóng chả... – 0106 - Nhiệt nóng chảy riêng và Nhiệt hoá hơi riêng – [Tài liệu] Tài liệu - 0106 - Nhiệt nóng chả...",
                "id": "1xf_RBUHQgmZ_HDs2KMtxlMVsd1qUbtkd"
              }
            ]
          },
          {
            "num": 144,
            "title": "Luyện tập – Bài toán biện luận chuyển pha – [Video bài giảng] 1. Video lý thuyết – Bài toán biện luận chuyển pha",
            "topicTitle": "Luyện tập – Bài toán biện luận chuyển pha",
            "videoId": "1BAaeXN5MIpz5DJJtiZJpNaYp9tHTyzFM",
            "durationSeconds": 2214,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1PGq27xSasfLKm7MQyqk3f_CajUyp6pCg"
              }
            ]
          },
          {
            "num": 145,
            "title": "Luyện tập – Bài toán biện luận chuyển pha – [Video bài giảng] 2. Video bài tập minh họa (câu 1–5)",
            "topicTitle": "Luyện tập – Bài toán biện luận chuyển pha",
            "videoId": "1ME1aW5SlytJ4R06s9_thQtGTCg7RaV1e",
            "durationSeconds": 2712,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1PGq27xSasfLKm7MQyqk3f_CajUyp6pCg"
              }
            ]
          },
          {
            "num": 146,
            "title": "Luyện tập – Bài toán biện luận chuyển pha – [Video bài giảng] 3. Video chữa bài tập",
            "topicTitle": "Luyện tập – Bài toán biện luận chuyển pha",
            "videoId": "1TjnrdkOCcaSfp9mlTpjdcXbjUKgzIWqd",
            "durationSeconds": 4655,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1PGq27xSasfLKm7MQyqk3f_CajUyp6pCg"
              }
            ]
          },
          {
            "num": 147,
            "title": "Luyện tập – Bài toán biện luận chuyển pha – [Video bài giảng] 4. Video chữa bài tập (8-12)",
            "topicTitle": "Luyện tập – Bài toán biện luận chuyển pha",
            "videoId": "1WP_xmQwlzmULrF2H2EITXXTGjFLeq2QL",
            "durationSeconds": 2531,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1PGq27xSasfLKm7MQyqk3f_CajUyp6pCg"
              }
            ]
          },
          {
            "num": 148,
            "title": "Luyện tập – Bài tập đồ thị sự chuyển thể",
            "topicTitle": "CHƯƠNG 1: VẬT LÝ NHIỆT",
            "videoId": "171nW1QNYMj3j7zIhFGY3tWOU7PgyJ7m5",
            "durationSeconds": 4723,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "12W0JKH12ljrNFH-r5pT3fLUP8My_Onmz"
              }
            ]
          },
          {
            "num": 149,
            "title": "Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – [Video bài giảng] 1. Chinh phục lí thuyết Vật Lí Nhiệt – Buổi 1",
            "topicTitle": "Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt",
            "videoId": "1l0aXs4RXQX2o1E1bwa4fMiJ8k5dbQsn_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 2. Bản viết tay – Chinh phục lí thuyết Vật ...",
                "id": "12cxo3-ZXO1aZKgYFlS-yO1ZCF2o7A--w"
              },
              {
                "label": "Tài liệu 2 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 4. Bản viết tay – Chinh phục lí thuyết Vật ...",
                "id": "1KgPnCRYXSdmDCyOGvT5298uaLN4tZIZQ"
              },
              {
                "label": "Tài liệu 3 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 1. Tài liệu – Chinh phục lí thuyết Vật Lí N...",
                "id": "1OIn6G0eBP1-hFuHwlh7LCVt8k2UzTejv"
              },
              {
                "label": "Tài liệu 4 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 3. Tài liệu – Chinh phục lí thuyết Vật Lí N...",
                "id": "1R3hg2HW7JPRVXl-ZqhE0cbt3QsbQs2Df"
              }
            ]
          },
          {
            "num": 150,
            "title": "Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – [Video bài giảng] 2. Chinh phục lí thuyết Vật Lí Nhiệt – Buổi 2",
            "topicTitle": "Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt",
            "videoId": "1PFWT8p5LfVF5XZBs3CgPobC427-q2a5Z",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 2. Bản viết tay – Chinh phục lí thuyết Vật ...",
                "id": "12cxo3-ZXO1aZKgYFlS-yO1ZCF2o7A--w"
              },
              {
                "label": "Tài liệu 2 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 4. Bản viết tay – Chinh phục lí thuyết Vật ...",
                "id": "1KgPnCRYXSdmDCyOGvT5298uaLN4tZIZQ"
              },
              {
                "label": "Tài liệu 3 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 1. Tài liệu – Chinh phục lí thuyết Vật Lí N...",
                "id": "1OIn6G0eBP1-hFuHwlh7LCVt8k2UzTejv"
              },
              {
                "label": "Tài liệu 4 – Tổng ôn – 100 câu lý thuyết trọng điểm Vật Lí Nhiệt – 3. Tài liệu – Chinh phục lí thuyết Vật Lí N...",
                "id": "1R3hg2HW7JPRVXl-ZqhE0cbt3QsbQs2Df"
              }
            ]
          },
          {
            "num": 151,
            "title": "Các bài toán Nhiệt nâng cao - Phần 1",
            "topicTitle": "CHƯƠNG 1: VẬT LÝ NHIỆT",
            "videoId": "1IbSaWPJVZSb5oUGiPUPuKUDU-dBAQGf4",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Buổi 1 – Bản viết tay - Nâng cao Vật Lí Nhiệt - Buổi 1",
                "id": "1-7AXATbMhsC6C4E2G87nvlCMngu1S0CP"
              },
              {
                "label": "Phần 1 – Các bài toán nhiệt nâng cao - Phần 1",
                "id": "174eJWZ_2esDev2P1Ibn4PEIcQozMyiTa"
              }
            ]
          },
          {
            "num": 152,
            "title": "[Luyện tập – Bài toán trao đổi nhiệt (tiết 2)] – 2. Luyện tập – Bài toán trao đổi nhiệt – Tiết 2 (câu 6–9)",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 2)",
            "videoId": "1257WAjSmcHhbFgySNU4eIc-R5O6ffLBg",
            "durationSeconds": 3047,
            "docs": [
              {
                "label": "[Trao doi nhiet",
                "id": "1Wbo6XtFRzJ60JkVatxGbs8F0Hq5NskSh"
              },
              {
                "label": "[Trao doi nhiet",
                "id": "1DvI9adIlJyXTCHLnH98tLFjL-I4p_tQs"
              }
            ]
          },
          {
            "num": 153,
            "title": "[Trao doi nhiet - Tiet 2]_Video_1. Luyện tập - Bài toán trao đổi nhiệt (câu 1-5)",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 2)",
            "videoId": "1gFwLu2lXH-8O2zv7kPYyqR0MsX7ceqHs",
            "durationSeconds": 2878,
            "docs": []
          },
          {
            "num": 154,
            "title": "[Trao doi nhiet - Tiet 2]_Video_2. Luyện tập - Bài toán trao đổi nhiệt (câu 10)",
            "topicTitle": "Luyện tập - Bài toán trao đổi nhiệt (tiết 2)",
            "videoId": "1P7l2NCX7qYOsFdENTO1-o0mBhF7QaNYF",
            "durationSeconds": 4676,
            "docs": []
          },
          {
            "num": 155,
            "title": "Luyện tập - Câu hỏi đúng sai",
            "topicTitle": "CHƯƠNG 1: VẬT LÝ NHIỆT",
            "videoId": "10F5PS3ayWprSlm-2PGuXXVoehLJYMwrZ",
            "durationSeconds": 1816,
            "docs": [
              {
                "label": "Tài liệu 1 – [Cau hoi dung sai]_Tai lieu_1. Tài liệu - Câu hỏi đúng sai vật lí nhiệt",
                "id": "10w2LVzKsrw1rufoefXDc4TlezaMlpSQb"
              },
              {
                "label": "Bài tập (BTVN) – [Cau hoi dung sai]_Tài liệu_2. BTVN và bản viết tay",
                "id": "1qLLjrTgqq15A_Y0pHx8amwOwhN1EsJbU"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_vl_vna_1_3",
        "title": "CHƯƠNG 2- KHÍ LÍ TƯỞNG - ĐỢT 1",
        "lessons": [
          {
            "num": 156,
            "title": "[0201_ApSuat]_1. Video lý thuyết- Áp lực",
            "topicTitle": "Các loại áp suất",
            "videoId": "1be1ZOHXkzyJW_Xfq2PiW5en_vDEvUbZA",
            "durationSeconds": 1007,
            "docs": []
          },
          {
            "num": 157,
            "title": "[0201_ApSuat]_2. Video lý thuyết- Áp suất",
            "topicTitle": "Các loại áp suất",
            "videoId": "10mZwFaEN-N8KevoeaIaqu797_5jQRgQM",
            "durationSeconds": 403,
            "docs": []
          },
          {
            "num": 158,
            "title": "[0201_ApSuat]_3. Video lý thuyết- Áp suất chất lỏng",
            "topicTitle": "Các loại áp suất",
            "videoId": "1KJE7-BpBkI8cUJar6zUSmFcFdejAcTBZ",
            "durationSeconds": 1462,
            "docs": []
          },
          {
            "num": 159,
            "title": "[0201_ApSuat]_4. Video lý thuyết- Áp suất khí quyển",
            "topicTitle": "Các loại áp suất",
            "videoId": "1_qI4FiRLDO7SFoYyDUODe0QlfEnZRwi2",
            "durationSeconds": 2073,
            "docs": []
          },
          {
            "num": 160,
            "title": "[0201_ApSuat]_5. Video lý thuyết- Áp suất chất khí",
            "topicTitle": "Các loại áp suất",
            "videoId": "1ODneCrjvdneu504iiR2f4gda72PDec37",
            "durationSeconds": 2004,
            "docs": []
          },
          {
            "num": 161,
            "title": "[0202_DongHoc]_1. Video lý thuyết- Mô hình và tính chất chất khí",
            "topicTitle": "Mô hình động học phân tử chất khí",
            "videoId": "1fXBT2PtSR0lWzsaGN6TdM130pZhFvMTi",
            "durationSeconds": 1450,
            "docs": [
              {
                "label": "Mô hình động học phân tử chất khí",
                "id": "1XSZ4FkSf-EoxBVXfq15lZjkylfZCtTCV"
              }
            ]
          },
          {
            "num": 162,
            "title": "[0202_DongHoc]_2. Video lý thuyết- Mô hình khí lí tưởng",
            "topicTitle": "Mô hình động học phân tử chất khí",
            "videoId": "1jUnVVBE8lDuoe9imOyBc2gg39DfkyUN7",
            "durationSeconds": 1762,
            "docs": [
              {
                "label": "Mô hình động học phân tử chất khí",
                "id": "1XSZ4FkSf-EoxBVXfq15lZjkylfZCtTCV"
              }
            ]
          },
          {
            "num": 163,
            "title": "[0202_DongHoc]_3. Video lý thuyết- Các đại lượng đặc trưng của khối khí lí tưởng",
            "topicTitle": "Mô hình động học phân tử chất khí",
            "videoId": "1piRooPHFsyy2DwUbQvaqBnI39oWVLQYC",
            "durationSeconds": 887,
            "docs": [
              {
                "label": "Mô hình động học phân tử chất khí",
                "id": "1XSZ4FkSf-EoxBVXfq15lZjkylfZCtTCV"
              }
            ]
          },
          {
            "num": 164,
            "title": "[0202_DongHoc]_4. Video lý thuyết- Lượng chất",
            "topicTitle": "Mô hình động học phân tử chất khí",
            "videoId": "1Ax--Fos5xDdHS4Kjum_eK8DBEizAB3kJ",
            "durationSeconds": 1560,
            "docs": [
              {
                "label": "Mô hình động học phân tử chất khí",
                "id": "1XSZ4FkSf-EoxBVXfq15lZjkylfZCtTCV"
              }
            ]
          },
          {
            "num": 165,
            "title": "[0202_DongHoc]_5. Video chữa chi tiết- Bài tập tự luyện",
            "topicTitle": "Mô hình động học phân tử chất khí",
            "videoId": "1m97S211be4mDhuyoNboEZAbNaW-6mpxS",
            "durationSeconds": 2981,
            "docs": [
              {
                "label": "Mô hình động học phân tử chất khí",
                "id": "1XSZ4FkSf-EoxBVXfq15lZjkylfZCtTCV"
              }
            ]
          },
          {
            "num": 166,
            "title": "[0203] – 1. Video lý thuyết Định luật Boyle và quá trình đẳng nhiệt – Phần 1",
            "topicTitle": "Định luật Boyle và quá trình đẳng nhiệt",
            "videoId": "1U6W3CnGoddpuCWHuLc_2D5okrNJ30MSQ",
            "durationSeconds": 2043,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1rUrUoBX7SdP2VGx9WfLBAZ04wSvucGPT"
              },
              {
                "label": "Tài liệu 2",
                "id": "1NcVfqPc86Tr3VctSQyX0gRWOaxtEYGmu"
              }
            ]
          },
          {
            "num": 167,
            "title": "[0203] – 2. Video lý thuyết Định luật Boyle và quá trình đẳng nhiệt – Phần 2",
            "topicTitle": "Định luật Boyle và quá trình đẳng nhiệt",
            "videoId": "1eHBc2IVQg0C4mJzivGRhooxWN47SxfkX",
            "durationSeconds": 1351,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1rUrUoBX7SdP2VGx9WfLBAZ04wSvucGPT"
              },
              {
                "label": "Tài liệu 2",
                "id": "1NcVfqPc86Tr3VctSQyX0gRWOaxtEYGmu"
              }
            ]
          },
          {
            "num": 168,
            "title": "[0203] – 3. Video lý thuyết Định luật Boyle và quá trình đẳng nhiệt – Phần 3",
            "topicTitle": "Định luật Boyle và quá trình đẳng nhiệt",
            "videoId": "1_1y8gBxbYDUSaQ6_iprs8O0VBz934HNe",
            "durationSeconds": 572,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1rUrUoBX7SdP2VGx9WfLBAZ04wSvucGPT"
              },
              {
                "label": "Tài liệu 2",
                "id": "1NcVfqPc86Tr3VctSQyX0gRWOaxtEYGmu"
              }
            ]
          },
          {
            "num": 169,
            "title": "[0203] – 4. Video chữa Bài tập minh họa",
            "topicTitle": "Định luật Boyle và quá trình đẳng nhiệt",
            "videoId": "1diN6nebhHcPa08Ff7Nt7gU2_ccCZudKF",
            "durationSeconds": 820,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1rUrUoBX7SdP2VGx9WfLBAZ04wSvucGPT"
              },
              {
                "label": "Tài liệu 2",
                "id": "1NcVfqPc86Tr3VctSQyX0gRWOaxtEYGmu"
              }
            ]
          },
          {
            "num": 170,
            "title": "[0203] – 5. Video chữa bài thi online",
            "topicTitle": "Định luật Boyle và quá trình đẳng nhiệt",
            "videoId": "1FtBvi0gp2I-5Nj6fITbI5AAUCShAm9TI",
            "durationSeconds": 1332,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1rUrUoBX7SdP2VGx9WfLBAZ04wSvucGPT"
              },
              {
                "label": "Tài liệu 2",
                "id": "1NcVfqPc86Tr3VctSQyX0gRWOaxtEYGmu"
              }
            ]
          },
          {
            "num": 171,
            "title": "[0204] – 6, 7. Video chữa chi tiết – Bài thi online & Bài tập về nhà",
            "topicTitle": "Định luật Charles về quá trình đẳng áp",
            "videoId": "19OR4VEnIIsiFbDZOPpElOvM9K75m9TMt",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "12eyHM2Q403wepQZkvW94AzgI66zhSX9t"
              },
              {
                "label": "0204",
                "id": "1NB-9ro41YjqDe45ddn6tfbmOR3GY4n16"
              }
            ]
          },
          {
            "num": 172,
            "title": "Định luật Charles về quá trình đẳng áp",
            "topicTitle": "Định luật Charles về quá trình đẳng áp",
            "videoId": "1jGuOoY1Q529FyvtgtPX-QJyYZegGLrgv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "12eyHM2Q403wepQZkvW94AzgI66zhSX9t"
              },
              {
                "label": "0204",
                "id": "1NB-9ro41YjqDe45ddn6tfbmOR3GY4n16"
              }
            ]
          },
          {
            "num": 173,
            "title": "Quá trình đẳng tích của khí lí tưởng",
            "topicTitle": "CHƯƠNG 2- KHÍ LÍ TƯỞNG - ĐỢT 1",
            "videoId": "1776QntPSmVmWx2sdNS-0xyCO2SrwGSrN",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1dNE0JdlMaxtCuQmVy9uYljAD4tQZo1d2"
              },
              {
                "label": "0205",
                "id": "1PoVXdyKhI_Wa49MvjHJj5VSHUDG5e-VI"
              }
            ]
          },
          {
            "num": 174,
            "title": "[0206] – 6. Video chữa chi tiết – Bài thi online",
            "topicTitle": "Phương trình trạng thái của khí lí tưởng",
            "videoId": "1Tu2A7Z7pWi8qWiFUnH2vV0UmrcD9oqht",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "17pfrJz3K1P4m5kzpMrx2_NdG4-TcU6Gl"
              },
              {
                "label": "0206",
                "id": "1V1_X6lsoweO4aVoLsLyxxhu1c28y88ed"
              },
              {
                "label": "PT Trạng thái",
                "id": "1E9ea2dDbxDThWIjtimWI0E2N_7szGsmA"
              }
            ]
          },
          {
            "num": 175,
            "title": "Phương trình trạng thái của khí lí tưởng",
            "topicTitle": "Phương trình trạng thái của khí lí tưởng",
            "videoId": "19bn97sLEqg7P4-ccfvpfN5s-Sep4Wpnm",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "17pfrJz3K1P4m5kzpMrx2_NdG4-TcU6Gl"
              },
              {
                "label": "0206",
                "id": "1V1_X6lsoweO4aVoLsLyxxhu1c28y88ed"
              },
              {
                "label": "PT Trạng thái",
                "id": "1E9ea2dDbxDThWIjtimWI0E2N_7szGsmA"
              }
            ]
          },
          {
            "num": 176,
            "title": "[0207] – 1, 2, 3. Video lý thuyết – Đồ thị đẳng quá trình & Chuyển đổi đồ thị & Chữa chi tiết ví dụ minh họa",
            "topicTitle": "Các dạng đồ thị khí lí tưởng",
            "videoId": "1hJrN-SfCNiqdS08BQzMGqbWrCoiLb7vh",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1apNLwIq7rSuKzMfY7XDe2ryrd8tAtFij"
              },
              {
                "label": "Tài liệu 2",
                "id": "1G4byW-vrwoBAW31shtcgpdDxkRBwtdei"
              }
            ]
          },
          {
            "num": 177,
            "title": "[0207] – 4. Video chữa chi tiết – Bài tập tự luyện",
            "topicTitle": "Các dạng đồ thị khí lí tưởng",
            "videoId": "1LBGTcRu8Ca80ZKls4YB9UvOdv_O_AV_u",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1apNLwIq7rSuKzMfY7XDe2ryrd8tAtFij"
              },
              {
                "label": "Tài liệu 2",
                "id": "1G4byW-vrwoBAW31shtcgpdDxkRBwtdei"
              }
            ]
          },
          {
            "num": 178,
            "title": "[Luyện tập – Bài toán bóng thám không và khinh khí cầu] – 1. Video lý thuyết – bóng thám không và khinh khí cầu",
            "topicTitle": "Luyện tập – Bài toán bóng thám không và khinh khí cầu",
            "videoId": "1nUVUCY6Zwo3gVke3RbNpFKje9ysJyANh",
            "durationSeconds": 2373,
            "docs": [
              {
                "label": "Luyện tập – Bài toán bóng thám không và khinh khí cầu",
                "id": "1bacjrLTBoOa7D4wMpE8NPeiao3ckNWnp"
              }
            ]
          },
          {
            "num": 179,
            "title": "[Luyện tập – Bài toán bóng thám không và khinh khí cầu] – 2. Video chữa chi tiết – bài tập bóng thám không",
            "topicTitle": "Luyện tập – Bài toán bóng thám không và khinh khí cầu",
            "videoId": "1TJIh3yse8JB1H0GC5JejDeFvO0j0QlwF",
            "durationSeconds": 2630,
            "docs": [
              {
                "label": "Luyện tập – Bài toán bóng thám không và khinh khí cầu",
                "id": "1bacjrLTBoOa7D4wMpE8NPeiao3ckNWnp"
              }
            ]
          },
          {
            "num": 180,
            "title": "[Luyện tập – Bài toán bóng thám không và khinh khí cầu] – 3. Video chữa chi tiết – bài tập khinh khí cầu",
            "topicTitle": "Luyện tập – Bài toán bóng thám không và khinh khí cầu",
            "videoId": "1P3hZIPal5BJjS3XJJvWDlWDBOmKn2f_O",
            "durationSeconds": 1933,
            "docs": [
              {
                "label": "Luyện tập – Bài toán bóng thám không và khinh khí cầu",
                "id": "1bacjrLTBoOa7D4wMpE8NPeiao3ckNWnp"
              }
            ]
          },
          {
            "num": 181,
            "title": "[Luyện tập – Bài tập ống thuỷ ngân] – 1. Video lí thuyết – Luyện tập – Bài tập ống thuỷ ngân",
            "topicTitle": "Luyện tập – Bài tập ống thuỷ ngân",
            "videoId": "1uPjc9dUS-i3rdMx6LtblKMgKE1B6ooK1",
            "durationSeconds": 434,
            "docs": [
              {
                "label": "Luyện tập – Bài tập ống thuỷ ngân",
                "id": "1vif5fvYDMldKScz6Nkne8aMBqYSYf49y"
              }
            ]
          },
          {
            "num": 182,
            "title": "[Luyện tập – Bài tập ống thuỷ ngân] – 2. Video chữa bài tập – Luyện tập – Bài tập ống thuỷ ngân (Câu 1-5)",
            "topicTitle": "Luyện tập – Bài tập ống thuỷ ngân",
            "videoId": "1fx7BHdN87R99R4dnXbt33Dxc-BHGzBa3",
            "durationSeconds": 2137,
            "docs": [
              {
                "label": "Luyện tập – Bài tập ống thuỷ ngân",
                "id": "1vif5fvYDMldKScz6Nkne8aMBqYSYf49y"
              }
            ]
          },
          {
            "num": 183,
            "title": "[Luyện tập – Bài tập ống thuỷ ngân] – 2. Video chữa bài tập – Luyện tập – Bài tập ống thuỷ ngân (Câu 6-10)",
            "topicTitle": "Luyện tập – Bài tập ống thuỷ ngân",
            "videoId": "1qLQ4QBWiDw8PtVinQU8IVYacbseHxAER",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Luyện tập – Bài tập ống thuỷ ngân",
                "id": "1vif5fvYDMldKScz6Nkne8aMBqYSYf49y"
              }
            ]
          },
          {
            "num": 184,
            "title": "Luyện tập - Bài toán rút và nạp khí",
            "topicTitle": "CHƯƠNG 2- KHÍ LÍ TƯỞNG - ĐỢT 1",
            "videoId": "1oxBJbVL2kDucWC64pM5vF6PQHcG2uiKn",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1dk5Z8FtltU1pT56p1buxqbvFnbK-E-1B"
              },
              {
                "label": "Bài toán rút và nạp khí",
                "id": "1HiKvqH0HuBhTtj6nqz8tpN0XTXWXDw6t"
              }
            ]
          },
          {
            "num": 185,
            "title": "[0208] – Video bài giảng",
            "topicTitle": "Áp suất khí và động năng phân tử",
            "videoId": "18hIB4CSbwpBnl_HwUu7SObB7oa0UCgWG",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 186,
            "title": "Chữa bài tập 0208- Áp suất khí và động năng chuyển động",
            "topicTitle": "Áp suất khí và động năng phân tử",
            "videoId": "1J8mS-buaCrzlfvmaRW07cQSSRykofzlo",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1OxWQCQd0lQXBJPWgzbkHCij-2wpwdxP8"
              },
              {
                "label": "Viết tay 0208",
                "id": "1P6ew68jsadrlI5gU00FHPcxGz3TF87ux"
              }
            ]
          },
          {
            "num": 187,
            "title": "Chuyên đề- Nội năng khí lí tưởng (tt)",
            "topicTitle": "Chuyên đề Nội năng khí lí tưởng",
            "videoId": "1jXoNMNMnHtxt8QMiF8VV6W3a6ENUxHEY",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Chuyên đề Nội năng khí lí tưởng",
                "id": "1NTA79ZdWDlLYxfbtwufZ4U2mNBP5WSo0"
              }
            ]
          },
          {
            "num": 188,
            "title": "Chuyên đề- Nội năng khí lí tưởng",
            "topicTitle": "Chuyên đề Nội năng khí lí tưởng",
            "videoId": "1MmR1E8gWedWqJeXQbyvNgkV8WYG5uryb",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Chuyên đề Nội năng khí lí tưởng",
                "id": "1NTA79ZdWDlLYxfbtwufZ4U2mNBP5WSo0"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_vl_vna_1_4",
        "title": "CHƯƠNG 3: TỪ TRƯỜNG - ĐỢT 1",
        "lessons": [
          {
            "num": 189,
            "title": "[0301] – 1. Video lí thuyết – Từ trường",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1EV8_Q5PMGeWwA4ovtQUdn2SrEhoO7P9A",
            "durationSeconds": 1159,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "10Xp2_d9U6InShRZzAKQ9lGQHCP8-NTVF"
              },
              {
                "label": "Tài liệu 2",
                "id": "1G-KBOgv40A8tctWOtqqw45AG4E5FhuFp"
              }
            ]
          },
          {
            "num": 190,
            "title": "[0301] – 2. Video lí thuyết – Tương tác từ",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1iMl1dIM9uo2GkJ9ynKHZhzjnSA5YjpBv",
            "durationSeconds": 1154,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 191,
            "title": "[0301] – 3. Video lí thuyết – Đường sức từ",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1MTYcgqfOGC6WFEIhC5CKjQDY57NfQkle",
            "durationSeconds": 2581,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 192,
            "title": "[0301] – 4. Video chữa chi tiết – Ví dụ minh họa",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1OtYpjtBZXdzfJWGiTfCCBGcqabkQpOJV",
            "durationSeconds": 1088,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 193,
            "title": "[0301] – 5. Video chữa chi tiết – Bài thi online",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1SJXk2ikna_sQ5_nPczKyxUALcNtiQAJC",
            "durationSeconds": 1934,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 194,
            "title": "[0301] – 6. Video chữa chi tiết – Bài tập về nhà",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1-dUnEE3IxAmR9MTQEZwUxooqGz6ovxIk",
            "durationSeconds": 1098,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 195,
            "title": "[0302] – 2. Cảm ứng từ của một số dòng điện có hình dạng đặc biệt",
            "topicTitle": "Bài 0302 – Cảm ứng từ của một số dòng điện có hình dạng đặc biệt",
            "videoId": "1Rs8VN1yrEfYL8Ok75kaMIC6Jucdkq1k1",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1AXehUUpJiZe7O7xSpSyjnUV4pS8zZXNm"
              },
              {
                "label": "Tài liệu 2",
                "id": "1nZAcUA1f4fIWWmrKO9qmdRhRdfWgFGDW"
              }
            ]
          },
          {
            "num": 196,
            "title": "[0302] – 3. Chữa bài thi online – Cảm ứng từ",
            "topicTitle": "Bài 0302 – Cảm ứng từ của một số dòng điện có hình dạng đặc biệt",
            "videoId": "1xEFhq5gVW7BaGJ152PzS5YSKO5QT3tkl",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "11Pok2XxyXJGFKyv1MQJyOa9nFe2oZ7AU"
              },
              {
                "label": "Tài liệu 2",
                "id": "1-jmi4_bkG_2fZ7ko65-DHhN00nNK2EF6"
              }
            ]
          },
          {
            "num": 197,
            "title": "[Bài 0303] – 1.9. Video chữa chi tiết – Bài tập về nhà (Phần 2)",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1v2b_Zyl232z-HSWai9AJTY1cw1VLY-bM",
            "durationSeconds": 1996,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 198,
            "title": "[Bài 0303] – 1.10. Video chữa chi tiết – Bài tập về nhà (Phần 3)",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1xuKFwuVPmVwn5L24_KCQLPPciHaVFvjO",
            "durationSeconds": 744,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 199,
            "title": "Lực từ (tiếp theo)",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1uYi3puDPxZcot3HQnLMalcNwz7I12CvB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 200,
            "title": "Lực từ Thầy VNA",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1qFVazNP6A5JYf1oRsRDoHyH4Xkb5L_6s",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 201,
            "title": "Chữa bài tập - 0303- Lực từ",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1K1SxGzDE56XcratNo6__ltKRagCqPE9V",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 202,
            "title": "Chữa bài tập 0303 - Lực từ (tiếp theo)",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1zDDBxLroBmcG-_XpkRaB9DOiOln9gHXN",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 203,
            "title": "[0304] – 1.1. [Video] Thí nghiệm về tương tác từ - Cân dòng điện",
            "topicTitle": "Thí nghiệm về tương tác từ - Cân dòng điện",
            "videoId": "1S2SBsSJ9aREQbwVf2yZrSCg7dB4cemkF",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Cân dòng điện",
                "id": "1rkYUxk8aq6Z4wx08rioXqbo3xqI79smw"
              },
              {
                "label": "Đáp án / Lời giải",
                "id": "1SvuEXeWg35-5f9IpMc0yFYZPMzC9U6J-"
              }
            ]
          },
          {
            "num": 204,
            "title": "[0304] – 1.2. [Video Chữa BTVN] Thí nghiệm về tương tác từ - Cân dòng điện",
            "topicTitle": "Thí nghiệm về tương tác từ - Cân dòng điện",
            "videoId": "1wwrXtW9SGlyBT6my6n3zXJZTOoQ6kRq4",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Cân dòng điện",
                "id": "1rkYUxk8aq6Z4wx08rioXqbo3xqI79smw"
              },
              {
                "label": "Đáp án / Lời giải",
                "id": "1SvuEXeWg35-5f9IpMc0yFYZPMzC9U6J-"
              }
            ]
          },
          {
            "num": 205,
            "title": "[Bài 0304] – 1.4. Video chữa chi tiết – Bài tập về nhà (câu 1–5)",
            "topicTitle": "Thí nghiệm về tương tác từ - Cân dòng điện",
            "videoId": "1ow82JOAIQUAbzWhHeU3hXrW16Rm1V45t",
            "durationSeconds": 3909,
            "docs": [
              {
                "label": "Cân dòng điện",
                "id": "1rkYUxk8aq6Z4wx08rioXqbo3xqI79smw"
              },
              {
                "label": "Đáp án / Lời giải",
                "id": "1SvuEXeWg35-5f9IpMc0yFYZPMzC9U6J-"
              }
            ]
          },
          {
            "num": 206,
            "title": "[Bài 0304] – 1.5. Video chữa chi tiết – Bài tập về nhà (câu 6–10)",
            "topicTitle": "Thí nghiệm về tương tác từ - Cân dòng điện",
            "videoId": "1_R4Vpm4Y9edQPLMf67MmWoPA9UnOOGmA",
            "durationSeconds": 3287,
            "docs": [
              {
                "label": "Cân dòng điện",
                "id": "1rkYUxk8aq6Z4wx08rioXqbo3xqI79smw"
              },
              {
                "label": "Đáp án / Lời giải",
                "id": "1SvuEXeWg35-5f9IpMc0yFYZPMzC9U6J-"
              }
            ]
          },
          {
            "num": 207,
            "title": "[Bài 0305] – 1. Giới thiệu lực Lorentz & Video lí thuyết – Củng cố kiến thức lớp 10 – Chuyển động tròn đều & Video lí thuyết – Lực Lorentz & Video lí thuyết – Điện tích chuyển động trong từ trường đều",
            "topicTitle": "Bài 0305 – Lực Lorentz",
            "videoId": "1S21X8xKkySYSqAMSbOrdBb7uIkUkTFp7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1yGoIRWVACumSSHjmPCqM6Wld2nm2yq-m"
              }
            ]
          },
          {
            "num": 208,
            "title": "[Bài 0305] – 1.8. Video chữa chi tiết – Bài tập về nhà (Phần 1)",
            "topicTitle": "Bài 0305 – Lực Lorentz",
            "videoId": "1MxybxxPLEIbXjd4l69_83Noapfv5sS0R",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1yGoIRWVACumSSHjmPCqM6Wld2nm2yq-m"
              }
            ]
          },
          {
            "num": 209,
            "title": "[Bài 0305] – 2. Video chữa bài tập",
            "topicTitle": "Bài 0305 – Lực Lorentz",
            "videoId": "1BvEHmD2iCVi2jsnTUUxofZVgaqwixym0",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1yGoIRWVACumSSHjmPCqM6Wld2nm2yq-m"
              }
            ]
          },
          {
            "num": 210,
            "title": "[0306] – 1.1. Video lí thuyết – Thí nghiệm mô phỏng, Từ thông, Biện luận sự thay đổi của từ thông",
            "topicTitle": "Từ thông",
            "videoId": "1fN9YYDpufVtUXxRTZnylcJ8XLHZ87R6r",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1HDC9_TcuFCwsQtsrVepqmrOxr0TvWCtu"
              }
            ]
          },
          {
            "num": 211,
            "title": "[0306] – 1.2. Video chữa bài tập – Từ Thông",
            "topicTitle": "Từ thông",
            "videoId": "1sseEiMLGEeYfQvTG7W9FlrXi8klkjx84",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1HDC9_TcuFCwsQtsrVepqmrOxr0TvWCtu"
              }
            ]
          },
          {
            "num": 212,
            "title": "[0306] – 6. [Video chữa chi tiết] Bài tập về nhà (Phần 2 + 3)",
            "topicTitle": "Từ thông",
            "videoId": "19fHkpOPITlgApZV-NTNMzl9478tu80i3",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1HDC9_TcuFCwsQtsrVepqmrOxr0TvWCtu"
              }
            ]
          },
          {
            "num": 213,
            "title": "[0307 – Hiện tượng cảm ứng điện từ] – 13. [Video bài giảng] Bài tập về nhà – Bài tập tổng hợp",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "11gNopSd5_a4GJ0YvP-DOJnV12vNX-5L_",
            "durationSeconds": 5106,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 214,
            "title": "[0307] - 7. Ví dụ minh họa – Bài tập về hiện tượng cảm ứng điện từ",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1aQh_mQuO0hZTWoiZqEkrnyvZLSK7XCtg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 215,
            "title": "[0307] - 8. Ví dụ minh họa – Bài tập xác định chiều dòng điện cảm ứng (câu 1–19)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1zDDBxLroBmcG-_XpkRaB9DOiOln9gHXN",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 216,
            "title": "[0307] – [Video] Chữa BT Hiện tượng cảm ứng điện từ (B5)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1evEqDs0lKQmhmdCFEFr4h2rEPuY7dSLU",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 217,
            "title": "[0307] – 1. [Video lí thuyết] Tổng hợp kiến thức & Thực chiến xác định chiều dòng điện cảm ứng – Suất điện động cảm ứng (Định luật Lenz & Faraday)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1tV-BpvdJsCNggZW_abf79gOE0Nzzn-Fs",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 218,
            "title": "[0307] – 2. [Video chữa chi tiết] Ví dụ minh họa (câu 1-20)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "15nERlQ8OWCuVkrgjxlcRjIWPt-A3LOHc",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 219,
            "title": "[0307] – 3. [Video chữa chi tiết] Chữa BT Hiện tượng cảm ứng điện từ (tt)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1jzB8KLYNUnWB_E9WgMYDV_CUAfYvSdrw",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 220,
            "title": "[0307] – 9-10. [Ví dụ minh họa và Bài tập về nhà] Bài tập xác định chiều dòng điện cảm ứng (câu 20-25) và Lí thuyết về hiện tượng cảm ứng điện từ",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "17L2LF_GrG7ysQrtRCT4OyR84QUcheFb2",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 221,
            "title": "[0307] – 12. [Video lí thuyết] Chữa bài tập – Hiện tượng cảm ứng điền từ (Buổi 2)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "18tvk0bYFMRizPUSms7b1aab60q7H8SJ1",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 222,
            "title": "[0301] – 1. Video lí thuyết – Từ trường",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1TZVHxPCWhQcziMiyDPyI9a5y_nN7odRQ",
            "durationSeconds": 5102,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 223,
            "title": "[0301] – 2. Video lí thuyết – Tương tác từ",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1tCqP97atLYwhXPYQ_GN_ZpGqauDLeNaf",
            "durationSeconds": 1159,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 224,
            "title": "[0301] – 3. Video lí thuyết – Đường sức từ",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1iuTg-Xz5CXy6eRmlcpHd2uPrm5TZZ4Oh",
            "durationSeconds": 1154,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 225,
            "title": "[0301] – 4. Video chữa chi tiết – Ví dụ minh họa",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1CH5bwBxERPXhviLnzRvboIMD__vHNy_8",
            "durationSeconds": 2581,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 226,
            "title": "[0301] – 5. Video chữa chi tiết – Bài thi online",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1cE16np2GB3he68Wi0fUgIeX8bR65Dv_-",
            "durationSeconds": 1088,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 227,
            "title": "[0301] – 6. Video chữa chi tiết – Bài tập về nhà",
            "topicTitle": "Bài 0301 – Từ trường",
            "videoId": "1K_dBrIIIO-QQ-MTcwBdHu-J1X4BzukHm",
            "durationSeconds": 1934,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "1pKidlJCrexItbvGbAWOD6VWyn1khCPrE"
              },
              {
                "label": "Tài liệu 2",
                "id": "1iJD3hl6h2Y92KdHrIYhixi4LO2xLHgzu"
              }
            ]
          },
          {
            "num": 228,
            "title": "[0302] – 2. Cảm ứng từ của một số dòng điện có hình dạng đặc biệt",
            "topicTitle": "Bài 0302 – Cảm ứng từ của một số dòng điện có hình dạng đặc biệt",
            "videoId": "1Dk0Jatz3VIh855RKmzluanw3ZkGwL-qo",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "11Pok2XxyXJGFKyv1MQJyOa9nFe2oZ7AU"
              },
              {
                "label": "Tài liệu 2",
                "id": "1-jmi4_bkG_2fZ7ko65-DHhN00nNK2EF6"
              }
            ]
          },
          {
            "num": 229,
            "title": "[0302] – 3. Chữa bài thi online – Cảm ứng từ",
            "topicTitle": "Bài 0302 – Cảm ứng từ của một số dòng điện có hình dạng đặc biệt",
            "videoId": "1gFF15dCZExhIInzBga8_I7hd0_y1leIE",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải",
                "id": "11Pok2XxyXJGFKyv1MQJyOa9nFe2oZ7AU"
              },
              {
                "label": "Tài liệu 2",
                "id": "1-jmi4_bkG_2fZ7ko65-DHhN00nNK2EF6"
              }
            ]
          },
          {
            "num": 230,
            "title": "[Bài 0303] – 1.9. Video chữa chi tiết – Bài tập về nhà (Phần 2)",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1LbABFfYyIac-yTOLGnQigZ_IanjxRBKB",
            "durationSeconds": 1996,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 231,
            "title": "[Bài 0303] – 1.10. Video chữa chi tiết – Bài tập về nhà (Phần 3)",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1QmF-WGgS8DvWhNLCxgTpa4o5nJSOZLu5",
            "durationSeconds": 744,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 232,
            "title": "Lực từ (tiếp theo)",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1w4urr3gG1fSbCO2qI9Qi6PgDBRBg9DOo",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 233,
            "title": "Lực từ Thầy VNA",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1nu1EkvQY7P2Q1Zd-l0w15NP1cN2TWNQl",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 234,
            "title": "Chữa bài tập - 0303- Lực từ",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1K_KnU4AfIsfCGa1T4pFpD1X15wcLMJrT",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 235,
            "title": "Chữa bài tập 0303 - Lực từ (tiếp theo)",
            "topicTitle": "Bài 0303 – Lực từ",
            "videoId": "1pndVVwP0I-i-LAuWMauRak8lk2w5axNy",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bài 0303 – Lực từ",
                "id": "1VcRJDW96H0B3_IPNhQi1eV3SAbQ6znux"
              }
            ]
          },
          {
            "num": 236,
            "title": "[0304] – 1.1. [Video] Thí nghiệm về tương tác từ - Cân dòng điện",
            "topicTitle": "Thí nghiệm về tương tác từ - Cân dòng điện",
            "videoId": "1H_lIyWJ9lieKaROmppoBe88FrVE-m5O2",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Cân dòng điện",
                "id": "1rkYUxk8aq6Z4wx08rioXqbo3xqI79smw"
              },
              {
                "label": "Đáp án / Lời giải",
                "id": "1SvuEXeWg35-5f9IpMc0yFYZPMzC9U6J-"
              }
            ]
          },
          {
            "num": 237,
            "title": "[0304] – 1.2. [Video Chữa BTVN] Thí nghiệm về tương tác từ - Cân dòng điện",
            "topicTitle": "Thí nghiệm về tương tác từ - Cân dòng điện",
            "videoId": "1AwfBvamdmX6TNDVpKE8C3W3wp6V0rY_M",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Cân dòng điện",
                "id": "1rkYUxk8aq6Z4wx08rioXqbo3xqI79smw"
              },
              {
                "label": "Đáp án / Lời giải",
                "id": "1SvuEXeWg35-5f9IpMc0yFYZPMzC9U6J-"
              }
            ]
          },
          {
            "num": 238,
            "title": "[Bài 0304] – 1.4. Video chữa chi tiết – Bài tập về nhà (câu 1–5)",
            "topicTitle": "Thí nghiệm về tương tác từ - Cân dòng điện",
            "videoId": "1h6EsljGQNYX7sQbmAOBI5XuwsUWzcJi_",
            "durationSeconds": 3909,
            "docs": [
              {
                "label": "Cân dòng điện",
                "id": "1rkYUxk8aq6Z4wx08rioXqbo3xqI79smw"
              },
              {
                "label": "Đáp án / Lời giải",
                "id": "1SvuEXeWg35-5f9IpMc0yFYZPMzC9U6J-"
              }
            ]
          },
          {
            "num": 239,
            "title": "[Bài 0304] – 1.5. Video chữa chi tiết – Bài tập về nhà (câu 6–10)",
            "topicTitle": "Thí nghiệm về tương tác từ - Cân dòng điện",
            "videoId": "11W-TCkGff4gQwp2DzJWWFUvxaDdbiTzw",
            "durationSeconds": 3287,
            "docs": [
              {
                "label": "Cân dòng điện",
                "id": "1rkYUxk8aq6Z4wx08rioXqbo3xqI79smw"
              },
              {
                "label": "Đáp án / Lời giải",
                "id": "1SvuEXeWg35-5f9IpMc0yFYZPMzC9U6J-"
              }
            ]
          },
          {
            "num": 240,
            "title": "[0305 – Lực Lorentz] – 9. [Video chữa chi tiết] Bài tập về nhà (Phần 2)",
            "topicTitle": "Bài 0305 – Lực Lorentz",
            "videoId": "1A0N62Wd_WqzT9os1EqR8UpmTTfNzOu9i",
            "durationSeconds": 7218,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1yGoIRWVACumSSHjmPCqM6Wld2nm2yq-m"
              }
            ]
          },
          {
            "num": 241,
            "title": "[Bài 0305] – 1. Giới thiệu lực Lorentz & Video lí thuyết – Củng cố kiến thức lớp 10 – Chuyển động tròn đều & Video lí thuyết – Lực Lorentz & Video lí thuyết – Điện tích chuyển động trong từ trường đều",
            "topicTitle": "Bài 0305 – Lực Lorentz",
            "videoId": "1Wosp-n0M03ycow04HDxMyzG0fOBTwTOe",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1yGoIRWVACumSSHjmPCqM6Wld2nm2yq-m"
              }
            ]
          },
          {
            "num": 242,
            "title": "[Bài 0305] – 1.8. Video chữa chi tiết – Bài tập về nhà (Phần 1)",
            "topicTitle": "Bài 0305 – Lực Lorentz",
            "videoId": "1MrwKmdO5AHhTq-I1Hop_8vZUNPsod52s",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1yGoIRWVACumSSHjmPCqM6Wld2nm2yq-m"
              }
            ]
          },
          {
            "num": 243,
            "title": "[Bài 0305] – 2. Video chữa bài tập",
            "topicTitle": "Bài 0305 – Lực Lorentz",
            "videoId": "1H_1L_hO7Sh7npy1XxMPH60zYPwTWSCoJ",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1yGoIRWVACumSSHjmPCqM6Wld2nm2yq-m"
              }
            ]
          },
          {
            "num": 244,
            "title": "[0306] – 1.1. Video lí thuyết – Thí nghiệm mô phỏng, Từ thông, Biện luận sự thay đổi của từ thông",
            "topicTitle": "Từ thông",
            "videoId": "1KNJL3xwrBPbijvpXj3UtfxWUD1Tqhony",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1HDC9_TcuFCwsQtsrVepqmrOxr0TvWCtu"
              }
            ]
          },
          {
            "num": 245,
            "title": "[0306] – 1.2. Video chữa bài tập – Từ Thông",
            "topicTitle": "Từ thông",
            "videoId": "1vj3sMuVW7Jka7GaYYHW5HBpDmJI4SfMF",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1HDC9_TcuFCwsQtsrVepqmrOxr0TvWCtu"
              }
            ]
          },
          {
            "num": 246,
            "title": "[0306] – 6. [Video chữa chi tiết] Bài tập về nhà (Phần 2 + 3)",
            "topicTitle": "Từ thông",
            "videoId": "1bltp0mZ3ZPRsQw43UqEUQtV9sNCTsb48",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1HDC9_TcuFCwsQtsrVepqmrOxr0TvWCtu"
              }
            ]
          },
          {
            "num": 247,
            "title": "[0307 – Hiện tượng cảm ứng điện từ] – 13. [Video bài giảng] Bài tập về nhà – Bài tập tổng hợp",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1NV8fpAUuaIMoiKIJIgbVdtXBxEuUGxHW",
            "durationSeconds": 5106,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 248,
            "title": "[0307] - 7. Ví dụ minh họa – Bài tập về hiện tượng cảm ứng điện từ",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1mJRFxWtRuvABlwH-xjAAwbTJp2yu3Gy1",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 249,
            "title": "[0307] - 8. Ví dụ minh họa – Bài tập xác định chiều dòng điện cảm ứng (câu 1–19)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1ylFMtN4XEZqd-k5OE9Qw03WaUWzktM0a",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 250,
            "title": "[0307] – [Video] Chữa BT Hiện tượng cảm ứng điện từ (B5)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1zDX3golUWR8dbYcRgreaLIslo2_geBup",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 251,
            "title": "[0307] – 1. [Video lí thuyết] Tổng hợp kiến thức & Thực chiến xác định chiều dòng điện cảm ứng – Suất điện động cảm ứng (Định luật Lenz & Faraday)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "10sy2USvrcbL31NfLZu3qTN7EHzcTXtLl",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 252,
            "title": "[0307] – 2. [Video chữa chi tiết] Ví dụ minh họa (câu 1-20)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1as3HSqBUQi0r4IRJQNHUXNwuAqpHOAi1",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 253,
            "title": "[0307] – 3. [Video chữa chi tiết] Chữa BT Hiện tượng cảm ứng điện từ (tt)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1AFUFBDcRvWbx6aFWs6NysOLeUQCkagfv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 254,
            "title": "[0307] – 9-10. [Ví dụ minh họa và Bài tập về nhà] Bài tập xác định chiều dòng điện cảm ứng (câu 20-25) và Lí thuyết về hiện tượng cảm ứng điện từ",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1Q8p3ghaT4ILWooD10WfnlEkbzeFhBGG_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 255,
            "title": "[0307] – 12. [Video lí thuyết] Chữa bài tập – Hiện tượng cảm ứng điền từ (Buổi 2)",
            "topicTitle": "Hiện tượng cảm ứng điện từ",
            "videoId": "1a3aVxfFvWcj5bahzIORzAFd7VMDOP-wY",
            "durationSeconds": 5102,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jLIbHOwkRSago9KJgIMgft4MlhwT0oLn"
              }
            ]
          },
          {
            "num": 256,
            "title": "[0308 – Dòng điện xoay chiều] – 1. [Video chữa bài] Chữa bài tập 0308 – Dòng điện xoay chiều",
            "topicTitle": "Dòng điện xoay chiều",
            "videoId": "1L0BzbFlbL0NR6pbM7KZqjpdpv4eNXBhL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1hYOdbh38gcVd-fhP9Sv4G1XKqenzxLMX"
              }
            ]
          },
          {
            "num": 257,
            "title": "[0308] – [Video] Chữa BT – Dòng điện xoay chiều (B1)",
            "topicTitle": "Dòng điện xoay chiều",
            "videoId": "1eIjdS85JioGZH4eaQihnJNnWvtvIYeur",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1hYOdbh38gcVd-fhP9Sv4G1XKqenzxLMX"
              }
            ]
          },
          {
            "num": 258,
            "title": "[0308] – 1-2. [Video lí thuyết] Củng cố kiến thức lớp 11 và Nguyên tắc tạo ra dòng điện xoay chiều",
            "topicTitle": "Dòng điện xoay chiều",
            "videoId": "1XYitgAws9To4s4OZ1PvoMFB_dptYt__Y",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1hYOdbh38gcVd-fhP9Sv4G1XKqenzxLMX"
              }
            ]
          },
          {
            "num": 259,
            "title": "[0308] – 7-8. [Bài tập về nhà] Nguyên tắc tạo ra dòng điện xoay chiều (Phần 2-3)",
            "topicTitle": "Dòng điện xoay chiều",
            "videoId": "1GH3VWSG1ix-XqpeJvFkqbbH4GeA7IzqH",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1hYOdbh38gcVd-fhP9Sv4G1XKqenzxLMX"
              }
            ]
          },
          {
            "num": 260,
            "title": "[0309 – Máy phát điện] – 1. [Video lí thuyết] Máy phát điện",
            "topicTitle": "Máy phát điện",
            "videoId": "1HlLBl3L99F6d078N2WuLlBigixk8Nfpa",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1CksBzi7930sfZUtUJLRn6BWS-7bxrgOy"
              }
            ]
          },
          {
            "num": 261,
            "title": "[0309] – 2. [Video] 2. Video lí thuyết – Động cơ nhiệt",
            "topicTitle": "Máy phát điện",
            "videoId": "1J8ValWOywG5Oq_Nh5GCd4gJEy41rk30q",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1CksBzi7930sfZUtUJLRn6BWS-7bxrgOy"
              }
            ]
          },
          {
            "num": 262,
            "title": "[0309] – 3-4. [Video] 3-4. Video chữa chi tiết – Ví dụ minh họa + Bài tập về nhà",
            "topicTitle": "Máy phát điện",
            "videoId": "1tE-eUf2Q4P_XHGVxawbOBO4oNW8Nd-2s",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1CksBzi7930sfZUtUJLRn6BWS-7bxrgOy"
              }
            ]
          },
          {
            "num": 263,
            "title": "[0310] – 2. [Video] Máy biến áp Thầy VNA",
            "topicTitle": "Máy biến áp Thầy VNA",
            "videoId": "1L3r4LJaG2EjwVsC9JBdAB6VwOpG8xDR7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1pHSUG8OlWdhsCwxg8UFFDWfaNpKSS4sc"
              }
            ]
          },
          {
            "num": 264,
            "title": "[0310] – 6-7. [Video chữa chi tiết] Ví dụ minh họa – Bài tập tự luyện (Phần 1)",
            "topicTitle": "Máy biến áp Thầy VNA",
            "videoId": "1og4hIaK03-JnIiNU83mAuc6D6swkfLsI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1pHSUG8OlWdhsCwxg8UFFDWfaNpKSS4sc"
              }
            ]
          },
          {
            "num": 265,
            "title": "[0310] – 8. [Video chữa chi tiết] Bài tập tự luyện (Phần 2)",
            "topicTitle": "Máy biến áp Thầy VNA",
            "videoId": "1J0uIOqAEZiz_01wKPzM6kuCstBBve-Pc",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1pHSUG8OlWdhsCwxg8UFFDWfaNpKSS4sc"
              }
            ]
          },
          {
            "num": 266,
            "title": "Truyền tải điện năng",
            "topicTitle": "Máy biến áp Thầy VNA",
            "videoId": "1IcSIMQe7XScYjpaYQv22aX-gu260wpo3",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1pHSUG8OlWdhsCwxg8UFFDWfaNpKSS4sc"
              }
            ]
          },
          {
            "num": 267,
            "title": "[0311] – 1-3. [Video lí thuyết] Sóng điện từ – Thuyết điện từ Maxwell – Chiều truyền sóng điện từ",
            "topicTitle": "Điện từ trường và sóng điện từ",
            "videoId": "1nr2X4a3GbVaNKYetP0JkS_UsbSc8ce9_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1ODbCd-j5pvfd3LphPcA8P-sP7-NcmYk9"
              }
            ]
          },
          {
            "num": 268,
            "title": "[0311] – 4-5. [Video chữa chi tiết] Ví dụ minh họa – Bài tập tự luyện",
            "topicTitle": "Điện từ trường và sóng điện từ",
            "videoId": "1sOuApeKNVNMjFE_ZvMmU9K-Mgu3Q48Ny",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1ODbCd-j5pvfd3LphPcA8P-sP7-NcmYk9"
              }
            ]
          },
          {
            "num": 269,
            "title": "[0311] – 6-8. [Bài tập tự luyện] Lý thuyết về điện từ trường và sóng điện từ (câu 21-40) – Bài tập về sóng điện từ – Xác định chiều của các vecto E, B, v",
            "topicTitle": "Điện từ trường và sóng điện từ",
            "videoId": "1VsvPbeMs9xuRaUJ5oOgFZyk1PDAZEd6e",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1ODbCd-j5pvfd3LphPcA8P-sP7-NcmYk9"
              }
            ]
          },
          {
            "num": 270,
            "title": "[Luyện tập mô hình thực tế chương 3] – 1. [Video bài giảng] Mô hình – Loa điện động",
            "topicTitle": "Luyện tập mô hình thực tế chương 3",
            "videoId": "1DsKqhJ2kvEF937hwpIgXjRjeiKMCs1U3",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1qrmSswxKjpG9l3p2ebP5YLOYAzYQRn7N"
              }
            ]
          },
          {
            "num": 271,
            "title": "[Luyện tập mô hình thực tế chương 3] – 2. [Video bài giảng] Mô hình – Micro điện động",
            "topicTitle": "Luyện tập mô hình thực tế chương 3",
            "videoId": "1AkZ749EPnJeWMvlFrZQM6FHC0XJtj-4d",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1qrmSswxKjpG9l3p2ebP5YLOYAzYQRn7N"
              }
            ]
          },
          {
            "num": 272,
            "title": "[Luyện tập mô hình thực tế chương 3] – 3. [Video bài giảng] Mô hình – Súng điện từ",
            "topicTitle": "Luyện tập mô hình thực tế chương 3",
            "videoId": "1x1vDyhfe1xwMxOtCYz1lG3OmHYL7TMoC",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1qrmSswxKjpG9l3p2ebP5YLOYAzYQRn7N"
              }
            ]
          },
          {
            "num": 273,
            "title": "[Luyện tập mô hình thực tế chương 3] – 4. [Video bài giảng] Mô hình – Sạc không dây",
            "topicTitle": "Luyện tập mô hình thực tế chương 3",
            "videoId": "1Rs0k5mU-To9GDB8tjB7OiQHxY_CFUAyq",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1qrmSswxKjpG9l3p2ebP5YLOYAzYQRn7N"
              }
            ]
          },
          {
            "num": 274,
            "title": "[Luyện tập mô hình thực tế chương 3] – 5. [Video bài giảng] Mô hình – Phanh điện từ",
            "topicTitle": "Luyện tập mô hình thực tế chương 3",
            "videoId": "1FouaH2J7i4YtrMTwFco19PQxrFbnvThq",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1qrmSswxKjpG9l3p2ebP5YLOYAzYQRn7N"
              }
            ]
          },
          {
            "num": 275,
            "title": "[Luyện tập mô hình thực tế chương 3] – 6. [Video bài giảng] Mô hình – Phanh tái sinh",
            "topicTitle": "Luyện tập mô hình thực tế chương 3",
            "videoId": "186UFS3VQXCTeLYfAzmhChwcLHqrTmTHs",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1qrmSswxKjpG9l3p2ebP5YLOYAzYQRn7N"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_vl_vna_1_5",
        "title": "Z. TỔNG HỢP CÁC BUỔI HỌC TRÊN FANPAGE",
        "lessons": [
          {
            "num": 276,
            "title": "Xây nền tảng Vật Lí Nhiệt – [Video bài giảng] 1. Buổi 1 – Cấu trúc của chất",
            "topicTitle": "Xây nền tảng Vật Lí Nhiệt",
            "videoId": "1Dt1Bc87C3l2hRiB7XD1-HPdj8MoZ5iAj",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 277,
            "title": "Xây nền tảng Vật Lí Nhiệt – [Video bài giảng] 2. Buổi 2 – Sự chuyển thể của chất",
            "topicTitle": "Xây nền tảng Vật Lí Nhiệt",
            "videoId": "1saEWXNddl9LdF8xTfZDn4fhhf_R_lKjL",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 278,
            "title": "Xây nền tảng Vật Lí Nhiệt – [Video bài giảng] 3. Buổi 3 – Nội năng. Định luật 1 nhiệt động lực học",
            "topicTitle": "Xây nền tảng Vật Lí Nhiệt",
            "videoId": "1gW6nH4OC11epb-SZx79yIpAog8fJdV1t",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_1_6",
        "title": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
        "lessons": [
          {
            "num": 279,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 1",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1EIbQyGvHrcDzL5rOLiVqcQCptG0fRgeC",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đề số 1",
                "id": "1nwEUF46cB2UQGHEef-IQS1OYSVIb0z9p"
              },
              {
                "label": "Đề số 1",
                "id": "1FF1rrUY6YFgVCmiqVnUBbmDU7la1IUu_"
              }
            ]
          },
          {
            "num": 280,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 2",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1O8evN5NSQwrRnZ0hV1D_PhKPfrE-jlqd",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1Xu8dp2b-3dB1z0Iwey2PKYvwz42S7Yi1"
              }
            ]
          },
          {
            "num": 281,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 3",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1ZPLTshL_7v2e_y2rzULUv_Zzn9vt-Trg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1UqGsWFvXMtupPSW9umy9fUvlb053gkC7"
              }
            ]
          },
          {
            "num": 282,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 4",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1XTlz_KSrztPmtYRqA0jGwp2ntMpixPvV",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1a2pND1xZ8etWK2jG5aYIeAWi-ObsLreN"
              }
            ]
          },
          {
            "num": 283,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 1",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "14b3peQoeR9YvGkDpvR_tOM-I0Hm1ySMw"
              }
            ]
          },
          {
            "num": 284,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 1",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1iRpwi-ENU8Pw6uChvunuzz8GlhfPIRTM"
              }
            ]
          },
          {
            "num": 285,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 5",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1wuE63FGM7MtHnXrzBgPF5d-JMVN76V1x",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1mVdsxOcMKFQyy0gBZCl05kNLJ6G9No-N"
              }
            ]
          },
          {
            "num": 286,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 6",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1o1DdtUWcNvyvT1hPw7Uv8E39BQ16oIoL",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 287,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 7",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1b0APMP9x7vYb5itEozXeWI8MtQb0otkA",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 288,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 8",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1ngVQTTefVChv7GVO6ugDycqyS2mCg_S_",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 289,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 2",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1q-Jg0y5jI6QIUJ5VzQw4ZDzABYWukIL0",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "15caSVYhpb31qxLRQiDnJYn7XJ_5ZcD_k"
              }
            ]
          },
          {
            "num": 290,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 2",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1S-UgMQN6RczrkMotMAL5CAd-XhCxvFUL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "12AcH4tbx8wGTTDXyDC8FKX0s6p2o49M1"
              }
            ]
          },
          {
            "num": 291,
            "title": "Đề kiểm tra toàn diện lí thuyết – Vật Lí Nhiệt – Đề số 1",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1xGFbk45D6dWl9DryxtHCAoF10-MIoyy0",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1c-Ud5QhW_QgMWsL4dZESfSzEXo90chjg"
              }
            ]
          },
          {
            "num": 292,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 9",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1yvUNZodsdbOI-Ok5U2NDvWP6991GVtke",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1o6nrS5vhtvyxpT5eU9iukdcAUpI-Y-rc"
              }
            ]
          },
          {
            "num": 293,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 10",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Tg9Hcoe0Wr34Q8sJ7UCaQ-Uz75rNX8h7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "13niU1wIqUvem4YNVEQe9M6PtidA2LS5P"
              }
            ]
          },
          {
            "num": 294,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 11",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1UO40JRjNJPTB5Kh-yEYmTtjhLtCkTrde",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1vx9PtIxOegjp9uUL0w2cHD_JWdVXgeAO"
              }
            ]
          },
          {
            "num": 295,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 12",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1rD65ZdHxPNjyAQaqq3bIeKWQ9onn2WlI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1f4tVYDOBeVH2_BEnb6TAR4J8eXM8Mv1Y"
              }
            ]
          },
          {
            "num": 296,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 3",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1P1AW2ZnzmXjDJwUuWz3CusBp8HqevHXy",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1XCvC7d4M6z8b9AL3YM_KwhfXp0AAtktJ"
              }
            ]
          },
          {
            "num": 297,
            "title": "Đề kiểm tra toàn diện lí thuyết – Vật Lí Nhiệt – Đề số 2",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1mLPGRH5KtgnyI3s_0DlRwYjkonx4sGeW",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1-9iick_9snNwbTIrIHjYLF9Y-4qcjUTO"
              }
            ]
          },
          {
            "num": 298,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 3",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1RyChFFZ1zpA5Icu9M_-KeQacnq6CWfb8"
              }
            ]
          },
          {
            "num": 299,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 4",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Kruyqh_XAQEEEzx5eiVkiDzfW6i55UqC",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1jZjDgso49iG_MUyxFmxg1LWxCv7JtfnW"
              }
            ]
          },
          {
            "num": 300,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 4",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Yyk3clDHnE_opCgqoz575T_3gVeFPpDX",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1GvOIhCPafLmqs1BVDP4U28BH67oQNbab"
              }
            ]
          },
          {
            "num": 301,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 13",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1V3Djr3ki66-GSgEaIyvb4cvxzaIY6UnA",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1LzCgrbLWzHjQE36915klTb7n6xGNY3Yy"
              }
            ]
          },
          {
            "num": 302,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 14",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "10AZF3GnFOmj_3MDnGvvAsyTUo-IiHNpW"
              }
            ]
          },
          {
            "num": 303,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 15",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Swf8MVVIMd_MyE1CWV_Fm0KYMyc6Xd63",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1J-nAl-5ObxGEMXKiv24J72XtF3MFgJ0u"
              }
            ]
          },
          {
            "num": 304,
            "title": "Đề kiểm tra toàn diện lí thuyết – Vật Lí Nhiệt – Đề số 3",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Swf8MVVIMd_MyE1CWV_Fm0KYMyc6Xd63",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1mDTvtJHxMjk3HKQt0hnS9_NSnPVlQbbU"
              }
            ]
          },
          {
            "num": 305,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 5",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Jmkt-14aucNbY3mlZYCI3wLwvAmYu192",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1oqAWzoSFFdRXMLzRWNZQTM7q3CD1B7a6"
              }
            ]
          },
          {
            "num": 306,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 5",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1UpjRdW53vuP_0019vBDKyezCbt6Xwqxj",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "13SLyc6l4OFFCoxxjDcsaxjODtMn3g0I-"
              }
            ]
          },
          {
            "num": 307,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 16",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1UpjRdW53vuP_0019vBDKyezCbt6Xwqxj",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1A0r6eXu2_8gGi7QHGJZZ6IWekH5Ao9lR"
              }
            ]
          },
          {
            "num": 308,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 17",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "15EyEeUr13X42fwCKf-PBpkJTb36mDKPk",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1GdYjj7LjreOjGdRLlOPa2fbp4w6CQHYA"
              }
            ]
          },
          {
            "num": 309,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 18",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Y0qX9Fn9Ns5CtaE-kT8x_A0EtJD2Tamg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1INYw1QMZtjre9HAgOsQl50IfCXZr8WRy"
              }
            ]
          },
          {
            "num": 310,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 6",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Y0qX9Fn9Ns5CtaE-kT8x_A0EtJD2Tamg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1Luc83LBEQHTuyxdRoRLo5UsY8-NYZBDY"
              }
            ]
          },
          {
            "num": 311,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 6",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1kZ1dhAA37X5loicjD4rp7PNqlxhH2XDn",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1BBnFmX5hTPmOMeYxmDEvgv7W2xJ0d_Tr"
              }
            ]
          },
          {
            "num": 312,
            "title": "Đề kiểm tra toàn diện lí thuyết - Nhiệt và Khí - Đề số 1",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1b6Y6zyLgAkHOENE8peM2dQOJrEjmQYPd",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1uHcZf_2OgSUHN4tST_an4KYyaeWxbvUX"
              }
            ]
          },
          {
            "num": 313,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 19",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Fb0D2wIzg4SeER4xM5PSaB0DdTC18Dom",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1Aulzxla0ybhxv-IE0HlLIAur3frbInhB"
              }
            ]
          },
          {
            "num": 314,
            "title": "Đề tổng ôn – Vật Lí Nhiệt – Đề số 20",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1WP05S_0d_lLMBKFbnCXEM7iT0qM82Y_1",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1TpZNfEbQrgyUBNBIGPOrgpN6sz5LSuC1"
              }
            ]
          },
          {
            "num": 315,
            "title": "Đề kiểm tra toàn diện lí thuyết - Nhiệt và Khí - Đề số 2",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1wDU2ETv5arwd0Qm5xjd30FAc_7lMRNEv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "14alh1U7gqsvzEkT1vt5dhDY5D-ix_CXZ"
              }
            ]
          },
          {
            "num": 316,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 7",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "11amTIUucRSeXpl7eKZ4RGrTST4o11Mc_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1h0qx2dGUIIoQxZfxYCJBRpYsoymEzBoo"
              }
            ]
          },
          {
            "num": 317,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 7",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1_wZmP9VskYTlLqVeSsSYuDUHxCqLuO87",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "12x-P2nsx_8U9UT_JXPPveZ0NlWaH3XR8"
              }
            ]
          },
          {
            "num": 318,
            "title": "[300 câu lí thuyết chọn lọc] – 1.1. 300 câu lí thuyết chọn lọc – Nhiệt và Khí – Buổi 1",
            "topicTitle": "câu lí thuyết chọn lọc – Nhiệt và Khí",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1aR0UBdVPoQRE9-zfphqn8_a2WBWV9KNJ"
              },
              {
                "label": "Tài liệu 2",
                "id": "1T-TG4lLwjQJTqOCEaIuLTlNz53zmmpF8"
              },
              {
                "label": "Tài liệu 3",
                "id": "1qKslGFIurvYBomxB6LdNzEcq-kLIdFoG"
              },
              {
                "label": "Tài liệu 4",
                "id": "1X9lu1GTbw4UvZTv8q0PUiSIm_C4MDazd"
              },
              {
                "label": "Tài liệu 5",
                "id": "1CH3x-iqWOKAHOkK7RDGUNeul-3lsrla_"
              }
            ]
          },
          {
            "num": 319,
            "title": "[300 câu lí thuyết chọn lọc] – 1.2. 300 câu lí thuyết chọn lọc – Nhiệt và Khí – Buổi 2",
            "topicTitle": "câu lí thuyết chọn lọc – Nhiệt và Khí",
            "videoId": "1WCXHKABwwEXy9jl5mNSGCvMpeDXpTR9l",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1aR0UBdVPoQRE9-zfphqn8_a2WBWV9KNJ"
              },
              {
                "label": "Tài liệu 2",
                "id": "1T-TG4lLwjQJTqOCEaIuLTlNz53zmmpF8"
              },
              {
                "label": "Tài liệu 3",
                "id": "1qKslGFIurvYBomxB6LdNzEcq-kLIdFoG"
              },
              {
                "label": "Tài liệu 4",
                "id": "1X9lu1GTbw4UvZTv8q0PUiSIm_C4MDazd"
              },
              {
                "label": "Tài liệu 5",
                "id": "1CH3x-iqWOKAHOkK7RDGUNeul-3lsrla_"
              }
            ]
          },
          {
            "num": 320,
            "title": "[300 câu lí thuyết chọn lọc] – 1.3. 300 câu lí thuyết chọn lọc – Nhiệt và Khí – Buổi 3",
            "topicTitle": "câu lí thuyết chọn lọc – Nhiệt và Khí",
            "videoId": "1yexZyGUW0MUoNUgY2Hqbk1BwMANI2UPh",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1aR0UBdVPoQRE9-zfphqn8_a2WBWV9KNJ"
              },
              {
                "label": "Tài liệu 2",
                "id": "1T-TG4lLwjQJTqOCEaIuLTlNz53zmmpF8"
              },
              {
                "label": "Tài liệu 3",
                "id": "1qKslGFIurvYBomxB6LdNzEcq-kLIdFoG"
              },
              {
                "label": "Tài liệu 4",
                "id": "1X9lu1GTbw4UvZTv8q0PUiSIm_C4MDazd"
              },
              {
                "label": "Tài liệu 5",
                "id": "1CH3x-iqWOKAHOkK7RDGUNeul-3lsrla_"
              }
            ]
          },
          {
            "num": 321,
            "title": "[300 câu lí thuyết chọn lọc] – 1.4. 300 câu lí thuyết chọn lọc – Nhiệt và Khí – Buổi 4",
            "topicTitle": "câu lí thuyết chọn lọc – Nhiệt và Khí",
            "videoId": "1TYqU7MzLhtHdEIqzVW-_vndVgKKY_P52",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1aR0UBdVPoQRE9-zfphqn8_a2WBWV9KNJ"
              },
              {
                "label": "Tài liệu 2",
                "id": "1T-TG4lLwjQJTqOCEaIuLTlNz53zmmpF8"
              },
              {
                "label": "Tài liệu 3",
                "id": "1qKslGFIurvYBomxB6LdNzEcq-kLIdFoG"
              },
              {
                "label": "Tài liệu 4",
                "id": "1X9lu1GTbw4UvZTv8q0PUiSIm_C4MDazd"
              },
              {
                "label": "Tài liệu 5",
                "id": "1CH3x-iqWOKAHOkK7RDGUNeul-3lsrla_"
              }
            ]
          },
          {
            "num": 322,
            "title": "[300 câu lí thuyết chọn lọc] – 1.10. 300 câu lí thuyết chọn lọc – Nhiệt và Khí – Buổi 5",
            "topicTitle": "câu lí thuyết chọn lọc – Nhiệt và Khí",
            "videoId": "1rXGF4SFrk4D42GgxPxxWdeVQkIlQSOO3",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1aR0UBdVPoQRE9-zfphqn8_a2WBWV9KNJ"
              },
              {
                "label": "Tài liệu 2",
                "id": "1T-TG4lLwjQJTqOCEaIuLTlNz53zmmpF8"
              },
              {
                "label": "Tài liệu 3",
                "id": "1qKslGFIurvYBomxB6LdNzEcq-kLIdFoG"
              },
              {
                "label": "Tài liệu 4",
                "id": "1X9lu1GTbw4UvZTv8q0PUiSIm_C4MDazd"
              },
              {
                "label": "Tài liệu 5",
                "id": "1CH3x-iqWOKAHOkK7RDGUNeul-3lsrla_"
              }
            ]
          },
          {
            "num": 323,
            "title": "[Công phá câu hỏi lí thuyết trắc nghiệm đúng sai] – 1.2. Buổi 2",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": "1rXGF4SFrk4D42GgxPxxWdeVQkIlQSOO3",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 324,
            "title": "[Công phá câu hỏi lí thuyết trắc nghiệm đúng sai] – 1.3. Buổi 3",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": "1xNr3ayuYn3hWsp1gclLKBOBNhBjr25mV",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 325,
            "title": "[Công phá câu hỏi lí thuyết trắc nghiệm đúng sai] – 1.4. Buổi 4",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": "1k66POofV_LQ-cXy7iE2IQJVYRgMqVcfM",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 326,
            "title": "[Vật Lí 12] Công Phá Câu Hỏi Lí Thuyết Trắc Nghiệm Đúng Sai Buổi 5 - Thầy VNA",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": "14m1waDZonDaCCPGccIRV-BLaRK5kiJEP",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 327,
            "title": "[Vật Lí 12] Công Phá Câu Hỏi Lí Thuyết Trắc Nghiệm Đúng Sai Buổi 6 - Thầy VNA",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": "1_GAwf3YNlWlHk3f0NlWLn91YHyDD-4rR",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 328,
            "title": "[Vật Lí 12] Công Phá Câu Hỏi Lí Thuyết Trắc Nghiệm Đúng Sai Buổi 7 - Thầy VNA",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 329,
            "title": "[Vật Lí 12] Công Phá Câu Hỏi Lí Thuyết Trắc Nghiệm Đúng Sai Buổi 7 P2 - Thầy VNA",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": "1jtis3stRYRUtC2KOFM0vSejG7jrxSZYx",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 330,
            "title": "[Vật Lí 12] Công Phá Câu Hỏi Lí Thuyết Trắc Nghiệm Đúng Sai Buổi 8: Thầy VNA",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": "14yEY5IzSv3_7z6J1dtq8wvuTg5UcJQFn",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 331,
            "title": "[Vật Lí 12] Công Phá Câu Hỏi Lí Thuyết Trắc Nghiệm Đúng Sai Buổi 9: Thầy VNA",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": "1LhPmZNQ49BN-hUn25nc1LEZG7Xh9j0-q",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 332,
            "title": "[Vật Lí 12] Công Phá Câu Hỏi Lí Thuyết Trắc Nghiệm Đúng Sai Buổi 10 - Thầy VNA",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": "1_C1yTwKlBWWzTGRd2Dej_y9aIrx39vDb",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 333,
            "title": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai - Buổi 1",
            "topicTitle": "Công phá câu hỏi lí thuyết trắc nghiệm đúng sai",
            "videoId": "1INI7hwD0MQ0hAX8JllMAGKldeQTyavr7",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1FeG-0Xw3K5388ZYvAXKyW8xZgfcsMfr6"
              }
            ]
          },
          {
            "num": 334,
            "title": "Đề kiểm tra toàn diện chương 3 – Từ Trường – Đề số 1",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1puXxbwTYs8w_m_v5JEI1AP7ahMm0-TBw"
              }
            ]
          },
          {
            "num": 335,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 9",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1bY9qLsOmCygzmAazm64STeK-f0Jc4XxC",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1w9N--R7ilrK5sFR8shKZTW0ZFK5nVfEj"
              }
            ]
          },
          {
            "num": 336,
            "title": "Đề kiểm tra toàn diện chương 3 – Đề số 2",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1uzRsv730YfHg-AoIsZ4-jaPd-9CCnTTF",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1puXxbwTYs8w_m_v5JEI1AP7ahMm0-TBw"
              }
            ]
          },
          {
            "num": 337,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 8",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1zMhvvR7FgdXqUuPumcJYfrC5G9-w1Rd7",
            "durationSeconds": 3658,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1SJinphRb0JZLIMvvt5LsU8OnoScV0SI2"
              }
            ]
          },
          {
            "num": 338,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 10",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1tBvZEzsFZxN-BeVLcnQIF9rUxk0mw-P2",
            "durationSeconds": 3621,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1-1NLftKVwT6hZmFBr0A-cdURvWRWxQlB"
              }
            ]
          },
          {
            "num": 339,
            "title": "[Đề số 8] – 1. [Video] Chữa đề kiểm tra toàn diện Khí Lí Tưởng số 8 (Buổi 1)",
            "topicTitle": "Đề kiểm tra toàn diện chương 2 – Đề số 8",
            "videoId": "1tBvZEzsFZxN-BeVLcnQIF9rUxk0mw-P2",
            "durationSeconds": 3621,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1ve-9biu1uTTzVidh08AqCNQ0gn4y6t5L"
              }
            ]
          },
          {
            "num": 340,
            "title": "[Đề số 8] – 2. [Video] Chữa đề kiểm tra toàn diện Khí Lí Tưởng số 8 (Buổi 2)",
            "topicTitle": "Đề kiểm tra toàn diện chương 2 – Đề số 8",
            "videoId": "1-WtwOeNSmXNsLTvl57puaZOBWMphurZ7",
            "durationSeconds": 3228,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1ve-9biu1uTTzVidh08AqCNQ0gn4y6t5L"
              }
            ]
          },
          {
            "num": 341,
            "title": "Đề kiểm tra toàn diện chương 3 – Đề số 3",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "11zW4WLB-HRnbfOwe4RpADQr90DXS0NFd",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "11xRpClnSImEIqxjSiBzg3pp-WNQzbGpw"
              }
            ]
          },
          {
            "num": 342,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 11",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1QMy0oVFrb-nSDkbLi8ETccTKLII-WPme",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1bfdUDvjgYvS6kp3pKOlG9LUKi0ERdqpX"
              }
            ]
          },
          {
            "num": 343,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 12",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1mpbcLpDxWBSxTpB6JydYOjZwh5e9FZse",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1TKJLseKtv7EeXV-mKrG8NyIFxwz-mS5C"
              }
            ]
          },
          {
            "num": 344,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 9",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1w5_dtn5Uwlxsp1fX14pvUvop8kM58EFd",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1VPN2J8n1mGNBWJ-a2VTfStWROqNlremF"
              }
            ]
          },
          {
            "num": 345,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 10",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1hrpEP7-GcQLHpZTiFIlqNFkAFqK3Mlhg",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "17ewqpihGR4ztuuuYHKRVLGeCyLrmiuiP"
              }
            ]
          },
          {
            "num": 346,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 11",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1ZaZt0sIXGnvl-uO9y2n6G4lACs1N6Wg9",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "11ps5oC3Epvm9hOy1PZYmpUWV863Bpo1d"
              }
            ]
          },
          {
            "num": 347,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 12",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1DoaFToN4NPJHkQOVftjLW_PKkTb6IypX",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1eFdfVF3YRlZZyyL07v36X45fj3y6wUwO"
              }
            ]
          },
          {
            "num": 348,
            "title": "Đề kiểm tra toàn diện chương 3 – Đề số 4",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1gzVN1NGCOUspcCrI4g9mzvUinv5jNnjK"
              }
            ]
          },
          {
            "num": 349,
            "title": "Đề kiểm tra toàn diện chương 3 – Đề số 5",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1P3FR72Iewzmet3Yg6gONhz-fTos1Hg2N",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1kO9quo7I2JbdxBvmUCxfQHHNy3qQ6WiB"
              }
            ]
          },
          {
            "num": 350,
            "title": "Đề kiểm tra toàn diện chương 3 – Đề số 6",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1fzR-6OPRjPrbuAoTZfexpsaXvwGni0Xt",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1i9NaVyk7cIvOll-oq5-d4Dz5m3nTrucc"
              }
            ]
          },
          {
            "num": 351,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 13",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1lkiBDmVMo4XQ1FFaLqLl0fLjuLDSWARz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1T7kiLPatCzHy3X5_QYFAFz4PHU1DNBtR"
              }
            ]
          },
          {
            "num": 352,
            "title": "[Đề kiểm tra toàn diện chương 1 – Đề số 14] – 2. [LIVE chữa] Đề kiểm tra toàn diện chương 1 – Đề số 14",
            "topicTitle": "Đề kiểm tra toàn diện chương 1 – Đề số 14",
            "videoId": "1N7iN0MTucGQfaXSsX6mdOsHy--8GvsCL",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1NHztknk5hy0ty8rDH8rkklupLNXe3GKa"
              }
            ]
          },
          {
            "num": 353,
            "title": "[Đề số 14] – 2.1. [LIVE chữa] Đề kiểm tra toàn diện chương 1 – Đề số 14 (P1)",
            "topicTitle": "Đề kiểm tra toàn diện chương 1 – Đề số 14",
            "videoId": "1UDkX6Pb9ayeWfROBrNfaJVzXAYQ7o7TH",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1NHztknk5hy0ty8rDH8rkklupLNXe3GKa"
              }
            ]
          },
          {
            "num": 354,
            "title": "[Đề số 14] – 2.2. [LIVE chữa] Đề kiểm tra toàn diện chương 1 – Đề số 14 (P2)",
            "topicTitle": "Đề kiểm tra toàn diện chương 1 – Đề số 14",
            "videoId": "1tKDtV0LIPa9t1vLUBSZLwQus1sSEvQVB",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1NHztknk5hy0ty8rDH8rkklupLNXe3GKa"
              }
            ]
          },
          {
            "num": 355,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 14",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Ss2suAFotCziCAEJ_6PLDETMhNLmA8LY",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1erX8S_NduIoEVGJgh-jzSJnKSu6plsyj"
              }
            ]
          },
          {
            "num": 356,
            "title": "Đề kiểm tra toàn diện chương 3 – Đề số 7",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1rZqirM_avYkgAZYDn5MPcMAcUjdgAgii",
            "durationSeconds": 4830,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1kmOtSP2dtK6-gx5s-Mg5TxODFYk_tCi_"
              }
            ]
          },
          {
            "num": 357,
            "title": "Đề kiểm tra toàn diện chương 3 – Đề số 8",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1Gm-YCWo2iDoD_gRHiCxPovnmQTGhU52i",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1W2Otxq_7yFpSHgKFJO4Jbk40cYx82Kpw"
              }
            ]
          },
          {
            "num": 358,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 15",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1dyLkDI8PyVtOffj_mMYefnLHBDOh0gWS",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1_pkX8nmbhNS6FI5VyD5MWNrfuXYrDRbn"
              }
            ]
          },
          {
            "num": 359,
            "title": "Đề kiểm tra toàn diện chương 1 – Đề số 16",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1X1JihVY80CmKv4uNdWjSEtQAkRp_rRID",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1g9PQAhz1uL3Qvaz2K0-5no7gOziqDhil"
              }
            ]
          },
          {
            "num": 360,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 15",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1EfnC7yvOZwUpdK-sYzUoJAPlhx-2zKby",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1DCjXcZBc3I2tl_gEu-zukwywo39VcfqU"
              }
            ]
          },
          {
            "num": 361,
            "title": "Đề kiểm tra toàn diện chương 2 – Đề số 16",
            "topicTitle": "z.1 ĐỀ TỔNG ÔN VÀ KIỂM TRA CÁC CHƯƠNG",
            "videoId": "1kVw-9hwAHZqu3HKT5NtTcQIOGJz128Zb",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1A6EDY_N5iaeO0Kdq-GSOgDjTmsJmvgZR"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_vl_vna_1_7",
        "title": "z.2 ÔN TẬP HỌC KÌ 1",
        "lessons": [
          {
            "num": 362,
            "title": "[Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12] - 1. Chữa đề ôn tập giữa học kì 1 – Đề số 1",
            "topicTitle": "Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12",
            "videoId": "11pyLzjOev-PT5JXp3pdD-wAjvYrLOqfz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xF851q_EwzSOcfRolEMNNT6EkyNerFq_"
              }
            ]
          },
          {
            "num": 363,
            "title": "[Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12] – 5. [Video bài giảng] Chữa đề ôn tập giữa học kì 1 – Đề số 5",
            "topicTitle": "Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12",
            "videoId": "1W_ofrqc8c8SpDmGOFfL5KRX0tp__kgOU",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xF851q_EwzSOcfRolEMNNT6EkyNerFq_"
              }
            ]
          },
          {
            "num": 364,
            "title": "[Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12] – 6. [Video bài giảng] Chữa đề ôn tập giữa học kì 1 – Đề số 6",
            "topicTitle": "Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12",
            "videoId": "1qq3kirR8Sf7b5WgvyyeshXPUaZcMV1yI",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xF851q_EwzSOcfRolEMNNT6EkyNerFq_"
              }
            ]
          },
          {
            "num": 365,
            "title": "[Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12] – 7. [Video bài giảng] Chữa đề ôn tập giữa học kì 1 – Đề số 7",
            "topicTitle": "Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12",
            "videoId": "1wNBuLsBSk76gcczP-BgWzBgUPUeEeX65",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xF851q_EwzSOcfRolEMNNT6EkyNerFq_"
              }
            ]
          },
          {
            "num": 366,
            "title": "[Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12] – 8. [Video bài giảng] Chữa đề ôn tập giữa học kì 1 – Đề số 8",
            "topicTitle": "Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12",
            "videoId": "1b7I9c3opsMCpW7StnQpeITIHZB5raZSc",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xF851q_EwzSOcfRolEMNNT6EkyNerFq_"
              }
            ]
          },
          {
            "num": 367,
            "title": "[Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12] – 9. [Video bài giảng] Chữa đề ôn tập giữa học kì 1 – Đề số 9",
            "topicTitle": "Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12",
            "videoId": "19zwk27iQQtOIOOGW9VyU_bFrtnMRLSFc",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xF851q_EwzSOcfRolEMNNT6EkyNerFq_"
              }
            ]
          },
          {
            "num": 368,
            "title": "[Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12] – 10. [Video bài giảng] Chữa đề ôn tập giữa học kì 1 – Đề số 10",
            "topicTitle": "Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12",
            "videoId": "10sD4fqHJIzbg5cNOk6VmtyaXZgLgXbzU",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xF851q_EwzSOcfRolEMNNT6EkyNerFq_"
              }
            ]
          },
          {
            "num": 369,
            "title": "[Vật Lí 12] - Chữa Đề Kiểm Tra Giữa Kì I - Đề Số 2 - Thầy VNA",
            "topicTitle": "Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12",
            "videoId": "1-mNLRr8GNtFUqnmpA_IOxwnNTjWY_JTv",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xF851q_EwzSOcfRolEMNNT6EkyNerFq_"
              }
            ]
          },
          {
            "num": 370,
            "title": "[Vật Lí 12] - Chữa Đề Kiểm Tra Giữa Kì I - Đề Số 3 - Thầy VNA",
            "topicTitle": "Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12",
            "videoId": "1OJPVxVaiviXQaERMY1vS9V1sEdI-rGmW",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xF851q_EwzSOcfRolEMNNT6EkyNerFq_"
              }
            ]
          },
          {
            "num": 371,
            "title": "[Vật Lí 12] - Chữa Đề Kiểm Tra Giữa Kì I - Đề Số 4 - Thầy VNA",
            "topicTitle": "Bộ 10 đề trúng tủ giữa học kì 1 – Vật lí 12",
            "videoId": "1r-yOpx-R9UXPXGVicZewKZQ8Q5PmLV7t",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1xF851q_EwzSOcfRolEMNNT6EkyNerFq_"
              }
            ]
          },
          {
            "num": 372,
            "title": "[Bộ tài liệu ôn tập cuối học kì 1] – 1. [Video bài giảng] Chữa đề trúng tủ cuối học kì 1 – Đề số 1",
            "topicTitle": "Bộ tài liệu ôn tập cuối học kì 1 - Vật lí 12",
            "videoId": "1Vc-Q2NfYeYr8b-jColWEv5sr0O0mGZKd",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1SREVp2vz8QxUPdRHO4RUT0hb1fRwJJ5Y"
              },
              {
                "label": "Tài liệu 2",
                "id": "1ucDc2cRk4AtzaWRrORaGcYRFmrVyeqXf"
              },
              {
                "label": "Tài liệu 3",
                "id": "1YLRrLDvoLRPzB_h4H5racSon0T0n7wNx"
              },
              {
                "label": "Tài liệu 4",
                "id": "11fepIakYdFQHa2lbazaSn7WOx1Hi4FGi"
              }
            ]
          },
          {
            "num": 373,
            "title": "[Bộ tài liệu ôn tập cuối học kì 1] – 2. [Video bài giảng] Chữa đề trúng tủ cuối học kì 1 – Đề số 2",
            "topicTitle": "Bộ tài liệu ôn tập cuối học kì 1 - Vật lí 12",
            "videoId": "1JPh4barT0EXv5QRbiiHHTet1Cg8w_m3q",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1SREVp2vz8QxUPdRHO4RUT0hb1fRwJJ5Y"
              },
              {
                "label": "Tài liệu 2",
                "id": "1ucDc2cRk4AtzaWRrORaGcYRFmrVyeqXf"
              },
              {
                "label": "Tài liệu 3",
                "id": "1YLRrLDvoLRPzB_h4H5racSon0T0n7wNx"
              },
              {
                "label": "Tài liệu 4",
                "id": "11fepIakYdFQHa2lbazaSn7WOx1Hi4FGi"
              }
            ]
          },
          {
            "num": 374,
            "title": "[Bộ tài liệu ôn tập cuối học kì 1] – 3. [Video bài giảng] Chữa đề trúng tủ cuối học kì 1 – Đề số 3",
            "topicTitle": "Bộ tài liệu ôn tập cuối học kì 1 - Vật lí 12",
            "videoId": "1dKP7tRUebcqxJbGKRJRje5y-sJUTagot",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1SREVp2vz8QxUPdRHO4RUT0hb1fRwJJ5Y"
              },
              {
                "label": "Tài liệu 2",
                "id": "1ucDc2cRk4AtzaWRrORaGcYRFmrVyeqXf"
              },
              {
                "label": "Tài liệu 3",
                "id": "1YLRrLDvoLRPzB_h4H5racSon0T0n7wNx"
              },
              {
                "label": "Tài liệu 4",
                "id": "11fepIakYdFQHa2lbazaSn7WOx1Hi4FGi"
              }
            ]
          },
          {
            "num": 375,
            "title": "[Bộ tài liệu ôn tập cuối học kì 1] – 4. [Video bài giảng] Chữa 200 câu lí thuyết chống sai ngu cuối học kì 1 (buổi 1)",
            "topicTitle": "Bộ tài liệu ôn tập cuối học kì 1 - Vật lí 12",
            "videoId": "1dMkrg0NNfIIUVSBBVPrlLbM9BwDFbbg_",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1SREVp2vz8QxUPdRHO4RUT0hb1fRwJJ5Y"
              },
              {
                "label": "Tài liệu 2",
                "id": "1ucDc2cRk4AtzaWRrORaGcYRFmrVyeqXf"
              },
              {
                "label": "Tài liệu 3",
                "id": "1YLRrLDvoLRPzB_h4H5racSon0T0n7wNx"
              },
              {
                "label": "Tài liệu 4",
                "id": "11fepIakYdFQHa2lbazaSn7WOx1Hi4FGi"
              }
            ]
          },
          {
            "num": 376,
            "title": "[Bộ tài liệu ôn tập cuối học kì 1] – 5. [Video bài giảng] Chữa 200 câu lí thuyết chống sai ngu cuối học kì 1 (buổi 2)",
            "topicTitle": "Bộ tài liệu ôn tập cuối học kì 1 - Vật lí 12",
            "videoId": "1K-VnDIgRR-JM-nwIgEEG37ZG1YZuntBz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1SREVp2vz8QxUPdRHO4RUT0hb1fRwJJ5Y"
              },
              {
                "label": "Tài liệu 2",
                "id": "1ucDc2cRk4AtzaWRrORaGcYRFmrVyeqXf"
              },
              {
                "label": "Tài liệu 3",
                "id": "1YLRrLDvoLRPzB_h4H5racSon0T0n7wNx"
              },
              {
                "label": "Tài liệu 4",
                "id": "11fepIakYdFQHa2lbazaSn7WOx1Hi4FGi"
              }
            ]
          },
          {
            "num": 377,
            "title": "[Bộ tài liệu ôn tập cuối học kì 1] – 6. [Video bài giảng] Chữa 200 câu lí thuyết chống sai ngu cuối học kì 1 (buổi 3)",
            "topicTitle": "Bộ tài liệu ôn tập cuối học kì 1 - Vật lí 12",
            "videoId": "1VX4QB4vubAowGJ2Hu77Kp0fpKFnVMlBd",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1SREVp2vz8QxUPdRHO4RUT0hb1fRwJJ5Y"
              },
              {
                "label": "Tài liệu 2",
                "id": "1ucDc2cRk4AtzaWRrORaGcYRFmrVyeqXf"
              },
              {
                "label": "Tài liệu 3",
                "id": "1YLRrLDvoLRPzB_h4H5racSon0T0n7wNx"
              },
              {
                "label": "Tài liệu 4",
                "id": "11fepIakYdFQHa2lbazaSn7WOx1Hi4FGi"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "vna_2",
    "groupTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
    "sourceSlug": "vat-ly-ly-thay-vu-ngoc-anh-mapstudy-2k9--live-m-tien-trinh-nghieng-cuu-vat-ly",
    "chapters": [
      {
        "id": "ch_vl_vna_2_1",
        "title": "LIVE M — Tiến trình Nghiên cứu Vật lí",
        "lessons": [
          {
            "num": 1,
            "title": "Mục tiêu của khóa nghiên cứu vật lí",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1TOUfeqsLaZxb0QsK1X08wlv0s4mqRFOR",
            "durationSeconds": 1092,
            "docs": []
          },
          {
            "num": 2,
            "title": "Năng lực tìm hiểu thế giới tự nhiên dưới góc độ vật lí",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1vzghqkaRL718Va60SAXhUU5yznE6DlF1",
            "durationSeconds": 2108,
            "docs": []
          },
          {
            "num": 3,
            "title": "Lịch sử tiến trình tìm hiểu vật lí",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1i-M-al_u9fkYSL1BjikP2DsN4bieCPPz",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 4,
            "title": "Bài 03 – Quan sát và Đo lường trong tiến trình tìm hiểu vật lí",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1cC44Yv6WkAnVgcIRSGopQnWrEQHMQiQo",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1-CJx2Movve3EKLYQwL5RxZJZSfiMvbzX"
              }
            ]
          },
          {
            "num": 5,
            "title": "Vận dụng tiến trình tìm hiểu Vật lí",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "143iO9YsuIEXeFYDIvQHmtRZGpIPtu0vP",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 6,
            "title": "Triển khai tiến trình và biên soạn câu hỏi tiến trình",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "13rKspTNWPqxsUcA6U9Cmrr22PMfi0-1E",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1ukgCbZ4VIX2ldwS7-eFRI98A0adp3BRT"
              }
            ]
          },
          {
            "num": 7,
            "title": "Tìm hiểu quá trình chuyển thể của chất",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1_zPmFCWmgzJlQWI_6dQ95f3BWZ6n5HAI",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 8,
            "title": "Tìm hiểu quá trình trao đổi nhiệt và xác định nhiệt dung riêng",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "11JuuaejRVwE1MO2VNW3q7G85SiTPp1Dc",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 9,
            "title": "Tìm hiểu quá trình nóng chảy và xác định nhiệt nóng chảy riêng",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "18ykNAHBspvGIU3AWtQv2qSPCmbTXu55Q",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 10,
            "title": "Tìm hiểu quá trình sôi và xác định nhiệt hóa hơi riêng",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "17jXV3Vt7FTe01LQbgxlDfpfqOz-pCWnl",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 11,
            "title": "Tìm hiểu quá trình trao đổi nhiệt giữa hai lượng chất",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "15-b1hVwriGRScAUPsw05Z3YSEl4L_u0H",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 12,
            "title": "Tìm hiểu quá trình biến đổi đẳng nhiệt của chất khí",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1SsQSO-Lxk4rq-m72g0MvLDlHR-NU9Xhi",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 13,
            "title": "Tìm hiểu quá trình biến đổi đẳng áp của chất khí",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1eGAvwCCkRa-wElWMIBngoyjL0x8w-_7V",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 14,
            "title": "Tìm hiểu quá trình biến đổi đẳng tích của chất khí",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1uoC262YFbRUdcuY1WpjjiXGJ8xnA66pd",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 15,
            "title": "Câu hỏi tiến trình nâng cao về Nhiệt học",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1zoeSU8Qcp14KLpwPj_WLd_VEeAQOQZK_",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 16,
            "title": "Tìm hiểu về Công, Nhiệt, và sự biến đổi Nội năng",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "13qTNroIwnj0Lf5E0EeURf-d742ttcGsf",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 17,
            "title": "Một số tiến trình tìm hiểu nâng cao về Nhiệt học",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "17GzbwFMXm_ibT6czmQ1tlSS9am_l9vdE",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 18,
            "title": "Tìm hiểu tương tác từ và trường từ",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1x--7GN1_SUwLkjo3tFgNyVu6fWoEmXKJ",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 19,
            "title": "Tìm hiểu hiện tượng cảm ứng điện từ",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1FFfqtEqrHu77MKU-51NlcrMTl1P6XvgB",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 20,
            "title": "Câu hỏi tiến trình nhiệt nâng cao (P2)",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1J0R0j_GKSBMIAVcFx3rglyWfgKl5mZTe",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 21,
            "title": "Một số tiến trình Vật lí 10 và Vật lí 11",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "17ZbdF9Rls6OvwnJTQoE98RyLGeMg0TmN",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 22,
            "title": "Một số câu hỏi mở rộng và nâng cao",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1eW6w13_FqvYJA1LxSZn34HqIPfOo7FFA",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 23,
            "title": "Tìm hiểu hiện tượng cảm ứng điện từ",
            "topicTitle": "LIVE M — Tiến trình Nghiên cứu Vật lí",
            "videoId": "1Th-sJ94h_d2OyqYE3SX2cwya5APM9T3A",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 24,
            "title": "[Buổi 05] – 1. [Video bài giảng] Tìm hiểu trường từ và xác định cảm ứng từ",
            "topicTitle": "z. CHINH PHỤC CÂU HỎI TIẾN TRÌNH TÌM HIỂU VẬT LÍ",
            "videoId": "11rEVIgFSd5jiezyn_jw09eI2H27KQVeN",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 25,
            "title": "[Buổi 06] – 1. [Video bài giảng] Tìm hiểu lực từ tác dụng lên dòng diện và điện tích chuyển động",
            "topicTitle": "z. CHINH PHỤC CÂU HỎI TIẾN TRÌNH TÌM HIỂU VẬT LÍ",
            "videoId": "1iqKaTAJPUrzVigdmHxLDX56hj9BKlf4E",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 26,
            "title": "Buổi 1 – Chinh phục câu hỏi tiến trình tìm hiểu vật lí",
            "topicTitle": "z. CHINH PHỤC CÂU HỎI TIẾN TRÌNH TÌM HIỂU VẬT LÍ",
            "videoId": "18Qd4B8oP4Afdu7rSDVG86S4XoQPPfxws",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 27,
            "title": "Buổi 2 – Vận dụng tiến trình tìm hiểu vật lí",
            "topicTitle": "z. CHINH PHỤC CÂU HỎI TIẾN TRÌNH TÌM HIỂU VẬT LÍ",
            "videoId": "1l0d5KjP1wexvuy1KHAFqlCu2OZ7C-Yjc",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 28,
            "title": "Buổi 3 – Tìm hiểu quá trình nóng chảy và xác định nhiệt nóng chảy riêng",
            "topicTitle": "z. CHINH PHỤC CÂU HỎI TIẾN TRÌNH TÌM HIỂU VẬT LÍ",
            "videoId": "1OA2zoaGmYh_JpCPH6nJu1eShh1loTFbw",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 29,
            "title": "Buổi 4 – Tìm hiểu quá trình trao đổi nhiệt và xác định các thông số liên quan",
            "topicTitle": "z. CHINH PHỤC CÂU HỎI TIẾN TRÌNH TÌM HIỂU VẬT LÍ",
            "videoId": "1i5SYY_Ggj0KjRIEdgjkqLlTI7G9BTPUN",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      }
    ]
  },
  {
    "key": "vna_3",
    "groupTitle": "SÁCH — Tinh hoa Lí thuyết",
    "sourceSlug": "vat-ly-ly-thay-vu-ngoc-anh-mapstudy-2k9--sach-tinh-hoa-li-thuyet",
    "chapters": [
      {
        "id": "ch_vl_vna_3_1",
        "title": "BÀI HỌC & TÀI LIỆU CHUNG",
        "lessons": [
          {
            "num": 1,
            "title": "SÁCH TINH HOA LÍ THUYẾT",
            "topicTitle": "BÀI HỌC & TÀI LIỆU CHUNG",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1949OE9eyT3DbbvJR7taxMaUHLmOv2pr5"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_vl_vna_3_2",
        "title": "Tổng ôn chương trình 10 (Đề 1-10)",
        "lessons": [
          {
            "num": 2,
            "title": "[Tổng ôn chương trình 10] – 1. Bộ đề tinh hoa lí thuyết – Đề số 1",
            "topicTitle": "Tổng ôn chương trình 10",
            "videoId": "1tfma02wxVq094R0VpgscpuUaeLIkGImU",
            "durationSeconds": 2018,
            "docs": []
          },
          {
            "num": 3,
            "title": "[Tổng ôn chương trình 10] – 2. Bộ đề tinh hoa lí thuyết – Đề số 2",
            "topicTitle": "Tổng ôn chương trình 10",
            "videoId": "1I5JWU0piv3ktY2Hbo44RNuGS37Zw5MgF",
            "durationSeconds": 1882,
            "docs": []
          },
          {
            "num": 4,
            "title": "[Tổng ôn chương trình 10] – 3. Bộ đề tinh hoa lí thuyết – Đề số 3",
            "topicTitle": "Tổng ôn chương trình 10",
            "videoId": "1NZ54pRJ5M58KLg8UlFPUvm_NUylH3ibx",
            "durationSeconds": 1879,
            "docs": []
          },
          {
            "num": 5,
            "title": "[Tổng ôn chương trình 10] – 4. Bộ đề tinh hoa lí thuyết – Đề số 4",
            "topicTitle": "Tổng ôn chương trình 10",
            "videoId": "1rRPbmLHdzCJgcEMzgOC0mKy0uTrOmrH4",
            "durationSeconds": 1989,
            "docs": []
          },
          {
            "num": 6,
            "title": "[Tổng ôn chương trình 10] – 5. Bộ đề tinh hoa lí thuyết – Đề số 5",
            "topicTitle": "Tổng ôn chương trình 10",
            "videoId": "1wGyN2heSllyJfotBbLNa54vJRJoRYcSx",
            "durationSeconds": 1520,
            "docs": []
          },
          {
            "num": 7,
            "title": "[Tổng ôn chương trình 10] – 6. Bộ đề tinh hoa lí thuyết – Đề số 6",
            "topicTitle": "Tổng ôn chương trình 10",
            "videoId": "1V--rfiDeXPvJNa_mW3Wk7Z9TCQdyBlwb",
            "durationSeconds": 1153,
            "docs": []
          },
          {
            "num": 8,
            "title": "[Tổng ôn chương trình 10] – 7. Bộ đề tinh hoa lí thuyết – Đề số 7",
            "topicTitle": "Tổng ôn chương trình 10",
            "videoId": "1_quPMErAGeUFHgPJ-NcEP8UgiaMpfawM",
            "durationSeconds": 1554,
            "docs": []
          },
          {
            "num": 9,
            "title": "[Tổng ôn chương trình 10] – 8. Bộ đề tinh hoa lí thuyết – Đề số 8",
            "topicTitle": "Tổng ôn chương trình 10",
            "videoId": "1JvykvLzb742lsv0iqpcRDOJV14cznoIM",
            "durationSeconds": 1481,
            "docs": []
          },
          {
            "num": 10,
            "title": "[Tổng ôn chương trình 10] – 9. Bộ đề tinh hoa lí thuyết – Đề số 9",
            "topicTitle": "Tổng ôn chương trình 10",
            "videoId": "1XpG7n64MNVNGBf_uI0Y3m-ZGV2TINPw1",
            "durationSeconds": 1184,
            "docs": []
          },
          {
            "num": 11,
            "title": "[Tổng ôn chương trình 10] – 10. Bộ đề tinh hoa lí thuyết – Đề số 10",
            "topicTitle": "Tổng ôn chương trình 10",
            "videoId": "1h_M6O_C8z3rFN2gDyyb7TPC35-YZ2Mgv",
            "durationSeconds": 1444,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_3_3",
        "title": "Tổng ôn chương trình 11 (Đề 11-20)",
        "lessons": [
          {
            "num": 12,
            "title": "[Tổng ôn chương trình 11] – 1. Bộ đề tinh hoa lí thuyết – Đề số 11 (Phần 1)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1fZleJLKSJUWHq-7-UDWlL_k2eMr-o3v6",
            "durationSeconds": 557,
            "docs": []
          },
          {
            "num": 13,
            "title": "[Tổng ôn chương trình 11] – 2. Bộ đề tinh hoa lí thuyết – Đề số 11 (Phần 2)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1i5-3Qrhbmo6BiP26v0Tzcd4IYBh85_N8",
            "durationSeconds": 428,
            "docs": []
          },
          {
            "num": 14,
            "title": "[Tổng ôn chương trình 11] – 3. Bộ đề tinh hoa lí thuyết – Đề số 12 (Phần 1)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "12lTwqfnHgF7ZtRaXBemRggg6h7ox9mOB",
            "durationSeconds": 474,
            "docs": []
          },
          {
            "num": 15,
            "title": "[Tổng ôn chương trình 11] – 4. Bộ đề tinh hoa lí thuyết – Đề số 12 (Phần 2)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1C0aUhl-2fV-qSFtjL_24ryMyhm_by7qC",
            "durationSeconds": 686,
            "docs": []
          },
          {
            "num": 16,
            "title": "[Tổng ôn chương trình 11] – 5. Bộ đề tinh hoa lí thuyết – Đề số 13 (Phần 1)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1PUZn98j0F9rKY7GK5_81tjntO9ifopOh",
            "durationSeconds": 915,
            "docs": []
          },
          {
            "num": 17,
            "title": "[Tổng ôn chương trình 11] – 6. Bộ đề tinh hoa lí thuyết – Đề số 13 (Phần 2)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1DzOH9Jjq2BbDo8sa-el4fh69EiN5bKXU",
            "durationSeconds": 488,
            "docs": []
          },
          {
            "num": 18,
            "title": "[Tổng ôn chương trình 11] – 7. Bộ đề tinh hoa lí thuyết – Đề số 14 (Phần 1)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1FfgaACZjX0t8ErYWYk7A8hrYLmNqP3cZ",
            "durationSeconds": 443,
            "docs": []
          },
          {
            "num": 19,
            "title": "[Tổng ôn chương trình 11] – 8. Bộ đề tinh hoa lí thuyết – Đề số 14 (Phần 2)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1zXjjq45u25-5iaOMOqhR8v7UdoRXIOU6",
            "durationSeconds": 862,
            "docs": []
          },
          {
            "num": 20,
            "title": "[Tổng ôn chương trình 11] – 9. Bộ đề tinh hoa lí thuyết – Đề số 15 (Phần 1)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1O9vbcAsVWkb0zD2FTd7yS84u769JBy2q",
            "durationSeconds": 726,
            "docs": []
          },
          {
            "num": 21,
            "title": "[Tổng ôn chương trình 11] – 10. Bộ đề tinh hoa lí thuyết – Đề số 15 (Phần 2)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1wbBbwHe0nj5LCw--XULcarKSXllVYkKS",
            "durationSeconds": 671,
            "docs": []
          },
          {
            "num": 22,
            "title": "[Tổng ôn chương trình 11] – 11. Bộ đề tinh hoa lí thuyết – Đề số 16 (Phần 1)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1zbUpGb6-5B4XPcK4uK1f3YD2Xmr9R-vu",
            "durationSeconds": 595,
            "docs": []
          },
          {
            "num": 23,
            "title": "[Tổng ôn chương trình 11] – 12. Bộ đề tinh hoa lí thuyết – Đề số 16 (Phần 2)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "18T6vKCOQwLYc3_RBTh9GgzFTnXKsgput",
            "durationSeconds": 388,
            "docs": []
          },
          {
            "num": 24,
            "title": "[Tổng ôn chương trình 11] – 13. Bộ đề tinh hoa lí thuyết – Đề số 17 (Phần 1)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1gSrDudA7lKwIIj8bm9orYrDPykeyhGmU",
            "durationSeconds": 518,
            "docs": []
          },
          {
            "num": 25,
            "title": "[Tổng ôn chương trình 11] – 14. Bộ đề tinh hoa lí thuyết – Đề số 17 (Phần 2)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1ONDfRyM6olaxq95vH2v_LThrf8hvsbrY",
            "durationSeconds": 263,
            "docs": []
          },
          {
            "num": 26,
            "title": "[Tổng ôn chương trình 11] – 15. Bộ đề tinh hoa lí thuyết – Đề số 18 (Phần 1)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "18DWi7uNhF3QaPZ3ILCfKXLq73JS0mqE6",
            "durationSeconds": 586,
            "docs": []
          },
          {
            "num": 27,
            "title": "[Tổng ôn chương trình 11] – 16. Bộ đề tinh hoa lí thuyết – Đề số 18 (Phần 2)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1wQOBqQS6ySm0BNKmv5VERerkfymtVymM",
            "durationSeconds": 282,
            "docs": []
          },
          {
            "num": 28,
            "title": "[Tổng ôn chương trình 11] – 17. Bộ đề tinh hoa lí thuyết – Đề số 19 (Phần 1)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1fQcWsJmEeaA5SJIv5SbtngwarWqPxmBp",
            "durationSeconds": 462,
            "docs": []
          },
          {
            "num": 29,
            "title": "[Tổng ôn chương trình 11] – 18. Bộ đề tinh hoa lí thuyết – Đề số 19 (Phần 2)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "116eONU7RvP9RUAxXLdpvg5OM_aQUSK7L",
            "durationSeconds": 461,
            "docs": []
          },
          {
            "num": 30,
            "title": "[Tổng ôn chương trình 11] – 19. Bộ đề tinh hoa lí thuyết – Đề số 20 (Phần 1)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1ZbJtmOKV0Z93WTOWCmS395ZHN8PU7Y-o",
            "durationSeconds": 575,
            "docs": []
          },
          {
            "num": 31,
            "title": "[Tổng ôn chương trình 11] – 20. Bộ đề tinh hoa lí thuyết – Đề số 20 (Phần 2)",
            "topicTitle": "Tổng ôn chương trình 11",
            "videoId": "1M3Tv73vpsTRjDCHjRb3ruMjQkBnlrRjf",
            "durationSeconds": 492,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_3_4",
        "title": "Tổng ôn vật lí nhiệt (Đề 21 – 30)",
        "lessons": [
          {
            "num": 32,
            "title": "[Đề 21 – 30] – 1. Bộ đề tinh hoa lí thuyết – Đề 21",
            "topicTitle": "Đề 21 – 30",
            "videoId": "1cd1FfkdSKhTbcF-Nu0QhPIW7rnh9GsPY",
            "durationSeconds": 2009,
            "docs": []
          },
          {
            "num": 33,
            "title": "[Đề 21 – 30] – 2. Bộ đề tinh hoa lí thuyết – Đề 22",
            "topicTitle": "Đề 21 – 30",
            "videoId": "1NzY1kOV42a4V2jWWHtG8iJIcI31eeSml",
            "durationSeconds": 2090,
            "docs": []
          },
          {
            "num": 34,
            "title": "[Đề 21 – 30] – 3. Bộ đề tinh hoa lí thuyết – Đề 23",
            "topicTitle": "Đề 21 – 30",
            "videoId": "1wMV8vE1ZUeASyv6IJIY55wsgISCygZXC",
            "durationSeconds": 1125,
            "docs": []
          },
          {
            "num": 35,
            "title": "[Đề 21 – 30] – 4. Bộ đề tinh hoa lí thuyết – Đề 24",
            "topicTitle": "Đề 21 – 30",
            "videoId": "1FMxjbzfSQUsaC8copQs6hsWnBwK7cUZc",
            "durationSeconds": 1457,
            "docs": []
          },
          {
            "num": 36,
            "title": "[Đề 21 – 30] – 5. Bộ đề tinh hoa lí thuyết – Đề 25",
            "topicTitle": "Đề 21 – 30",
            "videoId": "1azggRmI1vU_5gkyFAGpjhIZZ-d9OWrHY",
            "durationSeconds": 1391,
            "docs": []
          },
          {
            "num": 37,
            "title": "[Đề 21 – 30] – 6. Bộ đề tinh hoa lí thuyết – Đề 26",
            "topicTitle": "Đề 21 – 30",
            "videoId": "1FdFvBD8oKze3h_FIbchGb59qjxjPU5TG",
            "durationSeconds": 1562,
            "docs": []
          },
          {
            "num": 38,
            "title": "[Đề 21 – 30] – 7. Bộ đề tinh hoa lí thuyết – Đề 27",
            "topicTitle": "Đề 21 – 30",
            "videoId": "17gIlMtTrJ2wrGEMg7hcXbwwUOKxcQKAV",
            "durationSeconds": 1516,
            "docs": []
          },
          {
            "num": 39,
            "title": "[Đề 21 – 30] – 8. Bộ đề tinh hoa lí thuyết – Đề 28",
            "topicTitle": "Đề 21 – 30",
            "videoId": "1P4rrKdUGIvpT7L2H6hWa7s2kgSGOBHie",
            "durationSeconds": 1612,
            "docs": []
          },
          {
            "num": 40,
            "title": "[Đề 21 – 30] – 9. Bộ đề tinh hoa lí thuyết – Đề 29",
            "topicTitle": "Đề 21 – 30",
            "videoId": "1pxSLsbZq1bndbya3Xdh6Zp7nqa9UhnQF",
            "durationSeconds": 2036,
            "docs": []
          },
          {
            "num": 41,
            "title": "[Đề 21 – 30] – 10. Bộ đề tinh hoa lí thuyết – Đề 30",
            "topicTitle": "Đề 21 – 30",
            "videoId": "1YczpAOCPUvOSxo_VoUY4BDS5-D4XlLKh",
            "durationSeconds": 1145,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_3_5",
        "title": "Tổng ôn khí lí tưởng (Đề 31–40)",
        "lessons": [
          {
            "num": 42,
            "title": "[Tổng ôn khí lí tưởng (Đề 31–40)] – 1. Bộ đề tinh hoa lí thuyết – Đề 31",
            "topicTitle": "Tổng ôn khí lí tưởng (Đề 31–40)",
            "videoId": "1AvRlebhR1WmrXRiz_1tgxunxpfrz7OM4",
            "durationSeconds": 1823,
            "docs": []
          },
          {
            "num": 43,
            "title": "[Tổng ôn khí lí tưởng (Đề 31–40)] – 2. Bộ đề tinh hoa lí thuyết – Đề 32",
            "topicTitle": "Tổng ôn khí lí tưởng (Đề 31–40)",
            "videoId": "1TpTyJo2mElXUsyEnuHMQWvu5E67WSM3q",
            "durationSeconds": 2107,
            "docs": []
          },
          {
            "num": 44,
            "title": "[Tổng ôn khí lí tưởng (Đề 31–40)] – 3. Bộ đề tinh hoa lí thuyết – Đề 33",
            "topicTitle": "Tổng ôn khí lí tưởng (Đề 31–40)",
            "videoId": "1XNQ8kZkgmtJ_hWgQ6LVYBxSr-hnUezfe",
            "durationSeconds": 1741,
            "docs": []
          },
          {
            "num": 45,
            "title": "[Tổng ôn khí lí tưởng (Đề 31–40)] – 4. Bộ đề tinh hoa lí thuyết – Đề 34",
            "topicTitle": "Tổng ôn khí lí tưởng (Đề 31–40)",
            "videoId": "1UpgNCkXxw_uibkbu6I0thr_Qav0e_Huw",
            "durationSeconds": 1794,
            "docs": []
          },
          {
            "num": 46,
            "title": "[Tổng ôn khí lí tưởng (Đề 31–40)] – 5. Bộ đề tinh hoa lí thuyết – Đề 35",
            "topicTitle": "Tổng ôn khí lí tưởng (Đề 31–40)",
            "videoId": "1pHT6IoCjSRPoXr2WLfCwBEavvpGqlLEi",
            "durationSeconds": 1263,
            "docs": []
          },
          {
            "num": 47,
            "title": "[Tổng ôn khí lí tưởng (Đề 31–40)] – 6. Bộ đề tinh hoa lí thuyết – Đề 36",
            "topicTitle": "Tổng ôn khí lí tưởng (Đề 31–40)",
            "videoId": "1wUUz_HjFRQYc6cmYvPLe3i2e1jP-jGT2",
            "durationSeconds": 1376,
            "docs": []
          },
          {
            "num": 48,
            "title": "[Tổng ôn khí lí tưởng (Đề 31–40)] – 7. Bộ đề tinh hoa lí thuyết – Đề 37",
            "topicTitle": "Tổng ôn khí lí tưởng (Đề 31–40)",
            "videoId": "1lXZWcZGm2ayqA7EjO9aVAsiwWEEYFyB9",
            "durationSeconds": 1575,
            "docs": []
          },
          {
            "num": 49,
            "title": "[Tổng ôn khí lí tưởng (Đề 31–40)] – 8. Bộ đề tinh hoa lí thuyết – Đề 38",
            "topicTitle": "Tổng ôn khí lí tưởng (Đề 31–40)",
            "videoId": "1q6_FsVID-wlIKElS9k-xfatfOtXxNxiT",
            "durationSeconds": 1746,
            "docs": []
          },
          {
            "num": 50,
            "title": "[Tổng ôn khí lí tưởng (Đề 31–40)] – 9. Bộ đề tinh hoa lí thuyết – Đề 39",
            "topicTitle": "Tổng ôn khí lí tưởng (Đề 31–40)",
            "videoId": "1OY9ZoTSWkeMb0XzIcuxTqj5Hnqh0xa7K",
            "durationSeconds": 1675,
            "docs": []
          },
          {
            "num": 51,
            "title": "[Tổng ôn khí lí tưởng (Đề 31–40)] – 10. Bộ đề tinh hoa lí thuyết – Đề 40",
            "topicTitle": "Tổng ôn khí lí tưởng (Đề 31–40)",
            "videoId": "1OY9ZoTSWkeMb0XzIcuxTqj5Hnqh0xa7K",
            "durationSeconds": 1675,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_3_6",
        "title": "Bài giảng lí thuyết cơ bản khí lí tưởng",
        "lessons": [
          {
            "num": 52,
            "title": "[Bài giảng lí thuyết cơ bản khí lí tưởng] – 1. [Video bài giảng] Bài 1 – Mô hình động học phân tử chất khí",
            "topicTitle": "Bài giảng lí thuyết cơ bản khí lí tưởng",
            "videoId": "1-Ani5dX59-2x51uAGH-yHObNh0UGieN8",
            "durationSeconds": 1307,
            "docs": []
          },
          {
            "num": 53,
            "title": "[Bài giảng lí thuyết cơ bản khí lí tưởng] – 2. [Video bài giảng] Bài 2 – Định luật Boyle",
            "topicTitle": "Bài giảng lí thuyết cơ bản khí lí tưởng",
            "videoId": "1AP9L_K6GGj0u4Ml6iNUmCHAA964jftxZ",
            "durationSeconds": 1043,
            "docs": []
          },
          {
            "num": 54,
            "title": "[Bài giảng lí thuyết cơ bản khí lí tưởng] – 3. [Video bài giảng] Bài 3 – Định luật Charles",
            "topicTitle": "Bài giảng lí thuyết cơ bản khí lí tưởng",
            "videoId": "1JXqLDBCF17aJfPb5vkOrbJ77IJRtx5G5",
            "durationSeconds": 1338,
            "docs": []
          },
          {
            "num": 55,
            "title": "[Bài giảng lí thuyết cơ bản khí lí tưởng] – 4. [Video bài giảng] Bài 4 – Quá trình đẳng tích",
            "topicTitle": "Bài giảng lí thuyết cơ bản khí lí tưởng",
            "videoId": "1702Sp03Me1F4XuCdwHP6pBCI8QrAyOJ0",
            "durationSeconds": 887,
            "docs": []
          },
          {
            "num": 56,
            "title": "[Bài giảng lí thuyết cơ bản khí lí tưởng] – 5. [Video bài giảng] Bài 5 – Phương trình trạng thái của khí lí tưởng",
            "topicTitle": "Bài giảng lí thuyết cơ bản khí lí tưởng",
            "videoId": "1Q4VZ1HKxmt714J2EMz3TOiHkvwL1qzDy",
            "durationSeconds": 666,
            "docs": []
          },
          {
            "num": 57,
            "title": "[Bài giảng lí thuyết cơ bản khí lí tưởng] – 6. [Video bài giảng] Bài 6 – Quan hệ giữa động năng phân tử và nhiệt độ",
            "topicTitle": "Bài giảng lí thuyết cơ bản khí lí tưởng",
            "videoId": "1BXtW5zWnvpnQWVhvXFR6y9T8-G9iRE60",
            "durationSeconds": 891,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_3_7",
        "title": "Bài giảng lí thuyết cơ bản từ trường",
        "lessons": [
          {
            "num": 58,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 1. [Video bài giảng] Bài 1 – Từ trường – Đường sức từ (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1EB5Bh5iRSzcnP0UubT2ibKYg5-WCsFvh",
            "durationSeconds": 1353,
            "docs": []
          },
          {
            "num": 59,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 2. [Video bài giảng] Bài 1 – Từ trường – Đường sức từ (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "16ADNcl6h763NY43nTfvIUTlveSChqghI",
            "durationSeconds": 854,
            "docs": []
          },
          {
            "num": 60,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 3. [Video bài giảng] Bài 1 – Từ trường – Đường sức từ (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1yn7T52oDtw0peZo8t0GTWDA7q-lCMJdW",
            "durationSeconds": 798,
            "docs": []
          },
          {
            "num": 61,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 4. [Video bài giảng] Bài 2 – Từ trường của dây dẫn có hình dạng đặc biệt (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1vS47CYLrBSJqIbxcA5ppyujabxkI6MVZ",
            "durationSeconds": 3406,
            "docs": []
          },
          {
            "num": 62,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 5. [Video bài giảng] Bài 2 – Từ trường của dây dẫn có hình dạng đặc biệt (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "17XoEtwRSg9KUIhMWXnefYq3pvPSlYugl",
            "durationSeconds": 510,
            "docs": []
          },
          {
            "num": 63,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 6. [Video bài giảng] Bài 2 – Từ trường của dây dẫn có hình dạng đặc biệt (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1AjF6-FUzC-cfLjNXicZDhLJK7Gfporsq",
            "durationSeconds": 1242,
            "docs": []
          },
          {
            "num": 64,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 7. [Video bài giảng] Bài 4 – Lực từ tác dụng lên đoạn dây dẫn thẳng (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1fLk46hICUoiV5WPkvk8kJGvNi_74ZBCd",
            "durationSeconds": 4053,
            "docs": []
          },
          {
            "num": 65,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 8. [Video bài giảng] Bài 4 – Lực từ tác dụng lên đoạn dây dẫn thẳng (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1K8r4yg3sxb68swzXOw9HmV_uYhT8_bHr",
            "durationSeconds": 2241,
            "docs": []
          },
          {
            "num": 66,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 9. [Video bài giảng] Bài 4 – Lực từ tác dụng lên đoạn dây dẫn thẳng (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1j4MJ9i6lgyYn14u1DeeS3ZUjUusqLCSw",
            "durationSeconds": 3077,
            "docs": []
          },
          {
            "num": 67,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 10. [Video bài giảng] Bài 5 – Từ thông (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1oYc0l074HOGt9sBZ_cmggkCJ59HYKHXI",
            "durationSeconds": 2914,
            "docs": []
          },
          {
            "num": 68,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 11. [Video bài giảng] Bài 5 – Từ thông (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1SLC-uOU7cex5ukK1l8XAbGtKtSbF_tKD",
            "durationSeconds": 1707,
            "docs": []
          },
          {
            "num": 69,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 12. [Video bài giảng] Bài 5 – Từ thông (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1yaKDGZDRUtPBgRb-20cBmV2LBgGdkoZm",
            "durationSeconds": 2467,
            "docs": []
          },
          {
            "num": 70,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 13. [Video bài giảng] Bài 6 – Hiện tượng cảm ứng điện từ (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1fL3vx_KhFXcI1GHp30Pj6fTPgGXRtuok",
            "durationSeconds": 1286,
            "docs": []
          },
          {
            "num": 71,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 14. [Video bài giảng] Bài 6 – Hiện tượng cảm ứng điện từ (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1nORlS81CNlhbWvwmUSsY7cuSa1wegeA4",
            "durationSeconds": 1805,
            "docs": []
          },
          {
            "num": 72,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 15. [Video bài giảng] Bài 6 – Hiện tượng cảm ứng điện từ (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1hr5AyuzbkcvKnl4jAzB0bOyTHqdMcVRW",
            "durationSeconds": 1669,
            "docs": []
          },
          {
            "num": 73,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 16. [Video bài giảng] Bài 8 – Nguyên tắc tạo ra dòng điện xoay chiều (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1S-PApOqCYo0Y-qxVhdMWKB6AUnJS0BOy",
            "durationSeconds": 1116,
            "docs": []
          },
          {
            "num": 74,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 17. [Video bài giảng] Bài 8 – Nguyên tắc tạo ra dòng điện xoay chiều (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1N8tzuCCpov7Yn-vD5P0Z-U2RRWglPdfU",
            "durationSeconds": 3843,
            "docs": []
          },
          {
            "num": 75,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 18. [Video bài giảng] Bài 10 – Máy phát điện xoay chiều một pha",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "186tE2qYBfwZfOi3Mbn69r8UOGOIyKc2M",
            "durationSeconds": 4476,
            "docs": []
          },
          {
            "num": 76,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 19. [Video bài giảng] Bài 11 – Máy biến áp (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1tLW6NJO_kfEoJCUAZTfGnNDiMXKymfDj",
            "durationSeconds": 7549,
            "docs": []
          },
          {
            "num": 77,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 20. [Video bài giảng] Bài 11 – Máy biến áp (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1nsY5YjwXIaSqwEh1J23_ybk1v-zQThFd",
            "durationSeconds": 927,
            "docs": []
          },
          {
            "num": 78,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 21. [Video bài giảng] Bài 11 – Máy biến áp (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1FWt5RzxcyK52NkUtAVHtZoePQofn4MwR",
            "durationSeconds": 3508,
            "docs": []
          },
          {
            "num": 79,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 22. [Video bài giảng] Bài 11 – Máy biến áp (Phần 4)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1Um_xfezhdle1P5KbyNDlvKR5tpVDtn8q",
            "durationSeconds": 750,
            "docs": []
          },
          {
            "num": 80,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 23. [Video bài giảng] Bài 12 – Truyền tải điện năng",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "11Ixovma7dWd1v0iNeSDhRIP0g9D8JBpS",
            "durationSeconds": 1319,
            "docs": []
          },
          {
            "num": 81,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 24. [Video bài giảng] Bài 13 – Điện từ trường và sóng điện từ (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1AnJXmvZg-SmYtLxM0cDc8roSjlGoQlv_",
            "durationSeconds": 4883,
            "docs": []
          },
          {
            "num": 82,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 25. [Video bài giảng] Bài 13 – Điện từ trường và sóng điện từ (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1cjRMzvIA-JCgfK_-R-HxKY49WSLRYJRy",
            "durationSeconds": 1588,
            "docs": []
          },
          {
            "num": 83,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 26. [Video bài giảng] Bài 13 – Điện từ trường và sóng điện từ (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1hwAPZg3Tbo181ujYd9nhd7QYrYIlKKAf",
            "durationSeconds": 1368,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_3_8",
        "title": "Bài giảng lí thuyết cơ bản vật lí nhiệt",
        "lessons": [
          {
            "num": 84,
            "title": "[Bài giảng lí thuyết cơ bản vật lí nhiệt] – 1. [Video bài giảng] Bài 1 – Cấu trúc của chất",
            "topicTitle": "Bài giảng lí thuyết cơ bản vật lí nhiệt",
            "videoId": "1m4JnpHv5btJnCeG-CCbpU-QwSaO6TRQy",
            "durationSeconds": 1277,
            "docs": []
          },
          {
            "num": 85,
            "title": "[Bài giảng lí thuyết cơ bản vật lí nhiệt] – 2. [Video bài giảng] Bài 2 – Sự chuyển thể của các chất",
            "topicTitle": "Bài giảng lí thuyết cơ bản vật lí nhiệt",
            "videoId": "1sid7DVNySY5PCraauO3_0W9-I9Lta560",
            "durationSeconds": 1716,
            "docs": []
          },
          {
            "num": 86,
            "title": "[Bài giảng lí thuyết cơ bản vật lí nhiệt] – 3. [Video bài giảng] Bài 3 – Nội năng. Định luật 1 của nhiệt động lực học",
            "topicTitle": "Bài giảng lí thuyết cơ bản vật lí nhiệt",
            "videoId": "1SaNJ5pxwK9QxrHixZgnHvrB-hA0ZPoq-",
            "durationSeconds": 2122,
            "docs": []
          },
          {
            "num": 87,
            "title": "[Bài giảng lí thuyết cơ bản vật lí nhiệt] – 4. [Video bài giảng] Bài 4 – Thang nhiệt độ",
            "topicTitle": "Bài giảng lí thuyết cơ bản vật lí nhiệt",
            "videoId": "1pAUlUQ0a1hWn2-0NmrZZatL2vQ5ZBVt8",
            "durationSeconds": 1176,
            "docs": []
          },
          {
            "num": 88,
            "title": "[Bài giảng lí thuyết cơ bản vật lí nhiệt] – 5. [Video bài giảng] Bài 5 – Nhiệt dung riêng",
            "topicTitle": "Bài giảng lí thuyết cơ bản vật lí nhiệt",
            "videoId": "17Krfn4bukeBn6hNUZU4ldq31ddX8W2PX",
            "durationSeconds": 1912,
            "docs": []
          },
          {
            "num": 89,
            "title": "[Bài giảng lí thuyết cơ bản vật lí nhiệt] – 6. [Video bài giảng] Bài 6 – Nhiệt nóng chảy riêng và Nhiệt hóa hơi riêng",
            "topicTitle": "Bài giảng lí thuyết cơ bản vật lí nhiệt",
            "videoId": "1BQG5ygY6NiNuFvG9lQQ8j8hhEeZi9uRw",
            "durationSeconds": 1084,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_3_9",
        "title": "Tổng ôn từ trường (Đề 41 – 50)",
        "lessons": [
          {
            "num": 90,
            "title": "[Tổng ôn từ trường] – 1. [Video bài giảng] Bộ đề tinh hoa lí thuyết – Đề 41",
            "topicTitle": "Tổng ôn từ trường",
            "videoId": "1poUKjbKeVxAnrQv6iC8GhMHEEJ16h_oK",
            "durationSeconds": 1200,
            "docs": []
          },
          {
            "num": 91,
            "title": "[Tổng ôn từ trường] – 2. [Video bài giảng] Bộ đề tinh hoa lí thuyết – Đề 42",
            "topicTitle": "Tổng ôn từ trường",
            "videoId": "1eb7ipKNvFwAOs9_b-WIxf30xQa74m5VI",
            "durationSeconds": 3023,
            "docs": []
          }
        ]
      }
    ]
  },
  {
    "key": "vna_4",
    "groupTitle": "SÁCH — Mô hình Thí nghiệm",
    "sourceSlug": "vat-ly-ly-thay-vu-ngoc-anh-mapstudy-2k9--sach-mo-hinh-thi-nghiem",
    "chapters": [
      {
        "id": "ch_vl_vna_4_1",
        "title": "BÀI HỌC & TÀI LIỆU CHUNG",
        "lessons": [
          {
            "num": 1,
            "title": "SÁCH MÔ HÌNH THÌ NGHIỆM",
            "topicTitle": "BÀI HỌC & TÀI LIỆU CHUNG",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1ZfQGuCFQW1WrlJLbP43W0j-5xjWf9ElI"
              }
            ]
          },
          {
            "num": 2,
            "title": "Bài 12 – Thí nghiệm về tương tác từ của Orsted",
            "topicTitle": "BÀI HỌC & TÀI LIỆU CHUNG",
            "videoId": "1_c_tV7ZQOo0-j6DLmwHgKzRo3WLvu4p3",
            "durationSeconds": 902,
            "docs": []
          },
          {
            "num": 3,
            "title": "Bài 13 – Thí nghiệm quan sát từ phổ",
            "topicTitle": "BÀI HỌC & TÀI LIỆU CHUNG",
            "videoId": "1dfy5WBYpI9jQEvaiGqTT7UpQYRubR5D3",
            "durationSeconds": 777,
            "docs": []
          },
          {
            "num": 4,
            "title": "Bài 15 – Thí nghiệm khảo sát lực từ giữa hai dòng điện của Ampere",
            "topicTitle": "BÀI HỌC & TÀI LIỆU CHUNG",
            "videoId": "1u0tWXMy4uQa-2zng3et39LIUvMQ-Vwms",
            "durationSeconds": 2100,
            "docs": []
          },
          {
            "num": 5,
            "title": "Bài 16 – Thí nghiệm nghiên cứu chuyển động của các hạt điện tích trong từ trường đều",
            "topicTitle": "BÀI HỌC & TÀI LIỆU CHUNG",
            "videoId": "1oFksHryteQfN04Ja1lppCWE6PS4xTXwp",
            "durationSeconds": 2657,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_4_2",
        "title": "Bài 1. Quy tắc an toàn trong phòng thực hành vật lí",
        "lessons": [
          {
            "num": 6,
            "title": "[Bài 1] – 1. [Video lí thuyết] Quy tắc an toàn trong phòng thực hành vật lí",
            "topicTitle": "Bài 1",
            "videoId": "1jip5ii7uTunx5B2g_podRlKG7BhPFgmL",
            "durationSeconds": 233,
            "docs": []
          },
          {
            "num": 7,
            "title": "[Bài 1] – 1. Video chữa – Đề luyện tập số 1",
            "topicTitle": "Bài 1",
            "videoId": "1PrIPw4xuBGu5gW2I1VJhTIWpTq6TWRcJ",
            "durationSeconds": 619,
            "docs": []
          },
          {
            "num": 8,
            "title": "[Bài 1] – 2. Video chữa – Đề luyện tập số 2",
            "topicTitle": "Bài 1",
            "videoId": "1jVSJopqt9bPMEbOZM6kr_tJI253MWgjE",
            "durationSeconds": 609,
            "docs": []
          },
          {
            "num": 9,
            "title": "[Bài 1] – 4. [Video chữa nhanh] Đề luyện tập số 1 (bản slide mô phỏng)",
            "topicTitle": "Bài 1",
            "videoId": "1w6Kh0T9TpB9V6s16ZY4awflWozwvpSEE",
            "durationSeconds": 378,
            "docs": []
          },
          {
            "num": 10,
            "title": "[Bài 1] – 5. [Video chữa nhanh] Đề luyện tập số 2 (bản slide mô phỏng)",
            "topicTitle": "Bài 1",
            "videoId": "1jVhC9Whil3FoJ4JJ4yUz_l7kN-YuFlnk",
            "durationSeconds": 379,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_4_3",
        "title": "Bài 2. Sai số trong phép đo. Ghi kết quả đo",
        "lessons": [
          {
            "num": 11,
            "title": "[Bài 2] – 1. [Video lí thuyết] Sai số trong phép đo. Ghi kết quả đo",
            "topicTitle": "Bài 2",
            "videoId": "1TeCoomipskzQlo_d_XG7ohl2HfK5qW5q",
            "durationSeconds": 533,
            "docs": []
          },
          {
            "num": 12,
            "title": "[Bài 2] – 1. Video chữa – Đề luyện tập số 3",
            "topicTitle": "Bài 2",
            "videoId": "181OleR3YQI0MIeuA3F8UfGHOKWSFsYzK",
            "durationSeconds": 1355,
            "docs": []
          },
          {
            "num": 13,
            "title": "[Bài 2] – 2. Video chữa – Đề luyện tập số 4",
            "topicTitle": "Bài 2",
            "videoId": "1mFZWET_mEgULieCVxdz2vPkXNMDGGkLs",
            "durationSeconds": 780,
            "docs": []
          },
          {
            "num": 14,
            "title": "[Bài 2] – 3. Video chữa – Đề luyện tập số 5",
            "topicTitle": "Bài 2",
            "videoId": "1oIFTGubSkKi3OFWPiUtQGKCtJuxns5Qx",
            "durationSeconds": 1010,
            "docs": []
          },
          {
            "num": 15,
            "title": "[Bài 2] – 6. [Video chữa nhanh] Đề luyện tập số 4 (bản slide mô phỏng)",
            "topicTitle": "Bài 2",
            "videoId": "1d7fVwGeIh5byqPMEcWrrVmfDTzomTMLu",
            "durationSeconds": 436,
            "docs": []
          },
          {
            "num": 16,
            "title": "[Bài 2] – 7. [Video chữa nhanh] Đề luyện tập số 5 (bản slide mô phỏng)",
            "topicTitle": "Bài 2",
            "videoId": "1tVs6J691xLgaJeu6mnTdoAFGky4f2qIr",
            "durationSeconds": 430,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_4_4",
        "title": "Bài 3 – Thí nghiệm Brown",
        "lessons": [
          {
            "num": 17,
            "title": "[Bài 3] – 1. [Video lí thuyết] Thí nghiệm Brown",
            "topicTitle": "Bài 3",
            "videoId": "1nsz6tK04nMUT41-o25GuD6xRu-2RMe2K",
            "durationSeconds": 275,
            "docs": []
          },
          {
            "num": 18,
            "title": "[Bài 3] – 2. [Video chữa nhanh] Đề luyện tập số 6 (bản slide mô phỏng)",
            "topicTitle": "Bài 3",
            "videoId": "1AKKfjJgUAHEpGGLxONQyGpmXxxdbgO7u",
            "durationSeconds": 487,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_4_5",
        "title": "Bài 4. Thí nghiệm nội năng",
        "lessons": [
          {
            "num": 19,
            "title": "[Bài 4] – 1. Video chữa chi tiết – Đề luyện tập số 7",
            "topicTitle": "Bài 4",
            "videoId": "1Ab4JqkFCb8Sf-iKyX_0U2cis_Tv08qxE",
            "durationSeconds": 2845,
            "docs": []
          },
          {
            "num": 20,
            "title": "[Bài 4] – 2. Video chữa chi tiết – Đề luyện tập số 8",
            "topicTitle": "Bài 4",
            "videoId": "1zhaAzs8GxE5Sa-M5tLMSm6wXrIhbvN6j",
            "durationSeconds": 2379,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_4_6",
        "title": "Bài 14. Thí nghiệm về lực từ tác dụng lên đoạn dây dẫn mang dòng điện",
        "lessons": [
          {
            "num": 21,
            "title": "[Bài 14] – 1. [Video chữa chi tiết] Đề luyện tập số 22",
            "topicTitle": "Bài 14",
            "videoId": "15kR7Gkq7wl9vFtQp0KiSrkQnRHhr8zBF",
            "durationSeconds": 1554,
            "docs": []
          },
          {
            "num": 22,
            "title": "[Bài 14] – 2. [Video chữa chi tiết] Đề luyện tập số 23",
            "topicTitle": "Bài 14",
            "videoId": "1Z8lXd8PU3WMX5xUJWB1ZSYCPjZjFKECo",
            "durationSeconds": 1599,
            "docs": []
          },
          {
            "num": 23,
            "title": "[Bài 14] – 3. [Video chữa chi tiết] Đề luyện tập số 24",
            "topicTitle": "Bài 14",
            "videoId": "1YbulEwz_DdN-xqeg90IHiItRmZHJXOXP",
            "durationSeconds": 1762,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_4_7",
        "title": "Bài 17 – Thí nghiệm hiện tượng cảm ứng điện từ",
        "lessons": [
          {
            "num": 24,
            "title": "[Bài 17] – 1. [Video chữa chi tiết] Đề luyện tập số 27",
            "topicTitle": "Bài 17",
            "videoId": "1PqKjJLpQ1lv5ZKgY8NdffmDFYoPhrclr",
            "durationSeconds": 1657,
            "docs": []
          },
          {
            "num": 25,
            "title": "[Bài 17] – 2. [Video chữa chi tiết] Đề luyện tập số 28",
            "topicTitle": "Bài 17",
            "videoId": "12xqEcZhJgfKxelLX5742ivsZj0zUHfWx",
            "durationSeconds": 888,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_4_8",
        "title": "Bài 18 – Thí nghiệm tán xạ Alpha",
        "lessons": [
          {
            "num": 26,
            "title": "[Bài 18] – 1. [Video lí thuyết] Thí nghiệm tán xạ Alpha",
            "topicTitle": "Bài 18",
            "videoId": "1QijgKbqTG7V8GCj4KatATbA8jtYRpT2f",
            "durationSeconds": 732,
            "docs": []
          },
          {
            "num": 27,
            "title": "[Bài 18] – 2. [Video chữa chi tiết] Đề luyện tập số 29",
            "topicTitle": "Bài 18",
            "videoId": "1IZTbMlWfYbQRqrl1dT6EOlukbq6oK94W",
            "durationSeconds": 1049,
            "docs": []
          },
          {
            "num": 28,
            "title": "[Bài 18] – 3. [Video chữa nhanh] Đề luyện tập số 29 (bản slide mô phỏng)",
            "topicTitle": "Bài 18",
            "videoId": "1cKdgfoM-5R3cfVNRBYg2uJUdQxGDq1vM",
            "durationSeconds": 797,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_4_9",
        "title": "Bài 19 – Thí nghiệm phân hạch hạt nhân",
        "lessons": [
          {
            "num": 29,
            "title": "[Bài 19] – 1. [Video lí thuyết] Thí nghiệm phân hạch hạt nhân",
            "topicTitle": "Bài 19",
            "videoId": "1-NNlEfVBL0DG1EJegGq2i31n9e9eh7UB",
            "durationSeconds": 908,
            "docs": []
          },
          {
            "num": 30,
            "title": "[Bài 19] – 2. [Video chữa chi tiết] Đề luyện tập số 30",
            "topicTitle": "Bài 19",
            "videoId": "1iQRfTuYYfUXqqN9GdEmKBfQLee9b-Byo",
            "durationSeconds": 1264,
            "docs": []
          },
          {
            "num": 31,
            "title": "[Bài 19] – 3. [Video chữa nhanh] Đề luyện tập số 30 (bản slide mô phỏng)",
            "topicTitle": "Bài 19",
            "videoId": "1u_YE3EtChgXDuqAKUroufnoNzHWzoqye",
            "durationSeconds": 923,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_4_10",
        "title": "Bài 20 – Thí nghiệm phóng xạ hạt nhân",
        "lessons": [
          {
            "num": 32,
            "title": "[Bài 20] – 1. [Video lí thuyết] Thí nghiệm phóng xạ hạt nhân",
            "topicTitle": "Bài 20",
            "videoId": "1X7xj6dT34rgkJLQ79DZ648Tj5bo4gx8j",
            "durationSeconds": 930,
            "docs": []
          },
          {
            "num": 33,
            "title": "[Bài 20] – 2. [Video chữa chi tiết] Đề luyện tập số 31",
            "topicTitle": "Bài 20",
            "videoId": "1WKqdM63NiRHo7i98SVOLFOHJ6fj4J_U7",
            "durationSeconds": 922,
            "docs": []
          },
          {
            "num": 34,
            "title": "[Bài 20] – 3. [Video chữa chi tiết] Đề luyện tập số 32",
            "topicTitle": "Bài 20",
            "videoId": "1mDsMVezfQktUuTNT0fMhLM2Dl8_AuVGP",
            "durationSeconds": 1080,
            "docs": []
          },
          {
            "num": 35,
            "title": "[Bài 20] – 4. [Video chữa nhanh] Đề luyện tập số 31 (bản slide mô phỏng)",
            "topicTitle": "Bài 20",
            "videoId": "1aqAfKsS9MCLnc6FFppthFvdknf6rmg0X",
            "durationSeconds": 849,
            "docs": []
          },
          {
            "num": 36,
            "title": "[Bài 20] – 5. [Video chữa nhanh] Đề luyện tập số 32 (bản slide mô phỏng)",
            "topicTitle": "Bài 20",
            "videoId": "1MaT63Upd98Bt_cGmdXpO48wYHhsnUSYv",
            "durationSeconds": 829,
            "docs": []
          },
          {
            "num": 37,
            "title": "[Bài 20] – 6. [Video chữa nhanh] Đề luyện tập số 33 (bản slide mô phỏng)",
            "topicTitle": "Bài 20",
            "videoId": "1o97jjPbG-_L4E8J3iWrAQ5pFTSyK_hhu",
            "durationSeconds": 832,
            "docs": []
          }
        ]
      }
    ]
  },
  {
    "key": "vna_5",
    "groupTitle": "SÁCH — Nhập môn Vật lí 12",
    "sourceSlug": "vat-ly-ly-thay-vu-ngoc-anh-mapstudy-2k9--sach-nhap-mon-vat-li-12",
    "chapters": [
      {
        "id": "ch_vl_vna_5_1",
        "title": "Chương 1 – Bài 1. Sai số phép đo. Ghi kết quả đo (Đề 1)",
        "lessons": [
          {
            "num": 1,
            "title": "[Chương 1 – Bài 1] – 1. Video chữa chi tiết – Ví dụ minh họa",
            "topicTitle": "Chương 1 – Bài 1",
            "videoId": "1EC8NSrZeXFbdnvRnGEEzQmgmtQ9KZS9R",
            "durationSeconds": 1252,
            "docs": []
          },
          {
            "num": 2,
            "title": "[Chương 1 – Bài 1] – 2. Video chữa chi tiết – Đề luyện tập số 1",
            "topicTitle": "Chương 1 – Bài 1",
            "videoId": "1IRPfAxuqKQkewg6JXTYIeSs3nC9n7rf2",
            "durationSeconds": 1233,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_2",
        "title": "Chương 1 – Bài 2. Động học chất điểm (Đề 2-4)",
        "lessons": [
          {
            "num": 3,
            "title": "[Chương 1 – Bài 2] – 1. Video chữa chi tiết – Đề luyện tập số 2",
            "topicTitle": "Chương 1 – Bài 2",
            "videoId": "1ZoushygSMEwvS7NgXgaLW0oUvSQyoCT-",
            "durationSeconds": 3113,
            "docs": []
          },
          {
            "num": 4,
            "title": "[Chương 1 – Bài 2] – 2. Video chữa chi tiết – Đề luyện tập số 3",
            "topicTitle": "Chương 1 – Bài 2",
            "videoId": "1zk9viNaGlSy4jOt4k5ZkqyuTrgHuiUSH",
            "durationSeconds": 2726,
            "docs": []
          },
          {
            "num": 5,
            "title": "[Chương 1 – Bài 2] – 3. Video chữa chi tiết – Đề luyện tập số 4",
            "topicTitle": "Chương 1 – Bài 2",
            "videoId": "1YLNGS-WNf26mKjHEL95f0RIIY_EGq4ut",
            "durationSeconds": 2295,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_3",
        "title": "Chương 1 – Bài 3. Động lực học (Đề 5–8)",
        "lessons": [
          {
            "num": 6,
            "title": "[Chương 1 – Bài 3] – 1. Video chữa chi tiết – Đề luyện tập số 5",
            "topicTitle": "Chương 1 – Bài 3",
            "videoId": "16_fkqXw-PJgGZdJjChvZf2_vANPhROJz",
            "durationSeconds": 1863,
            "docs": []
          },
          {
            "num": 7,
            "title": "[Chương 1 – Bài 3] – 2. Video chữa chi tiết – Đề luyện tập số 6",
            "topicTitle": "Chương 1 – Bài 3",
            "videoId": "13eQmDtp4m8Fnqr_4y_yAY1bcWPDDU-u8",
            "durationSeconds": 1844,
            "docs": []
          },
          {
            "num": 8,
            "title": "[Chương 1 – Bài 3] – 3. Video chữa chi tiết – Đề luyện tập số 7",
            "topicTitle": "Chương 1 – Bài 3",
            "videoId": "19WvfoUvQz37Yscte5aTmn1NcUn2lD8HW",
            "durationSeconds": 2166,
            "docs": []
          },
          {
            "num": 9,
            "title": "[Chương 1 – Bài 3] – 4. Video chữa chi tiết – Đề luyện tập số 8",
            "topicTitle": "Chương 1 – Bài 3",
            "videoId": "1PIKX9scv9s-81LDJuMSm-tSHjZcH8H-G",
            "durationSeconds": 2025,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_4",
        "title": "Chương 1 – Bài 4. Năng lượng (Đề 9–12)",
        "lessons": [
          {
            "num": 10,
            "title": "[Chương 1 – Bài 4] – 1. Video chữa chi tiết – Đề luyện tập số 9",
            "topicTitle": "Chương 1 – Bài 4",
            "videoId": "1izgcPBVFmDja5l1OM4o60f7wA1IfDca3",
            "durationSeconds": 3004,
            "docs": []
          },
          {
            "num": 11,
            "title": "[Chương 1 – Bài 4] – 2. Video chữa chi tiết – Đề luyện tập số 10",
            "topicTitle": "Chương 1 – Bài 4",
            "videoId": "1kagB7VLjk3ozFMkCt_fxdEbHq6h6ZmIW",
            "durationSeconds": 3879,
            "docs": []
          },
          {
            "num": 12,
            "title": "[Chương 1 – Bài 4] – 3. [Video chữa chi tiết] Đề luyện tập số 11.mp4",
            "topicTitle": "Chương 1 – Bài 4",
            "videoId": "1svOW70S13nTk0vUthpvmx1gYz219oylg",
            "durationSeconds": 3019,
            "docs": []
          },
          {
            "num": 13,
            "title": "[Chương 1 – Bài 4] – 3. Video chữa chi tiết – Đề luyện tập số 12",
            "topicTitle": "Chương 1 – Bài 4",
            "videoId": "1A2IBW_CfHyDgVd58YrSV9H2ACoUmZGQI",
            "durationSeconds": 2858,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_5",
        "title": "BÀI HỌC & TÀI LIỆU CHUNG",
        "lessons": [
          {
            "num": 14,
            "title": "Chương 1 – Bài 5. Khối lượng riêng. Áp suất chất lỏng (Đề 13)",
            "topicTitle": "BÀI HỌC & TÀI LIỆU CHUNG",
            "videoId": "1lB4ugGoVsHCGeUsny5A6fZ37TRa521ii",
            "durationSeconds": 3167,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_6",
        "title": "Chương 2 – Bài 1. Dao động và sóng (Đề 14–15)",
        "lessons": [
          {
            "num": 15,
            "title": "[Chương 2 – Bài 1] – 1. Video chữa chi tiết – Ví dụ minh họa (phần 1)",
            "topicTitle": "Chương 2 – Bài 1",
            "videoId": "1hyhizR7YuJD1Zb7DawufRb2NuBnst4Hy",
            "durationSeconds": 1846,
            "docs": []
          },
          {
            "num": 16,
            "title": "[Chương 2 – Bài 1] – 2. Video chữa chi tiết – Ví dụ minh họa (phần 2)",
            "topicTitle": "Chương 2 – Bài 1",
            "videoId": "1UFjB-EyIGVwxqVuP7YZmh-IReZR0mn80",
            "durationSeconds": 4557,
            "docs": []
          },
          {
            "num": 17,
            "title": "[Chương 2 – Bài 1] – 3. Video chữa chi tiết – Đề luyện tập số 14",
            "topicTitle": "Chương 2 – Bài 1",
            "videoId": "153o0CX3K2WL0Pk1HJO7b2KzmLkSR1Kqy",
            "durationSeconds": 1818,
            "docs": []
          },
          {
            "num": 18,
            "title": "[Chương 2 – Bài 1] – 4. Video chữa chi tiết – Đề luyện tập số 15",
            "topicTitle": "Chương 2 – Bài 1",
            "videoId": "1Mp7M4dE4sbNMCbGe0E9Po5q-YZsDNEws",
            "durationSeconds": 2550,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_7",
        "title": "Chương 2 – Bài 2. Điện trường (Đề 16–17)",
        "lessons": [
          {
            "num": 19,
            "title": "[Chương 2 – Bài 2] – 1. Video chữa chi tiết – Ví dụ minh họa",
            "topicTitle": "Chương 2 – Bài 2",
            "videoId": "1JD2NbBw76sAsBsqAcu0rJuWf0WkZdlGz",
            "durationSeconds": 2620,
            "docs": []
          },
          {
            "num": 20,
            "title": "[Chương 2 – Bài 2] – 2. Video chữa chi tiết – Đề luyện tập số 16",
            "topicTitle": "Chương 2 – Bài 2",
            "videoId": "1uIycgHEbjcDTjs3VmFB-dSYENURU8LY4",
            "durationSeconds": 1524,
            "docs": []
          },
          {
            "num": 21,
            "title": "[Chương 2 – Bài 2] – 3. Video chữa chi tiết – Đề luyện tập số 17",
            "topicTitle": "Chương 2 – Bài 2",
            "videoId": "1ONEMluv-kBFkHPlGLCwL9mFehcNM_WnQ",
            "durationSeconds": 2966,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_8",
        "title": "Chương 3 – Bài 1. Cấu trúc của chất",
        "lessons": [
          {
            "num": 22,
            "title": "[Chương 3 – Bài 1. Cấu trúc của chất] – 1. Đề luyện tập số 20",
            "topicTitle": "Chương 3 – Bài 1. Cấu trúc của chất",
            "videoId": "1kXbMEDpWgU9wVi30k4LRoAk01w1lStMG",
            "durationSeconds": 3175,
            "docs": []
          },
          {
            "num": 23,
            "title": "[Chương 3 – Bài 1. Cấu trúc của chất] – 2. Đề luyện tập số 21",
            "topicTitle": "Chương 3 – Bài 1. Cấu trúc của chất",
            "videoId": "1Cz-txW_cOAOrE5djhCL469DcjNjHkmja",
            "durationSeconds": 1080,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_9",
        "title": "Chương 3 – Bài 2. Sự chuyển thể của các chất",
        "lessons": [
          {
            "num": 24,
            "title": "[Chương 3 – Bài 2] – 1. Đề luyện tập số 22",
            "topicTitle": "Chương 3 – Bài 2",
            "videoId": "1xi-BRrYgr3UCGBvLlKSB5f2Q0428Skgq",
            "durationSeconds": 1210,
            "docs": []
          },
          {
            "num": 25,
            "title": "[Chương 3 – Bài 2] – 2. Đề luyện tập số 23",
            "topicTitle": "Chương 3 – Bài 2",
            "videoId": "12HjJtN54AmvrG3B24RDlsye8Gzgtkzgp",
            "durationSeconds": 1107,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_10",
        "title": "Chương 3 – Bài 3. Nội năng. Định luật 1 của nhiệt động lực học (Đề 24–25)",
        "lessons": [
          {
            "num": 26,
            "title": "[Chương 3 – Bài 3] – 1. Video chữa chi tiết – Đề luyện tập số 24",
            "topicTitle": "Chương 3 – Bài 3",
            "videoId": "1lEkNNehq_tyTbHGfpsnlU4ThRb9Br5p3",
            "durationSeconds": 1004,
            "docs": []
          },
          {
            "num": 27,
            "title": "[Chương 3 – Bài 3] – 2. Dạng bài – Định luật 1 của nhiệt động lực học",
            "topicTitle": "Chương 3 – Bài 3",
            "videoId": "1vdTesgTQbxS_EuqwGi7LmYwAWHWQEE_a",
            "durationSeconds": 2302,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_11",
        "title": "Chương 3 – Bài 4. Thang nhiệt độ (Đề 26)",
        "lessons": [
          {
            "num": 28,
            "title": "[Chương 3 – Bài 4] – 1. Video chữa chi tiết – Ví dụ minh họa",
            "topicTitle": "Chương 3 – Bài 4",
            "videoId": "1dIcPvVyxsj-smb8l4lqvu0UOurCnmYzr",
            "durationSeconds": 2897,
            "docs": []
          },
          {
            "num": 29,
            "title": "[Chương 3 – Bài 4] – 2. Video chữa chi tiết – Đề luyện tập số 26",
            "topicTitle": "Chương 3 – Bài 4",
            "videoId": "1TTU0HfCyMCUz43-PIxvvUuLdCX97FlZT",
            "durationSeconds": 932,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_12",
        "title": "Chương 3 – Bài 5. Nhiệt dung riêng (Đề 27–28)",
        "lessons": [
          {
            "num": 30,
            "title": "[Chương 3 – Bài 5] – 1. [Video chữa chi tiết] Đề luyện tập số 27",
            "topicTitle": "Chương 3 – Bài 5",
            "videoId": "1tNSZDvmBY24VlhNGG5NNxgF9ifAUcjgX",
            "durationSeconds": 3043,
            "docs": []
          },
          {
            "num": 31,
            "title": "[Chương 3 – Bài 5] – 1.3. [Video chữa chi tiết] Đề luyện tập số 28",
            "topicTitle": "Chương 3 – Bài 5",
            "videoId": "153o0CX3K2WL0Pk1HJO7b2KzmLkSR1Kqy",
            "durationSeconds": 1818,
            "docs": []
          },
          {
            "num": 32,
            "title": "[Chương 3 – Bài 5] – 5.2. Dạng nhiệt dung riêng",
            "topicTitle": "Chương 3 – Bài 5",
            "videoId": "1I4yvjwbtpjZTYuuh-JkT-D1bRBLLu07v",
            "durationSeconds": 5625,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_5_13",
        "title": "Chương 3 – Bài 6. Nhiệt nóng chảy riêng – Nhiệt hóa hơi riêng (Đề 30-31)",
        "lessons": [
          {
            "num": 33,
            "title": "[Chương 3 – Bài 6] – 1.1. Dạng sự nóng chảy",
            "topicTitle": "Chương 3 – Bài 6",
            "videoId": "1GkyYp8sEUZsOWvC03Uo1TN78RXwri_Xl",
            "durationSeconds": 1677,
            "docs": []
          },
          {
            "num": 34,
            "title": "[Chương 3 – Bài 6] – 1.2. Video chữa chi tiết Đề luyện tập số 30",
            "topicTitle": "Chương 3 – Bài 6",
            "videoId": "1hYCdehJ6DiCrsKD7yIy5da9smMocpJbK",
            "durationSeconds": 2720,
            "docs": []
          },
          {
            "num": 35,
            "title": "[Chương 3 – Bài 6] – 1.3. Dạng sự hóa hơi",
            "topicTitle": "Chương 3 – Bài 6",
            "videoId": "1nJlcfOokAhPuGngwomemKGrKk-01HDjW",
            "durationSeconds": 1776,
            "docs": []
          },
          {
            "num": 36,
            "title": "[Chương 3 – Bài 6] – 1.4. Video chữa chi tiết – Đề luyện tập số 31",
            "topicTitle": "Chương 3 – Bài 6",
            "videoId": "1UFjB-EyIGVwxqVuP7YZmh-IReZR0mn80",
            "durationSeconds": 4557,
            "docs": []
          }
        ]
      }
    ]
  },
  {
    "key": "vna_6",
    "groupTitle": "SÁCH — Cày Lí thuyết 360 Độ",
    "sourceSlug": "vat-ly-ly-thay-vu-ngoc-anh-mapstudy-2k9--sach-cay-li-thuyet-360-do",
    "chapters": [
      {
        "id": "ch_vl_vna_6_1",
        "title": "BÀI HỌC & TÀI LIỆU CHUNG",
        "lessons": [
          {
            "num": 1,
            "title": "SÁCH CÀY LÍ THUYẾT 360 ĐỘ",
            "topicTitle": "BÀI HỌC & TÀI LIỆU CHUNG",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1RTaydsV1bY2ESnu8v9jsjkb19eLP2UpG"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_vl_vna_6_2",
        "title": "ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
        "lessons": [
          {
            "num": 2,
            "title": "[10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT] – 1. Đề lí thuyết Vật Lí Nhiệt – Đề số 1",
            "topicTitle": "10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
            "videoId": "10IkgjQpWSvMtMI45PCOsle77XonPOk4j",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1Xzbj3CmMGjkRBdGUG9kW6qrbodSoNayk"
              },
              {
                "label": "Đề số 1",
                "id": "1AZBedM9UHbuMflA4gZE9Q5wqVsUxpQXw"
              },
              {
                "label": "Đề số 2",
                "id": "10s0vcHzrhx9W07rnC-e-9yAm_d-c8Q8v"
              },
              {
                "label": "Đề số 3",
                "id": "1chZZrpllrhlIhaduUmeESaoTm6KLFPQO"
              },
              {
                "label": "Đề số 4",
                "id": "1Z9nTRIoVxGDp_uiGqt3-4yX1uiVbqEUm"
              },
              {
                "label": "Đề số 5",
                "id": "1-71zDnxZKaf-tGpnaadFPm0mc-wiWvNA"
              },
              {
                "label": "Đề số 6",
                "id": "1Px1dMDpPSyXhRqYkAwjqDJcHQYouptts"
              },
              {
                "label": "Đề số 7",
                "id": "1DRBUGg87Rd8Z_oKC2Wcs8G6eC0xhxeQ5"
              },
              {
                "label": "Đề số 8",
                "id": "1Tck5Na2K52k_KK5tV8uez1kzylHfaAbL"
              },
              {
                "label": "Đề số 9",
                "id": "1cOJ5uNz-n22dAMVRVSuWs9Ah8aLbd6Xi"
              }
            ]
          },
          {
            "num": 3,
            "title": "[10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT] – 1.10. Đề lí thuyết Vật Lí Nhiệt – Đề số 10",
            "topicTitle": "10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
            "videoId": "13Z7NUxzH_Tu-doJBmAwg0qSgYALwonxz",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1Xzbj3CmMGjkRBdGUG9kW6qrbodSoNayk"
              },
              {
                "label": "Đề số 1",
                "id": "1AZBedM9UHbuMflA4gZE9Q5wqVsUxpQXw"
              },
              {
                "label": "Đề số 2",
                "id": "10s0vcHzrhx9W07rnC-e-9yAm_d-c8Q8v"
              },
              {
                "label": "Đề số 3",
                "id": "1chZZrpllrhlIhaduUmeESaoTm6KLFPQO"
              },
              {
                "label": "Đề số 4",
                "id": "1Z9nTRIoVxGDp_uiGqt3-4yX1uiVbqEUm"
              }
            ]
          },
          {
            "num": 4,
            "title": "[10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT] – 2. Đề lí thuyết Vật Lí Nhiệt – Đề số 2",
            "topicTitle": "10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
            "videoId": "1uMMeAnT_zF2vrWu403q-wHvLfnzOqztG",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 5,
            "title": "[10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT] – 3. Đề lí thuyết Vật Lí Nhiệt – Đề số 3",
            "topicTitle": "10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
            "videoId": "1dRmoFbn7bPYgvZlOsBkn4gORzXDTSDk5",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 6,
            "title": "[10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT] – 4. Đề lí thuyết Vật Lí Nhiệt – Đề số 4",
            "topicTitle": "10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
            "videoId": "13HlAmNSYQpxuAaT0-NjbJjPzAS-85_SS",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 7,
            "title": "[10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT] – 5. Đề lí thuyết Vật Lí Nhiệt – Đề số 5",
            "topicTitle": "10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
            "videoId": "1VV8P5euv7D4iJif6KMhbI0c2AfhTDUH8",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 8,
            "title": "[10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT] – 6. Đề lí thuyết Vật Lí Nhiệt – Đề số 6",
            "topicTitle": "10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
            "videoId": "1UJPMfH0P_ctxK9uVzP3gMcqznCFKbovm",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 9,
            "title": "[10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT] – 7. Đề lí thuyết Vật Lí Nhiệt – Đề số 7",
            "topicTitle": "10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
            "videoId": "1t8PY2wQ6oQE_chZW-iJqokhi18q3Fyru",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 10,
            "title": "[10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT] – 8. Đề lí thuyết Vật Lí Nhiệt – Đề số 8",
            "topicTitle": "10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
            "videoId": "172pBm6Rt-HfBB_Z0HQHajifi1FuZ_Kun",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 11,
            "title": "[10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT] – 9. Đề lí thuyết Vật Lí Nhiệt – Đề số 9",
            "topicTitle": "10 ĐỀ LÍ THUYẾT VẬT LÍ NHIỆT",
            "videoId": "1CLTaor2HFthJORdsGunHyEtUYo048mu_",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_6_3",
        "title": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT",
        "lessons": [
          {
            "num": 12,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT] – 1. [Video lí thuyết] Bài 1 – Cấu trúc của chất",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT",
            "videoId": "1dcYTMBjV1Frm7jNxp2RxxZGZDEvIVQ3m",
            "durationSeconds": 1716,
            "docs": []
          },
          {
            "num": 13,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT] – 2. [Video lí thuyết] Bài 2 – Sự chuyển thể của các chất",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT",
            "videoId": "1Byl0XsNCNih9IbKz93PV4LCbtw-yw_v6",
            "durationSeconds": 2122,
            "docs": []
          },
          {
            "num": 14,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT] – 3. [Video lí thuyết] Bài 3 – Nội năng. Định luật 1 của nhiệt động lực học",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT",
            "videoId": "1AkQU1ibN2AI36CsNQWhqBhjwB6hjq0hB",
            "durationSeconds": 1176,
            "docs": []
          },
          {
            "num": 15,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT] – 4. [Video lí thuyết] Bài 4 – Thang nhiệt độ",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT",
            "videoId": "1DI7m4IlqWmfmP2Usdsxj_McNHXuIzGk1",
            "durationSeconds": 1912,
            "docs": []
          },
          {
            "num": 16,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT] – 5. [Video lí thuyết] Bài 5 – Nhiệt dung riêng",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT",
            "videoId": "1_Kb8ic-YLbJHnLexChfQMzFMGMZUuYX3",
            "durationSeconds": 1084,
            "docs": []
          },
          {
            "num": 17,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT] – 6. [Video lí thuyết] Bài 6 – Nhiệt nóng chảy riêng và Nhiệt hóa hơi riêng",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN VẬT LÍ NHIỆT",
            "videoId": "1Y-YJjPFwmmwtml9raiWTLMwU78wxapEv",
            "durationSeconds": 1200,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_6_4",
        "title": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG",
        "lessons": [
          {
            "num": 18,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG] – 1. Bài 1 – Mô hình động học phân tử chất khí",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG",
            "videoId": "10MdSJmO73zybHJ9fT3tl8dG8D81KylHZ",
            "durationSeconds": 1043,
            "docs": []
          },
          {
            "num": 19,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG] – 2. Bài 2 – Định luật Boyle",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG",
            "videoId": "12JdoTsYg_rLpcsJLOy95UtnekMXrgFnG",
            "durationSeconds": 1338,
            "docs": []
          },
          {
            "num": 20,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG] – 3. Bài 3 – Định luật Charles",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG",
            "videoId": "1I7IJkzpG6eodGU78dbFzTmX-VIf98Mzm",
            "durationSeconds": 887,
            "docs": []
          },
          {
            "num": 21,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG] – 4. Bài 4 – Quá trình đẳng tích",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG",
            "videoId": "1eElUPZTrTGap79OERwMQeJvPAo1sd_5O",
            "durationSeconds": 666,
            "docs": []
          },
          {
            "num": 22,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG] – 5. Bài 5 – Phương trình trạng thái của khí lí tưởng",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG",
            "videoId": "1Kpls9Zs9l-qDcE2oSxH0guvND-PmwCpF",
            "durationSeconds": 891,
            "docs": []
          },
          {
            "num": 23,
            "title": "[BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG] – 6. Bài 6 – Quan hệ giữa động năng phân tử và nhiệt độ",
            "topicTitle": "BÀI GIẢNG LÍ THUYẾT CƠ BẢN KHÍ LÍ TƯỞNG",
            "videoId": "1Kpls9Zs9l-qDcE2oSxH0guvND-PmwCpF",
            "durationSeconds": 891,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_6_5",
        "title": "ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG",
        "lessons": [
          {
            "num": 24,
            "title": "[10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG] – 1.1. Đề lí thuyết Khí Lí Tưởng – Đề số 1",
            "topicTitle": "10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG",
            "videoId": "1Wv2meQju_1Qm0jfZCYh3BuUL1xk8IQ_j",
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 1",
                "id": "1RwYm8_P_tNPXJNhRdCEUsYd90KbPPgqU"
              },
              {
                "label": "Đề số 1",
                "id": "1xqANlefv3EdoRmOnxBKW0IowkbG_uOuG"
              },
              {
                "label": "Đề số 2",
                "id": "1wSFX5DMed-LTGB6J725U3iAr6pZA-4-6"
              },
              {
                "label": "Đề số 3",
                "id": "1MJ8PW6cG3eofH-l9coaSdDPBi1mj06Nn"
              },
              {
                "label": "Đề số 4",
                "id": "1XSXpMabC8wCFSMfkyYkw9yAuTKNYKA_v"
              },
              {
                "label": "Đề số 5",
                "id": "11gW7ViYLJ1SsV21f0ChATd5OazY0q0lZ"
              }
            ]
          },
          {
            "num": 25,
            "title": "[10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG] – 1.2. Đề lí thuyết Khí Lí Tưởng – Đề số 2",
            "topicTitle": "10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG",
            "videoId": "1FuMA7wPbl41su-bbiSvLhWBG78zitHLw",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 26,
            "title": "[10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG] – 1.3. Đề lí thuyết Khí Lí Tưởng – Đề số 3",
            "topicTitle": "10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG",
            "videoId": "1AOqkNBnWUe9uTB7P34WR6SqPtBGDMhC8",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 27,
            "title": "[10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG] – 1.4. Đề lí thuyết Khí Lí Tưởng – Đề số 4",
            "topicTitle": "10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG",
            "videoId": "1aJXL89k8XH3jQL2QfeoVUBrbTSNNwwfC",
            "durationSeconds": 1960,
            "docs": []
          },
          {
            "num": 28,
            "title": "[10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG] – 1.4. Đề lí thuyết Khí Lí Tưởng – Đề số 4",
            "topicTitle": "10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG",
            "videoId": "1YBkJBxdjhc6VDufBy0fTA8E7du8CQgjG",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 29,
            "title": "[10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG] – 1.5. Đề lí thuyết Khí Lí Tưởng – Đề số 5",
            "topicTitle": "10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG",
            "videoId": "1hMme63F67cuKNPhKeHd7XiOc4PggSoEF",
            "durationSeconds": 2349,
            "docs": []
          },
          {
            "num": 30,
            "title": "[10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG] – 1.5. Đề lí thuyết Khí Lí Tưởng – Đề số 5",
            "topicTitle": "10 ĐỀ LÍ THUYẾT KHÍ LÍ TƯỞNG",
            "videoId": "1Jfi-YCoaiGgleDLyRMpCUrpsA7-mTH4V",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_6_6",
        "title": "Bài giảng lí thuyết cơ bản từ trường",
        "lessons": [
          {
            "num": 31,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 1. [Video bài giảng] Bài 1 – Từ trường – Đường sức từ (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "16T5OU9cvIJloJ0kWjj8hmUw3P5yksqZb",
            "durationSeconds": 854,
            "docs": []
          },
          {
            "num": 32,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 2. [Video bài giảng] Bài 1 – Từ trường – Đường sức từ (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1H0m_mQ5s-k9bvHnnwM43GzpujPv7V8EC",
            "durationSeconds": 798,
            "docs": []
          },
          {
            "num": 33,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 3. [Video bài giảng] Bài 1 – Từ trường – Đường sức từ (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1H0m_mQ5s-k9bvHnnwM43GzpujPv7V8EC",
            "durationSeconds": 798,
            "docs": []
          },
          {
            "num": 34,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 4. [Video bài giảng] Bài 2 – Từ trường của dây dẫn có hình dạng đặc biệt (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1xMuMNxleorW8phD6jU8XwOKB5ajgdfb4",
            "durationSeconds": 3406,
            "docs": []
          },
          {
            "num": 35,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 5. [Video bài giảng] Bài 2 – Từ trường của dây dẫn có hình dạng đặc biệt (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "17JC4g3EcCkRrGeBAy2x26ohUTicPL5_W",
            "durationSeconds": 510,
            "docs": []
          },
          {
            "num": 36,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 6. [Video bài giảng] Bài 2 – Từ trường của dây dẫn có hình dạng đặc biệt (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1PCmEJlKLGj_H3TDBEK_-Bwhld_5bF9Qi",
            "durationSeconds": 4053,
            "docs": []
          },
          {
            "num": 37,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 7. [Video bài giảng] Bài 4 – Lực từ tác dụng lên đoạn dây dẫn thẳng (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "18cGi7GStDlI5q_u8PzpmL7N4rHZNOX0W",
            "durationSeconds": 1242,
            "docs": []
          },
          {
            "num": 38,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 8. [Video bài giảng] Bài 4 – Lực từ tác dụng lên đoạn dây dẫn thẳng (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1l1V06BotPdh-DzxOJEgJGdKs4T7QSX-u",
            "durationSeconds": 3077,
            "docs": []
          },
          {
            "num": 39,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 9. [Video bài giảng] Bài 4 – Lực từ tác dụng lên đoạn dây dẫn thẳng (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1l1V06BotPdh-DzxOJEgJGdKs4T7QSX-u",
            "durationSeconds": 3077,
            "docs": []
          },
          {
            "num": 40,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 10. [Video bài giảng] Bài 5 – Từ thông (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1jk-iY-v4Y0nvD0IgLolt4VPaqMHQB5Zu",
            "durationSeconds": 1707,
            "docs": []
          },
          {
            "num": 41,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 11. [Video bài giảng] Bài 5 – Từ thông (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1BtoYgMsGQYoNby4FzUR7IDVcjhqaOEhh",
            "durationSeconds": 2467,
            "docs": []
          },
          {
            "num": 42,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 12. [Video bài giảng] Bài 5 – Từ thông (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1dyu3wSHWq-TmSsnPq23mBb38td3t1QlS",
            "durationSeconds": 1286,
            "docs": []
          },
          {
            "num": 43,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 13. [Video bài giảng] Bài 6 – Hiện tượng cảm ứng điện từ (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1FJ91YZlDSzH_M5vEHpeRNcH4Y4DtkqaT",
            "durationSeconds": 1805,
            "docs": []
          },
          {
            "num": 44,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 14. [Video bài giảng] Bài 6 – Hiện tượng cảm ứng điện từ (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1ZQD5a9Md4VNtMvqp6IDvmPdRLqkbleVR",
            "durationSeconds": 1669,
            "docs": []
          },
          {
            "num": 45,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 15. [Video bài giảng] Bài 6 – Hiện tượng cảm ứng điện từ (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "123MGpPLd3THzrl9GIlor_wHHf37PpQCz",
            "durationSeconds": 1116,
            "docs": []
          },
          {
            "num": 46,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 16. [Video bài giảng] Bài 8 – Nguyên tắc tạo ra dòng điện xoay chiều (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1Y2z0A3UuErVr0tWRhbX4DbzvnEz2Z7EX",
            "durationSeconds": 3843,
            "docs": []
          },
          {
            "num": 47,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 17. [Video bài giảng] Bài 8 – Nguyên tắc tạo ra dòng điện xoay chiều (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1Y2z0A3UuErVr0tWRhbX4DbzvnEz2Z7EX",
            "durationSeconds": 3843,
            "docs": []
          },
          {
            "num": 48,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 18. [Video bài giảng] Bài 10 – Máy phát điện xoay chiều một pha",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1V-j87y_AQxdGVqK19zkGgMgYf4zmYCqH",
            "durationSeconds": 4476,
            "docs": []
          },
          {
            "num": 49,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 19. [Video bài giảng] Bài 11 – Máy biến áp (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1UN1JpvVAfAbIyBsmlxew_7zmBlTjAV4Q",
            "durationSeconds": 7549,
            "docs": []
          },
          {
            "num": 50,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 20. [Video bài giảng] Bài 11 – Máy biến áp (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1r2phEZ_DvMN9ij9cjJmuIv7KAPcvZTfh",
            "durationSeconds": 3508,
            "docs": []
          },
          {
            "num": 51,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 21. [Video bài giảng] Bài 11 – Máy biến áp (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "15gqpbwOUd3MkYwaxrN7CUJd-brLnBcwp",
            "durationSeconds": 750,
            "docs": []
          },
          {
            "num": 52,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 22. [Video bài giảng] Bài 11 – Máy biến áp (Phần 4)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "15gqpbwOUd3MkYwaxrN7CUJd-brLnBcwp",
            "durationSeconds": 750,
            "docs": []
          },
          {
            "num": 53,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 23. [Video bài giảng] Bài 12 – Truyền tải điện năng",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1czJKLH1xGtXnPrfKj_NmzovcafCx7v-c",
            "durationSeconds": 1319,
            "docs": []
          },
          {
            "num": 54,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 24. [Video bài giảng] Bài 13 – Điện từ trường và sóng điện từ (Phần 1)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1v5N2Ysz9imI8C-XeScvp8zZpQlsxFR_n",
            "durationSeconds": 4883,
            "docs": []
          },
          {
            "num": 55,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 25. [Video bài giảng] Bài 13 – Điện từ trường và sóng điện từ (Phần 2)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1S0_lstAIsJNB5spYRjlaCNjjfI6TFFL-",
            "durationSeconds": 1368,
            "docs": []
          },
          {
            "num": 56,
            "title": "[Bài giảng lí thuyết cơ bản từ trường] – 26. [Video bài giảng] Bài 13 – Điện từ trường và sóng điện từ (Phần 3)",
            "topicTitle": "Bài giảng lí thuyết cơ bản từ trường",
            "videoId": "1S0_lstAIsJNB5spYRjlaCNjjfI6TFFL-",
            "durationSeconds": 1368,
            "docs": []
          }
        ]
      }
    ]
  },
  {
    "key": "vna_7",
    "groupTitle": "SÁCH — Phong tỏa Vật lí 12",
    "sourceSlug": "vat-ly-ly-thay-vu-ngoc-anh-mapstudy-2k9--sach-phong-toa-vat-li-12-2",
    "chapters": [
      {
        "id": "ch_vl_vna_7_1",
        "title": "SÁCH PHONG TỎA VẬT LÍ 12 - KHÍ LÍ TƯỞNG",
        "lessons": [
          {
            "num": 1,
            "title": "SÁCH PHONG TỎA VẬT LÍ 12 - KHÍ LÍ TƯỞNG",
            "topicTitle": "Tài liệu chung",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1gX0_jYUB9jdWzvXfaaIv9XIqzZEwipTq"
              }
            ]
          },
          {
            "num": 2,
            "title": "[BÀI 1] – 1. [Video] 1. Video lí thuyết – Mô hình động học phân tử chất khí",
            "topicTitle": "BÀI 1. MÔ HÌNH ĐỘNG HỌC PHÂN TỬ CHẤT KHÍ",
            "videoId": "1OaWrd15TTkMSDj717vTwVSrggm7DqRHd",
            "durationSeconds": 1043,
            "docs": []
          },
          {
            "num": 3,
            "title": "[BÀI 1] – 2. [Video chữa chi tiết] Ví dụ minh họa",
            "topicTitle": "BÀI 1. MÔ HÌNH ĐỘNG HỌC PHÂN TỬ CHẤT KHÍ",
            "videoId": "1SI6fZ2CibmYPU_7X576yWIGptNXMIE5q",
            "durationSeconds": 2157,
            "docs": []
          },
          {
            "num": 4,
            "title": "[BÀI 1] – 3. [Video chữa chi tiết] Đề luyện tập số 1",
            "topicTitle": "BÀI 1. MÔ HÌNH ĐỘNG HỌC PHÂN TỬ CHẤT KHÍ",
            "videoId": "15wlGxF4kjmTr_odNbsJ_cW4IQNOl77mc",
            "durationSeconds": 2816,
            "docs": []
          },
          {
            "num": 5,
            "title": "[BÀI 2] – 1. [Video] 1. Video lí thuyết – Định luật Boyle",
            "topicTitle": "BÀI 2. ĐỊNH LUẬT BOYLE",
            "videoId": "1YmMe2KIZ5TBK_Q9xaosp00Vv63lt7wyL",
            "durationSeconds": 1338,
            "docs": []
          },
          {
            "num": 6,
            "title": "[BÀI 2] – 2. [Video chữa chi tiết] Đề luyện tập số 2",
            "topicTitle": "BÀI 2. ĐỊNH LUẬT BOYLE",
            "videoId": "1bDzTdJw-1B--F1zQnUAJ-3ONtX_SZdvp",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 7,
            "title": "[BÀI 3] – 1. [Video] 1. Video lí thuyết – Định luật Charles",
            "topicTitle": "BÀI 3. ĐỊNH LUẬT CHARLES",
            "videoId": "1Qnfm75P9rG2VcKDzG8ERkcDiSU1BgBhG",
            "durationSeconds": 887,
            "docs": []
          },
          {
            "num": 8,
            "title": "[BÀI 3] – 2. [Video chữa chi tiết] Đề luyện tập số 3",
            "topicTitle": "BÀI 3. ĐỊNH LUẬT CHARLES",
            "videoId": "1ceEJVoi2gsVftmzcZaaA4ugoITFK73Li",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 9,
            "title": "[BÀI 3] – 3. [Video bài giảng] Dạng định luật Boyle",
            "topicTitle": "BÀI 3. ĐỊNH LUẬT CHARLES",
            "videoId": "19Yn-GroQSedAnl5bNX5Jn6e-Cc5JYw3A",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 10,
            "title": "[BÀI 3] – 4. [Video chữa chi tiết] Đề luyện tập số 4",
            "topicTitle": "BÀI 3. ĐỊNH LUẬT CHARLES",
            "videoId": "1KpCAuXUtFBrqY-1hxi_iCFbu3gv4vu2G",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 11,
            "title": "[BÀI 3] – 5. [Video bài giảng] Dạng ống thủy ngân, áp kế Torricelli",
            "topicTitle": "BÀI 3. ĐỊNH LUẬT CHARLES",
            "videoId": "1lJB65EJ5BFZiu_J8I64C0n2vyjCYhkOf",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 12,
            "title": "[BÀI 3] – 6.1. [Video chữa chi tiết] Đề luyện tập số 5 (Phần 1)",
            "topicTitle": "BÀI 3. ĐỊNH LUẬT CHARLES",
            "videoId": "1_IG1uj0QC6dEt6F1OWtp7EAtPdHeaer4",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 13,
            "title": "[BÀI 3] – 6.2. [Video chữa chi tiết] Đề luyện tập số 5 (Phần 2+3)",
            "topicTitle": "BÀI 3. ĐỊNH LUẬT CHARLES",
            "videoId": "1CqzHZ6mIoo6nrXU0NCj5esM1unVGY5OM",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 14,
            "title": "[BÀI 4] – 1. [Video] 1. Video lí thuyết – Quá trình đẳng tích",
            "topicTitle": "BÀI 4. QUÁ TRÌNH ĐẲNG TÍCH",
            "videoId": "1PviMhvk2h_A8PYbt-ZMTCKVipmkkFW-V",
            "durationSeconds": 666,
            "docs": []
          },
          {
            "num": 15,
            "title": "[BÀI 4] – 2. [Video bài giảng] Dạng định luật Charles",
            "topicTitle": "BÀI 4. QUÁ TRÌNH ĐẲNG TÍCH",
            "videoId": "1o-2I2EUB85WR6Fo8s0BMtvsywRwmc4II",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 16,
            "title": "[BÀI 4] – 3. [Video chữa chi tiết] Đề luyện tập số 6",
            "topicTitle": "BÀI 4. QUÁ TRÌNH ĐẲNG TÍCH",
            "videoId": "1pIWl7IlQi3fHNTSA_1aRTbnUC7crZOt5",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 17,
            "title": "[BÀI 5] – 1. [Video] 1. Video lí thuyết – Phương trình trạng thái của khí lí tưởng",
            "topicTitle": "BÀI 5. PHƯƠNG TRÌNH TRẠNG THÁI CỦA KHÍ LÍ TƯỞNG",
            "videoId": "11Ia0ybrL5gk0zD3zC71wuzsZwmgpC-Pq",
            "durationSeconds": 891,
            "docs": []
          },
          {
            "num": 18,
            "title": "[BÀI 5] – 2. [Video bài giảng] Dạng quá trình đẳng tích",
            "topicTitle": "BÀI 5. PHƯƠNG TRÌNH TRẠNG THÁI CỦA KHÍ LÍ TƯỞNG",
            "videoId": "1hcXDV2Day_j-Udg7vgebWNDEiPaOPuEh",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 19,
            "title": "[BÀI 5] – 2. [Video chữa chi tiết] Đề luyện tập số 8",
            "topicTitle": "BÀI 5. PHƯƠNG TRÌNH TRẠNG THÁI CỦA KHÍ LÍ TƯỞNG",
            "videoId": "18azX7Qs3J-_SBJd7_1SO3D1ZFYvT3Dtx",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 20,
            "title": "[BÀI 5] – 3. [Video chữa chi tiết] Đề luyện tập số 7",
            "topicTitle": "BÀI 5. PHƯƠNG TRÌNH TRẠNG THÁI CỦA KHÍ LÍ TƯỞNG",
            "videoId": "1w0CW-jVgUITzwSXxPxd_bHkUih9Ogk7N",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 21,
            "title": "[BÀI 6] – 1. [Video] 1. Video lí thuyết – Áp suất khí theo mô hình động học phân tử",
            "topicTitle": "BÀI 6. ÁP SUẤT KHÍ THEO MÔ HÌNH ĐỘNG HỌC PHÂN TỬ",
            "videoId": "1zJTGRN0fDDgMAjlJ863gzHzNnLNfMaV8",
            "durationSeconds": 1353,
            "docs": []
          },
          {
            "num": 22,
            "title": "[BÀI 6] – 2. [Video chữa chi tiết] Đề luyện tập số 8",
            "topicTitle": "BÀI 6. ÁP SUẤT KHÍ THEO MÔ HÌNH ĐỘNG HỌC PHÂN TỬ",
            "videoId": "16g3_arWQBhV6cqENb-PxLo8WAXmUUzHz",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 23,
            "title": "[BÀI 6] – 3. [Video bài giảng] Dạng phương trình trạng thái",
            "topicTitle": "BÀI 6. ÁP SUẤT KHÍ THEO MÔ HÌNH ĐỘNG HỌC PHÂN TỬ",
            "videoId": "1B7teNYflWcOGDKJRufDvrGKH9TY2hK2f",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      },
      {
        "id": "ch_vl_vna_7_2",
        "title": "SÁCH PHONG TỎA VẬT LÍ 12 – VẬT LÍ NHIỆT",
        "lessons": [
          {
            "num": 24,
            "title": "SÁCH PHONG TỎA VẬT LÍ 12 – VẬT LÍ NHIỆT",
            "topicTitle": "Tài liệu chung",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu",
                "id": "1-7TwV96Y4v9Ia9WQgk_EXVM2a4ZDBepA"
              }
            ]
          },
          {
            "num": 25,
            "title": "[BÀI 1] – 1. [Video] 1. Video lí thuyết – Cấu trúc của chất",
            "topicTitle": "BÀI 1. CẤU TRÚC CỦA CHẤT",
            "videoId": "11yoYreSJlEFLPSLDiwFb9c8rvK1zzacx",
            "durationSeconds": 1716,
            "docs": []
          },
          {
            "num": 26,
            "title": "[Phong Tỏa Nhiệt] - Bài 1 - Đề luyện tập số 1",
            "topicTitle": "BÀI 1. CẤU TRÚC CỦA CHẤT",
            "videoId": "1xvhXq4ZoCdtnBtX9YXJJRPx9JskrmpBJ",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 27,
            "title": "[Phong Tỏa Nhiệt] - Bài 1 - Đề luyện tập số 2",
            "topicTitle": "BÀI 1. CẤU TRÚC CỦA CHẤT",
            "videoId": "1SZFQ1JE6Ww62mP5xzTbcQBE2c-97fuKO",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 28,
            "title": "[BÀI 2] – 1. [Video] 1. Video lí thuyết – Sự chuyển thể các chất",
            "topicTitle": "BÀI 2. SỰ CHUYỂN THỂ CÁC CHẤT",
            "videoId": "1V6-MbhvRWTmxhMhPgon1dzmxY9waDczQ",
            "durationSeconds": 2122,
            "docs": []
          },
          {
            "num": 29,
            "title": "[Phong Tỏa Nhiệt] - Bài 2 - Đề luyện tập số 3",
            "topicTitle": "BÀI 2. SỰ CHUYỂN THỂ CÁC CHẤT",
            "videoId": "1SL08UPvtOn1YKTUny1ocPNrdBYb7HPPB",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 30,
            "title": "[Phong Tỏa Nhiệt] - Bài 2 - Đề luyện tập số 4",
            "topicTitle": "BÀI 2. SỰ CHUYỂN THỂ CÁC CHẤT",
            "videoId": "1KYuzSuZdKV0f8p6sFMdwECe7OHnxKhf6",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 31,
            "title": "[BÀI 3] – 1. [Video bài giảng] Dạng định luật 1 của nhiệt động lực học",
            "topicTitle": "BÀI 3. NỘI NĂNG, ĐỊNH LUẬT 1 NHIỆT ĐỘNG LỰC HỌC",
            "videoId": "1kV-ZkqBmh8zqR4uPJyUT93Fe74kNQYn6",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 32,
            "title": "[BÀI 3] – 2. [Video chữa chi tiết] Đề luyện tập số 6",
            "topicTitle": "BÀI 3. NỘI NĂNG, ĐỊNH LUẬT 1 NHIỆT ĐỘNG LỰC HỌC",
            "videoId": "1wRxKX10sitas0s2mapYusD82peoChtEw",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 33,
            "title": "[BÀI 3] – 2. [Video] 2. Video lí thuyết – Nội năng. Định luật 1 nhiệt động lực học",
            "topicTitle": "BÀI 3. NỘI NĂNG, ĐỊNH LUẬT 1 NHIỆT ĐỘNG LỰC HỌC",
            "videoId": "1zXFvd0siO_9ZDVHP5fMg6-aa4UQLPOL-",
            "durationSeconds": 1176,
            "docs": []
          },
          {
            "num": 34,
            "title": "[Phong Tỏa Nhiệt] - Bài 3 - Đề luyện tập số 5",
            "topicTitle": "BÀI 3. NỘI NĂNG, ĐỊNH LUẬT 1 NHIỆT ĐỘNG LỰC HỌC",
            "videoId": "14kMiDmOjxyuaWFkMy7-jtf6ssMcs1Jjv",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 35,
            "title": "[BÀI 4] – 1. [Video] 1. Video lí thuyết – Thang nhiệt độ",
            "topicTitle": "BÀI 4. THANG NHIỆT ĐỘ",
            "videoId": "1C6i1zOcldP7ptjobdjmlLyg4euYT67gx",
            "durationSeconds": 1912,
            "docs": []
          },
          {
            "num": 36,
            "title": "[BÀI 4] – 2. [Video chữa chi tiết] Ví dụ minh họa",
            "topicTitle": "BÀI 4. THANG NHIỆT ĐỘ",
            "videoId": "1KQzX53N6ZTQdKJ5DotXLO27CG7G3p6Kr",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 37,
            "title": "[BÀI 4] – 3. [Video chữa chi tiết] Đề luyện tập số 7",
            "topicTitle": "BÀI 4. THANG NHIỆT ĐỘ",
            "videoId": "1qUJuUJU2t-2tYfxAHaqlFkCUCzKRwEsO",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 38,
            "title": "[BÀI 5] – 1. [Video] 1. Video lí thuyết – Nhiệt dung riêng",
            "topicTitle": "BÀI 5. NHIỆT DUNG RIÊNG",
            "videoId": "1-eSdYhBPeOUE5O-eZ_ZML5cg3ojBBcwN",
            "durationSeconds": 1084,
            "docs": []
          },
          {
            "num": 39,
            "title": "[BÀI 5] – 3. [Video bài giảng] Dạng nhiệt dung riêng",
            "topicTitle": "BÀI 5. NHIỆT DUNG RIÊNG",
            "videoId": "1guIywjhjiUOEPQoqFzE8EDsA8MKjsuqj",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 40,
            "title": "[BÀI 5] – 4. [Video bài giảng] Dạng truyền nhiệt và thực hiện công",
            "topicTitle": "BÀI 5. NHIỆT DUNG RIÊNG",
            "videoId": "1EonmU_QAMVwGIuR92-Um4Z530eipl0GD",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 41,
            "title": "[BÀI 5] – 5. [Video bài giảng] Dạng năng suất tỏa nhiệt",
            "topicTitle": "BÀI 5. NHIỆT DUNG RIÊNG",
            "videoId": "1EHgzMEpj-A8T_yMTTfjqGKia5wrKBga3",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 42,
            "title": "[BÀI 5] – 6. [Video chữa chi tiết] Đề luyện tập số 9",
            "topicTitle": "BÀI 5. NHIỆT DUNG RIÊNG",
            "videoId": "1TqmbQUTC6EpPqT6ptYyUM9cfdT594g1T",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 43,
            "title": "[BÀI 5] – 7. [Video bài giảng] Dạng trao đổi nhiệt",
            "topicTitle": "BÀI 5. NHIỆT DUNG RIÊNG",
            "videoId": "1BIm9hP_VnjzxFMTQbVNpvPexDJK0dMCL",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 44,
            "title": "[BÀI 5] – 8. [Video chữa chi tiết] Đề luyện tập số 10",
            "topicTitle": "BÀI 5. NHIỆT DUNG RIÊNG",
            "videoId": "1Nb096ickTRtTxrlZoBlf0DztUG7ooy82",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 45,
            "title": "[BÀI 6] – 1. [Video] 1. Video lí thuyết – Nhiệt nóng chảy riêng và Nhiệt hóa hơi riêng",
            "topicTitle": "BÀI 6. NHIỆT NÓNG CHẢY RIÊNG VÀ NHIỆT HÓA HƠI RIÊNG",
            "videoId": "1fI6BmqcgnQ8zVea7ityB9PTj5S5szHwU",
            "durationSeconds": 1200,
            "docs": []
          },
          {
            "num": 46,
            "title": "[BÀI 6] – 2. [Video chữa chi tiết] Đề luyện tập số 11",
            "topicTitle": "BÀI 6. NHIỆT NÓNG CHẢY RIÊNG VÀ NHIỆT HÓA HƠI RIÊNG",
            "videoId": "1Jka7S93Lp55_6AeVZYBtRJN2j0AjmEmt",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 47,
            "title": "[BÀI 6] – 3. [Video bài giảng] Dạng sự nóng chảy",
            "topicTitle": "BÀI 6. NHIỆT NÓNG CHẢY RIÊNG VÀ NHIỆT HÓA HƠI RIÊNG",
            "videoId": "1QwTNitiYD8kIrE0SyvGNg1s0-jpXSLAw",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 48,
            "title": "[BÀI 6] – 4. [Video chữa chi tiết] Đề luyện tập số 12",
            "topicTitle": "BÀI 6. NHIỆT NÓNG CHẢY RIÊNG VÀ NHIỆT HÓA HƠI RIÊNG",
            "videoId": "1dv1n5rBji0xfwufncVUZCrY_O70P0sEP",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 49,
            "title": "[BÀI 6] – 5. [Video bài giảng] Dạng sự hóa hơi",
            "topicTitle": "BÀI 6. NHIỆT NÓNG CHẢY RIÊNG VÀ NHIỆT HÓA HƠI RIÊNG",
            "videoId": "1Np4s5N5HLuh8xCSILaEyIrGY8OUvrlTn",
            "durationSeconds": 0,
            "docs": []
          },
          {
            "num": 50,
            "title": "[BÀI 6] – 6. [Video chữa chi tiết] Đề luyện tập số 13",
            "topicTitle": "BÀI 6. NHIỆT NÓNG CHẢY RIÊNG VÀ NHIỆT HÓA HƠI RIÊNG",
            "videoId": "1oRmTTHDVvOn9ymKQE8xOZu8olR3cicA1",
            "durationSeconds": 0,
            "docs": []
          }
        ]
      }
    ]
  }
];

let cachedVatLyVnaSeedPayload: BuiltinCourseSeedPayload | null = null;

export function getVatLyVuNgocAnhCourseSeed(): BuiltinCourseSeedPayload {
  if (cachedVatLyVnaSeedPayload) return cachedVatLyVnaSeedPayload;

  const seedTimestamp = "2026-12-04T14:15:00.000Z";
  const chapters: CourseChapter[] = [];
  const lessons: CourseLesson[] = [];
  const lessonOutline: CourseLessonOutlineItem[] = [];

  let chapterOrder = 0;
  let globalOrder = 0;
  let videoLessonCount = 0;
  let docOnlyLessonCount = 0;
  let freeLessonCount = 0;
  let paidLessonCount = 0;
  let totalPaidLessonsPriceVnd = 0;
  let totalMaterialsCount = 0;
  let totalDurationSeconds = 0;

  for (const group of RAW_VAT_LY_VNA_GROUPS) {
    for (const rawCh of group.chapters) {
      chapters.push({
        id: rawCh.id,
        groupTitle: group.groupTitle,
        title: rawCh.title,
        order: chapterOrder++,
      });

      // Deduplicate repeated shared materialItems per topic inside lessonOutline so the
      // courses/{courseId} Firestore document stays comfortably below the 1 MiB limit,
      // while preserving 100% of materials on every individual courses/{courseId}/lessons/{lessonId} doc.
      const seenTopicMaterialKeys = new Set<string>();

      for (const rawLes of rawCh.lessons) {
        const lessonId = `ls_vl_vna_${group.key}_${rawLes.num}`;
        const hasVideo = Boolean(rawLes.videoId);
        const videoUrl = hasVideo
          ? `https://drive.google.com/file/d/${rawLes.videoId}/preview`
          : "";
        const durationSeconds = Math.max(0, Math.round(rawLes.durationSeconds || 0));
        const durationMinutes =
          durationSeconds > 0 ? Math.max(1, Math.round(durationSeconds / 60)) : 0;

        const materials: CourseLessonMaterial[] = rawLes.docs.map((docItem, dIdx) => {
          const isFullUrl = /^https?:\/\//i.test(docItem.id);
          return {
            id: `${lessonId}_mat_${dIdx + 1}`,
            label: docItem.label,
            type: "link",
            url: isFullUrl ? docItem.id : `https://drive.google.com/file/d/${docItem.id}/view`,
            fileName: `${docItem.label}.pdf`,
          };
        });

        const topicKey = `${rawCh.id}::${rawLes.topicTitle}`;
        const outlineMaterialItems: CourseOutlineMaterialItem[] = [];
        for (let mIdx = 0; mIdx < materials.length; mIdx++) {
          const m = materials[mIdx];
          const rawDocId = rawLes.docs[mIdx]?.id || m.id;
          const dedupeKey = `${topicKey}::${rawDocId}`;
          if (seenTopicMaterialKeys.has(dedupeKey)) continue;
          seenTopicMaterialKeys.add(dedupeKey);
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
        const priceVnd = hasVideo ? VAT_LY_VU_NGOC_ANH_VIDEO_PRICE_VND : 0;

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
          courseId: VAT_LY_VU_NGOC_ANH_COURSE_ID,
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
    id: VAT_LY_VU_NGOC_ANH_COURSE_ID,
    title: "VẬT LÝ 12 2K9 — THẦY VŨ NGỌC ANH (MAPSTUDY)",
    code: "VAT-LY-12-VU-NGOC-ANH",
    description:
      "Trọn bộ 7 khóa học Vật lý 12 & Luyện thi THPT Quốc gia Thầy Vũ Ngọc Anh (MAPSTUDY): LIVE I Chuyên đề Cơ bản, LIVE M Tiến trình Nghiên cứu Vật lý, cùng bộ 5 khóa Sách chuyên sâu (Tinh hoa Lí thuyết, Mô hình Thí nghiệm, Nhập môn Vật lí 12, Cày Lí thuyết 360 Độ, Phong tỏa Vật lí 12). Tổng 7 phần, 48 chương, 676 bài học (661 video bài giảng + 15 mục chỉ tài liệu PDF, tổng 538 lượt đính kèm tài liệu). Học phí tính lẻ theo từng video chỉ 49đ/video (mục chỉ chứa tài liệu PDF miễn phí). Hai khóa LIVE O & LIVE E chưa khai giảng có thể được Admin bổ sung trực tiếp trong trình quản trị.",
    thumbnailUrl: "/images/subjects/physics.jpg",
    subject: "VẬT LÝ",
    gradeCategory: "Lớp 12",
    instructorName: "Thầy Vũ Ngọc Anh (MAPSTUDY)",
    status: "published",
    isFeatured: true,
    accessMode: "per_video",
    priceVnd: 0,
    defaultLessonPriceVnd: VAT_LY_VU_NGOC_ANH_VIDEO_PRICE_VND,
    salesEnabled: true,
    unlockFullPolicy: "unlock_all_videos",
    freePreviewCount: 0,
    allowSingleLessonPurchase: true,
    paidVideoPreviewEnabled: false,
    paidVideoPreviewSeconds: 180,
    unlockResourcesWithVideo: true,
    unlockMaterialsWithVideo: true,
    unlockExamsWithVideo: true,
    resourceUnlockScope: "any_video_in_topic",
    chapters,
    lessonOutline,
    lessonCount: lessons.length,
    freeLessonCount,
    paidLessonCount,
    minPaidLessonPriceVnd: VAT_LY_VU_NGOC_ANH_VIDEO_PRICE_VND,
    totalPaidLessonsPriceVnd,
    totalFullCourseCostVnd: totalPaidLessonsPriceVnd,
    totalDurationMinutes,
    totalDurationSeconds,
    createdAt: seedTimestamp,
    updatedAt: seedTimestamp,
    createdBy: "builtin_seed",
    updatedBy: "builtin_seed",
  };

  cachedVatLyVnaSeedPayload = {
    courseId: VAT_LY_VU_NGOC_ANH_COURSE_ID,
    seedVersion: VAT_LY_VU_NGOC_ANH_SEED_VERSION,
    course,
    lessons,
    stats: {
      groupCount: RAW_VAT_LY_VNA_GROUPS.length,
      chapterCount: chapters.length,
      lessonCount: lessons.length,
      videoLessonCount,
      docOnlyLessonCount,
      materialsCount: totalMaterialsCount,
      totalDurationSeconds,
      totalFullCourseCostVnd: totalPaidLessonsPriceVnd,
    },
  };

  return cachedVatLyVnaSeedPayload;
}

/**
 * Returns ONLY the sanitized public Course document (ZERO videoUrl and ZERO material URLs).
 */
export function getSanitizedVatLyVuNgocAnhCourse(): Course {
  return getVatLyVuNgocAnhCourseSeed().course;
}
