import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import ScrollToTop from './components/layout/ScrollToTop';
import ProtectedRoute from './components/routing/ProtectedRoute';
import AdminRoute from './components/routing/AdminRoute';
import Loader from './components/common/Loader';

import Home from './pages/Home';
import About from './pages/About';
import Tools from './pages/Tools';
import ToolDetail from './pages/ToolDetail';
import Contribute from './pages/Contribute';
import Stories from './pages/Stories';
import StoryDetail from './pages/StoryDetail';
import Contact from './pages/Contact';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import Profile from './pages/Profile';
import MyContributions from './pages/MyContributions';
import NotFound from './pages/NotFound';

// The admin area is only needed by admins, so it loads on demand.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminUsers = lazy(() => import('./pages/admin/AdminUsers'));
const AdminTools = lazy(() => import('./pages/admin/AdminTools'));
const AdminStories = lazy(() => import('./pages/admin/AdminStories'));
const AdminMessages = lazy(() => import('./pages/admin/AdminMessages'));

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<Loader className="page-wrap" />}>
        <Routes>
          <Route path="/signin" element={<SignIn />} />
          <Route path="/signup" element={<SignUp />} />

          <Route element={<AdminRoute />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="tools" element={<AdminTools />} />
              <Route path="stories" element={<AdminStories />} />
              <Route path="messages" element={<AdminMessages />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Route>

          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/tools" element={<Tools />} />
            <Route path="/tools/:id" element={<ToolDetail />} />
            <Route path="/stories" element={<Stories />} />
            <Route path="/stories/:id" element={<StoryDetail />} />
            <Route path="/contact" element={<Contact />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/contribute" element={<Contribute />} />
              <Route path="/tools/new" element={<Contribute />} />
              <Route path="/stories/new" element={<Contribute initialMode="story" />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/my-contributions" element={<MyContributions />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}
