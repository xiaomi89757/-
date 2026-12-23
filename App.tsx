import { Routes, Route } from 'react-router-dom';
import Layout from './src/components/Layout';
import Home from './src/pages/Home';
import Projects from './src/pages/Projects';
import ProjectDetail from './src/pages/ProjectDetail';
import Notes from './src/pages/Notes';
import NoteDetail from './src/pages/NoteDetail';
import Videos from './src/pages/Videos';
import Tools from './src/pages/Tools';
import About from './src/pages/About';
import NotFound from './src/pages/NotFound';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="projects" element={<Projects />} />
        <Route path="projects/:slug" element={<ProjectDetail />} />
        <Route path="notes" element={<Notes />} />
        <Route path="notes/:slug" element={<NoteDetail />} />
        <Route path="videos" element={<Videos />} />
        <Route path="tools" element={<Tools />} />
        <Route path="about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
