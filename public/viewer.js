const viewerPath = document.querySelector("#viewerPath");
const viewerContent = document.querySelector("#viewerContent");

function getDocPathFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return (params.get("path") || "").trim();
}

async function loadDocument() {
  const docPath = getDocPathFromQuery();
  if (!docPath) {
    viewerPath.textContent = "No file selected.";
    viewerContent.textContent = "Missing 'path' query parameter.";
    return;
  }

  viewerPath.textContent = docPath;

  try {
    const response = await fetch(`/api/docs/view?path=${encodeURIComponent(docPath)}`);
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Failed to load markdown file.");
    viewerContent.textContent = data.content || "";
  } catch (error) {
    viewerContent.textContent = `Error: ${error.message}`;
  }
}

loadDocument();
