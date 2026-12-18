import ImageEditor from "./ImageEditor.jsx";
import Photos from "./Photos.jsx";
import ImageTools from "./ImageTools.jsx";
import PhotoEffects from "./PhotoEffects.jsx";
import Editor from "./Editor.jsx";
import Merge from "./Merge.jsx";
import Home from "./Home.jsx";
import Transcript from "./Transcript.jsx";
import { editors } from "./editors.js";
import Navigation from "./components/Navigation";
import { Toasts } from "./Toast.jsx";

function Waves() {
  return (
    <svg
      className="waves"
      aria-hidden="true"
      viewBox="0 0 1440 340"
      preserveAspectRatio="none"
    >
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          d={`M-30 ${50 + i * 12} C105 ${-42 + i * 14} 120 ${294 - i * 4} 284 ${171 + i * 4} S520 230 720 204 S936 140 1110 ${185 + i * 4} S1330 ${-53 + i * 14} 1470 ${42 + i * 12}`}
        />
      ))}
    </svg>
  );
}

export default function App({ path }) {
  const tool = editors.find((t) => t.path === path);
  const blog = path.startsWith("/blog");
  return (
    <div className="page">
      <Navigation blog={blog} />
      <Toasts />
      {tool && (
        <>
          <Waves />
          {tool.id === "image" ? <ImageEditor /> : tool.id.startsWith("photo") ? <Photos tool={tool} /> : ["watermark","imagepdf","colorpicker"].includes(tool.id) ? <ImageTools tool={tool} /> : ["filters","blur"].includes(tool.id) ? <PhotoEffects tool={tool} /> : tool.id === "merge" ? <Merge tool={tool} /> : <Editor tool={tool} />}
        </>
      )}
      {path === "/youtube-transcript/" && (
        <>
          <Waves />
          <Transcript />
        </>
      )}
      {path === "/" && (
        <>
          <Waves />
          <Home />
        </>
      )}
      {!tool && !blog && path !== "/" && path !== "/youtube-transcript/" && (
        <main>
          <h1>
            That page is <em>not here.</em>
          </h1>
          <p className="intro">
            Drift is a set of video and audio editors that run in your browser,
            plus a YouTube transcript tool.
          </p>
          <p>
            <a href="/">See all the tools →</a>
          </p>
        </main>
      )}
    </div>
  );
}
