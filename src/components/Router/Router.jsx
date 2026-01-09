import { Routes, Route } from "react-router-dom";
import MainPage from "../../pages/MainPage/MainPage";
import ProjectsPage from "../../pages/ProjectsPage/ProjectsPage";
import TechnologiesPage from "../../pages/TechnologiesPage/TechnologiesPage";
import NotFoundPage from "../../pages/NotFoundPage/NotFoundPage";

export default function Router() {
  // lista de rutas
  const ROUTE_LIST = [
    { title: "mainPage", path: "/", element: <MainPage /> },
    { title: "technologiesPage", path: "/technologies", element: <TechnologiesPage /> },
    { title: "projectsPage", path: "/projects", element: <ProjectsPage /> },
  ];

  return (
    <Routes>
      {ROUTE_LIST.map(({ title, path, element }) => (
        <Route key={title} path={path} element={element} />
      ))}

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
