  document.querySelectorAll("[data-site]").forEach(el => (el.textContent = SITE[el.dataset.site] ?? ""));
  document.querySelectorAll("[data-phone]").forEach(el => (el.textContent = SITE.phone));
  document.querySelectorAll("[data-tel]").forEach(el => (el.href = "tel:" + SITE.phoneIntl));
  document.querySelectorAll("[data-address]").forEach(el => (el.textContent = SITE.address));
  document.getElementById("year").textContent = new Date().getFullYear();
