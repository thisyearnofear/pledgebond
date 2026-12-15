// Registers the <ef-*> custom elements and sizes the stage to 1080p.
import "@editframe/elements";

const stage = document.getElementById("stage");
if (stage) {
  stage.style.width = "1920px";
  stage.style.height = "1080px";
}
