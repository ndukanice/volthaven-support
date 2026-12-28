// Add the chat to any website with one line:
//   <script src="https://YOUR-SITE/widget.js"></script>
// The chat lives in an iframe, so it cannot clash with the page's own styles.
(function () {
  var src = new URL("/widget", document.currentScript.src).href;

  var frame = document.createElement("iframe");
  frame.title = "VoltHaven support chat";
  frame.style.cssText =
    "position:fixed;right:16px;bottom:84px;width:min(370px,calc(100vw - 32px));" +
    "height:min(540px,calc(100vh - 100px));border:0;border-radius:12px;" +
    "box-shadow:0 8px 30px rgba(0,0,0,.25);z-index:2147483647;display:none";

  var button = document.createElement("button");
  button.type = "button";
  button.textContent = "Chat with us";
  button.setAttribute("aria-expanded", "false");
  button.style.cssText =
    "position:fixed;right:16px;bottom:16px;padding:14px 20px;border:0;border-radius:999px;" +
    "background:linear-gradient(135deg,#7c3aed,#4f46e5);color:#fff;box-shadow:0 6px 20px rgba(124,58,237,.45);font:600 15px sans-serif;cursor:pointer;z-index:2147483647";

  button.onclick = function () {
    var open = frame.style.display === "none";
    if (open && !frame.src) frame.src = src; // load only when first opened
    frame.style.display = open ? "block" : "none";
    button.textContent = open ? "Close chat" : "Chat with us";
    button.setAttribute("aria-expanded", String(open));
  };

  document.body.append(frame, button);
})();
