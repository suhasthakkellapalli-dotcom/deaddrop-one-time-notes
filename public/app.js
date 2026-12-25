"use strict";
const $ = (id) => document.getElementById(id);
const show = (message) => ($("status").textContent = message);
function element(tag, text, cls = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  return node;
}
function bind(id, fn) {
  const node = $(id);
  node.addEventListener(
    node.tagName === "FORM" ? "submit" : "click",
    async (event) => {
      event.preventDefault();
      const button = event.submitter || node;
      button.disabled = true;
      show("Working…");
      try {
        await fn();
        if ($("status").textContent === "Working…") show("");
      } catch (error) {
        show(error.message);
      } finally {
        button.disabled = false;
      }
    },
  );
}
async function api(path, data) {
  const res = await fetch(
    "/api/" + path,
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : {},
  );
  const result = await res.json();
  if (!res.ok) throw Error(result.error);
  return result;
}

const encode = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes)));
const decode = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
bind("compose", async () => {
  const text = $("note").value;
  if (!text.trim()) throw Error("Enter a message first.");
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt"],
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(text),
  );
  const { id } = await api("seal", {
    iv: encode(iv),
    cipher: encode(cipher),
    ttl: Number($("ttl").value),
  });
  $("link").value =
    location.origin +
    "/#" +
    id +
    "." +
    encode(await crypto.subtle.exportKey("raw", key));
  $("note").value = "";
  $("compose").hidden = true;
  $("ready").hidden = false;
});
bind("copy", async () => {
  await navigator.clipboard.writeText($("link").value);
  show("Copied.");
});
if (location.hash) {
  const [id, secret] = location.hash.slice(1).split(".");
  history.replaceState(null, "", "/");
  $("compose").hidden = true;
  $("receive").hidden = false;
  bind("reveal", async () => {
    if (!/^[a-f0-9]{48}$/.test(id)) throw Error("Invalid link");
    const key = await crypto.subtle.importKey(
      "raw",
      decode(secret),
      "AES-GCM",
      false,
      ["decrypt"],
    );
    const { iv, cipher } = await api("open", { id });
    $("reveal").hidden = true;
    try {
      const data = await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: decode(iv) },
        key,
        decode(cipher),
      );
      $("plain").textContent = new TextDecoder().decode(data);
    } catch {
      throw Error("Unable to decrypt. The note was consumed.");
    }
  });
}
window.addEventListener("hashchange", () => location.reload());
window.addEventListener("pagehide", () => {
  $("plain").textContent = "";
  $("link").value = "";
});
