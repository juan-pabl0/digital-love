import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext.jsx";
import Background from "./components/Background.jsx";
import Footer from "./components/Footer.jsx";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import Login from "./pages/Login.jsx";
import Photos from "./pages/Photos.jsx";
import Posts from "./pages/Posts.jsx";
import Music from "./pages/Music.jsx";
import About from "./pages/About.jsx";

export default function App() {
  return (
    <AuthProvider>
      <Background />
      <div className="app-frame">
        <div className="app-body">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="/fotos" element={<Photos />} />
              <Route path="/cartas" element={<Posts />} />
              <Route path="/musica" element={<Music />} />
              <Route path="/acerca-de" element={<About />} />
            </Route>
            <Route path="*" element={<Navigate to="/fotos" replace />} />
          </Routes>
        </div>
        <Footer />
      </div>
    </AuthProvider>
  );
}
