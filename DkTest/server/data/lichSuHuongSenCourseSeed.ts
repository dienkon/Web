import type {
  Course,
  CourseChapter,
  CourseLesson,
  CourseLessonMaterial,
  CourseLessonOutlineItem,
  CourseOutlineMaterialItem,
} from "../../src/types/course.js";

export const LICH_SU_HUONG_SEN_COURSE_ID = "course_lich_su_huong_sen_2k9";
export const LICH_SU_HUONG_SEN_SEED_VERSION = "2.1.4";
export const LICH_SU_HUONG_SEN_VIDEO_PRICE_VND = 49;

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

export interface BuiltinCourseSeedPayload {
  courseId: string;
  seedVersion: string;
  course: Course;
  lessons: CourseLesson[];
  stats: {
    groupCount: number;
    chapterCount: number;
    lessonCount: number;
    videoLessonCount: number;
    docOnlyLessonCount: number;
    materialsCount: number;
    totalDurationSeconds: number;
    totalFullCourseCostVnd: number;
  };
}

const RAW_LICH_SU_GROUPS: RawSeedGroup[] = [
  {
    "key": "ltnt",
    "groupTitle": "LÝ THUYẾT NỀN TẢNG LỊCH SỬ 12 2K9",
    "sourceSlug": "lich-su-su-co-nguyen-huong-sen-sangsang-2k9--ly-thuyet-nen-tang-lich-su-12-2k9",
    "chapters": [
      {
        "id": "ch_ls_ltnt_1",
        "title": "CHỦ ĐỀ 1: THẾ GIỚI TRONG VÀ SAU CHIẾN TRANH LẠNH",
        "lessons": [
          {
            "num": 1,
            "title": "ĐÁP ÁN SÁCH LTNT",
            "topicTitle": "Sách & Đáp án Lý thuyết nền tảng",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Bản cập nhật trang 73",
                "id": "11mOrtiKhwRPKrly9fyDg4K2fcvTB3XMv"
              },
              {
                "label": "Bản cập nhật trang 159",
                "id": "1gJXwO5PQwhgTvg0ZNsRUZAhzQ_4VcRHj"
              },
              {
                "label": "Đáp án bài 6",
                "id": "1WcdQuJvHyXaXlrEt6ONs3rDzzsmVlp1m"
              },
              {
                "label": "Đáp án bài 7",
                "id": "1P-YhPyrAFmNknoK99GFMIqmPo9nEp9r9"
              },
              {
                "label": "Đáp án bài 8",
                "id": "1OMGNeS5JCq3sK9Pb5pmMOy2sNd2YSU1y"
              },
              {
                "label": "Đáp án bài 9",
                "id": "1c2FOlbtlcXUFc1k4xyHpRIm--X-LZAHm"
              },
              {
                "label": "Đáp án bài 10",
                "id": "1qXZujoA71oo2dFwz0lFEr8kRVGz2hlYZ"
              },
              {
                "label": "Đáp án bài 11",
                "id": "1YicJUQlRdI7DhMPxo_kpmkjvMr3R4tTF"
              },
              {
                "label": "Đáp án bài 12",
                "id": "1xihDaMrGnXnKJrj4_1XGuGR5FeS_tJnX"
              },
              {
                "label": "Đáp án bài 13",
                "id": "1TJL4ZbUaIywoLMilIREhtZkCn_yqjeov"
              },
              {
                "label": "Đáp án bài 14",
                "id": "1yowWFEkS2tzB3x9VWt1JYNXbRo_nMSy5"
              },
              {
                "label": "Đáp án bài 15",
                "id": "1o93onOx624njuEMU5c8ylFfUjsWtXfAt"
              },
              {
                "label": "Đáp án bài 16",
                "id": "1iOQKnssf20j20h6gtGkt9EU-IdegTb1a"
              },
              {
                "label": "Đáp án bài 17",
                "id": "1WsIbfxpD1aZIpsPyzGKT2Kh9i4FWeLqG"
              }
            ]
          },
          {
            "num": 2,
            "title": "ruột sách",
            "topicTitle": "Sách & Đáp án Lý thuyết nền tảng",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Ruột sách - Phần 1",
                "id": "1-VlRsyrZgcNNqsrk76in2NwUf99_AsmS"
              },
              {
                "label": "Ruột sách - Phần 2",
                "id": "1KR9CtY1_HmwktRZLt2XIdxTFPyUuF71J"
              },
              {
                "label": "Ruột sách - Phần 3",
                "id": "1HntB2-7-FIksEOv-iiKIgYj6-J69FDdp"
              }
            ]
          },
          {
            "num": 3,
            "title": "Bài 1 Liên hợp quốc",
            "topicTitle": "Bài 1: Liên hợp quốc",
            "videoId": "1QjOTMSGffs4W4TyIJABLc4Q5m-P_NL6i",
            "durationSeconds": 2508,
            "docs": []
          },
          {
            "num": 4,
            "title": "Chữa đề luyện bài 1",
            "topicTitle": "Bài 1: Liên hợp quốc",
            "videoId": "1rNwdDjkhqqME8v4eSbNJFe4FA-LGHlDc",
            "durationSeconds": 2205,
            "docs": [
              {
                "label": "Đáp án / Lời giải bài 1",
                "id": "1NDPW0qR7smgcjQrFJANyZYUUUUjaDED8"
              },
              {
                "label": "Đề 1",
                "id": "1jRgzK1mh1laP3VSez15l0pcgGtnHGWfN"
              }
            ]
          },
          {
            "num": 5,
            "title": "Bài 2 Trật tự thế giới trong chiến tranh lạnh P1",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1bxHxCBoycA2S_cHKN59hngbegc-LjQKx",
            "durationSeconds": 910,
            "docs": []
          },
          {
            "num": 6,
            "title": "Bài 2 Trật tự thế giới trong chiến tranh lạnh P2",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1NdHcXd3P-r6Hqf6K0Jj70FAmI8aaEU5s",
            "durationSeconds": 1084,
            "docs": []
          },
          {
            "num": 7,
            "title": "Chữa đề luyện bài 2",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1em5H-iBu9pNs6K8XKg1Ex0adwJTcFRUy",
            "durationSeconds": 2359,
            "docs": [
              {
                "label": "Đáp án / Lời giải bài 2",
                "id": "1xLmGfOhzI2ao7Q-xE5rmBm_B0Eu3ukKm"
              },
              {
                "label": "Đề 2",
                "id": "17DoZ-juHYxz-I2ALnG3yZZKsJcM9gXY9"
              }
            ]
          },
          {
            "num": 8,
            "title": "Bài 3 Trật tự thế giới sau chiến tranh lanh",
            "topicTitle": "Bài 3: Trật tự thế giới sau Chiến tranh lạnh",
            "videoId": "1iUwVp3ZWp-CQn7JDShHvUDl8Hd-tJtyR",
            "durationSeconds": 841,
            "docs": []
          },
          {
            "num": 9,
            "title": "Chữa đề luyện bài 3",
            "topicTitle": "Bài 3: Trật tự thế giới sau Chiến tranh lạnh",
            "videoId": "1jyPrFPbQy0jqv9G9YyYIQLni5gArXSY5",
            "durationSeconds": 1563,
            "docs": [
              {
                "label": "Đáp án / Lời giải bài 3",
                "id": "1pm-ZvYsJqnj24frbcrx16y309hZuxEKI"
              },
              {
                "label": "Đề 3",
                "id": "1Oz8_KPQEpEawwzf0Ih8EA6Cl_l-DncRp"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_ltnt_2",
        "title": "CHỦ ĐỀ 2: ASEAN: NHỮNG CHẶNG ĐƯỜNG LỊCH SỬ",
        "lessons": [
          {
            "num": 10,
            "title": "Bài 4 Sự ra đời và phát triển của hiệp hội các quốc gia ĐNA P1",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1GKrDh5OJdwrXymdwErWPNHyQjAHiUjpc",
            "durationSeconds": 738,
            "docs": []
          },
          {
            "num": 11,
            "title": "Bài 4 Sự ra đời và phát triển của hiệp hội các quốc gia ĐNA P2",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1x144_LKGdsH8PmYIeOym21X1lKxYO-8Y",
            "durationSeconds": 1320,
            "docs": []
          },
          {
            "num": 12,
            "title": "CHỮA ĐỀ LUYỆN BÀI 4 P1",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1_HkCgVEeiX0Wgajs9KbWxjtWO39iWuWY",
            "durationSeconds": 867,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 4 P1",
                "id": "1eas8K66bSheZ3s6cLxm7fWm_0cGj_tZg"
              },
              {
                "label": "Đề 4",
                "id": "1gO5tMLCHKyaq_z2CSYw9rkPZSw85BljF"
              }
            ]
          },
          {
            "num": 13,
            "title": "CHỮA ĐỀ LUYỆN BÀI 4 P2",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1VMxMa0CVsn8hak1YD627EJCdH-_eFCOE",
            "durationSeconds": 1077,
            "docs": []
          },
          {
            "num": 14,
            "title": "Bài 5 Cộng đồng ASEAN từ ý tưởng đến hiện thưc",
            "topicTitle": "Bài 5: Cộng đồng ASEAN từ ý tưởng đến hiện thực",
            "videoId": "1oH8sJsfa_GQg53pf8SmBu7FwpROqMWqU",
            "durationSeconds": 1194,
            "docs": []
          },
          {
            "num": 15,
            "title": "CHỮA ĐỀ LUYỆN BÀI 5",
            "topicTitle": "Bài 5: Cộng đồng ASEAN từ ý tưởng đến hiện thực",
            "videoId": "1zuaUrZpAfhCljo71yZrI8HoAu01dUaMV",
            "durationSeconds": 1349,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 5",
                "id": "1znIcWHu7iEXpyWBGO0MTStRvzCBcMjQ5"
              },
              {
                "label": "Đề 5",
                "id": "1eZMyA023nVb9oMV3e89ij54_8WCM54pe"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_ltnt_3",
        "title": "CHỦ ĐỀ 3: VIỆT NAM 1945-1975",
        "lessons": [
          {
            "num": 16,
            "title": "BÀI 6 CMT8 - 1945 P1",
            "topicTitle": "Bài 6: Cách mạng tháng Tám 1945",
            "videoId": "1zg1exH43tKZ6Mw8wkUx_IHCuyuhMdw_1",
            "durationSeconds": 1421,
            "docs": []
          },
          {
            "num": 17,
            "title": "BÀI 6 CMT8 - 1945 P2",
            "topicTitle": "Bài 6: Cách mạng tháng Tám 1945",
            "videoId": "1VvmdWLmCMbkR2SdLPNq5kzayLZiSD_o5",
            "durationSeconds": 1158,
            "docs": []
          },
          {
            "num": 18,
            "title": "CHỮA ĐỀ LUYỆN BÀI 6",
            "topicTitle": "Bài 6: Cách mạng tháng Tám 1945",
            "videoId": "1ueNS13nVIcc6SVwzsJabPAKYnRR5G9r6",
            "durationSeconds": 1898,
            "docs": [
              {
                "label": "Đáp án bài 6",
                "id": "190bRZXaAa4kXkwQ44H1G9hdABWB9qC27"
              },
              {
                "label": "Đề 6",
                "id": "1i0jsv4fLIoiNQMWVKfJjFBxaGmuoEIOH"
              }
            ]
          },
          {
            "num": 19,
            "title": "Bài 7: Cuộc kháng chiến chống thực dân pháp (1945 - 1954) Phần 1",
            "topicTitle": "Bài 7: Kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "1zqwDVf8zUIqPcDeXd4bXQ4-qSZHDC_0f",
            "durationSeconds": 1095,
            "docs": []
          },
          {
            "num": 20,
            "title": "Bài 7: Cuộc kháng chiến chống thực dân pháp (1945 - 1954) Phần 2",
            "topicTitle": "Bài 7: Kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "1hO3l5DgVzU29ygguU7u4lPWRHk_yR3ux",
            "durationSeconds": 1971,
            "docs": []
          },
          {
            "num": 21,
            "title": "Bài 7: Cuộc kháng chiến chống thực dân pháp (1945 - 1954) Phần 3",
            "topicTitle": "Bài 7: Kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "1--Tm3hj2D-u4oGT6D0iRZO73kGoM8b_I",
            "durationSeconds": 1971,
            "docs": []
          },
          {
            "num": 22,
            "title": "Bài 7: Cuộc kháng chiến chống thực dân pháp (1945 - 1954) Phần 4",
            "topicTitle": "Bài 7: Kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "1lxpuH8Tufciyaf2JlACEiC-WC6FcvlTa",
            "durationSeconds": 1164,
            "docs": []
          },
          {
            "num": 23,
            "title": "Bài 7: Cuộc kháng chiến chống thực dân pháp (1945 - 1954) Phần 5",
            "topicTitle": "Bài 7: Kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "1Xn4_Xye-kSp70XFiupGXxnbYk7ld9SCs",
            "durationSeconds": 1064,
            "docs": []
          },
          {
            "num": 24,
            "title": "CHỮA ĐỀ LUYỆN BÀI 7",
            "topicTitle": "Bài 7: Kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "1kM_QTLc6xoW29aKit2oDHuRhwmTCw4th",
            "durationSeconds": 2451,
            "docs": [
              {
                "label": "Tài liệu chữa đề luyện bài 7",
                "id": "14TYTEmW_TSWR3j646Ih1OuKMFeLg40Fj"
              }
            ]
          },
          {
            "num": 25,
            "title": "Bài 8: Kháng chiến chống Mỹ (1954-1975)P1",
            "topicTitle": "Bài 8: Kháng chiến chống Mỹ (1954 - 1975)",
            "videoId": "1azp7nKgy3fNI7gTsscv0qghN7w8OO0h6",
            "durationSeconds": 1531,
            "docs": []
          },
          {
            "num": 26,
            "title": "Bài 8: Kháng chiến chống Mỹ (1954-1975)P2",
            "topicTitle": "Bài 8: Kháng chiến chống Mỹ (1954 - 1975)",
            "videoId": "1B5Qk9OAzHh-PP8ZKzUmnElqTsVKj21v9",
            "durationSeconds": 1490,
            "docs": []
          },
          {
            "num": 27,
            "title": "Bài 8: Kháng chiến chống Mỹ (1954-1975)P3",
            "topicTitle": "Bài 8: Kháng chiến chống Mỹ (1954 - 1975)",
            "videoId": "1jzuajIw5cp6i6wdedINeBywxS9_LZkGT",
            "durationSeconds": 2037,
            "docs": []
          },
          {
            "num": 28,
            "title": "Bài 8: Kháng chiến chống Mỹ (1954-1975)P4",
            "topicTitle": "Bài 8: Kháng chiến chống Mỹ (1954 - 1975)",
            "videoId": "1iuqngtwyUH7ImdEyh5uckTndg2yH8sqK",
            "durationSeconds": 1355,
            "docs": []
          },
          {
            "num": 29,
            "title": "CHỮA ĐỀ LUYỆN BÀI 8",
            "topicTitle": "Bài 8: Kháng chiến chống Mỹ (1954 - 1975)",
            "videoId": "1MDCuFe66jiY6u4L7WXE0VjUgDlafE45z",
            "durationSeconds": 2496,
            "docs": [
              {
                "label": "Tài liệu chữa đề luyện bài 8",
                "id": "1Ul8m6ZJqCQKM71l99ruoT9lMfdoVNF4a"
              }
            ]
          },
          {
            "num": 30,
            "title": "Bài 9: 1975 - Nay",
            "topicTitle": "Bài 9: Việt Nam 1975 - Nay",
            "videoId": "1dfoPfhsiiyaAuDxHFOyleOMUnVjncXKn",
            "durationSeconds": 838,
            "docs": []
          },
          {
            "num": 31,
            "title": "CHỮA ĐỀ LUYỆN BÀI 9",
            "topicTitle": "Bài 9: Việt Nam 1975 - Nay",
            "videoId": "1p3Ag828FPFxfwr7K_Y7frnTgKhLH8wmn",
            "durationSeconds": 1222,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 9",
                "id": "1PJkYcRHG6WVVf2awzg4pOyrC7x66-_rB"
              },
              {
                "label": "ĐỀ LUYỆN BÀI 9",
                "id": "1ST70c7B6uvuHhNt_qN9L_KETvxONotrv"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_ltnt_4",
        "title": "Chủ đề 4: Đổi mới",
        "lessons": [
          {
            "num": 32,
            "title": "Bài 10: Việt Nam từ 1986 đến nay — Bài 10 Việt Nam từ 1986 đến nay P1",
            "topicTitle": "Bài 10: Việt Nam từ 1986 đến nay",
            "videoId": "1KGMtXLXayL1h1u_ayHI5pdYIkPru7iq0",
            "durationSeconds": 950,
            "docs": []
          },
          {
            "num": 33,
            "title": "Bài 10: Việt Nam từ 1986 đến nay — Bài 10 Việt Nam từ 1986 đến nay P2",
            "topicTitle": "Bài 10: Việt Nam từ 1986 đến nay",
            "videoId": "1tpN4jfcLs-xLCHe7o5O7xAuE5zDLGR5C",
            "durationSeconds": 483,
            "docs": []
          },
          {
            "num": 34,
            "title": "CHỮA ĐỀ LUYỆN BÀI 10",
            "topicTitle": "Bài 10: Việt Nam từ 1986 đến nay",
            "videoId": "12RLSggGiqQ8eSvfLnFCyvsFSf7hIInlu",
            "durationSeconds": 1310,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 10",
                "id": "17YJmenHcI5XT0W7hcd_LqBSSAojQT4Ej"
              },
              {
                "label": "ĐỀ LUYỆN BÀI 10",
                "id": "1wxrsK1YsZCddz5HRyOLmtD5dUtT-1e9t"
              }
            ]
          },
          {
            "num": 35,
            "title": "Bài 11: Thành tựu cơ bản và bài học công cuộc đổi mới Việt Nam 1986 - nay",
            "topicTitle": "Bài 11: Thành tựu cơ bản và bài học công cuộc đổi mới",
            "videoId": "1daAOy8_sTE6ROGMMltNNGAFJFmKce62s",
            "durationSeconds": 590,
            "docs": []
          },
          {
            "num": 36,
            "title": "CHỮA ĐỀ LUYỆN BÀI 11",
            "topicTitle": "Bài 11: Thành tựu cơ bản và bài học công cuộc đổi mới",
            "videoId": "10dtNRnDs_3LBQacxDKvj6R2eVG3nggO2",
            "durationSeconds": 1471,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 11",
                "id": "1rMfwVyxwfk5h6ROSQBXcbwe7iox1HX4Y"
              },
              {
                "label": "ĐỀ LUYỆN BÀI 11",
                "id": "1SqWtMGxX9bJz8IXPN-ILyBlWqqLcI2Ib"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_ltnt_5",
        "title": "Chủ đề 5: Đối ngoại",
        "lessons": [
          {
            "num": 37,
            "title": "Bài 12: Hoạt động đối ngoại của Việt Nam trong chiến tranh giành độc lập dân tộc",
            "topicTitle": "Bài 12: Đối ngoại trong chiến tranh giành độc lập dân tộc",
            "videoId": "19yOFVOAJrfZlUP-sEa9JFC5OEyHXnOs7",
            "durationSeconds": 1109,
            "docs": []
          },
          {
            "num": 38,
            "title": "CHỮA ĐỀ LUYỆN BÀI 12",
            "topicTitle": "Bài 12: Đối ngoại trong chiến tranh giành độc lập dân tộc",
            "videoId": "1omtAKm0in01utzfwYL8IbCeXE4xZ4UPz",
            "durationSeconds": 1306,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 12",
                "id": "1Rs8PTWCQGemIqBrfVFUqRFxFaNL8knfi"
              },
              {
                "label": "ĐỀ LUYỆN BÀI 12",
                "id": "19-H--0r50qJHzLm6H7zSZ3--C_b8F4gb"
              }
            ]
          },
          {
            "num": 39,
            "title": "Bài 13: Hoạt động đối ngoại của Việt Nam trong kháng chiến chống Pháp và chống Mỹ — Bài 13 Hoạt động đối ngoại của Việt Nam trong kháng chiến chống Pháp và chống Mỹ P2",
            "topicTitle": "Bài 13: Đối ngoại trong kháng chiến chống Pháp và chống Mỹ",
            "videoId": "16KTdovzeLT7bnGLDYwgejgdtRXQV5Occ",
            "durationSeconds": 645,
            "docs": []
          },
          {
            "num": 40,
            "title": "Bài 13: Hoạt động đối ngoại của Việt Nam trong kháng chiến chống Pháp và chống Mỹ — Bài 13 Hoạt động đối ngoại của Việt Nam trong kháng chiến chống Pháp và chống MỹP1",
            "topicTitle": "Bài 13: Đối ngoại trong kháng chiến chống Pháp và chống Mỹ",
            "videoId": "1D4uu-F-e70_rvov83bKV1xSfcZiS1_Ll",
            "durationSeconds": 988,
            "docs": []
          },
          {
            "num": 41,
            "title": "CHỮA ĐỀ LUYỆN BÀI 13",
            "topicTitle": "Bài 13: Đối ngoại trong kháng chiến chống Pháp và chống Mỹ",
            "videoId": "1fJxqIJrr1n3YivGDAzuQRssZwXzcQaFa",
            "durationSeconds": 1470,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 13",
                "id": "1pMMtnHswiklUXqRV78NDejVgzlsi8O96"
              },
              {
                "label": "ĐỀ LUYỆN BÀI 13",
                "id": "1N4ko82wLBlPe-qwwXVsmSS6GhEE_8qCV"
              }
            ]
          },
          {
            "num": 42,
            "title": "Bài 14: Hoạt động đối ngoại của Việt Nam từ năm 1975 đến nay",
            "topicTitle": "Bài 14: Hoạt động đối ngoại từ năm 1975 đến nay",
            "videoId": "1IpylWHpXi0f5h7z6aC5UdexnbC-jHbU1",
            "durationSeconds": 444,
            "docs": []
          },
          {
            "num": 43,
            "title": "CHỮA ĐỀ LUYỆN BÀI 14",
            "topicTitle": "Bài 14: Hoạt động đối ngoại từ năm 1975 đến nay",
            "videoId": "11wqH8n12_HT2WGuP-vK-ayi3QOzhMaUb",
            "durationSeconds": 1019,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 14",
                "id": "1bSjEGFL-iIo0Pc3gcPrGJR3uE4p6YhDi"
              },
              {
                "label": "ĐỀ LUYỆN BÀI 14",
                "id": "15MUYT2ZSIGRD29P04c4xy5IiNR14wxUm"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_ltnt_6",
        "title": "Chủ đề 6: Hồ Chí Minh",
        "lessons": [
          {
            "num": 44,
            "title": "Bài 15: Khái quát cuộc đời và sự nghiệp của Hồ Chí Minh",
            "topicTitle": "Bài 15: Khái quát cuộc đời và sự nghiệp Hồ Chí Minh",
            "videoId": "1Cq9ZZXwXhYEIAq9mRgbGOynwS2iJLZtr",
            "durationSeconds": 886,
            "docs": []
          },
          {
            "num": 45,
            "title": "CHỮA ĐỀ LUYỆN BÀI 15",
            "topicTitle": "Bài 15: Khái quát cuộc đời và sự nghiệp Hồ Chí Minh",
            "videoId": "1cWso3e0zJ33WRH1qTtMfypy7Daljou1E",
            "durationSeconds": 1150,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 15",
                "id": "1CUBC-Wc8_T1B2i95PH5mJ99TbXnbuB1Z"
              },
              {
                "label": "ĐỀ LUYỆN BÀI 15",
                "id": "1l-0EbM4HzGXy5wGgnHPRqI8Y0h6YA3PO"
              }
            ]
          },
          {
            "num": 46,
            "title": "Bài 16: Hồ Chí Minh - Anh hùng giải phóng dân tộc — Bài 16 Hồ Chí Minh - Anh hùng giải phóng dân tộc P1",
            "topicTitle": "Bài 16: Hồ Chí Minh - Anh hùng giải phóng dân tộc",
            "videoId": "1KNZwkQzfrQrOlUR3ktBMfaoj0NA3jWJz",
            "durationSeconds": 711,
            "docs": []
          },
          {
            "num": 47,
            "title": "Bài 16: Hồ Chí Minh - Anh hùng giải phóng dân tộc — Bài 16 Hồ Chí Minh - Anh hùng giải phóng dân tộc P2",
            "topicTitle": "Bài 16: Hồ Chí Minh - Anh hùng giải phóng dân tộc",
            "videoId": "1ho9EP-TuR9OkhHNknOm4jpO2kz_IuL-K",
            "durationSeconds": 629,
            "docs": []
          },
          {
            "num": 48,
            "title": "Bài 16: Hồ Chí Minh - Anh hùng giải phóng dân tộc — Bài 16 Hồ Chí Minh - Anh hùng giải phóng dân tộc P3",
            "topicTitle": "Bài 16: Hồ Chí Minh - Anh hùng giải phóng dân tộc",
            "videoId": "1_kkeXSseDIGukdenmBJGeL8bMqwJedja",
            "durationSeconds": 687,
            "docs": []
          },
          {
            "num": 49,
            "title": "CHỮA ĐỀ LUYỆN BÀI 16",
            "topicTitle": "Bài 16: Hồ Chí Minh - Anh hùng giải phóng dân tộc",
            "videoId": "16ABnMnnO9nnXoF_O3ZMvW4cV5taDJMwn",
            "durationSeconds": 1721,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 16",
                "id": "1NpPCXHGxOJE4AprNaWzhIUJw2iyyuHoN"
              },
              {
                "label": "ĐỀ LUYỆN BÀI 16",
                "id": "1Wk-bns4gyHvHXpUbeXGeS1SDW2S6BjqZ"
              }
            ]
          },
          {
            "num": 50,
            "title": "Bài 17: Dấu ấn Hồ Chí Minh trong lòng nhân dân thế giới và Việt Nam",
            "topicTitle": "Bài 17: Dấu ấn Hồ Chí Minh trong lòng nhân dân thế giới và Việt Nam",
            "videoId": "1tTkoP0ZPu9_Fbn-L6a6oUeWhCAzrfAjo",
            "durationSeconds": 271,
            "docs": []
          },
          {
            "num": 51,
            "title": "CHỮA ĐỀ LUYỆN BÀI 17",
            "topicTitle": "Bài 17: Dấu ấn Hồ Chí Minh trong lòng nhân dân thế giới và Việt Nam",
            "videoId": "19Vx7sRfq2_nJ7qSbXsASLIqFyQO159m6",
            "durationSeconds": 843,
            "docs": [
              {
                "label": "CHỮA ĐỀ LUYỆN BÀI 17",
                "id": "1JxFgUmbo5CTNLlAeVFqyvhh7LFMN1vUz"
              },
              {
                "label": "ĐỀ LUYỆN BÀI 17",
                "id": "1zIuqBWR9cUFhZEvc8K8Htl9-0pdVhD29"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_ltnt_7",
        "title": "Đề khảo sát XPS",
        "lessons": [
          {
            "num": 52,
            "title": "Đề 1: Bài 1-5",
            "topicTitle": "Đề 1: Bài 1-5",
            "videoId": "1R0aZcnJCiA6o5Hxk-AFh2wS6cwvzWf6z",
            "durationSeconds": 3900,
            "docs": [
              {
                "label": "Tài liệu Đề 1: Bài 1-5",
                "id": "1ux4PTIkSeMW6gpNCpTSM7HeGKfCVDT7T"
              }
            ]
          },
          {
            "num": 53,
            "title": "Đề 2: Bài 6,7 — Đề 2 Bài 6,7 P2",
            "topicTitle": "Đề 2: Bài 6, 7",
            "videoId": "1YbnrysZyfclBkDPaH771B9o-C0hFElhT",
            "durationSeconds": 1478,
            "docs": [
              {
                "label": "Tài liệu Đề 2: Bài 6, 7",
                "id": "1nNCQxL4N4Tm4BOKRmkXkCoqhlxCllm_T"
              }
            ]
          },
          {
            "num": 54,
            "title": "Đề 2: Bài 6,7 — Đề 2 Bài 6,7 P1",
            "topicTitle": "Đề 2: Bài 6, 7",
            "videoId": "1H9i8o_8vRl05X6Dx7F-0UjftdBPJ4oFn",
            "durationSeconds": 3594,
            "docs": [
              {
                "label": "Tài liệu Đề 2: Bài 6, 7",
                "id": "1nNCQxL4N4Tm4BOKRmkXkCoqhlxCllm_T"
              }
            ]
          },
          {
            "num": 55,
            "title": "Đề 3 Bài 8",
            "topicTitle": "Đề 3: Bài 8",
            "videoId": "1KuqrWiSOYYQ-tl2kFchuabf__30maZNd",
            "durationSeconds": 4561,
            "docs": [
              {
                "label": "Tài liệu Đề 3: Bài 8",
                "id": "1nIcHfUYKJxehDDBvcfNSrQ1EeqS3b-xM"
              }
            ]
          }
        ]
      }
    ]
  },
  {
    "key": "livec",
    "groupTitle": "LIVE C - LUYỆN THI CHUYÊN ĐỀ - SỬ 12 2K9 - NHS",
    "sourceSlug": "lich-su-su-co-nguyen-huong-sen-sangsang-2k9--live-c-luyen-thi-chuyen-de-su-12-2k9-nhs",
    "chapters": [
      {
        "id": "ch_ls_livec_1",
        "title": "HƯỚNG DẪN HỌC & CHUYÊN ĐỀ LIVE C",
        "lessons": [
          {
            "num": 1,
            "title": "HƯỚNG DẪN HỌC — Hướng dẫn học Live C",
            "topicTitle": "Hướng dẫn học",
            "videoId": "1bE074lO8PkEwO3EyXtiK93iLiKH4PldU",
            "durationSeconds": 281,
            "docs": []
          },
          {
            "num": 2,
            "title": "HƯỚNG DẪN HỌC — Hướng dẫn học Live S",
            "topicTitle": "Hướng dẫn học",
            "videoId": "1CYzYWSEnIgcmw1nPQsy_cD2CS58TIt2I",
            "durationSeconds": 2325,
            "docs": []
          },
          {
            "num": 3,
            "title": "Khai giảng khóa live C - Bài 1 Phần 1",
            "topicTitle": "Bài 1: Liên hợp quốc",
            "videoId": "1JgsqHbCAS7EdDUFojDTRtuD6R8slNXy2",
            "durationSeconds": 4869,
            "docs": []
          },
          {
            "num": 4,
            "title": "Khai giảng khóa live C - Bài 1 Phần 2",
            "topicTitle": "Bài 1: Liên hợp quốc",
            "videoId": "1HvjD8CiJvnXgwdnIK5wNVmxyFhyhwAaJ",
            "durationSeconds": 5276,
            "docs": []
          },
          {
            "num": 5,
            "title": "ĐỀ LUYỆN BÀI 1 LIÊN HỢP QUỐC",
            "topicTitle": "Bài 1: Liên hợp quốc",
            "videoId": "1mnIHpjSQCLfsLjELls482meQ1AmdRTeD",
            "durationSeconds": 3820,
            "docs": [
              {
                "label": "Đề luyện Bài 1 Liên hợp quốc",
                "id": "1LcRlK0bSmbDjjV3OrMKqeZdAGVf0DjoJ"
              }
            ]
          },
          {
            "num": 6,
            "title": "Bài 2 - Trật tự thế giới trong chiến tranh lạnh",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1txNhJq5MmTXFIShSyPksAnxRDJSp_Cr2",
            "durationSeconds": 5320,
            "docs": []
          },
          {
            "num": 7,
            "title": "Bài 2 - Trật tự thế giới trong chiến tranh lạnh P2",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1NuiYIKSEEmSYT3a1pjQ8mi-ZmWeLvOXu",
            "durationSeconds": 6258,
            "docs": []
          },
          {
            "num": 8,
            "title": "ĐỀ LUYỆN BÀI 2",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1bNdibRQ7DCqwBNlspoXjA_NQxppszl82",
            "durationSeconds": 3908,
            "docs": [
              {
                "label": "Đề luyện Bài 2",
                "id": "13QJ8q-JGpSIC3-RWgkwg5O586tz90SEh"
              }
            ]
          },
          {
            "num": 9,
            "title": "Bài 3 - Trật tự thế giới sau chiến tranh lạnh",
            "topicTitle": "Bài 3: Trật tự thế giới sau Chiến tranh lạnh",
            "videoId": "153LSxrDB7EbRts93Lb2ln7ShIHAPyqSv",
            "durationSeconds": 4185,
            "docs": []
          },
          {
            "num": 10,
            "title": "ĐỀ LUYỆN BÀI 3 — Video chữa đề P1",
            "topicTitle": "Bài 3: Trật tự thế giới sau Chiến tranh lạnh",
            "videoId": "11eNrW9tLz7ZYwIIoEZRMLZGlNm6Ac3gp",
            "durationSeconds": 3354,
            "docs": [
              {
                "label": "Đề luyện Bài 3",
                "id": "1jfYCm716RcEW2P47KIJChh7TXRk8UJuS"
              }
            ]
          },
          {
            "num": 11,
            "title": "ĐỀ LUYỆN BÀI 3 — Video chữa đề P2",
            "topicTitle": "Bài 3: Trật tự thế giới sau Chiến tranh lạnh",
            "videoId": "1LSdASAtNp_MvaY44m0x07zlUxaUQ3g_R",
            "durationSeconds": 118,
            "docs": [
              {
                "label": "Đề luyện Bài 3",
                "id": "1jfYCm716RcEW2P47KIJChh7TXRk8UJuS"
              }
            ]
          },
          {
            "num": 12,
            "title": "Bài 4 - Sự ra đời và phát triển của hiệp hội các quốc gia Đông Nam Á (ASEAAN) — Bài 4 Sự ra đời và phát triển của hiệp hội các quốc gia Đông Nam Á ASEAAN p2",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "15bnft8slHmw3jW6LenNl6Vak7G8ha7YC",
            "durationSeconds": 3900,
            "docs": []
          },
          {
            "num": 13,
            "title": "Bài 4 - Sự ra đời và phát triển của hiệp hội các quốc gia Đông Nam Á (ASEAAN) — Bài 4 Sự ra đời và phát triển của hiệp hội các quốc gia Đông Nam Á ASEAAN",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1bSAAa3lzXi0-bHEdUyK9qSJGKvTUoVY6",
            "durationSeconds": 4120,
            "docs": []
          },
          {
            "num": 14,
            "title": "ĐỀ LUYỆN BÀI 4",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1mBrZ_Qbpj6KsTAqpv7o9uwgSspu4nSBS",
            "durationSeconds": 3484,
            "docs": [
              {
                "label": "Đề luyện Bài 4",
                "id": "1R_64Hh091Eoy7esGaw9FbTlzjDWVifoe"
              }
            ]
          },
          {
            "num": 15,
            "title": "Bài 5 - Asean từ ý tưởng đến thực hiện",
            "topicTitle": "Bài 5: Cộng đồng ASEAN từ ý tưởng đến hiện thực",
            "videoId": "1J4FpF09I8MD932g1LGNfpVXlidf5x31k",
            "durationSeconds": 3752,
            "docs": []
          },
          {
            "num": 16,
            "title": "ĐỀ LUYỆN BÀI 5",
            "topicTitle": "Bài 5: Cộng đồng ASEAN từ ý tưởng đến hiện thực",
            "videoId": "1LWgHA-6fyglzH6DcldGXIZaQCFHt4F0i",
            "durationSeconds": 2816,
            "docs": [
              {
                "label": "Đề luyện Bài 5",
                "id": "1yBY6RPNVaIdPni1yc9yWuWyUZz5LvLNM"
              }
            ]
          },
          {
            "num": 17,
            "title": "Bài 6 - Cách mạng tháng 8, chiến tranh giải phóng dân tộc và chiến tranh bảo vệ tổ quốc trong lịch sử Việt Nam (8/1945 - đến nay) — Bài 6 P2",
            "topicTitle": "Bài 6: Cách mạng tháng Tám & chiến tranh giải phóng dân tộc (1945 - nay)",
            "videoId": "1iM9j1kdFDgh7gaiPtXwP7Q9oY4XtOPUV",
            "durationSeconds": 3800,
            "docs": [
              {
                "label": "ĐÁP ÁN ĐỀ CƠ BẢN",
                "id": "1Ms-lujnAEZ68eoMHauAT2bFUQE62Z-3s"
              },
              {
                "label": "ĐỀ CƠ BẢN",
                "id": "1NDQ5-FlDC8q3SFaTZSsmZYeuBGvem6Rg"
              },
              {
                "label": "ĐỀ NÂNG CAO",
                "id": "1ZGXZtDdrg6pStYstyIqjKy-I8xDxd_NH"
              }
            ]
          },
          {
            "num": 18,
            "title": "Bài 6 - Cách mạng tháng 8, chiến tranh giải phóng dân tộc và chiến tranh bảo vệ tổ quốc trong lịch sử Việt Nam (8/1945 - đến nay) — Bài 6 Cách mạng tháng 8 chiến tranh giải phóng dân tộc và chiến tranh bảo vệ tổ quốc trong lịch sử Việt Nam",
            "topicTitle": "Bài 6: Cách mạng tháng Tám & chiến tranh giải phóng dân tộc (1945 - nay)",
            "videoId": "1URRz1hFbD2n1CqQ7k-3qNT3JNvaXZJW_",
            "durationSeconds": 5076,
            "docs": [
              {
                "label": "ĐÁP ÁN ĐỀ CƠ BẢN",
                "id": "1Ms-lujnAEZ68eoMHauAT2bFUQE62Z-3s"
              },
              {
                "label": "ĐỀ CƠ BẢN",
                "id": "1NDQ5-FlDC8q3SFaTZSsmZYeuBGvem6Rg"
              },
              {
                "label": "ĐỀ NÂNG CAO",
                "id": "1ZGXZtDdrg6pStYstyIqjKy-I8xDxd_NH"
              }
            ]
          },
          {
            "num": 19,
            "title": "Bài 6 - Cách mạng tháng 8, chiến tranh giải phóng dân tộc và chiến tranh bảo vệ tổ quốc trong lịch sử Việt Nam (8/1945 - đến nay) — BÀI 6 P3",
            "topicTitle": "Bài 6: Cách mạng tháng Tám & chiến tranh giải phóng dân tộc (1945 - nay)",
            "videoId": "1k_PC_xAyW6kTTJvGRpzIM5Yz5VwTAkFW",
            "durationSeconds": 4964,
            "docs": [
              {
                "label": "ĐÁP ÁN ĐỀ CƠ BẢN",
                "id": "1Ms-lujnAEZ68eoMHauAT2bFUQE62Z-3s"
              },
              {
                "label": "ĐỀ CƠ BẢN",
                "id": "1NDQ5-FlDC8q3SFaTZSsmZYeuBGvem6Rg"
              },
              {
                "label": "ĐỀ NÂNG CAO",
                "id": "1ZGXZtDdrg6pStYstyIqjKy-I8xDxd_NH"
              }
            ]
          },
          {
            "num": 20,
            "title": "Bài 6 - Cách mạng tháng 8, chiến tranh giải phóng dân tộc và chiến tranh bảo vệ tổ quốc trong lịch sử Việt Nam (8/1945 - đến nay) — Video chữa đề nâng cao",
            "topicTitle": "Bài 6: Cách mạng tháng Tám & chiến tranh giải phóng dân tộc (1945 - nay)",
            "videoId": "1cvPIyJ9eXACsCTgpdekmJ0ZGi09ypZT1",
            "durationSeconds": 4900,
            "docs": [
              {
                "label": "ĐÁP ÁN ĐỀ CƠ BẢN",
                "id": "1Ms-lujnAEZ68eoMHauAT2bFUQE62Z-3s"
              },
              {
                "label": "ĐỀ CƠ BẢN",
                "id": "1NDQ5-FlDC8q3SFaTZSsmZYeuBGvem6Rg"
              },
              {
                "label": "ĐỀ NÂNG CAO",
                "id": "1ZGXZtDdrg6pStYstyIqjKy-I8xDxd_NH"
              }
            ]
          },
          {
            "num": 21,
            "title": "Bài 7 - Cuộc kháng chiến chống thực dân pháp (1945 - 1954) — Bài 7 Cuộc kháng chiến chống thực dân pháp P2",
            "topicTitle": "Bài 7: Cuộc kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "13Y4yaZaonrR1XkJE5S8vwW1SAsXiDoVH",
            "durationSeconds": 4912,
            "docs": [
              {
                "label": "File ĐA PDF cơ bản",
                "id": "1eW_m0FR2YBA4Kidam9fI21XxRNvuZrrB"
              },
              {
                "label": "File PDF cơ bản",
                "id": "123GgIosYpAxtj9ckrG7W4gpU7_sMia1H"
              },
              {
                "label": "File PDF nâng cao",
                "id": "1zqDRkaRAICtoRWTpLZxgNLvibsB4ky6d"
              }
            ]
          },
          {
            "num": 22,
            "title": "Bài 7 - Cuộc kháng chiến chống thực dân pháp (1945 - 1954) — Bài 7 Cuộc kháng chiến chống thực dân pháp P3",
            "topicTitle": "Bài 7: Cuộc kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "1fvYmFI7ACdc6FIFht4OJBpZLXkcg8VN8",
            "durationSeconds": 4948,
            "docs": [
              {
                "label": "File ĐA PDF cơ bản",
                "id": "1eW_m0FR2YBA4Kidam9fI21XxRNvuZrrB"
              },
              {
                "label": "File PDF cơ bản",
                "id": "123GgIosYpAxtj9ckrG7W4gpU7_sMia1H"
              },
              {
                "label": "File PDF nâng cao",
                "id": "1zqDRkaRAICtoRWTpLZxgNLvibsB4ky6d"
              }
            ]
          },
          {
            "num": 23,
            "title": "Bài 7 - Cuộc kháng chiến chống thực dân pháp (1945 - 1954) — Bài 7 Cuộc kháng chiến chống thực dân pháp",
            "topicTitle": "Bài 7: Cuộc kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "1lI2Ob8G-da2fr7gUNhZiPsQ670Z6aSyi",
            "durationSeconds": 5076,
            "docs": [
              {
                "label": "File ĐA PDF cơ bản",
                "id": "1eW_m0FR2YBA4Kidam9fI21XxRNvuZrrB"
              },
              {
                "label": "File PDF cơ bản",
                "id": "123GgIosYpAxtj9ckrG7W4gpU7_sMia1H"
              },
              {
                "label": "File PDF nâng cao",
                "id": "1zqDRkaRAICtoRWTpLZxgNLvibsB4ky6d"
              }
            ]
          },
          {
            "num": 24,
            "title": "Bài 7 - Cuộc kháng chiến chống thực dân pháp (1945 - 1954) — Bài 7 p4",
            "topicTitle": "Bài 7: Cuộc kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "10CGo8vfhyUBZ1T6_BxUztJDdHmg1UvrW",
            "durationSeconds": 4732,
            "docs": [
              {
                "label": "File ĐA PDF cơ bản",
                "id": "1eW_m0FR2YBA4Kidam9fI21XxRNvuZrrB"
              },
              {
                "label": "File PDF cơ bản",
                "id": "123GgIosYpAxtj9ckrG7W4gpU7_sMia1H"
              },
              {
                "label": "File PDF nâng cao",
                "id": "1zqDRkaRAICtoRWTpLZxgNLvibsB4ky6d"
              }
            ]
          },
          {
            "num": 25,
            "title": "Bài 7 - Cuộc kháng chiến chống thực dân pháp (1945 - 1954) — Video chữa đề nâng cao Bài 7",
            "topicTitle": "Bài 7: Cuộc kháng chiến chống thực dân Pháp (1945 - 1954)",
            "videoId": "1GS-ahDvzFSqg92c2jZl8LOAmAAS_B1dj",
            "durationSeconds": 3416,
            "docs": [
              {
                "label": "File ĐA PDF cơ bản",
                "id": "1eW_m0FR2YBA4Kidam9fI21XxRNvuZrrB"
              },
              {
                "label": "File PDF cơ bản",
                "id": "123GgIosYpAxtj9ckrG7W4gpU7_sMia1H"
              },
              {
                "label": "File PDF nâng cao",
                "id": "1zqDRkaRAICtoRWTpLZxgNLvibsB4ky6d"
              }
            ]
          },
          {
            "num": 26,
            "title": "ĐỀ GK1 CÁC TRƯỜNG",
            "topicTitle": "Đề giữa kì 1 các trường",
            "videoId": "1ITqBIR3WPGLp5H3EqpW3a9KUNV70yVGp",
            "durationSeconds": 3620,
            "docs": [
              {
                "label": "Tài liệu Đề GK1 các trường",
                "id": "1irMfsKGmlrc3RlGn5TTjJoODnuLL0l3f"
              }
            ]
          },
          {
            "num": 27,
            "title": "Bài 8 - Cuộc kháng chiến chống Mỹ, cứu nước (1954 - 1975)",
            "topicTitle": "Bài 8: Cuộc kháng chiến chống Mỹ, cứu nước (1954 - 1975)",
            "videoId": "1sRKN6WzUt_4bslN15NLRAjvJEsOj42NB",
            "durationSeconds": 3712,
            "docs": []
          }
        ]
      }
    ]
  },
  {
    "key": "bts",
    "groupTitle": "BACK TO SCHOOL - HK1 SỬ 12",
    "sourceSlug": "lich-su-su-co-nguyen-huong-sen-sangsang-2k9--back-to-school-hk1-su-12",
    "chapters": [
      {
        "id": "ch_ls_bts_1",
        "title": "BÀI HỌC & TÀI LIỆU CHUNG",
        "lessons": [
          {
            "num": 1,
            "title": "TÀI LIỆU KÈM KHOÁ HỌC",
            "topicTitle": "Tài liệu kèm khóa học",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 5B",
                "id": "1H298jdbBnwDDptndFAap9PtlD6YM3C0t"
              },
              {
                "label": "Tài liệu 2",
                "id": "1emIDT2mnkkkSJ0Odxin98iJC5ClgEIUp"
              }
            ]
          },
          {
            "num": 2,
            "title": "KSCL ĐỀ THI THÁNG 9",
            "topicTitle": "KSCL Đề thi tháng 9",
            "videoId": "1ctzOs5q4rRjTpneCz4R9FyjPuebrGUTD",
            "durationSeconds": 4013,
            "docs": [
              {
                "label": "Tài liệu KSCL đề thi tháng 9",
                "id": "1c2jseIsPEqg8fmTGI_FtQ_pTBUgbxLKp"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_bts_2",
        "title": "Bài 1 Liên hợp quốc",
        "lessons": [
          {
            "num": 3,
            "title": "Bài 1 Liên hợp quốc",
            "topicTitle": "Bài 1: Liên hợp quốc",
            "videoId": "1FlllkGsBirNPhwCUo-rykS1icdBA_bCe",
            "durationSeconds": 2508,
            "docs": [
              {
                "label": "Tài liệu Bài 1 Liên hợp quốc",
                "id": "1p3wBESFUFYEFiWYejFjN2_GHVvQfdDKf"
              }
            ]
          },
          {
            "num": 4,
            "title": "CHỮA ĐỀ BÀI 1",
            "topicTitle": "Bài 1: Liên hợp quốc",
            "videoId": "1dJcIP2P9Fp13KkpSnvTVei8iYS6_uG4o",
            "durationSeconds": 2205,
            "docs": [
              {
                "label": "Tài liệu Bài 1 Liên hợp quốc",
                "id": "1p3wBESFUFYEFiWYejFjN2_GHVvQfdDKf"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_bts_3",
        "title": "Bài 2 Trật tự thế giới trong Chiến tranh lạnh",
        "lessons": [
          {
            "num": 5,
            "title": "Bài 2 Trật tự thế giới trong Chiến tranh lạnh P2",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1-zW16iQRZkXlYabOUx0yrWmGrNGRrgk-",
            "durationSeconds": 1084,
            "docs": [
              {
                "label": "Tài liệu Bài 2",
                "id": "1UUKNcEF0JbBEVHJHjxX4tidshvQX0ifD"
              }
            ]
          },
          {
            "num": 6,
            "title": "Bài 2 Trật tự thế giới trong Chiến tranh lạnh",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1EdMrACNExjg1VtbHXod2efR4Fsm9PrqA",
            "durationSeconds": 910,
            "docs": [
              {
                "label": "Tài liệu Bài 2",
                "id": "1UUKNcEF0JbBEVHJHjxX4tidshvQX0ifD"
              }
            ]
          },
          {
            "num": 7,
            "title": "CHỮA ĐỀ BÀI 2",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1Bp06RNthVQ0tBLQZ3Lv29kHxhiB_hIeO",
            "durationSeconds": 2359,
            "docs": [
              {
                "label": "Tài liệu Bài 2",
                "id": "1UUKNcEF0JbBEVHJHjxX4tidshvQX0ifD"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_bts_4",
        "title": "Bài 3 Trật tự thế giới sau chiến tranh lạnh",
        "lessons": [
          {
            "num": 8,
            "title": "Bài 3 Trật tự thế giới sau chiến tranh lạnh",
            "topicTitle": "Bài 3: Trật tự thế giới sau Chiến tranh lạnh",
            "videoId": "1bIO2c_BPC-AYKa-yKAR62ZL6Fi1fMkts",
            "durationSeconds": 841,
            "docs": [
              {
                "label": "Tài liệu Bài 3",
                "id": "1eClRuRldK4MrKFdeD1XyBVz-2DGVFKEp"
              }
            ]
          },
          {
            "num": 9,
            "title": "CHỮA ĐỀ BÀI 3",
            "topicTitle": "Bài 3: Trật tự thế giới sau Chiến tranh lạnh",
            "videoId": "1umsBXLVrz4MIDBzIPv3CAZWeI6_423Tt",
            "durationSeconds": 1563,
            "docs": [
              {
                "label": "Tài liệu Bài 3",
                "id": "1eClRuRldK4MrKFdeD1XyBVz-2DGVFKEp"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_bts_5",
        "title": "Bài 4 Sự ra đời và phát triển của Hiệp hội các quốc gia Đông Nam Á (ASEAN)",
        "lessons": [
          {
            "num": 10,
            "title": "Bài 4 Sự ra đời và phát triển của Hiệp hội các quốc gia Đông Nam Á",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1-jmvi3-FRScxucg13QNMvg4DaFYenBbs",
            "durationSeconds": 738,
            "docs": [
              {
                "label": "Tài liệu Bài 4",
                "id": "1HNHOXpouNm2-By1dJra024lc2O7ZeZiQ"
              }
            ]
          },
          {
            "num": 11,
            "title": "CHỮA ĐỀ BÀI 4 P1",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1kTStpj0naDFdpqB5nSO0t3MtPeGAZP2h",
            "durationSeconds": 867,
            "docs": [
              {
                "label": "Tài liệu Bài 4",
                "id": "1HNHOXpouNm2-By1dJra024lc2O7ZeZiQ"
              }
            ]
          },
          {
            "num": 12,
            "title": "CHỮA ĐỀ BÀI 4 P2",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1hvD-jXltcqPdQiM9OTN7bs7eC6yf8_V3",
            "durationSeconds": 1077,
            "docs": [
              {
                "label": "Tài liệu Bài 4",
                "id": "1HNHOXpouNm2-By1dJra024lc2O7ZeZiQ"
              }
            ]
          },
          {
            "num": 13,
            "title": "P2 Bài 4 Sự ra đời và phát triển của Hiệp hội các quốc gia Đông Nam Á",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1kF2LKd5Z32CGHXxiNNVXi217xuC4wGMz",
            "durationSeconds": 1320,
            "docs": [
              {
                "label": "Tài liệu Bài 4",
                "id": "1HNHOXpouNm2-By1dJra024lc2O7ZeZiQ"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_bts_6",
        "title": "Bài 5 Cộng đồng ASEAN: Từ ý tưởng đến hiện thực",
        "lessons": [
          {
            "num": 14,
            "title": "Bài 5 Cộng đồng ASEAN: Từ ý tưởng đến hiện thực",
            "topicTitle": "Bài 5: Cộng đồng ASEAN",
            "videoId": "1S0vcg1xHa6EUcHmoMb2KDqwaVfSBWiXq",
            "durationSeconds": 1194,
            "docs": [
              {
                "label": "Tài liệu Bài 5",
                "id": "17yfnhcdtIcmWPM0CQsq4tmRsA9KpJ09C"
              }
            ]
          },
          {
            "num": 15,
            "title": "CHỮA ĐỀ BÀI 5",
            "topicTitle": "Bài 5: Cộng đồng ASEAN",
            "videoId": "1BoWV5MU_BXHLvY4vlbe22kBEMIMiQFSm",
            "durationSeconds": 1349,
            "docs": [
              {
                "label": "Tài liệu Bài 5",
                "id": "17yfnhcdtIcmWPM0CQsq4tmRsA9KpJ09C"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_bts_7",
        "title": "VIDEO CHỮA ĐỀ",
        "lessons": [
          {
            "num": 16,
            "title": "BUỔI 1 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "1acYBYJ5QJPv-oLdFLLVr_OlsSWcnkshP",
            "durationSeconds": 3504,
            "docs": []
          },
          {
            "num": 17,
            "title": "BUỔI 2 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "119VurOJeU83Fyz-WxrTixqS-ZPEsmrqV",
            "durationSeconds": 4160,
            "docs": []
          },
          {
            "num": 18,
            "title": "BUỔI 3 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "1bex-EM748Rf4CR62yO3oaC3QfKUhkFqD",
            "durationSeconds": 4474,
            "docs": []
          },
          {
            "num": 19,
            "title": "BUỔI 4 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "1Yev7cRv-I_kxx8X_hDLAW2EalQezbN-M",
            "durationSeconds": 3716,
            "docs": []
          },
          {
            "num": 20,
            "title": "BUỔI 5 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "1Rv3a1_8GwXMisJHJvEIZoeJRzb7Y0NrD",
            "durationSeconds": 3550,
            "docs": []
          },
          {
            "num": 21,
            "title": "BUỔI 6 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "122mc9C1jUUhm9T621o7DMJQNZNnUUghy",
            "durationSeconds": 4713,
            "docs": []
          }
        ]
      }
    ]
  },
  {
    "key": "gk1",
    "groupTitle": "KHÓA HỌC ÔN THI GIỮA KÌ 1 - SỬ 12",
    "sourceSlug": "lich-su-su-co-nguyen-huong-sen-sangsang-2k9--khoa-hoc-on-thi-giua-ki-1-su-12",
    "chapters": [
      {
        "id": "ch_ls_gk1_1",
        "title": "BÀI HỌC & TÀI LIỆU CHUNG",
        "lessons": [
          {
            "num": 1,
            "title": "TÀI LIỆU KÈM KHOÁ HỌC",
            "topicTitle": "Tài liệu kèm khóa học",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Tài liệu 5B",
                "id": "1_txoABLRxj9nVMUXmN2j3-pY_fPuTGiq"
              },
              {
                "label": "Tài liệu 2",
                "id": "1jmEoKwhcPYItFbBFTgW8S-SAqzNCdJSB"
              }
            ]
          },
          {
            "num": 2,
            "title": "KSCL ĐỀ THI THÁNG 9",
            "topicTitle": "KSCL Đề thi tháng 9",
            "videoId": "1VCZYJUQzsBxLDPQR_kHfzgFhvJ7du4QL",
            "durationSeconds": 4013,
            "docs": [
              {
                "label": "Tài liệu KSCL đề thi tháng 9",
                "id": "1zgd8ozD8t_ph23b0bT-XqNyGclLAKq63"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_gk1_2",
        "title": "Bài 1 Liên hợp quốc",
        "lessons": [
          {
            "num": 3,
            "title": "Bài 1 Liên hợp quốc",
            "topicTitle": "Bài 1: Liên hợp quốc",
            "videoId": "1Sl1ZXR-RnZvky2J7KkzM7YDtoe9BKFQG",
            "durationSeconds": 2508,
            "docs": [
              {
                "label": "Tài liệu Bài 1 Liên hợp quốc",
                "id": "1898ECTE-De_RUEQ0w-xK1-tpwnMJp1mw"
              }
            ]
          },
          {
            "num": 4,
            "title": "CHỮA ĐỀ BÀI 1",
            "topicTitle": "Bài 1: Liên hợp quốc",
            "videoId": "1j4-g52qg6plggTPEZElTpo_LvqIz4fFb",
            "durationSeconds": 2205,
            "docs": [
              {
                "label": "Tài liệu Bài 1 Liên hợp quốc",
                "id": "1898ECTE-De_RUEQ0w-xK1-tpwnMJp1mw"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_gk1_3",
        "title": "Bài 2 Trật tự thế giới trong Chiến tranh lạnh",
        "lessons": [
          {
            "num": 5,
            "title": "Bài 2 Trật tự thế giới trong Chiến tranh lạnh P2",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1eH_HvtiHukAL9MHY6kyHxG-rCVj3njyv",
            "durationSeconds": 1084,
            "docs": [
              {
                "label": "Tài liệu Bài 2",
                "id": "1KsegcQg0DiIZeFdmej2T0I3NluqcMejY"
              }
            ]
          },
          {
            "num": 6,
            "title": "Bài 2 Trật tự thế giới trong Chiến tranh lạnh",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1FrpI_Mrtl2a6vP_pA79pLbTAHmRl1AZN",
            "durationSeconds": 910,
            "docs": [
              {
                "label": "Tài liệu Bài 2",
                "id": "1KsegcQg0DiIZeFdmej2T0I3NluqcMejY"
              }
            ]
          },
          {
            "num": 7,
            "title": "CHỮA ĐỀ BÀI 2",
            "topicTitle": "Bài 2: Trật tự thế giới trong Chiến tranh lạnh",
            "videoId": "1eMkdBnTBkSVOtfhDZUAaunlRKazRChg8",
            "durationSeconds": 2359,
            "docs": [
              {
                "label": "Tài liệu Bài 2",
                "id": "1KsegcQg0DiIZeFdmej2T0I3NluqcMejY"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_gk1_4",
        "title": "Bài 3 Trật tự thế giới sau chiến tranh lạnh",
        "lessons": [
          {
            "num": 8,
            "title": "Bài 3 Trật tự thế giới sau chiến tranh lạnh",
            "topicTitle": "Bài 3: Trật tự thế giới sau Chiến tranh lạnh",
            "videoId": "1WwEr3VbYPJt_FAZjgUTwHG6mlu-P97IP",
            "durationSeconds": 841,
            "docs": [
              {
                "label": "Tài liệu Bài 3",
                "id": "1DUMUr_09hZtt6qehq4-Vo8kcKvJT25aR"
              }
            ]
          },
          {
            "num": 9,
            "title": "CHỮA ĐỀ BÀI 3",
            "topicTitle": "Bài 3: Trật tự thế giới sau Chiến tranh lạnh",
            "videoId": "1G5gxIwvKKfmpCt9_Afbea3_mQDX-kzJ2",
            "durationSeconds": 1563,
            "docs": [
              {
                "label": "Tài liệu Bài 3",
                "id": "1DUMUr_09hZtt6qehq4-Vo8kcKvJT25aR"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_gk1_5",
        "title": "Bài 4 Sự ra đời và phát triển của Hiệp hội các quốc gia Đông Nam Á (ASEAN)",
        "lessons": [
          {
            "num": 10,
            "title": "Bài 4 Sự ra đời và phát triển của Hiệp hội các quốc gia Đông Nam Á",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1DvPcGVX2P5sAV8KEtLgf2rMMzF_503AF",
            "durationSeconds": 738,
            "docs": [
              {
                "label": "Tài liệu Bài 4",
                "id": "1wS9debBjwRrMWeoOwrA9MGHAYVhOr35H"
              }
            ]
          },
          {
            "num": 11,
            "title": "CHỮA ĐỀ BÀI 4 P1",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "10zUzhfo6-RnJgrl9-0KrXefhupIk6A4f",
            "durationSeconds": 867,
            "docs": [
              {
                "label": "Tài liệu Bài 4",
                "id": "1wS9debBjwRrMWeoOwrA9MGHAYVhOr35H"
              }
            ]
          },
          {
            "num": 12,
            "title": "CHỮA ĐỀ BÀI 4 P2",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1y-WivfU6Cp1hC74z1G02pV5LfvHOrHmh",
            "durationSeconds": 1077,
            "docs": [
              {
                "label": "Tài liệu Bài 4",
                "id": "1wS9debBjwRrMWeoOwrA9MGHAYVhOr35H"
              }
            ]
          },
          {
            "num": 13,
            "title": "P2 Bài 4 Sự ra đời và phát triển của Hiệp hội các quốc gia Đông Nam Á",
            "topicTitle": "Bài 4: Sự ra đời và phát triển của ASEAN",
            "videoId": "1Zy5L5MG69mnQNrf3eqbOuuNfTplCja5A",
            "durationSeconds": 1320,
            "docs": [
              {
                "label": "Tài liệu Bài 4",
                "id": "1wS9debBjwRrMWeoOwrA9MGHAYVhOr35H"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_gk1_6",
        "title": "Bài 5 Cộng đồng ASEAN: Từ ý tưởng đến hiện thực",
        "lessons": [
          {
            "num": 14,
            "title": "Bài 5 Cộng đồng ASEAN: Từ ý tưởng đến hiện thực",
            "topicTitle": "Bài 5: Cộng đồng ASEAN",
            "videoId": "1jmZINvX_QHuTUE3Za8wF6d0oZYgoxsAp",
            "durationSeconds": 1194,
            "docs": [
              {
                "label": "Tài liệu Bài 5",
                "id": "1P5mu-HPa-LIQku4MihADNHeROFROy9mh"
              }
            ]
          },
          {
            "num": 15,
            "title": "CHỮA ĐỀ BÀI 5",
            "topicTitle": "Bài 5: Cộng đồng ASEAN",
            "videoId": "1tZNq_VUBIDMFJ_UeeUEsEqEcRBkpVA74",
            "durationSeconds": 1349,
            "docs": [
              {
                "label": "Tài liệu Bài 5",
                "id": "1P5mu-HPa-LIQku4MihADNHeROFROy9mh"
              }
            ]
          }
        ]
      },
      {
        "id": "ch_ls_gk1_7",
        "title": "VIDEO CHỮA ĐỀ",
        "lessons": [
          {
            "num": 16,
            "title": "BUỔI 1 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "114O7NKYK2JRj0Rcp1ENeeKMli8uEJozP",
            "durationSeconds": 3504,
            "docs": []
          },
          {
            "num": 17,
            "title": "BUỔI 2 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "14BPepIT2o2eRqNkC4tP1g-tr8RrbqDAC",
            "durationSeconds": 4160,
            "docs": []
          },
          {
            "num": 18,
            "title": "BUỔI 3 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "1HMU7_JH3-l9aHjL5YwZNwpPgkUjQFZ6D",
            "durationSeconds": 4474,
            "docs": []
          },
          {
            "num": 19,
            "title": "BUỔI 4 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "1BWM2L8vvPuQk0cZxZhB_BVweQ_MW4LBt",
            "durationSeconds": 3716,
            "docs": []
          },
          {
            "num": 20,
            "title": "BUỔI 5 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "1sPqfvGz6B1TjzQNNvjBCQ8X_4DLijrLG",
            "durationSeconds": 3550,
            "docs": []
          },
          {
            "num": 21,
            "title": "BUỔI 6 - CHỮA 35 CÂU TN",
            "topicTitle": "Chữa 35 câu trắc nghiệm (6 buổi)",
            "videoId": "1UmgJ5o_Fe3Muph432O05SZHbQxtcuIvQ",
            "durationSeconds": 4713,
            "docs": []
          }
        ]
      }
    ]
  },
  {
    "key": "othk",
    "groupTitle": "ÔN THI HỌC KÌ CÔ NGUYỄN HƯƠNG SEN",
    "sourceSlug": "lich-su-su-co-nguyen-huong-sen-sangsang-2k9--on-thi-hoc-ki-co-nguyen-huong-sen",
    "chapters": [
      {
        "id": "ch_ls_othk_1",
        "title": "ÔN THI GIỮA KÌ 1 SỬ 12 (10 ĐỀ + ĐÁP ÁN)",
        "lessons": [
          {
            "num": 1,
            "title": "Đề 1",
            "topicTitle": "Bộ 10 đề ôn thi giữa kì 1 Sử 12",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải Đề 1",
                "id": "1bnCsCMaEc2OmQVjVrN-lzFBvomM2VNIe"
              },
              {
                "label": "Đề số 1",
                "id": "1OqMeD1AxkpjXhKo-xtSwaToa3JP_5_UV"
              }
            ]
          },
          {
            "num": 2,
            "title": "Đề 2",
            "topicTitle": "Bộ 10 đề ôn thi giữa kì 1 Sử 12",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải Đề 2",
                "id": "1zAXQYjEP_Z-cKBQ8_4njmNEF6ZHZud3n"
              },
              {
                "label": "Đề số 2",
                "id": "1glDy0iM88rgRAXsCroBSJE2sAvvpJPGi"
              }
            ]
          },
          {
            "num": 3,
            "title": "Đề 3",
            "topicTitle": "Bộ 10 đề ôn thi giữa kì 1 Sử 12",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải Đề 3",
                "id": "1f2d6PtmPsD2G9HGCKsfEchtifeUcP8zi"
              },
              {
                "label": "Đề số 3",
                "id": "1SlKNqLo1ikHQXRKl0wIAAwv6DnzHpAmN"
              }
            ]
          },
          {
            "num": 4,
            "title": "Đề 4",
            "topicTitle": "Bộ 10 đề ôn thi giữa kì 1 Sử 12",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải Đề 4",
                "id": "1XzoZqNISfSPM37V8LY4_1JZj5fE_tuHn"
              },
              {
                "label": "Đề số 4",
                "id": "1Of3UAaBqlNNpo7-3iX1nndSzPwo9EFds"
              }
            ]
          },
          {
            "num": 5,
            "title": "Đề 5",
            "topicTitle": "Bộ 10 đề ôn thi giữa kì 1 Sử 12",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải Đề 5",
                "id": "11a-4WK65xtliTQUR7GiD2efP3aCgbNkx"
              },
              {
                "label": "Đề số 5",
                "id": "1b0H91d6YoYcHxe-BRLpU0_VciHshbx9E"
              }
            ]
          },
          {
            "num": 6,
            "title": "Đề 6",
            "topicTitle": "Bộ 10 đề ôn thi giữa kì 1 Sử 12",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải Đề 6",
                "id": "15fa_Esfwz2mkg6bWmAnoggRlU4tuZpM1"
              },
              {
                "label": "Đề số 6",
                "id": "1xwLROgiYEJ-SAOxDSreWsbGcNQDMM-Wg"
              }
            ]
          },
          {
            "num": 7,
            "title": "Đề 7",
            "topicTitle": "Bộ 10 đề ôn thi giữa kì 1 Sử 12",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải Đề 7",
                "id": "1hHO3e_ee-KSoZTr_rU7Y0waaq86RIPer"
              },
              {
                "label": "Đề số 7",
                "id": "1pmeJlX_Abx15V2CBm-4pjvFU28O30zaQ"
              }
            ]
          },
          {
            "num": 8,
            "title": "Đề 8",
            "topicTitle": "Bộ 10 đề ôn thi giữa kì 1 Sử 12",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải Đề 8",
                "id": "1c5zsnbc5x4S1Of12OR4tyVmpVstS0-T4"
              },
              {
                "label": "Đề số 8",
                "id": "1k_c8ErH13AqEEc5w0ZLXataK7Z5F-ulW"
              }
            ]
          },
          {
            "num": 9,
            "title": "Đề 9",
            "topicTitle": "Bộ 10 đề ôn thi giữa kì 1 Sử 12",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải Đề 9",
                "id": "1tGv582V9AomktQx-AYYCzl95hHVRh52v"
              },
              {
                "label": "Đề số 9",
                "id": "1WBgo9sPEtXkTRq8hZhoQgKUxNVyFPgq0"
              }
            ]
          },
          {
            "num": 10,
            "title": "Đề 10",
            "topicTitle": "Bộ 10 đề ôn thi giữa kì 1 Sử 12",
            "videoId": null,
            "durationSeconds": 0,
            "docs": [
              {
                "label": "Đáp án / Lời giải Đề 10",
                "id": "1t1LzDbsxMpFnPmIlxkDiN3ZUf6uY60Ja"
              },
              {
                "label": "Đề số 10",
                "id": "1rBkRjsH825GmsSZ8PYH5fwJ79qVsrkZU"
              }
            ]
          }
        ]
      }
    ]
  }
];

let cachedSeedPayload: BuiltinCourseSeedPayload | null = null;

function buildDriveViewUrl(driveId: string): string {
  return `https://drive.google.com/file/d/${driveId}/view`;
}

function buildSafePdfFilename(label: string): string {
  const clean = String(label || "Tai_lieu").trim();
  return clean.toLowerCase().endsWith(".pdf") ? clean : `${clean}.pdf`;
}

export function getLichSuHuongSenCourseSeed(): BuiltinCourseSeedPayload {
  if (cachedSeedPayload) return cachedSeedPayload;

  const seedTimestamp = "2026-12-03T05:00:00.000Z";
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

  for (const group of RAW_LICH_SU_GROUPS) {
    for (const rawCh of group.chapters) {
      chapters.push({
        id: rawCh.id,
        groupTitle: group.groupTitle,
        title: rawCh.title,
        order: chapterOrder++,
      });

      for (const rawLes of rawCh.lessons) {
        const lessonId = `ls_hs_${group.key}_${rawLes.num}`;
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

        const materialItems: CourseOutlineMaterialItem[] = materials.map((m) => ({
          id: m.id,
          label: m.label,
          type: m.type,
        }));

        totalMaterialsCount += materials.length;
        totalDurationSeconds += durationSeconds;

        // Per-video pricing: 49đ per video lesson; document-only lessons (no video) are free (0đ)
        const accessType = hasVideo ? "inherit_first_n" : "free";
        const isFreeEffective = !hasVideo;
        const priceVnd = hasVideo ? LICH_SU_HUONG_SEN_VIDEO_PRICE_VND : 0;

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
          courseId: LICH_SU_HUONG_SEN_COURSE_ID,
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
          description: lesson.description || "",
          order: globalOrder,
          durationMinutes,
          ...(durationSeconds > 0 ? { durationSeconds } : {}),
          videoType: "iframe",
          videoHostLabel: hasVideo ? "Kho lưu Drive" : "Tài liệu PDF",
          accessType,
          isFreeEffective,
          priceVnd,
          includedInCourseUnlock: true,
          hasMaterials: materialItems.length > 0,
          materialsCount: materialItems.length,
          ...(materialItems.length > 0 ? { materialItems } : {}),
        };
        lessonOutline.push(outlineItem);

        globalOrder++;
      }
    }
  }

  const totalDurationMinutes =
    totalDurationSeconds > 0 ? Math.max(1, Math.round(totalDurationSeconds / 60)) : 0;

  const course: Course = {
    id: LICH_SU_HUONG_SEN_COURSE_ID,
    title: "LỊCH SỬ 12 2K9 — CÔ NGUYỄN HƯƠNG SEN (SANGSANG)",
    code: "SU-12-HUONG-SEN",
    description:
      "Trọn bộ khóa học Lịch sử 12 2K9 cô Nguyễn Hương Sen (SANGSANG): Lý thuyết nền tảng Lịch sử 12 (7 chủ đề + Đề khảo sát XPS), LIVE C Luyện thi chuyên đề, Back to School HK1 Sử 12, Khóa Ôn thi Giữa kì 1 Sử 12 và Bộ 10 đề Ôn thi Học kì kèm đáp án chi tiết. Tổng 5 phần, 23 chương, 134 bài học (120 video bài giảng + 139 tài liệu PDF). Học phí tính lẻ theo từng video chỉ 49đ/video (các mục chỉ gồm tài liệu PDF/sách/đề miễn phí). Hai khóa LIVE T (Luyện đề) & LIVE G (Tổng ôn) chưa khai giảng — Admin có thể cập nhật thêm trực tiếp trong trình chỉnh sửa khóa học.",
    thumbnailUrl: "/images/subjects/lich-su.jpg",
    subject: "LỊCH SỬ",
    gradeCategory: "Lớp 12",
    instructorName: "Cô Nguyễn Hương Sen (SANGSANG)",
    status: "published",
    isFeatured: true,
    accessMode: "per_video",
    priceVnd: 0,
    defaultLessonPriceVnd: LICH_SU_HUONG_SEN_VIDEO_PRICE_VND,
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
    minPaidLessonPriceVnd: LICH_SU_HUONG_SEN_VIDEO_PRICE_VND,
    totalPaidLessonsPriceVnd,
    totalFullCourseCostVnd: totalPaidLessonsPriceVnd,
    totalDurationMinutes,
    totalDurationSeconds,
    createdAt: seedTimestamp,
    updatedAt: seedTimestamp,
    createdBy: "builtin_seed",
    updatedBy: "builtin_seed",
  };

  cachedSeedPayload = {
    courseId: LICH_SU_HUONG_SEN_COURSE_ID,
    seedVersion: LICH_SU_HUONG_SEN_SEED_VERSION,
    course,
    lessons,
    stats: {
      groupCount: RAW_LICH_SU_GROUPS.length,
      chapterCount: chapters.length,
      lessonCount: lessons.length,
      videoLessonCount,
      docOnlyLessonCount,
      materialsCount: totalMaterialsCount,
      totalDurationSeconds,
      totalFullCourseCostVnd: totalPaidLessonsPriceVnd,
    },
  };

  return cachedSeedPayload;
}

/**
 * Returns ONLY the sanitized public Course document (ZERO videoUrl and ZERO material URLs).
 */
export function getSanitizedLichSuHuongSenCourse(): Course {
  return getLichSuHuongSenCourseSeed().course;
}
