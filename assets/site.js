// Sunum sürümü: formlar hiçbir yere veri göndermez, yalnızca ekranlar arası geçişi gösterir.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const tl = (k) => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: k % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(k / 100) + " TL";
const query = new URLSearchParams(location.search);

$('[aria-label="WhatsApp düğmesini kapat"]')?.addEventListener("click", (e) => e.currentTarget.parentElement.remove());

function note(form, text, ok = true) {
  let box = $("[data-not]", form);
  if (!box) { box = document.createElement("p"); box.dataset.not = ""; box.setAttribute("role", "status"); form.append(box); }
  box.className = "rounded-ctl border-l-4 px-4 py-3 text-sm font-medium " + (ok ? "border-leaf bg-[#e8f5ee]" : "border-ember bg-[#fdeeea]");
  box.textContent = text;
}
function showError(input, text) {
  const host = input.type === "checkbox" ? input.parentElement.parentElement : input.parentElement;
  $("[data-hata]", host)?.remove();
  if (!text) return input.removeAttribute("aria-invalid");
  input.setAttribute("aria-invalid", "true");
  const p = document.createElement("p");
  p.dataset.hata = ""; p.textContent = text;
  p.className = "mt-1.5 text-sm font-medium text-ember-dark" + (input.type === "checkbox" ? " pl-8" : "");
  host.append(p);
}
function valid(form) {
  let first = null;
  for (const i of $$("input,select,textarea", form)) {
    if (i.type === "hidden" || i.type === "radio" || i.matches(":disabled") || i.closest("[aria-hidden]")) continue;
    let err = "";
    const must = i.required || ["acceptPreInfo", "acceptContract"].includes(i.name);
    if (i.type === "checkbox") err = must && !i.checked ? "Devam etmek için bu metni onaylayın." : "";
    else if (must && !i.value.trim()) err = "Bu alanı doldurun.";
    else if (i.type === "email" && i.value && !/^\S+@\S+\.\S{2,}$/.test(i.value)) err = "Geçerli bir e-posta adresi yazın.";
    else if (i.name === "phone" && i.value && !/^5\d{9}$/.test(i.value.replace(/[\s()-]/g, "").replace(/^(\+?90|0)/, ""))) err = "Cep telefonunu 05XX XXX XX XX biçiminde yazın.";
    else if (i.autocomplete === "new-password" && i.value.length < 10) err = "Parola en az 10 karakter olmalı.";
    showError(i, err);
    if (err && !first) first = i;
  }
  first?.focus();
  return !first;
}

for (const t of ["input", "change"]) document.addEventListener(t, (e) => { if (e.target.getAttribute?.("aria-invalid")) showError(e.target, ""); });

// Program filtresi
const filter = $("form[data-filtre]");
if (filter) {
  const rows = $$("li[data-tur]"), count = $('main p[role="status"]');
  const empty = document.createElement("p");
  empty.textContent = "Bu seçimlere uyan program yok. Bütçeyi yükseltin veya seviye filtresini kaldırın.";
  empty.className = "border-2 border-dashed border-line p-8"; empty.hidden = true;
  count.after(empty);
  const apply = () => {
    const f = new FormData(filter), butce = Number(f.get("butce"));
    let n = 0;
    for (const r of rows) {
      const ok = (!f.get("tur") || r.dataset.tur === f.get("tur")) && (!f.get("seviye") || r.dataset.seviye.split(" ").includes(f.get("seviye"))) && (!butce || Number(r.dataset.fiyat) <= butce);
      r.style.display = ok ? "" : "none";
      n += ok;
    }
    count.textContent = n + " program"; empty.hidden = n > 0;
  };
  filter.addEventListener("submit", (e) => { e.preventDefault(); apply(); });
  filter.addEventListener("change", apply);
}

// Seviye testi: iki sorusu da doğru olmayan ilk seviye
const test = $("form[data-test]");
test?.addEventListener("submit", (e) => {
  e.preventDefault();
  const level = ["A1", "A2", "B1", "B2"].find((l) => $$(`input[data-seviye-soru="${l}"]:checked`, test).some((i) => i.dataset.dogru !== "1")) ?? "B2";
  for (const s of $$("[data-sonuc]")) s.hidden = s.dataset.sonuc !== level;
  $("h1").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
});

// Ödeme formu
const checkout = $("form[data-odeme]");
if (checkout) {
  const full = Number(checkout.shownTotal.value), code = checkout.coupon, msg = $("#coupon-note");
  const list = $("section dl", checkout), pay = $('button[type="submit"]', checkout), vat = 20;
  const row = (t) => $$("dt", list).find((d) => d.textContent.startsWith(t))?.parentElement;
  const discount = row("Program").cloneNode(true);
  discount.className = "flex justify-between text-leaf"; $("dt", discount).textContent = "İndirim";
  const paint = (off) => {
    const total = full - off, net = Math.round((total * 100) / (100 + vat));
    checkout.shownTotal.value = total;
    off ? (row("Program").after(discount), $("dd", discount).textContent = "-" + tl(off)) : discount.remove();
    $("dd", row("KDV hariç")).textContent = tl(net); $("dd", row("KDV (")).textContent = tl(total - net); $("dd", row("Toplam")).textContent = tl(total);
    pay.textContent = tl(total) + " öde";
  };
  const apply = code.parentElement.querySelector("button");
  code.addEventListener("input", () => { code.value = code.value.toLocaleUpperCase("en"); apply.disabled = code.value.length < 3; paint(0); msg.textContent = ""; });
  apply.addEventListener("click", () => {
    const ok = code.value.trim() === "HOSGELDIN10", off = ok ? Math.floor(full / 10) : 0;
    paint(off);
    msg.className = "mt-1.5 text-sm font-medium " + (ok ? "text-leaf" : "text-ember-dark");
    msg.textContent = ok ? tl(off) + " indirim uygulandı." : "Bu kupon kodu geçerli değil.";
  });
  const corp = $("[data-kurumsal]", checkout);
  for (const r of $$('[name="invoiceType"]', checkout)) r.addEventListener("change", () => { corp.hidden = corp.disabled = r.value !== "KURUMSAL"; });
  checkout.addEventListener("submit", (e) => {
    e.preventDefault();
    if (valid(checkout)) location.href = `odeme-yap.html?p=${checkout.programSlug.value}&t=${checkout.shownTotal.value}`;
    else note(checkout, "İşaretli alanları kontrol edin.", false);
  });
}

// Ödeme ve sipariş ekranı, seçilen programa göre dolar. Yalnızca bilinen program kabul edilir.
const PROGRAMS = {"grup-a2": "A2 Grup Dersi", "ozel-15": "Özel Ders, 15 saat", "grup-a1": "A1 Grup Dersi", "grup-b2": "B2 Grup Dersi", "grup-b1": "B1 Grup Dersi", "ozel-20": "Özel Ders, 20 saat", "grup-a1-a2": "A1 ve A2 Grup Dersi (2 kur)", "ozel-48": "Özel Ders, 48 saat", "ozel-30": "Özel Ders, 30 saat", "grup-a1-a2-b1": "A1, A2 ve B1 Grup Dersi (3 kur)"};
const chosen = Object.hasOwn(PROGRAMS, query.get("p") ?? "") ? PROGRAMS[query.get("p")] : null;
const total = /^\d{4,8}$/.test(query.get("t") ?? "") ? Number(query.get("t")) : null;
if (chosen && total) {
  for (const e of $$("[data-program]")) e.textContent = chosen;
  for (const e of $$("[data-tutar]")) e.textContent = tl(total);
  for (const e of $$("[data-kdv]")) e.textContent = tl(total - Math.round(total / 1.2));
}
$("[data-tamamla]")?.addEventListener("click", () => { location.href = "siparis.html" + location.search; });

// Diğer formlar
for (const f of $$("form[data-form]")) f.addEventListener("submit", (e) => {
  e.preventDefault();
  const kind = f.dataset.form;
  if (kind === "cikis") return void (location.href = "index.html");
  if (!valid(f)) return;
  if (kind === "giris") return void (location.href = "hesabim.html");
  note(f, kind === "panel" || kind === "hesap" ? "Sunum sürümünde değişiklikler kaydedilmez." : "Form çalışıyor. Bu sunum sürümünde bilgileriniz gönderilmez; site yayına girince bize ulaşır.");
});
