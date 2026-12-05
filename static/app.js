const form = document.querySelector("#scan-form");
const input = document.querySelector("#image-input");
const dropZone = document.querySelector("#drop-zone");
const scanButton = document.querySelector("#scan-button");
const emptyState = document.querySelector("#empty-state");
const previewState = document.querySelector("#preview-state");
const preview = document.querySelector("#image-preview");
const resultSection = document.querySelector("#result-section");
const resultContent = document.querySelector("#result-content");
const errorBox = document.querySelector("#error-box");
const reviewBadge = document.querySelector("#review-badge");
let selectedFile = null;
let previewUrl = null;

function setFile(file) {
  if (!file) return;
  if (!file.type.startsWith("image/")) return showError("Please choose an image file.");
  if (file.size > 15 * 1024 * 1024) return showError("That image is over 15 MB. Choose a smaller file.");
  selectedFile = file;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  preview.src = previewUrl;
  document.querySelector("#file-name").textContent = file.name;
  emptyState.hidden = true;
  previewState.hidden = false;
  scanButton.disabled = false;
  resultSection.hidden = true;
  errorBox.hidden = true;
}
function resetFile() {
  selectedFile = null;
  input.value = "";
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  preview.removeAttribute("src");
  previewState.hidden = true;
  emptyState.hidden = false;
  scanButton.disabled = true;
}
function showError(message) {
  resultSection.hidden = false;
  resultContent.replaceChildren();
  errorBox.textContent = message;
  errorBox.hidden = false;
  reviewBadge.hidden = true;
  resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
}
function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function addMetric(parent, label, value, note = "") {
  const card = element("div", "metric-card");
  card.append(element("span", "metric-label", label), element("strong", "metric-value", value));
  if (note) card.append(element("small", "metric-note", note));
  parent.append(card);
}
function renderWaste(data) {
  const report = data.waste;
  const items = report?.items || [];
  const summary = element("div", "result-summary", data.summary || "Waste scan complete.");
  resultContent.append(summary);
  if (data.needs_review) {
    const reasons = element("ul", "review-reasons");
    (data.review_reasons || []).forEach(reason => reasons.append(element("li", "", reason)));
    if (reasons.childElementCount) resultContent.append(reasons);
  }
  if (!items.length) return;
  const metrics = element("div", "metrics-grid");
  addMetric(metrics, "Items spotted", String(items.reduce((sum, item) => sum + (item.quantity || 1), 0)));
  addMetric(metrics, "CO₂e savings estimate", `${Number(data.impact?.total_co2e_saved_kg || 0).toFixed(2)} kg`, "If collected and recycled");
  addMetric(metrics, "Energy savings estimate", `${Number(data.impact?.total_energy_saved_kwh || 0).toFixed(2)} kWh`, "Where a factor is available");
  resultContent.append(metrics);
  const list = element("div", "items-list");
  items.forEach(item => {
    const row = element("article", "item-row");
    const icon = element("span", "item-symbol", categorySymbol(item.category));
    const info = element("span", "item-info");
    info.append(element("strong", "", `${item.quantity > 1 ? `${item.quantity} × ` : ""}${item.name}`));
    info.append(element("small", "", `${pretty(item.category)}${item.material_detail ? ` · ${item.material_detail}` : ""} · ${pretty(item.disposal)}`));
    const status = element("span", `item-status ${item.waste_state === "usable" ? "usable" : ""}`, item.waste_state === "usable" ? "Still usable" : `${Math.round((item.confidence || 0) * 100)}% sure`);
    row.append(icon, info, status);
    list.append(row);
  });
  resultContent.append(list);
  if (data.impact?.caveats?.length) resultContent.append(element("p", "result-caveat", data.impact.caveats[0]));
}
function renderBill(data) {
  resultContent.append(element("div", "result-summary", data.summary || "Bill scan complete."));
  if (data.needs_review) {
    const reasons = element("ul", "review-reasons");
    (data.review_reasons || []).forEach(reason => reasons.append(element("li", "", reason)));
    if (reasons.childElementCount) resultContent.append(reasons);
  }
  const bill = data.bill || {};
  const metrics = element("div", "metrics-grid");
  addMetric(metrics, "Billed usage", bill.units_consumed == null ? "Not read" : `${bill.units_consumed} ${bill.unit || "units"}`);
  addMetric(metrics, "Amount due", bill.total_amount_due == null ? "Not read" : `${bill.total_amount_due} ${bill.currency || ""}`.trim());
  addMetric(metrics, "Due date", bill.due_date || "Not read");
  if (data.footprint) addMetric(metrics, "Estimated grid emissions", `${data.footprint.kg_co2} kg CO₂`, `At ${data.footprint.grid_kg_co2_per_kwh} kg/kWh`);
  resultContent.append(metrics);
  const details = element("div", "bill-details");
  [["Provider", bill.provider], ["Bill period", [bill.period_from, bill.period_to].filter(Boolean).join(" – ")], ["Consumer number", bill.consumer_number], ["Footprint note", data.footprint_reason]].filter(([, value]) => value).forEach(([key, value]) => {
    const row = element("div", "detail-row"); row.append(element("span", "", key), element("strong", "", String(value))); details.append(row);
  });
  if (details.childElementCount) resultContent.append(details);
}
function renderResult(data) {
  resultContent.replaceChildren(); errorBox.hidden = true; resultSection.hidden = false;
  reviewBadge.hidden = !data.needs_review;
  if (data.kind === "waste") renderWaste(data);
  else if (data.kind === "utility_bill") renderBill(data);
  else resultContent.append(element("div", "result-summary", data.summary || "This image was not identified as waste or a utility bill."));
  resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
}
function pretty(value = "") { return String(value).replaceAll("_", " ").replace(/\b\w/g, char => char.toUpperCase()); }
function categorySymbol(category = "") { return ({ plastic: "◌", paper: "▤", cardboard: "▧", glass: "◇", metal: "⬡", organic: "✿", garden: "❋", e_waste: "⌘", battery: "▰", textile: "▦" })[category] || "✳"; }

document.querySelector("#browse-button").addEventListener("click", () => input.click());
dropZone.addEventListener("click", event => { if (!event.target.closest("button")) input.click(); });
dropZone.addEventListener("keydown", event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); input.click(); } });
input.addEventListener("change", () => setFile(input.files?.[0]));
document.querySelector("#remove-button").addEventListener("click", event => { event.stopPropagation(); resetFile(); });
["dragenter", "dragover"].forEach(type => dropZone.addEventListener(type, event => { event.preventDefault(); dropZone.classList.add("dragging"); }));
["dragleave", "drop"].forEach(type => dropZone.addEventListener(type, event => { event.preventDefault(); dropZone.classList.remove("dragging"); }));
dropZone.addEventListener("drop", event => setFile(event.dataTransfer.files?.[0]));
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (!selectedFile) return;
  const label = scanButton.innerHTML;
  scanButton.disabled = true;
  scanButton.innerHTML = '<span class="spinner"></span> Scanning…';
  errorBox.hidden = true;
  try {
    const body = new FormData(); body.append("image", selectedFile);
    const response = await fetch("/api/scan", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "The scan could not be completed.");
    renderResult(data);
  } catch (error) {
    showError(error.message || "Could not reach EcoScan. Please try again.");
  } finally {
    scanButton.disabled = false;
    scanButton.innerHTML = label;
  }
});
