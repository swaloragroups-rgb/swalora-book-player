import { HashRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Player from "./Player";
import HotspotEditor from "./components/editor/HotspotEditor";
import { canOpenHotspotEditor } from "@/utils/editorApi";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Player />} />
        <Route
          path="/edit=hotspot"
          element={canOpenHotspotEditor() ? <HotspotEditor /> : <Navigate to="/" replace />}
        />
      </Routes>
    </Router>
  );
}

export default App;
