import React, { Suspense, useEffect } from "react";
import { createBrowserRouter, RouterProvider, Navigate, useParams } from "react-router-dom";
import { capturePendingReferralCode } from "../../services/referralClientService";
import AdminLayout from "../../components/ui/AdminLayout";
import StudentLayout from "../../components/ui/StudentLayout";
import RequireAuth from "../../components/auth/RequireAuth";
import { RouteErrorBoundary } from "../../components/common/RouteErrorBoundary";
import { PageLoadingFallback } from "../../components/common/PageLoadingFallback";
import { lazyWithRetry } from "../../utils/lazyWithRetry";
import { isNativeAndroid } from '../../services/offline/sync';
import OnlineOnly from '../../components/common/OnlineOnly';
import MobileLanding from '../../components/student/MobileLanding';
import NativeAppLinks from '../../components/student/NativeAppLinks';
const MobileOnline = lazyWithRetry(() => import('../../pages/student/MobileOnline'), 'MobileOnline');
const OfflineExamSetup = lazyWithRetry(() => import('../../pages/student/OfflineExamSetup'), 'OfflineExamSetup');
const OfflineLibrary = lazyWithRetry(() => import('../../pages/student/OfflineLibrary'), 'OfflineLibrary');

// Helper to wrap lazy routes with Suspense fallback
function withSuspense(Component: React.ComponentType<any>, label?: string) {
  return (
    <Suspense fallback={<PageLoadingFallback label={label} />}>
      <Component />
    </Suspense>
  );
}

function ReferralRedirect() {
  const { code } = useParams<{ code?: string }>();
  const clean = capturePendingReferralCode(code) || "";
  useEffect(() => {
    if (code) capturePendingReferralCode(code);
  }, [code]);
  return <Navigate to={clean ? `/register?ref=${encodeURIComponent(clean)}` : "/register"} replace />;
}

// Lazy-loaded Auth Pages
const Login = lazyWithRetry(() => import("../../pages/auth/Login"), "Login");
const Register = lazyWithRetry(() => import("../../pages/auth/Register"), "Register");
const AdminLogin = lazyWithRetry(() => import("../../pages/auth/AdminLogin"), "AdminLogin");
const StudentLogin = lazyWithRetry(() => import("../../pages/auth/StudentLogin"), "StudentLogin");
const ParentLogin = lazyWithRetry(() => import("../../pages/auth/ParentLogin"), "ParentLogin");
const ParentDashboard = lazyWithRetry(() => import("../../pages/parent/ParentDashboard"), "ParentDashboard");
const EmailVerification = lazyWithRetry(() => import("../../pages/auth/EmailVerification"), "EmailVerification");

// Lazy-loaded Admin Pages
const Dashboard = lazyWithRetry(() => import("../../pages/admin/Dashboard"), "Dashboard");
const ExamList = lazyWithRetry(() => import("../../pages/admin/ExamList"), "ExamList");
const AiWordImport = lazyWithRetry(() => import("../../pages/admin/AiWordImport"), "AiWordImport");
const AiPromptImport = lazyWithRetry(() => import("../../pages/admin/AiPromptImport"), "AiPromptImport");
const ExamBuilder = lazyWithRetry(() => import("../../features/exam-builder/ExamBuilder"), "ExamBuilder");
const ExamDetail = lazyWithRetry(() => import("../../pages/admin/ExamDetail"), "ExamDetail");
const Submissions = lazyWithRetry(() => import("../../pages/admin/Submissions"), "Submissions");
const SubmissionDetail = lazyWithRetry(() => import("../../pages/admin/SubmissionDetail"), "SubmissionDetail");
const Students = lazyWithRetry(() => import("../../pages/admin/Students"), "Students");
const Parents = lazyWithRetry(() => import("../../pages/admin/Parents"), "Parents");
const UserDetail = lazyWithRetry(() => import("../../pages/admin/UserDetail"), "UserDetail");
const DataHealth = lazyWithRetry(() => import("../../pages/admin/DataHealth"), "DataHealth");
const AuditLogs = lazyWithRetry(() => import("../../pages/admin/AuditLogs"), "AuditLogs");
const Classes = lazyWithRetry(() => import("../../pages/admin/Classes"), "Classes");
const SystemHealth = lazyWithRetry(() => import("../../pages/admin/SystemHealth"), "SystemHealth");
const Statistics = lazyWithRetry(() => import("../../pages/admin/Statistics"), "Statistics");
const Settings = lazyWithRetry(() => import("../../pages/admin/Settings"), "Settings");
const LiveProctoring = lazyWithRetry(() => import("../../pages/admin/LiveProctoring"), "LiveProctoring");
const LiveMonitor = lazyWithRetry(() => import("../../pages/admin/LiveMonitor"), "LiveMonitor");
const QuestionBank = lazyWithRetry(() => import("../../pages/admin/QuestionBank"), "QuestionBank");
const JourneyCreatorStudio = lazyWithRetry(() => import("../../pages/admin/JourneyCreatorStudio"), "JourneyCreatorStudio");
const WalletManagement = lazyWithRetry(() => import("../../pages/admin/WalletManagement"), "WalletManagement");
const AiShopManagement = lazyWithRetry(() => import("../../pages/admin/AiShopManagement"), "AiShopManagement");
const MinigameManagement = lazyWithRetry(() => import("../../pages/admin/MinigameManagement"), "MinigameManagement");
const CourseManager = lazyWithRetry(() => import("../../pages/admin/CourseManager"), "CourseManager");
const CourseEditor = lazyWithRetry(() => import("../../pages/admin/CourseEditor"), "CourseEditor");
const DocumentManagement = lazyWithRetry(() => import("../../pages/admin/DocumentManagement"), "DocumentManagement");
const WebImporter = lazyWithRetry(() => import("../../pages/admin/WebImporter"), "WebImporter");
const LegalPolicy = lazyWithRetry(() => import("../../pages/LegalPolicy"), "LegalPolicy");

// Lazy-loaded Student Pages
const Home = lazyWithRetry(() => import("../../pages/home/Home"), "Home");
const StudentWallet = lazyWithRetry(() => import("../../pages/student/StudentWallet"), "StudentWallet");
const StudentAiShop = lazyWithRetry(() => import("../../pages/student/StudentAiShop"), "StudentAiShop");
const StudentKavKeyShop = lazyWithRetry(() => import("../../pages/student/StudentKavKeyShop"), "StudentKavKeyShop");
const StudentMinigame = lazyWithRetry(() => import("../../pages/student/StudentMinigame"), "StudentMinigame");
const CoursesList = lazyWithRetry(() => import("../../pages/student/CoursesList"), "CoursesList");
const CourseDetail = lazyWithRetry(() => import("../../pages/student/CourseDetail"), "CourseDetail");
const DocumentLibraryPage = lazyWithRetry(() => import("../../pages/student/DocumentLibraryPage"), "DocumentLibraryPage");
const DocumentDetailPage = lazyWithRetry(() => import("../../pages/student/DocumentDetailPage"), "DocumentDetailPage");
const ExamIntro = lazyWithRetry(() => import("../../pages/student/ExamIntro"), "ExamIntro");
const TakingExam = lazyWithRetry(() => import("../../pages/student/TakingExam"), "TakingExam");
const ExamResult = lazyWithRetry(() => import("../../pages/student/ExamResult"), "ExamResult");
const StudentHistory = lazyWithRetry(() => import("../../pages/student/StudentHistory"), "StudentHistory");
const StudentProfile = lazyWithRetry(() => import("../../pages/student/StudentProfile"), "StudentProfile");
const Community = lazyWithRetry(() => import("../../pages/student/Community"), "Community");
const AiTutorPage = lazyWithRetry(() => import("../../pages/student/AiTutorPage"), "AiTutorPage");
const PracticePage = lazyWithRetry(() => import("../../pages/student/PracticePage"), "PracticePage");
const MathToolsPage = lazyWithRetry(() => import("../../pages/student/MathToolsPage"), "MathToolsPage");
const CodeStudioPage = lazyWithRetry(() => import("../../practice/code-studio/CodeStudioPage"), "CodeStudioPage");
const SharedWebsitePage = lazyWithRetry(() => import("../../practice/code-studio/SharedWebsitePage"), "SharedWebsitePage");
const ShortSharePage = lazyWithRetry(() => import('../../practice/code-studio/ShortSharePage'), 'ShortSharePage');
const PracticeSessionPage = lazyWithRetry(() => import("../../practice/pages/PracticeSessionPage"), "PracticeSessionPage");
const StudentTutorialExam = lazyWithRetry(() => import("../../features/student-onboarding/StudentTutorialExam"), "StudentTutorialExam");
const StudentTutorialResult = lazyWithRetry(() => import("../../features/student-onboarding/StudentTutorialResult"), "StudentTutorialResult");
const LearningJourney = lazyWithRetry(() => import("../../pages/student/LearningJourney"), "LearningJourney");
const ArenaLobby = lazyWithRetry(() => import("../../pages/student/ArenaLobby"), "ArenaLobby");
const ArenaRoom = lazyWithRetry(() => import("../../pages/student/ArenaRoom"), "ArenaRoom");
const CodeExamBuilder = lazyWithRetry(() => import("../../pages/admin/CodeExamBuilder"), "CodeExamBuilder");
const CodeExamTaking = lazyWithRetry(() => import("../../pages/student/CodeExamTaking"), "CodeExamTaking");
const GlobalWorldChatPage = lazyWithRetry(() => import("../../pages/student/GlobalWorldChatPage"), "GlobalWorldChatPage");
const NotFoundPage = lazyWithRetry(() => import("../../pages/NotFoundPage"), "NotFoundPage");

const router = createBrowserRouter([
  { path: '/code/:slug', errorElement: <RouteErrorBoundary />, element: withSuspense(ShortSharePage, 'Đang tải website...') },
  { path: '/s/:slug', errorElement: <RouteErrorBoundary />, element: withSuspense(ShortSharePage, 'Đang tải website...') },
  {
    path: "/practice/code/view",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(SharedWebsitePage, "Đang mở website..."),
  },
  {
    path: "/student/practice/code/view",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(SharedWebsitePage, "Đang mở website..."),
  },
  {
    path: "/practice/code",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(CodeStudioPage, "Đang mở DkCode..."),
  },
  {
    path: "/student/practice/code",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(CodeStudioPage, "Đang mở DkCode..."),
  },
  {
    path: "/admin/live-monitor/:sessionId",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="admin">
        {withSuspense(LiveMonitor, "Đang tải màn hình giám sát...")}
      </RequireAuth>
    ),
  },
  {
    path: "/parent/live-monitor/:sessionId",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        {withSuspense(LiveMonitor, "Đang tải màn hình giám sát...")}
      </RequireAuth>
    ),
  },
  {
    path: "/email-verification",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(EmailVerification),
  },
  {
    path: "/login",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(Login),
  },
  {
    path: "/register",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(Register),
  },
  {
    path: "/ref/:code",
    errorElement: <RouteErrorBoundary />,
    element: <ReferralRedirect />,
  },
  {
    path: "/invite/:code",
    errorElement: <RouteErrorBoundary />,
    element: <ReferralRedirect />,
  },
  {
    path: "/admin/login",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(AdminLogin),
  },
  {
    path: "/student/login",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(StudentLogin),
  },
  {
    path: "/parent/login",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(ParentLogin),
  },
  {
    path: "/parent/dashboard",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        {withSuspense(ParentDashboard, "Đang tải trang tổng quan phụ huynh...")}
      </RequireAuth>
    ),
  },
  {
    path: "/parent/exams",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        {withSuspense(ExamList, "Đang tải danh sách đề thi...")}
      </RequireAuth>
    ),
  },
  {
    path: "/parent/exams/import-word",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        {withSuspense(AiWordImport, "Đang nạp trình nhập đề Word...")}
      </RequireAuth>
    ),
  },
  {
    path: "/parent/exams/import-prompt",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        {withSuspense(AiPromptImport, "Đang nạp trình tạo đề AI...")}
      </RequireAuth>
    ),
  },
  {
    path: "/parent/exams/new",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        <Suspense fallback={<PageLoadingFallback label="Đang khởi tạo trình soạn đề..." />}>
          <ExamBuilder isNew />
        </Suspense>
      </RequireAuth>
    ),
  },
  {
    path: "/parent/exams/:examId/edit",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        <Suspense fallback={<PageLoadingFallback label="Đang mở đề thi..." />}>
          <ExamBuilder />
        </Suspense>
      </RequireAuth>
    ),
  },
  {
    path: "/parent/exams/:examId",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        {withSuspense(ExamDetail, "Đang tải chi tiết đề thi...")}
      </RequireAuth>
    ),
  },
  {
    path: "/parent/exams/:examId/submissions",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        {withSuspense(Submissions, "Đang tải danh sách bài nộp...")}
      </RequireAuth>
    ),
  },
  {
    path: "/parent/exams/:examId/submissions/:submissionId",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        {withSuspense(SubmissionDetail, "Đang tải chi tiết bài làm...")}
      </RequireAuth>
    ),
  },
  {
    path: "/parent/exams/:examId/stats",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="parent">
        {withSuspense(Statistics, "Đang tải thống kê phổ điểm...")}
      </RequireAuth>
    ),
  },
  {
    path: "/admin",
    errorElement: <RouteErrorBoundary />,
    element: (
      <RequireAuth role="admin">
        <OnlineOnly><AdminLayout /></OnlineOnly>
      </RequireAuth>
    ),
    children: [
      { path: "", element: <Navigate to="exams" replace /> },
      { path: "dashboard", element: withSuspense(Dashboard, "Đang tải Dashboard...") },
      { path: "exams", element: withSuspense(ExamList, "Đang tải danh sách đề...") },
      { path: "exams/import-word", element: withSuspense(AiWordImport, "Đang nạp trình nhập Word...") },
      { path: "exams/import-prompt", element: withSuspense(AiPromptImport, "Đang nạp AI Prompt Import...") },
      { path: "exams/web-importer", element: withSuspense(WebImporter, "Đang nạp Web-to-DkTEST Importer...") },
      {
        path: "exams/new",
        element: (
          <Suspense fallback={<PageLoadingFallback label="Đang khởi tạo trình soạn đề..." />}>
            <ExamBuilder isNew />
          </Suspense>
        ),
      },
      {
        path: "exams/:examId/edit",
        element: (
          <Suspense fallback={<PageLoadingFallback label="Đang mở trình sửa đề..." />}>
            <ExamBuilder />
          </Suspense>
        ),
      },
      { path: "exams/:examId", element: withSuspense(ExamDetail, "Đang tải chi tiết đề...") },
      { path: "exams/:examId/stats", element: withSuspense(Statistics, "Đang tải phổ điểm...") },
      { path: "exams/:examId/submissions", element: withSuspense(Submissions, "Đang tải bài nộp...") },
      { path: "exams/:examId/submissions/:submissionId", element: withSuspense(SubmissionDetail, "Đang xem bài nộp...") },
      { path: "submissions", element: withSuspense(Submissions, "Đang tải danh sách bài nộp...") },
      { path: "students", element: withSuspense(Students, "Đang tải danh sách học sinh...") },
      { path: "parents", element: withSuspense(Parents, "Đang tải danh sách phụ huynh...") },
      { path: "users/:uid", element: withSuspense(UserDetail, "Đang tải thông tin người dùng...") },
      { path: "data-health", element: withSuspense(DataHealth, "Đang kiểm tra sức khoẻ dữ liệu...") },
      { path: "audit-logs", element: withSuspense(AuditLogs, "Đang tải nhật ký hệ thống...") },
      { path: "classes", element: withSuspense(Classes, "Đang tải danh sách lớp học...") },
      { path: "code-exam/new", element: withSuspense(CodeExamBuilder, "Đang khởi tạo trình soạn đề CODE...") },
      { path: "code-exam/:id", element: withSuspense(CodeExamBuilder, "Đang mở trình sửa đề CODE...") },
      { path: "code-exam/edit/:id", element: withSuspense(CodeExamBuilder, "Đang mở trình sửa đề CODE...") },
      { path: "question-bank", element: withSuspense(QuestionBank, "Đang tải ngân hàng câu hỏi...") },
      { path: "journey-studio", element: withSuspense(JourneyCreatorStudio, "Đang nạp xưởng thiết kế chiến dịch...") },
      { path: "system-health", element: withSuspense(SystemHealth, "Đang kiểm tra hệ thống...") },
      { path: "live-proctoring", element: withSuspense(LiveProctoring, "Đang tải phòng giám sát...") },
      { path: "stats", element: withSuspense(Statistics, "Đang tổng hợp số liệu...") },
      { path: "settings", element: withSuspense(Settings, "Đang tải cài đặt...") },
      { path: "wallet", element: withSuspense(WalletManagement, "Đang tải quản lý ví & công nợ...") },
      { path: "ai-shop", element: withSuspense(AiShopManagement, "Đang tải quản lý bán Acc AI & công nợ...") },
      { path: "kav-keys", element: withSuspense(StudentKavKeyShop, "Đang tải quản lý Key KAV Pro...") },
      { path: "minigames", element: withSuspense(MinigameManagement, "Đang tải quản lý Minigame sự kiện...") },
      { path: "minigames/:eventId", element: withSuspense(MinigameManagement, "Đang mở phòng Minigame...") },
      { path: "courses", element: withSuspense(CourseManager, "Đang tải quản lý khóa học...") },
      { path: "courses/new", element: withSuspense(CourseEditor, "Đang khởi tạo khóa học mới...") },
      { path: "courses/:courseId/edit", element: withSuspense(CourseEditor, "Đang mở trình chỉnh sửa khóa học...") },
      { path: "documents", element: withSuspense(DocumentManagement, "Đang tải quản trị Kho Tài Liệu...") },
      { path: "legal-policy", element: withSuspense(LegalPolicy, "Đang tải điều khoản...") },
      { path: "*", element: withSuspense(NotFoundPage) },
    ],
  },
  {
    path: "/code-exam/:id",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(CodeExamTaking, "Đang mở phòng thi CODE Sandbox..."),
  },
  {
    path: "/",
    errorElement: <RouteErrorBoundary />,
    element: <StudentLayout />,
    children: [
      { path: "", element: isNativeAndroid() ? <MobileLanding /> : withSuspense(Home, "Đang tải trang chủ đề thi...") },
      { path: "student/online", element: withSuspense(MobileOnline, "Đang mở đề thi Online...") },
      { path: "student/offline/exam/:examId", element: withSuspense(OfflineExamSetup, "Đang mở thiết lập offline...") },
      { path: "student/offline", element: withSuspense(OfflineLibrary, "Đang mở kho đề trên máy...") },
      { path: "exams", element: isNativeAndroid() ? <MobileLanding /> : withSuspense(Home, "Đang tải danh sách đề thi...") },
      { path: "journey", element: withSuspense(LearningJourney, "Đang tải bản đồ hành trình...") },
      { path: "student/journey", element: withSuspense(LearningJourney, "Đang tải bản đồ hành trình...") },
      { path: "arena", element: withSuspense(ArenaLobby, "Đang vào Sảnh Đấu Trường...") },
      { path: "student/arena", element: withSuspense(ArenaLobby, "Đang vào Sảnh Đấu Trường...") },
      { path: "arena/room/:roomId", element: withSuspense(ArenaRoom, "Đang vào phòng đấu...") },
      { path: "student/arena/room/:roomId", element: withSuspense(ArenaRoom, "Đang vào phòng đấu...") },
      { path: "escape-room", element: <Navigate to="/" replace /> },
      { path: "student/escape-room", element: <Navigate to="/" replace /> },
      { path: "student", element: <Navigate to="/student/history" replace /> },
      { path: "student/practice", element: withSuspense(PracticePage, "Đang tải góc luyện tập...") },
      { path: "student/practice/tools", element: withSuspense(MathToolsPage, "Đang mở Phòng công cụ Toán học...") },
      { path: "student/practice/:modeId", element: withSuspense(PracticeSessionPage, "Đang tải phòng luyện tập...") },
      { path: "practice", element: withSuspense(PracticePage, "Đang tải góc luyện tập...") },
      { path: "practice/tools", element: withSuspense(MathToolsPage, "Đang mở Phòng công cụ Toán học...") },
      { path: "practice/:modeId", element: withSuspense(PracticeSessionPage, "Đang tải phòng luyện tập...") },
      { path: "student/community", element: withSuspense(Community, "Đang tải cộng đồng...") },
      { path: "student/chat", element: withSuspense(GlobalWorldChatPage, "Đang mở Kênh Thế Giới...") },
      { path: "chat", element: withSuspense(GlobalWorldChatPage, "Đang mở Kênh Thế Giới...") },
      { path: "student/ai-tutor", element: <OnlineOnly>{withSuspense(AiTutorPage, "Đang kết nối Gia sư AI...")}</OnlineOnly> },
      { path: "student/wallet", element: withSuspense(StudentWallet, "Đang tải Ví DkTEST...") },
      { path: "wallet", element: withSuspense(StudentWallet, "Đang tải Ví DkTEST...") },
      { path: "student/ai-shop", element: <OnlineOnly>{withSuspense(StudentAiShop, "Đang tải Cửa hàng Acc AI...")}</OnlineOnly> },
      { path: "ai-shop", element: <OnlineOnly>{withSuspense(StudentAiShop, "Đang tải Cửa hàng Acc AI...")}</OnlineOnly> },
      { path: "student/kav-keys", element: <OnlineOnly>{withSuspense(StudentKavKeyShop, "Đang tải Cửa hàng Key KAV Pro...")}</OnlineOnly> },
      { path: "kav-keys", element: <OnlineOnly>{withSuspense(StudentKavKeyShop, "Đang tải Cửa hàng Key KAV Pro...")}</OnlineOnly> },
      { path: "student/minigame", element: <OnlineOnly>{withSuspense(StudentMinigame, "Đang tải Minigame Phúc Lợi...")}</OnlineOnly> },
      { path: "student/minigame/:eventId", element: <OnlineOnly>{withSuspense(StudentMinigame, "Đang vào phòng Minigame...")}</OnlineOnly> },
      { path: "minigame", element: <OnlineOnly>{withSuspense(StudentMinigame, "Đang tải Minigame Phúc Lợi...")}</OnlineOnly> },
      { path: "minigame/:eventId", element: <OnlineOnly>{withSuspense(StudentMinigame, "Đang vào phòng Minigame...")}</OnlineOnly> },
      { path: "courses", element: <OnlineOnly>{withSuspense(CoursesList, "Đang tải danh sách khóa học...")}</OnlineOnly> },
      { path: "student/courses", element: <OnlineOnly>{withSuspense(CoursesList, "Đang tải danh sách khóa học...")}</OnlineOnly> },
      { path: "courses/:courseId", element: <OnlineOnly>{withSuspense(CourseDetail, "Đang tải chi tiết khóa học...")}</OnlineOnly> },
      { path: "student/courses/:courseId", element: <OnlineOnly>{withSuspense(CourseDetail, "Đang tải chi tiết khóa học...")}</OnlineOnly> },
      { path: "documents", element: <OnlineOnly>{withSuspense(DocumentLibraryPage, "Đang mở Kho Tài Liệu...")}</OnlineOnly> },
      { path: "student/documents", element: <OnlineOnly>{withSuspense(DocumentLibraryPage, "Đang mở Kho Tài Liệu...")}</OnlineOnly> },
      { path: "tai-lieu", element: <OnlineOnly>{withSuspense(DocumentLibraryPage, "Đang mở Kho Tài Liệu...")}</OnlineOnly> },
      { path: "documents/:docId", element: <OnlineOnly>{withSuspense(DocumentDetailPage, "Đang tải tài liệu...")}</OnlineOnly> },
      { path: "student/documents/:docId", element: <OnlineOnly>{withSuspense(DocumentDetailPage, "Đang tải tài liệu...")}</OnlineOnly> },
      { path: "tai-lieu/:docId", element: <OnlineOnly>{withSuspense(DocumentDetailPage, "Đang tải tài liệu...")}</OnlineOnly> },
      { path: "voucher/:code", element: withSuspense(StudentWallet, "Đang nạp Voucher DkTEST...") },
      { path: "vouchers/:code", element: withSuspense(StudentWallet, "Đang nạp Voucher DkTEST...") },
      { path: "student/voucher/:code", element: withSuspense(StudentWallet, "Đang nạp Voucher DkTEST...") },
      { path: "voucher", element: withSuspense(StudentWallet, "Đang tải Ví DkTEST...") },
      { path: "student/history", element: withSuspense(StudentHistory, "Đang tải lịch sử bài làm...") },
      { path: "student/profile", element: withSuspense(StudentProfile, "Đang tải hồ sơ cá nhân...") },
      { path: "legal-policy", element: withSuspense(LegalPolicy, "Đang tải chính sách...") },
      { path: "student/exam/:examId", element: withSuspense(ExamIntro, "Đang nạp thông tin đề thi...") },
      { path: "exam/:examId", element: withSuspense(ExamIntro, "Đang nạp thông tin đề thi...") },
      { path: "student/exam/:examId/take", element: withSuspense(TakingExam, "Đang khởi tạo phòng thi...") },
      { path: "student/exam/:examId/result/:submissionId", element: withSuspense(ExamResult, "Đang tính điểm bài làm...") },
      { path: "student/tutorial/exam", element: withSuspense(StudentTutorialExam, "Đang khởi tạo bài thi trải nghiệm...") },
      { path: "student/tutorial/result", element: withSuspense(StudentTutorialResult, "Đang tải kết quả bài thi trải nghiệm...") },
      { path: "*", element: withSuspense(NotFoundPage) },
    ],
  },
  {
    path: "*",
    errorElement: <RouteErrorBoundary />,
    element: withSuspense(NotFoundPage),
  },
]);

const navigateFromAppLink = (route: string) => { void router.navigate(route, { replace: true }); };
export function AppRouter() {
  return <><NativeAppLinks navigate={navigateFromAppLink} /><RouterProvider router={router} /></>;
}
