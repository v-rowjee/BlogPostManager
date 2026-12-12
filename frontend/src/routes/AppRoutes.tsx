import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

// Public pages
import LoginPage from "@/features/auth/pages/LoginPage";
import RegisterPage from "@/features/auth/pages/RegisterPage";
import ProfilePage from "@/features/auth/pages/ProfilePage";
import BlogPage from "@/features/blog/pages/BlogPage";
import BlogPostPage from "@/features/blog/pages/BlogPostPage";

// Protected pages
import CreatePostPage from "@/features/blog/pages/CreatePostPage";
import EditPostPage from "@/features/blog/pages/EditPostPage";
import MyPostsPage from "@/features/blog/pages/MyPostsPage";

// Shared components
import NotFoundPage from "@/components/shared/NotFoundPage";
import ProtectedRoute from "@/components/shared/ProtectedRoute";

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<BlogPage />} />
        <Route path="/explore" element={<Navigate to="/" replace />} />
        <Route path="/posts/:id" element={<BlogPostPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Protected routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/posts/create" element={<CreatePostPage />} />
          <Route path="/posts/:id/edit" element={<EditPostPage />} />
          <Route path="/my-posts" element={<MyPostsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
