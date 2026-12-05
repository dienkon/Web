import type {
  Course,
  CourseChapter,
  CourseLesson,
  CourseLessonMaterial,
  CourseLessonOutlineItem,
  CourseOutlineMaterialItem,
} from "../../src/types/course.js";
import type { BuiltinCourseSeedPayload } from "./lichSuHuongSenCourseSeed.js";

export const SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID = "course_sinh_hoc_truong_cong_kien_2k9";
export const SINH_HOC_TRUONG_CONG_KIEN_SEED_VERSION = "2.1.13";
export const SINH_HOC_TRUONG_CONG_KIEN_VIDEO_PRICE_VND = 49;

/** Interned [label, driveId] table for deduplicated PDF attachments across all lessons. */
const RAW_SINH_TCK_DOC_POOL: ReadonlyArray<readonly [string, string]> = [["Buoi 1 lay goc gene ma di truyen nhan doi dna page","1me2W1cIou1mdmcAv4z4UH1LKcHlItk6W"],["Tai lieu bo tro tang kem buoi 1","15-kXsPpKInSSUjJ99-T1x40YaN6nbZEf"],["Viet tay buoi 1 1","1PfGtCPIlwgqgOHC3LDDHUpUBI4VxHGqa"],["Phien ma va dich ma dap an chep tay","19Dh6FAa4aGzBcCTK1vi1o6lyCquPCq9V"],["Phien ma va dich ma thay","1_oQ7BAp6DOObWFDW2cS6Qub03jNDW3Up"],["Tai lieu bo tro tang kem buoi 2","1liC2XgTQmbvAeO5bALQ1CVse4Lv-P4ng"],["B4 dot bien gene thay","1IEIZb2QADm_DomO9jRXGsKUtYPIy2Hgj"],["Dot bien gene thay chep tay","1XZRnBsrKUkPyjN3QbvMCn3Ej-ghjoD18"],["Tài liệu: BÀI TẬP RÈN LUYỆN DNA - 01 - PHẦN 1","1JBGmikoyfkH0w9pKD-wrfglB0tHczQcD"],["De 2 bai tap ren luyen nst chep tay","1aGOlF0gmC5bFAfAaVTobBPEVcIRqsUNb"],["De 2 bai tap ren luyen nst","1P2B3QwHLO-u5yg8_rHifYuJhFPuefVG1"],["Tài liệu: BÀI TẬP RÈN LUYỆN NST 03","1sT7-ARnOR7k28USKQhyqpAJcukVLV7rG"],["Phan 1 1a ly thuyet co che dtbd docx","1lLxISAre4vjTn8BxeG2OAIk2ZJyDn7Wq"],["Phan 1 2a ly thuyet co che dtbd","1qI5Qp8PFmW1OTdFNeJivYebimdxO-C1j"],["Tài liệu: Buổi 5 Chữa Đề - Gene - Mã Di Truyền - Nhân Đôi DNA","1CCnGaCR3Kmc74A95WJsJ1rj6XAkpd-aE"],["Tài liệu: Buổi 6 chữa đề Phiên mã - Dịch mã","12FxDdkDujoF9heGXGHQRd7l-VemQqN9h"],["Tài liệu: BUỔI 7.2 - TỔNG ÔN ĐỘT BIẾN GENE - CHỮA ĐỀ P1","1qj044He-OYZPya3YKplHkPW10JgUZXFY"],["Tài liệu: ĐẠI CƯƠNG VỀ NHIỄM SẮC THỂ","1qxpQjLGAkW3NqMWQa9l1hUhtXeVAqjkH"],["Tài liệu: PHƯƠNG PHÁP GIẢI BÀI TẬP ĐỘT BIẾN SỐ LƯỢNG NST - P1","12MTSu1XbVURRl7ROllCHcOwQET50pwxP"],["Tài liệu: PHƯƠNG PHÁP GIẢI BÀI TẬP ĐỘT BIẾN SỐ LƯỢNG NST (2)","1ritkDZdUy8mPZlTMVRgphhTKajgMXNDC"],["Tài liệu: TỔNG ÔN ĐỘT BIẾN GENE - CHỮA ĐỀ P2","1Xqiu_qltmkQQOlCeeF9yfQZbqAm0UBv2"],["Tài liệu: TỔNG ÔN TOÀN DIỆN NHÂN ĐÔI DNA 22","1T7A8OAigeVQNC6KIREV7U8SMjJxCpG4J"],["Tài liệu: BUỔI 2","1DfwIFuGuMCB6BVZIgD9pk_ZPkReyVF0q"],["Tài liệu: BUỔI 3 — BUỔI 3 PHIÊN MÃ - DỊCH MÃ (21H30 THỨ 2 NGÀY 108)","1Wd1AubIIiiNdaQoZk1pO9LTWhRhog7eX"],["Tài liệu: BUỔI 3 — ĐIỀU HOÀ BIỂU HIỆN GENE 21H30 - THỨ 2 178","1Wd1AubIIiiNdaQoZk1pO9LTWhRhog7eX"],["Tài liệu: Buổi 4","1Y6ldpfYbdhnCfDfG_g8OpVfhh8Po_T0A"],["Tài liệu: DẠY LẠI - ĐỘT BIẾN GENE 21H30 THỨ 5 (Tài liệu 1)","1tO62s-KPpvEqswQD3VEfBX2Yum171XAO"],["Tài liệu: DẠY LẠI - ĐỘT BIẾN GENE 21H30 THỨ 5 (Tài liệu 2)","10nJ-Nu_4S8a0s_7FIsG9DXJRTmuJ1b2E"],["Tài liệu: DẠY LẠI NHIỄM SẮC THỂ (Tài liệu 1)","19H9u0wJNevJl6MMZ9GngaDl9KYIz2QOj"],["Tài liệu: DẠY LẠI NHIỄM SẮC THỂ (Tài liệu 2)","1x5wlh081LzRwkWXWpx5Ab-2orzRL6CvR"],["Tài liệu: DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38) (Tài liệu 1)","1za8HZ83w9QX0V8gozHqEMuAS2sNzKIFi"],["Tài liệu: DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38) (Tài liệu 2)","1EOPZpJETqF9ZJBvVsa8-ZPuScpnYkoYP"],["Tài liệu: DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38) (Tài liệu 3)","1-J4SljhAsJAh4s1t2P7IVEQxxev7Edvt"],["Tài liệu: DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38) (Tài liệu 1)","14ZHIfmTjMypCBbAXMXK8BRcq8TeEtZE0"],["Tài liệu: DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38) (Tài liệu 2)","1wt9fjuKIjO3fgYdJara7acRbpTCFIi-n"],["Tài liệu: DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38) (Tài liệu 3)","1J1otChBJwj-gcYfC8Dbzn5KKCcA4MK5c"],["Tài liệu: BUỔI 2 chưa bài tập về nhà DNA và nhân đôi DNA","1YCEVGbuVPlgGuGD_P93dQWoRnnyCWKgT"],["Tài liệu: Dạy lại từ đầu BUỔI 3 Phiên mã dịch mã — BUỔI 3 PHIÊN MÃ - DỊCH MÃ (21H30 THỨ 2 NGÀY 108)","1yLmslxqZJvHfrYa6JrsZRpQyIjEdLiQe"],["Tài liệu: Dạy lại từ đầu BUỔI 3 Phiên mã dịch mã — ĐIỀU HOÀ BIỂU HIỆN GENE 21H30 - THỨ 2 178","1yLmslxqZJvHfrYa6JrsZRpQyIjEdLiQe"],["Tài liệu: DẠY LẠI ĐIỀU HÒA BIỂU HIỆN GENE","17IUdkX-xd0ZStrj0fl_lAWRP9wriHYsf"],["Tài liệu: DẠY LẠI - ĐỘT BIẾN GENE 21H30 THỨ 5 (Tài liệu 1)","19NreXOxpysS0WeCHjvKQAsf0CoTmSRJl"],["Tài liệu: DẠY LẠI - ĐỘT BIẾN GENE 21H30 THỨ 5 (Tài liệu 2)","1YpMyq7DzgU3Crou9VN8zGgW0Z6uFeglE"],["Tài liệu: DẠY LẠI NHIỄM SẮC THỂ (Tài liệu 1)","1Y6F8OS9vnjtAGNlLVnTJTrikGed2Q5_c"],["Tài liệu: DẠY LẠI NHIỄM SẮC THỂ (Tài liệu 2)","1LHe2KQbnZAeAIeErRkraMqXpx5R0v5hO"],["Tài liệu: Dạy lại Menden QLDT","180eNUMDnwZY1s3Ddeb-hZWtkMojyAEYS"],["Tài liệu: BUỔI 2","1oL9XPv1RNMmlfjT5m-xTTHheCqmHXTr2"],["Tài liệu: BUỔI 3 — BUỔI 3 PHIÊN MÃ - DỊCH MÃ (21H30 THỨ 2 NGÀY 108)","1Lje5KUZVwgjswxki8brS1eia4irAbKxS"],["Tài liệu: BUỔI 3 — ĐIỀU HOÀ BIỂU HIỆN GENE 21H30 - THỨ 2 178","1Lje5KUZVwgjswxki8brS1eia4irAbKxS"],["Tài liệu: Buổi 4","1LAf7sWSjzSGPomt2XFdAstjIjXXDL55Q"],["Tài liệu: DẠY LẠI - ĐỘT BIẾN GENE 21H30 THỨ 5 (Tài liệu 1)","1fUS2Gyv0o7-eUfZP9-SoB6sqouwWXdx9"],["Tài liệu: DẠY LẠI - ĐỘT BIẾN GENE 21H30 THỨ 5 (Tài liệu 2)","1hJ1img4AQVJNAXJQ2GPL-oBGf1NoNM2z"],["Tài liệu: DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38) (Tài liệu 1)","1eG24XCHIsctIbBSzG-3SON7JYfZ802Ix"],["Tài liệu: DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38) (Tài liệu 2)","1wuUuZ3TH6cjCJFiP0v--zeG3kzk8Jxsf"],["Tài liệu: DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38) (Tài liệu 3)","1ATq1RS5HZ2fCKACMssXqjqA_nQ2Cghth"],["Tài liệu: CÔNG THỨC - PHƯƠNG PHÁP ÁP DỤNG - CÁC DẠNG BÀI TẬP HOÁN VỊ GENE","1uKIHoug5a_N96RzVNpxMUVGxuJ3xW1Ku"],["Tài liệu: Bài 1 - MenDen và Quy Luật Phân Ly (Tài liệu 1)","1s23G6rM3GUrmQWjIk_zfx9UpoQGjbArr"],["Tài liệu: Bài 1 - MenDen và Quy Luật Phân Ly (Tài liệu 2)","1sTgCnQPYu1NJuoRtRcCQ92JJZJXPSId8"],["Tài liệu: BÀI 1.1 - Bài Tập MenDen - CHỮA ĐỀ Lai Đơn Tính (Tài liệu 1)","1dyAe6zvxkD2B_rmWJcNVa0BvUmnHRgHU"],["Tài liệu: BÀI 1.1 - Bài Tập MenDen - CHỮA ĐỀ Lai Đơn Tính (Tài liệu 2)","1SlYWKoiJx0tDDvEfOgYh4iaRfWN25VYZ"],["Tài liệu: Bài 2: Bài Tập MenDen - Lai Đơn Tính (Tài liệu 1)","1kL6IImVB1CgOXYTNCWu2CrT56II1Mlfm"],["Tài liệu: Bài 2: Bài Tập MenDen - Lai Đơn Tính (Tài liệu 2)","1jZQ4wAoGIFYg2ZgAkptHp6cXX6NlhgWb"],["Tài liệu: BÀI 2.2 LUYỆN TẬP MENDEN - PLDL (1)","17qgzh_mR3d-78UixN-wFq7FTu46BvnEV"],["Menden 2","1oAF_ymhEWZ8LA3fdJh2jrvfOvxa9LdGQ"],["Tài liệu: BÀI 2.3 LUYỆN TẬP MENDEN - PLDL (2) (Tài liệu 2)","1Dt7kCKm-pxgYi5D7Xebnw68vK1hrXQ9B"],["Menden 3","1V2994cWxm2x-axs7mM6OKkxti0folOVa"],["Tài liệu: BÀI 2.4 LUYỆN TẬP MENDEN - PLDL (3) (Tài liệu 2)","1h7kLzYFayq9MoyMnRPTKj6VOflfvciCd"],["Tài liệu: BÀI 2.5 LUYỆN TẬP MENDEN - PLDL (4) (Tài liệu 1)","1GgKXM9UIjOJlKX4hAHr1GheGuo6b-JB5"],["Tài liệu: BÀI 2.5 LUYỆN TẬP MENDEN - PLDL (4) (Tài liệu 2)","1UvwX547Afs2uvpbPgivLcZeUVpB0arW7"],["Tài liệu: BÀI 3 : MỞ RỘNG QLDT MENDEN","1W2c7hi3ANJb5CEtnn9W758Rxp7CiBhKu"],["Tài liệu: BÀI 4.1 TƯƠNG TÁC GENE ĐỀ 2 (Tài liệu 1)","1i0bPT_fQ0wrcd8QKBbaH-fqCVNRaerZn"],["Tài liệu: BÀI 4.1 TƯƠNG TÁC GENE ĐỀ 2 (Tài liệu 2)","1xhV8Th4zFcEto_jGmo1NeM0dHfe84251"],["Tài liệu: BÀI 4.2TƯƠNG TÁC GENE - TỔNG ÔN TẬP CƠ BẢN","1lvnYm8K6unehyIcEbjMKFRy6SDI2YsFy"],["Tài liệu: BÀI 4.3 TỔNG ÔN TƯƠNG TÁC GENE","1xh9ycxSEvIR269k3CxMr78mmfF9luDSz"],["Tài liệu: BÀI 4.4 TỔNG ÔN TƯƠNG TÁC GENE (TIẾP)","1FnOiVLOuhhUL2ed9b0K2dPFHzuyQ3nrH"],["Tài liệu: BÀI 4.5 TỔNG ÔN TƯƠNG TÁC GENE (TIẾP)","1jE2YPT96gtW7fP_A9jFUaROgfiH1E0ik"],["Tài liệu: BÀI 4.6 TỔNG ÔN TƯƠNG TÁC GENE (TIẾP)","1sn9WtOWm-HNYfzNUHyQi7zVmY3hdazue"],["Tài liệu: BÀI 4.7 TỔNG ÔN TƯƠNG TÁC GENE (TIẾP)","1NH34DmhhwSo3dr5udjQvi5-XAVmrStjC"],["Tài liệu: BÀI 4.8 TỔNG ÔN TƯƠNG TÁC GENE (TIẾP)","1xc9RyRSGZhpZ50vh_fk1K7AWfavN81-Q"],["Tài liệu: BÀI 4.TƯƠNG TÁC GENE - PHƯƠNG PHÁP LÀM BÀI TẬP","1u31Xasj1XV2VueQIqqgzBKL8KnmazCtu"],["Tài liệu: BÀI 5. HOÁN VỊ GENE - LÝ THUYẾT NỀN TẢNG","1maBFJCykuHItU9i4L9u8KjvWUPLpHFSU"],["Tài liệu: Bài 6: DI TRUYỀN HỌC QUẦN THỂ","1vmXea9yAfjURfKuFmBejIXFolkcrdEYu"],["Tài liệu: BỔ TRỢ THÊM VỀ GENE LK GIỚI TÍNH + GENE NGOÀI NHÂN (LÝ THUYẾT)","1MUOh3uBsYWKBEqC8RmOAx3VuZ-KRLcep"],["Tài liệu: BỔ TRỢ THÊM VỀ HOÁN VỊ GENE (YÊU LẠI TỪ ĐẦU) P1","1dNqNKOwJvFH_-NU75wxEhDOAy_dR4iUS"],["Tài liệu: Buổi 2 - Bài Tập MenDen - Lai Đơn Tính (Tài liệu 1)","11EaLo55DOfcriVfYhW7EO5250BseoC3-"],["Tài liệu: Buổi 2 - Bài Tập MenDen - Lai Đơn Tính (Tài liệu 2)","1nJyKmBdPqZdI06FmD1XKitrBN5o49Die"],["Tài liệu: HOÁN VỊ GENE TỔNG ÔN P1","1h2P7kiiGPSCqTiY2bRlwTwjLduHPpm2u"],["Tài liệu: HOÁN VỊ GENE TỔNG ÔN P2","1fMtuHCf1M2NxhKZ7gCqxoNmgc7VC_Hg-"],["Tài liệu: HOÁN VỊ GENE TỔNG ÔN P3","1cKsYOq1Ng1CK7pIvyifRTHbNico7j5I9"],["Tài liệu: HOÁN VỊ GENE TỔNG ÔN P4","1ZsZMtj008ZHMinYjh5M33clYRG4oioRq"],["Tài liệu: HOÁN VỊ GENE TỔNG ÔN P5","1bY_-UOWGtef3pnEvY-MxOQ-eOZglPSjM"],["Tài liệu: Bài 1 - Lý thuyết trọng tâm","14rLVDdlhZLLWAV5jZUFw2oewnWMWM0Xx"],["Tài liệu: CHỮA ĐỀ 01","14rLVDdlhZLLWAV5jZUFw2oewnWMWM0Xx"],["Tài liệu: CHỮA ĐỀ 02","14rLVDdlhZLLWAV5jZUFw2oewnWMWM0Xx"],["Tài liệu: BUỔI 1 DNA VÀ HỌC THUYẾT TRUNG TÂM (Tài liệu 1)","1UoQjDPlPMXJ6DdZpREzcbJFcKBxK9Sak"],["Tài liệu: BUỔI 1 DNA VÀ HỌC THUYẾT TRUNG TÂM (Tài liệu 2)","1RnyiD8-Vqz0kEzwJdf7Zqfh2OGayKKqW"],["Tài liệu: BUỔI 2 THỰC CHIẾN CÁC DẠNG BÀI TẬP DNA TRONG THI TNTHPT (Tài liệu 1)","1eh0kPmRilxkdLlNCAUetpt8JgAw0dWdP"],["Tài liệu: BUỔI 2 THỰC CHIẾN CÁC DẠNG BÀI TẬP DNA TRONG THI TNTHPT (Tài liệu 2)","1pHDDmuntGk0yXdh2wVsSnbFG8uMWRvzD"],["Tài liệu: BUỔI 3 NHIỄM SẮC THỂ VÀ ĐỘT BIẾN NHIỄM SẮC THỂ (Tài liệu 1)","1n86inejZvpUunAMuzrTIlgnl_v3sdKXQ"],["Tài liệu: BUỔI 3 NHIỄM SẮC THỂ VÀ ĐỘT BIẾN NHIỄM SẮC THỂ (Tài liệu 2)","10T9gmcCLRFcGW-LT8RWS6dIZXdwfBKYb"],["Tài liệu: BUỔI 4 BÀI TẬP NHIỄM SẮC THỂ VÀ ĐỘT BIẾN NHIỄM (Tài liệu 1)","1uFV-AnBXZ8buBtf2MkmHRO22LAEWQhCb"],["Tài liệu: BUỔI 4 BÀI TẬP NHIỄM SẮC THỂ VÀ ĐỘT BIẾN NHIỄM (Tài liệu 2)","1U-wl8roFZguWQJcXHpt56OwcKeQf2yxG"]];

/** Compact tuple: [num, title, topicTitle, videoDriveId, durationSeconds, docPoolIndices] */
type CompactSeedLesson = readonly [number, string, string, string, number, readonly number[]];

interface CompactSeedChapter {
  id: string;
  title: string;
  lessons: readonly CompactSeedLesson[];
}

interface CompactSeedGroup {
  key: string;
  groupTitle: string;
  chapters: readonly CompactSeedChapter[];
}

const RAW_SINH_TCK_GROUPS: readonly CompactSeedGroup[] = [{"key":"khoi_dong","groupTitle":"1. KHỞI ĐỘNG & LẤY GỐC SINH HỌC 12 (2K9)","chapters":[{"id":"ch_sinhtck_live_start","title":"1. [LIVE NGOÀI] SINH LẠI TỪ ĐẦU","lessons":[[1,"BUỔI 1 DNA VÀ NHÂN ĐÔI DNA","[LIVE NGOÀI] SINH LẠI TỪ ĐẦU","1BmXHspl3GaFOHHHl55TDmWmgyFMaLfeo",0,[0,1,2]],[2,"BUỔI 2 PHIÊN MÃ DỊCH MÃ","[LIVE NGOÀI] SINH LẠI TỪ ĐẦU","1yroQo9ebIETrzTau2rQGUThVhj994Qy6",0,[3,4,5]],[3,"BUỔI 3 ĐIỀU HÒA BIỂU HIỆN CỦA GENE","[LIVE NGOÀI] SINH LẠI TỪ ĐẦU","1Q49H7wqNjSiAKykZt9GYKy21hhHyHivO",0,[]],[4,"buổi 4. đột biến gen","[LIVE NGOÀI] SINH LẠI TỪ ĐẦU","1l9oHQ5in6wXj1EIiuCogVh1l2xARohBB",0,[6,7]]]},{"id":"ch_sinhtck_xps_lay_goc","title":"2. [XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","lessons":[[5,"buoi 7 lÝ THUYẾT ĐỘT BIẾN GENE","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1jQukiMJC-aluF14Ztc3TyFYsBIc_rfph",0,[]],[6,"BUỔI 2 ÔN TẬP LẠI NHÂN ĐÔI DNA","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1Kg1P4lVucFLLhDkq0r-s1DXaX0ZKSUpC",0,[]],[7,"buổi 3 - Phiên mã","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1C_86KZe81SYHZ1C311OTiEacfLCJDF3L",0,[]],[8,"Chữa Đề KSCL đầu năm","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","13uAalxf1-dKJXYBEv5rFQ39yhn8IfBHq",0,[]],[9,"dạy lại Phiên Mã - Dịch Mã","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1jIUS6cTxv9jMLzDo92MPsROVUGzrw3eC",0,[]],[10,"ĐỊA LÝ THẦY TÀIbuổi 4 - dịch mã","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1ydqxCr27rz8AOlEA91jPFGbjpWk6K8kO",0,[]],[11,"MỞ RỘNG DNA","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1XdUZXzwcusHxxjyjaYlSkB1mIPuZcYEu",0,[]],[12,"BÀI TẬP RÈN LUYỆN DNA - 01 - PHẦN 1","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1MEah7JeQ9NoXaul7aokumZZ8hWOG3Atz",0,[8]],[13,"BÀI TẬP RÈN LUYỆN DNA - 01 - PHẦN 2","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1AOKNgC7z_wyrVwCJkkgGs7k6-x1VGlcB",0,[]],[14,"BÀI TẬP RÈN LUYỆN NST 02","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","12iT9JPdr7hzTBtr6VSsBj0nDpHB48lSi",0,[9,10]],[15,"BÀI TẬP RÈN LUYỆN NST 03","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1amHQnahZPuJTNnGNi2BTZG_YNZgCwzGl",0,[11]],[16,"BUỔI 1 - LẤY GỐC DNA - NHÂN ĐÔI DNA","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1Ka4s4RX2jMfI24EJRs4RlVP4TKMjiM5h",0,[12,13]],[17,"Buổi 5 Chữa Đề - Gene - Mã Di Truyền - Nhân Đôi DNA","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1LYQluCqnpl2C_GCz5JDtvAmhHWphyfwz",0,[14]],[18,"Buổi 6 chữa đề Phiên mã - Dịch mã","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1gtFbYGNH6Sv_dv1NMc-cPlGMV-5sNLsw",0,[15]],[19,"BUỔI 7.2 - TỔNG ÔN ĐỘT BIẾN GENE - CHỮA ĐỀ P1","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","12JgYT1Y6TRcY2xoQIirvsFk_XPMSzHrL",0,[16]],[20,"ĐẠI CƯƠNG VỀ NHIỄM SẮC THỂ","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1XdXT7FoJIPkzay6vBZUuk8EQidvj-ULV",0,[17]],[21,"PHƯƠNG PHÁP GIẢI BÀI TẬP ĐỘT BIẾN SỐ LƯỢNG NST - P1","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1ZiTw3Fzpx0uafSSWbx4lwYfSJOzqNCQq",0,[18]],[22,"PHƯƠNG PHÁP GIẢI BÀI TẬP ĐỘT BIẾN SỐ LƯỢNG NST (2)","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1dccrVlNE2WhAu7pjZ7x3bcTLZMvFJ09B",0,[19]],[23,"THỰC CHIẾN - DNA TRONG TNTHPT","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1PNb9U6jpFGI2VCROsjDh3XN6SNsfVzm5",0,[]],[24,"TỔNG ÔN ĐỘT BIẾN GENE - CHỮA ĐỀ P2","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1JPR2mlU70xg6g7gep8GOFFBlsMni5F0W",0,[20]],[25,"TỔNG ÔN TOÀN DIỆN NHÂN ĐÔI DNA 22","[XPS2K9] KHỞI ĐỘNG (2K9) LẤY GỐC","1QyH56KaqRXp4x-ODHwVKnMikHVZMzwvc",0,[21]]]},{"id":"ch_sinhtck_day_lai_t8","title":"3. DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","lessons":[[26,"BUỔI 2","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","12FjNAZqZjW6kzDV1quKYKgQUjC7RAX0R",0,[22]],[27,"BUỔI 3 — BUỔI 3 PHIÊN MÃ - DỊCH MÃ (21H30 THỨ 2 NGÀY 108)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1n7D3GDdUMwA30Rxv0JVxbWpAdZRJMN2f",0,[23]],[28,"BUỔI 3 — ĐIỀU HOÀ BIỂU HIỆN GENE 21H30 - THỨ 2 178","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1MX67FNn8waMryTPEc_Jz_3wWa7ZW36ne",0,[24]],[29,"Buổi 4","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1eR7T_0Cj3jL0TJY8T40HoKZm5wM4jLPu",0,[25]],[30,"DẠY LẠI - ĐỘT BIẾN GENE 21H30 THỨ 5","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1hPNoBbUkO3L6u1x0WrTvYLl-JMKMlup1",0,[26,27]],[31,"DẠY LẠI NHIỄM SẮC THỂ","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","",0,[28,29]],[32,"DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1VbBgm9ptisbHgGOU5jr26HZ-UuIX3goo",0,[30,31,32]],[33,"DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1qtKVYMH1xRcZD1zUf0RRAhWDRgBeUKvu",0,[33,34,35]],[34,"BUỔI 2 chưa bài tập về nhà DNA và nhân đôi DNA","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1rDH3bBtSOn_fEX4NXieJ-A4ujEKlq3DH",0,[36]],[35,"Dạy lại từ đầu BUỔI 3 Phiên mã dịch mã — BUỔI 3 PHIÊN MÃ - DỊCH MÃ (21H30 THỨ 2 NGÀY 108)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1vfpi8DQT1WTDu5AHgtzrJOh-zvC2rg9_",0,[37]],[36,"Dạy lại từ đầu BUỔI 3 Phiên mã dịch mã — ĐIỀU HOÀ BIỂU HIỆN GENE 21H30 - THỨ 2 178","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1fTnIIuogQDIo7S2R7rNauQGxANtBBnkX",0,[38]],[37,"Chữa Bài Tập PM DM","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1pXP1Z8bOA63WGJPcCo430iD40bd-wBUe",0,[]],[38,"DẠY LẠI ĐIỀU HÒA BIỂU HIỆN GENE","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1XpRzzik63DzpwSknXE2WebD4Fp_QoOhx",0,[39]],[39,"DẠY LẠI - ĐỘT BIẾN GENE 21H30 THỨ 5","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1oW_fuLhVt6ZACn9Lyz-KpUvGNPF8mM5_",0,[40,41]],[40,"DẠY LẠI NHIỄM SẮC THỂ","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1vSYRUqOntECZfJmQbpkOO6SqwhDvNY7k",0,[42,43]],[41,"Dạy lại Menden QLDT","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1o0tSMZJ0X2xTCQ3OxJLUAfy4_AGaRNwj",0,[44]],[42,"CÂU HỎI BÀI TẬP MENDEN (p1)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1jPQUwvu1FXrBKl6K--M3KzxP3JyDIGmi",0,[]],[43,"CÂU HỎI BÀI TẬP MENDEN (P2)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1USVsHwNyP0P36VpxaeqEV42EsaeTyZMZ",0,[]],[44,"CÂU HỎI BÀI TẬP MENDEN (P3)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","17bhhbsMejKdeTR-Za4naLBejEiaOcu04",0,[]],[45,"CÂU HỎI BÀI TẬP MENDEN (P4)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1qmgifn_7vdUu8kGze-Ic6GGZJ3Q0n2KB",0,[]],[46,"CÂU HỎI BÀI TẬP MENDEN (P5)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1ojQYB05CH5ifYkCpsE-rqDmtzQnJjT7q",0,[]],[47,"CÂU HỎI BÀI TẬP MENDEN (P6)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1g7DvelG8_jldd2Z0-rEZWAC9AXGrDMVU",0,[]],[48,"BUỔI 2","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1wVp600xR1MnGx94rfmM20_810-W-HtFd",0,[45]],[49,"BUỔI 3 — BUỔI 3 PHIÊN MÃ - DỊCH MÃ (21H30 THỨ 2 NGÀY 108)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","12XZJStPpgdiPti8a8lDTWlYZLUcDOcO8",0,[46]],[50,"BUỔI 3 — ĐIỀU HOÀ BIỂU HIỆN GENE 21H30 - THỨ 2 178","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","16JD0RrGowe9uMejvzMHGvDqeSxGq7bDN",0,[47]],[51,"Buổi 4","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1a9eETkWOKB9IvgZhx6qFE2_ibhkYAwxS",0,[48]],[52,"DẠY LẠI - ĐỘT BIẾN GENE 21H30 THỨ 5","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","13mis1vWyn8u46jLnflc_Rr1oRcx_gYmc",0,[49,50]],[53,"DẠY LẠI TỪ ĐẦU BUỔI 1 - DNA (21H30 THỨ 2 NGÀY 38)","DẠY LẠI TỪ ĐẦU (LỚP MỚI — KHAI GIẢNG THÁNG 8/2026)","1r96fOwGbNmOTmjBTV_B6qvdFS1DoFLcx",0,[51,52,53]]]}]},{"key":"chuyen_de","groupTitle":"2. CHUYÊN ĐỀ DI TRUYỀN HỌC & TIẾN HÓA (XPS2K9)","chapters":[{"id":"ch_sinhtck_cd1_dtpt","title":"1. CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","lessons":[[1,"Bài 1 DNA & Nhân đôi DNA (Cơ sở lý thuyết)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1tLnF0wmksfbaUtv5a8LNdcshXkqWwsaa",0,[]],[2,"Bài 2 Gene - Phiên mã - Dịch mã - Phiên mã ngược (Cơ sở lý thuyết)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","12ookaw1_dBH2VKU_fahOxmBjyzzZhQw0",0,[]],[3,"Bài 2 Gene - Phiên mã - Dịch mã - Phiên mã ngược (Luyện đề)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","13U9uyXtDNAecjZ3id9sd6m5EEhymNNO3",0,[]],[4,"Bài 3 Điều hòa biểu hiện của Gene (Cơ sở lý thuyết)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1qvOnMgOVcKF7dFJEgbLta8X5yHt2cmQa",0,[]],[5,"Bài 4 Đột biến Gene (Cơ sở lý thuyết)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1oRJ6x8qVk6IpSJ5Zs1l-gZapFTwh92WV",0,[]],[6,"Bài 4 Đột biến Gene (Luyện đề)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1-5Mlgu4HU8KBbbxdW0pfvC7st8sIpvyI",0,[]],[7,"Bài 5 Phương pháp giải bài tập ADN (Di truyền học phân tử) (Cơ sở lý thuyết)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1VRrQjuuuFoi7nXK8H3SNXY78B1-UftEs",0,[]],[8,"Bài 5.1 LUYỆN TẬP DNA (1) (SÁCH PHÁC ĐỒ SINH TẬP 1)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1ufggHWClCCQw0SGOjceOHtZfmYdRvFqb",0,[]],[9,"Bài 5.2 LUYỆN TẬP DNA (2) (SÁCH PHÁC ĐỒ SINH TẬP 1)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1keZjyNy3jJ39FzwwuWHv_9MDV2wGB3bq",0,[]],[10,"TỔNG ÔN LÝ THUYẾT (1)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1CB2M_WbCWwAEJ4HU5OIcIv_IzYR-yfIN",0,[]],[11,"TỔNG ÔN LÝ THUYẾT (2)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1XUQt9mHiQOeBCSo_VDRbCwg9Z3OqsEnt",0,[]],[12,"Vận Dụng Cao DNA (1) (SÁCH PHÁC ĐỒ SINH TẬP 1)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1yhWWLiGUZw66kJTDm8M_wUT_iVLXI8S7",0,[]],[13,"Vận Dụng Cao DNA (2) (SÁCH PHÁC ĐỒ SINH TẬP 1)","CHUYÊN ĐỀ I: DI TRUYỀN HỌC PHÂN TỬ (TẶNG 2K8 XEM TRƯỚC)","1R0ZQ7iE7ufU7Nuvb-PTjN7VPsyzPCibF",0,[]]]},{"id":"ch_sinhtck_cd2_dttb","title":"2. CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","lessons":[[14,"Bài 6 NHIỄM SẮC THỂ VÀ ĐỘT BIẾN NHIỄM SẮC THỂ (CƠ SỞ LÝ THUYẾT)","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1N1PKdJHO6ffII1A_7b_2O98DCVbw95aS",0,[]],[15,"Bài 6.2 NHIỄM SẮC THỂ VÀ ĐỘT BIẾN NHIỄM SẮC THỂ (LUYỆN ĐỀ BÀI TẬP) (ĐỀ 2 SÁCH PDS TẬP 1)","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1gWmw4v2sax1ArW2YnSTQ8I6wmpRTKf4k",0,[]],[16,"Bài 6.3 NHIỄM SẮC THỂ VÀ ĐỘT BIẾN NHIỄM SẮC THỂ (LUYỆN ĐỀ BÀI TẬP) (GIẢM PHÂN ĐỘT BIẾN)","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1ogA06aQPCBkOHjR_KyFSB7nuZIom2EAp",0,[]],[17,"Bài 7 ỨNG DỤNG DI TRUYỀN HỌC (CÔNG NGHỆ GENE + CÔNG NGHỆ TẾ BÀO)","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1GXNYN3pBjxqWqthDkyPEOwqckDhibeUf",0,[]],[18,"ĐỊA LÝ THẦY TÀIBÀI TẬP RÈN LUYỆN NST - TEAM TRỢ GIẢNG (ĐỀ 1 SÁCH PDS TẬP 1)","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1fMYgr3yIcJCzUT0dJoG598bVJ1eyQrFi",0,[]],[19,"ĐỊA LÝ THẦY TÀIBÀI TẬP RÈN LUYỆN NST - TEAM TRỢ GIẢNG (ĐỀ 2 SÁCH PDS TẬP 1)","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1L_p2MVP9JXA8UHaFvNcn3LIofPCqnZ7u",0,[]],[20,"ĐỊA LÝ THẦY TÀIBÀI TẬP RÈN LUYỆN NST - TEAM TRỢ GIẢNG (ĐỀ 3 SÁCH PDS TẬP 1)","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1btnJMIU4M1XwdjxfOIGUFvzDfZgZZygR",0,[]],[21,"ĐỊA LÝ THẦY TÀIBÀI TẬP RÈN LUYỆN NST - TEAM TRỢ GIẢNG (ĐỀ 4 SÁCH PDS TẬP 1)","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1groIj9g8bQZwzrvAUtdvhZuC4vsPM_Ul",0,[]],[22,"ĐỊA LÝ THẦY TÀIBÀI TẬP RÈN LUYỆN NST - TEAM TRỢ GIẢNG (ĐỀ 5 SÁCH PDS TẬP 1)","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1B0-HTQAyY6_XKb-vIZ5pZolnQjzrwgkN",0,[]],[23,"ĐỊA LÝ THẦY TÀIBÀI TẬP RÈN LUYỆN NST - TEAM TRỢ GIẢNG (ĐỀ 6 SÁCH PDS TẬP 1)","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1dFLNwfE_R-uwpdLbS0mzRLgxAVViCyfb",0,[]],[24,"ĐỊA LÝ THẦY TÀIĐiều hòa biểu hiện gene","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1FOZ2VCsWUmU1HRMjKwFkOBiW_s4vTsNY",0,[]],[25,"ĐỊA LÝ THẦY TÀITỔNG ÔN LÝ THUYẾT NST","CHUYÊN ĐỀ II: DI TRUYỀN HỌC TẾ BÀO (TẶNG 2K8 XEM TRƯỚC)","1wn-TVJPb3OExai6MUt1nptQcpJYPAy7B",0,[]]]},{"id":"ch_sinhtck_cd3_qldt","title":"3. CHƯƠNG 3: QUY LUẬT DI TRUYỀN","lessons":[[26,"CÔNG THỨC - PHƯƠNG PHÁP ÁP DỤNG - CÁC DẠNG BÀI TẬP HOÁN VỊ GENE","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","16AE79J_bOrsFzjwBuggZYrjUCE9pdr0T",0,[54]],[27,"SỐ BÀI TẬP VÍ DỤ HVG","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1lIHSlUb4b4B5flBs87TW6yVXQahub2U4",0,[]],[28,"SỐ BÀI TẬP VÍ DỤ HVG (TIẾP)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1c9L4xzppcQ0mkOYoQHbsxewUDACplFoW",0,[]],[29,"Bài 1 - MenDen và Quy Luật Phân Ly","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1OUXiHP55nSvMywSI7MSyzKnsbKX1LFps",0,[55,56]],[30,"BÀI 1.1 - Bài Tập MenDen - CHỮA ĐỀ Lai Đơn Tính","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","12UmoQE9THUwhUzuaAPlDzz0Z8yAS8bkr",0,[57,58]],[31,"Bài 2: Bài Tập MenDen - Lai Đơn Tính","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1CCtDH15PmPiPYWq6gUigG0fy4lBpEji1",0,[59,60]],[32,"Bài 2.1 - Menden PLDL - bài tập tự luyện","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1JD71-L-xYhat1-KtvPzM58wrRMn6TmxD",0,[]],[33,"BÀI 2.2 LUYỆN TẬP MENDEN - PLDL (1)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","16sbxa14cRWlo66LLbUJPemTNqeI6xdD2",0,[61]],[34,"BÀI 2.3 LUYỆN TẬP MENDEN - PLDL (2)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1xljR2KxSDlivRU7YFvyuoK059TjrSP9X",0,[62,63]],[35,"BÀI 2.4 LUYỆN TẬP MENDEN - PLDL (3)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","10C6Bjpu9h3J7wbbj-U036t44KT3ity_d",0,[64,65]],[36,"BÀI 2.5 LUYỆN TẬP MENDEN - PLDL (4)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1LCjkDtld5RvAF2JmnNosYPbqxpAkLIGV",0,[66,67]],[37,"BÀI 3 : MỞ RỘNG QLDT MENDEN","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1rUhvZ7sXiCWVIXholxYZXYIkpd1kdVIL",0,[68]],[38,"BÀI 4.1 TƯƠNG TÁC GENE ĐỀ 2","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","10UKaNOSw4I6-kYketG24JxAHhIjWqcSd",0,[69,70]],[39,"BÀI 4.2TƯƠNG TÁC GENE - TỔNG ÔN TẬP CƠ BẢN","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1-LxAUt7nQRf7Z6wvIs00izfM8c4ReFOQ",0,[71]],[40,"BÀI 4.3 TỔNG ÔN TƯƠNG TÁC GENE","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1-xoKXc4lQrjMPYpB4WJ6XYFmTYShjivd",0,[72]],[41,"BÀI 4.4 TỔNG ÔN TƯƠNG TÁC GENE (TIẾP)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1QElNlcDKHJdS8l5WZAgaoZeVdb-C6K5b",0,[73]],[42,"BÀI 4.5 TỔNG ÔN TƯƠNG TÁC GENE (TIẾP)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1RSU4PSdN3WWK-yfhmvyaqVfILUffnnV-",0,[74]],[43,"BÀI 4.6 TỔNG ÔN TƯƠNG TÁC GENE (TIẾP)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1pO-MpXZqsxwqC8Mr1UulcBEp6vHHlNTg",0,[75]],[44,"BÀI 4.7 TỔNG ÔN TƯƠNG TÁC GENE (TIẾP)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1LlF9BKvuWFcq-WioZo3vUPwFyqsJ4Ttd",0,[76]],[45,"BÀI 4.8 TỔNG ÔN TƯƠNG TÁC GENE (TIẾP)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","114wojBM2xxCEjBE7zAX4yfespWja-wzK",0,[77]],[46,"BÀI 4.TƯƠNG TÁC GENE - PHƯƠNG PHÁP LÀM BÀI TẬP","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1zdIMr-oVX1IJk39_8HwXHJ1MhjUunCmY",0,[78]],[47,"BÀI 5. HOÁN VỊ GENE - LÝ THUYẾT NỀN TẢNG","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1osAirg-WvpMGvKohVPXnJhTWMbhcIspC",0,[79]],[48,"BÀI 5.1 HOÁN VỊ GENE - CHỮA BÀI TẬP (BÀI TẬP RÈN LUYỆN SÁCH PDS TẬP 2)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","174g0SxFBgxnPzdeJ9IknAL1gqPgok4Sh",0,[]],[49,"BÀI 5.2 Hoán Vị Gene - chữa sách PDS tập 2 (phần 2)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1V9ZFoqO3RTyVQPzGT1ej5F7_gMERRYf6",0,[]],[50,"BÀI 5.3 HOÁN VỊ GENE - CHỮA SÁCH PDS TẬP 2 - PHẦN 3","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1eBJg2Rrkz4QyFN32rfh18UpBEC2G_K9q",0,[]],[51,"Bài 6: DI TRUYỀN HỌC QUẦN THỂ","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1FOEne2faU97brtEPXItFczaL1QD5OCrD",0,[80]],[52,"Bài 6.1: QUẦN THỂ - HACDI - VALBEC (LÝ THUYẾT)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1COoBYnf5vmXLkbiexKK7Lc_7Mn31t5ql",0,[]],[53,"Bài 6.2: DI TRUYỀN HỌC QUẦN THỂ (LUYỆN TẬP BÀI TẬP)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1Jz7Nv6WX7I2AIDyuQCxFVOYcwcBx7rfy",0,[]],[54,"Bài 6.3 LIVE - Quần Thể Cơ Bản","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1ZnKuKxZxqDIkf2feozHn_5nejiJGRDEo",0,[]],[55,"Bài 6.4 LIVE Quần Thể - CÁC DẠNG BÀI TẬP","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1z_xtzrLjBPnjzJ1bjUqOdjt-SgH-ssz0",0,[]],[56,"BÀI 7 - DI TRUYỀN HỌC NGƯỜI - PHẢ HỆ","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1iELj1w7hsGn3Cw12vbZo_uPSZUWZkqlx",0,[]],[57,"Bài 7.1 - DI TRUYỀN HỌC NGƯỜI - PHẢ HỆ (P2)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1rFfvETDmK1deKXdzNJiJf-rcFNir8Yyf",0,[]],[58,"BỔ TRỢ THÊM VỀ GENE LK GIỚI TÍNH + GENE NGOÀI NHÂN (BÀI TẬP VÍ DỤ)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1QD6DWGYgBEpuHeTVUOtCfG5d8iP8St79",0,[]],[59,"BỔ TRỢ THÊM VỀ GENE LK GIỚI TÍNH + GENE NGOÀI NHÂN (LÝ THUYẾT)","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","14rFrAo7EbtMn3OlZMQN38ZsADNb4Z1Jh",0,[81]],[60,"BỔ TRỢ THÊM VỀ HOÁN VỊ GENE (YÊU LẠI TỪ ĐẦU) P1","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","16hZXk0qmLtN8NxCPEMF3AKedEUhxNrV5",0,[82]],[61,"BỔ TRỢ THÊM VỀ HOÁN VỊ GENE (YÊU LẠI TỪ ĐẦU) P2","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1s_XRymMHoQzyntwZMwzW7TR0dnYeNKVP",0,[]],[62,"BỔ TRỢ THÊM VỀ HOÁN VỊ GENE (YÊU LẠI TỪ ĐẦU) P3","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1PZoVp5bTviIrnQe0Fvvwju64EJaxLzyX",0,[]],[63,"BỔ TRỢ THÊM VỀ HOÁN VỊ GENE (YÊU LẠI TỪ ĐẦU) P4","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1mfqv_K9RfOF9W4C9OXPCn-DXts49Q_im",0,[]],[64,"Buổi 2 - Bài Tập MenDen - Lai Đơn Tính","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1upxyvURxEaGlpUI05zOYdTEI4wO5_yKE",0,[83,84]],[65,"HOÁN VỊ GENE TỔNG ÔN P1","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","",0,[85]],[66,"HOÁN VỊ GENE TỔNG ÔN P2","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1w4VmrV9ba26bpKr53wCMi3lSVq65gb4_",0,[86]],[67,"HOÁN VỊ GENE TỔNG ÔN P3","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1PAQVXaaSZeKZUcolIGNgLcO-gm6u2NEo",0,[87]],[68,"HOÁN VỊ GENE TỔNG ÔN P4","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","13onhZPzv_KK13KuBbw1mJGn7HTOXQ25S",0,[88]],[69,"HOÁN VỊ GENE TỔNG ÔN P5","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1-uzQhZCbWQBN1CExfN8J0DxTbssHERFA",0,[89]],[70,"TỔNG ÔN QLDT P1","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","1XhY2BCf3lvgphIDhtX2NLrEs8wygMm8U",0,[]],[71,"TỔNGÔN QLDT P2","CHƯƠNG 3: QUY LUẬT DI TRUYỀN","17siKertmH-IBH6OilqTrIuw4qBKljLQO",0,[]]]},{"id":"ch_sinhtck_tien_hoa","title":"4. TIẾN HÓA","lessons":[[72,"Bài 1 - Lý thuyết trọng tâm","TIẾN HÓA","1Mt5IffIRa4J6-a4pqYtM_mZ7B0LECd0y",0,[90]],[73,"CHỮA ĐỀ 01","TIẾN HÓA","1DE_TtHsnD6uTMOv9YMF7N0_CMZumLybv",0,[91]],[74,"CHỮA ĐỀ 02","TIẾN HÓA","1RAr0QYoTR3N1MI60djGWpweYkozVIxqv",0,[92]]]},{"id":"ch_sinhtck_21_ngay","title":"5. [LIVE NGOÀI] CHUỖI 21 NGÀY PHÁ ĐẢO DI TRUYỀN BIẾN DỊ","lessons":[[75,"BUỔI 1 DNA VÀ HỌC THUYẾT TRUNG TÂM","[LIVE NGOÀI] CHUỖI 21 NGÀY PHÁ ĐẢO DI TRUYỀN BIẾN DỊ","1N71piieII03q_qnAWhTYOBm7ulurRrlA",0,[93,94]],[76,"BUỔI 2 THỰC CHIẾN CÁC DẠNG BÀI TẬP DNA TRONG THI TNTHPT","[LIVE NGOÀI] CHUỖI 21 NGÀY PHÁ ĐẢO DI TRUYỀN BIẾN DỊ","1-1K8gAY6fcVVudm1D5aXQUcRvxqO3eeJ",0,[95,96]],[77,"BUỔI 3 NHIỄM SẮC THỂ VÀ ĐỘT BIẾN NHIỄM SẮC THỂ","[LIVE NGOÀI] CHUỖI 21 NGÀY PHÁ ĐẢO DI TRUYỀN BIẾN DỊ","1LhzcDIZejjOtwZ05SZZN6vQuAD8QsY1A",0,[97,98]],[78,"BUỔI 4 BÀI TẬP NHIỄM SẮC THỂ VÀ ĐỘT BIẾN NHIỄM","[LIVE NGOÀI] CHUỖI 21 NGÀY PHÁ ĐẢO DI TRUYỀN BIẾN DỊ","1ubtdHULpaHnYyiMdfD0P9YMUFufVe_Hp",0,[99,100]]]}]},{"key":"luyen_tap","groupTitle":"3. PHÁC ĐỒ SINH, VẬN DỤNG CAO & CHỮA ĐỀ","chapters":[{"id":"ch_sinhtck_phac_do","title":"1. CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","lessons":[[1,"BÀI TẬP RÈN LUYỆN DNA - SÁCH PDS TẬP 2","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1SIGFWbdRqQEg93WNls9jVXe3j_Q4262i",0,[]],[2,"BÀI TẬP TỰ LUYỆN DNA SỐ 1 (SÁCH TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1jts1cG9-NzPaU22m-aUr4hGtRfdfwGK_",0,[]],[3,"BÀI TẬP TỰ LUYỆN DNA SỐ 2 (SÁCH PDS TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","18bg_gnx3SAyAiIYbvhkDurBfhgxK6ZJc",0,[]],[4,"BÀI TẬP TỰ LUYỆN DNA SỐ 3 (SÁCH PDS TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1WHlPoVnsO8fuIXf6G4k3ZiywtWW8SwXA",0,[]],[5,"BÀI TẬP TỰ LUYỆN DNA SỐ 4 (SÁCH PDS TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1SCJf_7ExxWjXpjW61egxOIEC8lZXdmaf",0,[]],[6,"BÀI TẬP TỰ LUYỆN DNA SỐ 5 (SÁCH PDS TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1615gyBwLMJQ7KMShOu_sSVlmBkZh2YA4",0,[]],[7,"BÀI TẬP TỰ LUYỆN NST SỐ 1 (SÁCH PDS TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1RCsi3LiMC2ae0uPwA0GcMxjyL66_Cu4Q",0,[]],[8,"BÀI TẬP TỰ LUYỆN NST SỐ 2 (SÁCH PDS TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","11L2Q46s7GN0G-X6qphesf8V2wwRHmuXA",0,[]],[9,"BÀI TẬP TỰ LUYỆN NST SỐ 3 (SÁCH PDS TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1MmICRtk8YSlFEu7cVhB5my3QhqNTH1Z8",0,[]],[10,"BÀI TẬP TỰ LUYỆN NST SỐ 4 (SÁCH PDS TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1_zOtmfRy1pLSblLmwhk05S_r7AYddrEG",0,[]],[11,"BÀI TẬP TỰ LUYỆN NST SỐ 5 (SÁCH PDS TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1N71piieII03q_qnAWhTYOBm7ulurRrlA",0,[]],[12,"BÀI TẬP TỰ LUYỆN NST SỐ 6 (SÁCH PDS TẬP 1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1CI1q1tAQnkj93MYI-GGZh7Zjya73C6ci",0,[]],[13,"BÀI TẬP TƯƠNG TÁC GENE - SÁCH PDS TẬP 2 (P1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1C6inRlB0lKlXt5Ae4pjqWbLYJY6FXuU4",0,[]],[14,"BÀI TẬP TƯƠNG TÁC GENE - SÁCH PDS TẬP 2 (P2)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1P2nzEDnQc9UTj_036jfjpA6k7yVFZ2_G",0,[]],[15,"BÀI TẬP TƯƠNG TÁC GENE - SÁCH PDS TẬP 2 (P3.1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1blFPusTS3ai-E40zckQoJF9JaKT5Aarc",0,[]],[16,"BÀI TẬP TƯƠNG TÁC GENE - SÁCH PDS TẬP 2 (P3.2)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1cv2Cgql81QM4PmeZzHnic7hTgJoL3FKX",0,[]],[17,"BÀI TẬP TƯƠNG TÁC GENE - SÁCH PDS TẬP 2 (PHẦN CUỐI)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1k-7dK5tnOZFgqZE1BXe5Kjc5JFauC49W",0,[]],[18,"CHỮA BÀI TẬP VẬN DỤNG CAO DNA - NST DTBD - SÁCH PDS TẬP 1(P1)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1QWhCs7XFzhXVlcfRG3KzcSeKBJulTvgX",0,[]],[19,"CHỮA BÀI TẬP VẬN DỤNG CAO DNA - NST DTBD - SÁCH PDS TẬP 1(P2)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","16jT14CBwe8eBMOSCLzx8k2Vivre_TRh6",0,[]],[20,"CHỮA BÀI TẬP VẬN DỤNG CAO DNA - NST DTBD - SÁCH PDS TẬP 1(P3)","CHỮA BÀI TẬP SÁCH PHÁC ĐỒ SINH TẬP 1 + 2","1FDpQr58kHiHNVcZotEU3BJEDmnj_QfOf",0,[]]]},{"id":"ch_sinhtck_vdc","title":"2. VẬN DỤNG CAO","lessons":[[21,"Khai giảng VDC - PLĐL","VẬN DỤNG CAO","1n8HQxuykhPjbYlCbzGo2RQov5_KsjV2P",0,[]],[22,"VDC - Ảnh hưởng của giới tính đến sự biểu hiện của kiểu hình","VẬN DỤNG CAO","16QRYwX99RcncfC7Ft3_-BdaaKfjKIyKr",0,[]],[23,"VDC - Đa Alen (B1)","VẬN DỤNG CAO","1p2NFSQ9iaOZHMRjbucp1Cv5TPF8v007N",0,[]],[24,"VDC - Đa Alen (B2)","VẬN DỤNG CAO","1IdHOn0ZssrNpM3PBTeHo4FCLilaEgR4_",0,[]],[25,"VDC - Giao tử (B1)","VẬN DỤNG CAO","1osnWltYRjNUMACJk27nOokEIeH6nZ0Ep",0,[]],[26,"VDC - Giao tử (B2)","VẬN DỤNG CAO","1R-nPRTxZ4OG26etllNJB_IQLWmJ0vIPS",0,[]],[27,"VDC - Phả hệ (B1)","VẬN DỤNG CAO","109fs8fjW9Uktcok3KxpE7Owj-B1jdKmr",0,[]],[28,"VDC - Phả hệ (B2)","VẬN DỤNG CAO","1SsSqmixzXhG7bJYyVl9c5p6pU3dP6D5d",0,[]],[29,"VDC - Quần thể (B1)","VẬN DỤNG CAO","177sMVuJ-ETeVriU_SOvp3n_7HlNBN6WY",0,[]],[30,"VDC - Quần thể (B2)","VẬN DỤNG CAO","1Soq3Hd9GEJ8wtbYiMOWUnuyQm84CNtuw",0,[]],[31,"VDC - Quần thể (B3)","VẬN DỤNG CAO","1J5VdWVnYDNve0g1GKktFLDgFEd2-3INP",0,[]],[32,"VDC - Tương tác gen biểu hiện KH phụ thuộc vào môi trường","VẬN DỤNG CAO","1pBgIYKVr3B34WDZqGEtbVNaMf8KKvWoT",0,[]],[33,"VDC - Tương tác gen","VẬN DỤNG CAO","1AtrM-NyZ7-NX427Mb8nG9hchKufAcuGH",0,[]]]},{"id":"ch_sinhtck_chua_de","title":"3. TỔNG HỢP CHỮA ĐỀ","lessons":[[34,"BỔ TRỢ DẠY LẠI TỪ ĐẦU - BÀI 1 DNA - NHÂN ĐÔI DNA","TỔNG HỢP CHỮA ĐỀ","1o6M4SUp42rmvWz2dq7XevXztBiF0FJtI",0,[]],[35,"Bổ trợ Phả hệ (Team Trợ giảng - Học ké 2K8)","TỔNG HỢP CHỮA ĐỀ","1k6qo_jqJvH3qwWrhIZW_MlfPt0bVIfde",0,[]],[36,"CHỮA ĐỀ KSCL LẦN 1","TỔNG HỢP CHỮA ĐỀ","1eJ_9wvsn1bsGxcouHeqIaMXgKL4W7vwH",0,[]],[37,"CHỮA ĐỀ KSCL LẦN 2","TỔNG HỢP CHỮA ĐỀ","1pVOqnO2V1yjVanVqOOWDE99DkYFVH3oI",0,[]],[38,"CHỮA ĐỀ KSCL LẦN 3","TỔNG HỢP CHỮA ĐỀ","1gmUIXb35VzdphBcX0M4JsZUL-d3jk7-Y",0,[]]]},{"id":"ch_sinhtck_tai_lieu_chung","title":"4. BÀI HỌC & TÀI LIỆU CHUNG","lessons":[[39,"VẬN DỤNG CAO — Bài tập vận dụng cao - QLDT","BÀI HỌC & TÀI LIỆU CHUNG","1zTqo6p_2yNN_aXxvbCkFLbpIfQ3xLvGM",0,[]],[40,"VẬN DỤNG CAO — Bài tập vận dụng cao","BÀI HỌC & TÀI LIỆU CHUNG","1FC4pMRfW2yJ1M12NBhyUgVCOIK0KnqIA",0,[]]]}]}];

let cachedSinhTckSeedPayload: BuiltinCourseSeedPayload | null = null;

export function getSinhHocTruongCongKienCourseSeed(): BuiltinCourseSeedPayload {
  if (cachedSinhTckSeedPayload) return cachedSinhTckSeedPayload;

  const seedTimestamp = "2026-12-05T10:15:00.000Z";
  const chapters: CourseChapter[] = [];
  const lessons: CourseLesson[] = [];
  const lessonOutline: CourseLessonOutlineItem[] = [];

  let globalOrder = 0;
  let chapterOrder = 0;
  let videoLessonCount = 0;
  let docOnlyLessonCount = 0;
  let freeLessonCount = 0;
  let paidLessonCount = 0;
  let totalPaidLessonsPriceVnd = 0;
  let totalMaterialsCount = 0;
  let totalDurationSeconds = 0;

  const seenTopicMaterialKeys = new Set<string>();

  for (const group of RAW_SINH_TCK_GROUPS) {
    for (const rawCh of group.chapters) {
      chapters.push({
        id: rawCh.id,
        title: rawCh.title,
        groupTitle: group.groupTitle,
        order: chapterOrder++,
      });

      for (const tuple of rawCh.lessons) {
        const [num, title, topicTitle, rawVideoId, rawDurSec, docIndices] = tuple;
        const lessonId = `les_sinhtck_${group.key}_${String(num).padStart(3, "0")}`;
        const hasVideo = Boolean(rawVideoId && rawVideoId.trim().length > 0);
        const videoUrl = hasVideo
          ? `https://drive.google.com/file/d/${rawVideoId.trim()}/preview`
          : "";
        const durationSeconds = hasVideo ? Math.max(0, Math.round(rawDurSec || 0)) : 0;
        const durationMinutes =
          durationSeconds > 0 ? Math.max(1, Math.round(durationSeconds / 60)) : 0;

        const materials: CourseLessonMaterial[] = docIndices.map((poolIdx, mIdx) => {
          const [label, docId] = RAW_SINH_TCK_DOC_POOL[poolIdx] || ["Tài liệu PDF", ""];
          const isFullUrl = /^https?:\/\//i.test(docId);
          return {
            id: `mat_sinhtck_${group.key}_${num}_${mIdx + 1}`,
            label,
            type: "file" as const,
            url: isFullUrl ? docId : `https://drive.google.com/file/d/${docId}/view`,
            fileName: `${label}.pdf`,
          };
        });

        const topicKey = `${rawCh.id}::${topicTitle}`;
        const outlineMaterialItems: CourseOutlineMaterialItem[] = [];
        for (let mIdx = 0; mIdx < materials.length; mIdx++) {
          const m = materials[mIdx];
          const rawDocId = RAW_SINH_TCK_DOC_POOL[docIndices[mIdx]]?.[1] || m.id;
          const normLbl = m.label
            .replace(/[đĐ]/g, "d")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, " ")
            .trim();
          const idKey = `${topicKey}::id::${rawDocId}`;
          const lblKey = normLbl ? `${topicKey}::lbl::${normLbl}` : "";
          if (seenTopicMaterialKeys.has(idKey) || (lblKey && seenTopicMaterialKeys.has(lblKey))) {
            continue;
          }
          seenTopicMaterialKeys.add(idKey);
          if (lblKey) seenTopicMaterialKeys.add(lblKey);
          outlineMaterialItems.push({
            id: m.id,
            label: m.label,
            type: m.type,
          });
        }

        totalMaterialsCount += materials.length;
        totalDurationSeconds += durationSeconds;

        const accessType = hasVideo ? "inherit_first_n" : "free";
        const isFreeEffective = !hasVideo;
        const priceVnd = hasVideo ? SINH_HOC_TRUONG_CONG_KIEN_VIDEO_PRICE_VND : 0;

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
          courseId: SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID,
          chapterId: rawCh.id,
          topicTitle,
          title,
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
          topicTitle,
          title,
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
    id: SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID,
    title: "Sinh học 12 2K9 — Thầy Trương Công Kiên (QANDA)",
    code: "SINH12-2K9-TCK",
    description:
      "Trọn bộ khóa học Sinh học 12 2K9 Giai đoạn 1: Xuất Phát Sớm — Thầy Trương Công Kiên (QANDA), sắp xếp gọn chuẩn 3 nhóm lớn: 1. Khởi động & Lấy gốc Sinh học 12 (Live Sinh lại từ đầu, Khởi động 2K9, Lớp Dạy lại từ đầu T8/2026), 2. Chuyên đề Di truyền học & Tiến hóa (Di truyền học phân tử, Di truyền học tế bào, Chương 3 Quy luật di truyền, Tiến hóa, Chuỗi 21 ngày phá đảo), và 3. Phác đồ Sinh, Vận dụng cao & Chữa đề. Tổng 12 chương, 171 bài học (169 video Google Drive giá 49đ/video = 8.281đ trọn bộ + 2 mục chỉ tài liệu PDF miễn phí 0đ, 101 tệp PDF từ 96 tài liệu gốc).",
    thumbnailUrl: "/images/subjects/sinh-hoc.jpg",
    subject: "SINH HỌC",
    gradeCategory: "Lớp 12",
    instructorName: "Thầy Trương Công Kiên (QANDA)",
    status: "published",
    isFeatured: true,
    accessMode: "per_video",
    priceVnd: 0,
    defaultLessonPriceVnd: SINH_HOC_TRUONG_CONG_KIEN_VIDEO_PRICE_VND,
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
    minPaidLessonPriceVnd: SINH_HOC_TRUONG_CONG_KIEN_VIDEO_PRICE_VND,
    totalPaidLessonsPriceVnd,
    totalFullCourseCostVnd: totalPaidLessonsPriceVnd,
    totalDurationMinutes,
    totalDurationSeconds,
    createdAt: seedTimestamp,
    updatedAt: seedTimestamp,
    createdBy: "builtin_seed",
    updatedBy: "builtin_seed",
  };

  cachedSinhTckSeedPayload = {
    courseId: SINH_HOC_TRUONG_CONG_KIEN_COURSE_ID,
    seedVersion: SINH_HOC_TRUONG_CONG_KIEN_SEED_VERSION,
    course,
    lessons,
    stats: {
      groupCount: RAW_SINH_TCK_GROUPS.length,
      chapterCount: chapters.length,
      lessonCount: lessons.length,
      videoLessonCount,
      docOnlyLessonCount,
      materialsCount: totalMaterialsCount,
      totalDurationSeconds,
      totalFullCourseCostVnd: totalPaidLessonsPriceVnd,
    },
  };

  return cachedSinhTckSeedPayload;
}

/**
 * Returns ONLY the sanitized public Course document (ZERO videoUrl and ZERO material URLs).
 */
export function getSanitizedSinhHocTruongCongKienCourse(): Course {
  return getSinhHocTruongCongKienCourseSeed().course;
}
